
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

from app.auth.security import ALGORITHM, SECRET_KEY

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:

    credentials_exception = HTTPException(
        status_code=401,
        detail="Invalid or expired authentication token",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=401,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM],
        )

        if payload.get("type", "access") != "access":
            raise credentials_exception

        user_id = payload.get("sub")
        email = payload.get("email")

        if not user_id or not email:
            raise credentials_exception

        return {
            "id": str(user_id),
            "email": email,
            "full_name": payload.get("name", ""),
        }

    except (JWTError, ValueError, TypeError):
        raise credentials_exception
