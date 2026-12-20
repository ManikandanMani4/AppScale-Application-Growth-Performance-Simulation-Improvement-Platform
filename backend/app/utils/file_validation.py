from pathlib import Path
from fastapi import HTTPException

ALLOWED_ARCHIVE_EXTENSIONS = {".zip"}
ZIP_MAGIC_HEADERS = (b"PK\x03\x04", b"PK\x05\x06", b"PK\x07\x08")


def validate_zip_filename(filename: str | None) -> str:
    if not filename or not filename.strip():
        raise HTTPException(status_code=400, detail="Filename is required")
    safe_name = Path(filename).name
    if Path(safe_name).suffix.lower() not in ALLOWED_ARCHIVE_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Only .zip files are supported")
    return safe_name


def validate_zip_magic_bytes(zip_path: Path) -> None:
    try:
        with zip_path.open("rb") as handle:
            header = handle.read(4)
    except OSError:
        raise HTTPException(status_code=400, detail="Unable to read uploaded file")
    if len(header) < 4 or header not in ZIP_MAGIC_HEADERS:
        raise HTTPException(status_code=400, detail="File is not a valid ZIP archive")
