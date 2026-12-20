import shutil
import tempfile
from pathlib import Path

from fastapi import HTTPException, UploadFile

from app.core.config import MAX_UPLOAD_SIZE_BYTES
from app.utils.file_validation import validate_zip_filename, validate_zip_magic_bytes
from app.utils.safe_extraction import safe_extract_zip


async def stage_and_extract_zip(file: UploadFile) -> tuple[Path, Path, str]:
    """
    Validate, stream-save, and safely extract an uploaded ZIP archive into a temp dir.
    Returns (temp_dir, project_root, safe_filename).
    Caller MUST clean up temp_dir via cleanup_temp_dir().
    """
    safe_name = validate_zip_filename(file.filename)
    temp_dir = Path(tempfile.mkdtemp(prefix="appscale_"))
    zip_path = temp_dir / "upload.zip"
    extract_path = temp_dir / "project"

    try:
        total_size = 0
        with zip_path.open("wb") as output:
            while True:
                chunk = await file.read(1024 * 1024)
                if not chunk:
                    break
                total_size += len(chunk)
                if total_size > MAX_UPLOAD_SIZE_BYTES:
                    raise HTTPException(
                        status_code=413,
                        detail=f"ZIP upload exceeds {MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)} MB",
                    )
                output.write(chunk)

        if total_size == 0:
            raise HTTPException(status_code=400, detail="Uploaded ZIP file is empty")

        validate_zip_magic_bytes(zip_path)
        safe_extract_zip(zip_path, extract_path)

        project_root = extract_path
        top_items = [item for item in extract_path.iterdir() if item.name != "__MACOSX"]
        if len(top_items) == 1 and top_items[0].is_dir():
            project_root = top_items[0]

        return temp_dir, project_root, safe_name
    except Exception:
        cleanup_temp_dir(temp_dir)
        raise
    finally:
        await file.close()


def cleanup_temp_dir(temp_dir: Path | None) -> None:
    if temp_dir and temp_dir.exists():
        shutil.rmtree(temp_dir, ignore_errors=True)
