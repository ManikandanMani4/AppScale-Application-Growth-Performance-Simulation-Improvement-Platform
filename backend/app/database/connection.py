import threading
import mysql.connector
from mysql.connector import Error, pooling

from app.core.config import DB_CONFIG, DB_POOL_SIZE
from app.core.logging import get_logger

logger = get_logger("appscale.database")

_pool_lock = threading.Lock()
_connection_pool: pooling.MySQLConnectionPool | None = None


def _get_pool() -> pooling.MySQLConnectionPool | None:
    """Lazily initialize the MySQL connection pool."""
    global _connection_pool
    if _connection_pool is not None:
        return _connection_pool

    with _pool_lock:
        if _connection_pool is not None:
            return _connection_pool
        try:
            _connection_pool = pooling.MySQLConnectionPool(
                pool_name="appscale_pool",
                pool_size=DB_POOL_SIZE,
                pool_reset_session=True,
                **DB_CONFIG,
            )
            logger.info(
                "MySQL connection pool initialized (size=%s, host=%s, db=%s)",
                DB_POOL_SIZE,
                DB_CONFIG["host"],
                DB_CONFIG["database"],
            )
        except Error as error:
            logger.warning("Unable to initialize MySQL pool: %s", error)
            _connection_pool = None
    return _connection_pool


def get_db_connection():
    """Return a MySQL connection from the pool, or None if unavailable."""
    pool = _get_pool()
    if pool is not None:
        try:
            connection = pool.get_connection()
            if connection.is_connected():
                return connection
        except Error as error:
            logger.error("Failed to borrow MySQL connection from pool: %s", error)

    # Fallback direct connection attempt
    try:
        connection = mysql.connector.connect(**DB_CONFIG)
        if connection.is_connected():
            return connection
    except Error as error:
        logger.error("MySQL connection error: %s", error)

    return None


def test_db_connection() -> bool:
    """Verify MySQL connectivity during startup."""
    connection = get_db_connection()
    if connection:
        try:
            logger.info("AppScale MySQL database connected successfully.")
            return True
        finally:
            connection.close()

    logger.warning("AppScale MySQL database connection failed.")
    return False


def get_db_status() -> dict:
    """Return structured database health status for /health endpoint."""
    connection = get_db_connection()
    if connection:
        try:
            cursor = connection.cursor()
            cursor.execute("SELECT 1")
            cursor.fetchone()
            cursor.close()
            return {"connected": True, "database": DB_CONFIG["database"]}
        except Error as error:
            logger.error("Database health query failed: %s", error)
            return {"connected": False, "error": "Database query failed"}
        finally:
            connection.close()
    return {"connected": False, "error": "Database unavailable"}
