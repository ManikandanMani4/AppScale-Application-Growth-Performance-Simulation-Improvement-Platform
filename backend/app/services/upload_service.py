
import shutil
import tempfile
import os
from pathlib import Path

from fastapi import HTTPException, UploadFile

from app.core.config import MAX_UPLOAD_SIZE_BYTES
from app.utils.file_validation import (
    validate_zip_filename,
    validate_zip_magic_bytes,
)
from app.utils.safe_extraction import safe_extract_zip


IGNORED_DIRECTORIES = {
    ".git",
    ".venv",
    "venv",
    "env",
    "node_modules",
    "__pycache__",
    "dist",
    "build",
    ".next",
    "coverage",
    "__MACOSX",
}

SUPPORTED_EXTENSIONS = {
    ".py", ".js", ".jsx", ".ts", ".tsx",
    ".java", ".cpp", ".c", ".h", ".cs",
    ".go", ".php", ".rb", ".rs", ".kt",
    ".swift", ".sql",
}


def inspect_extracted_project(project_root: Path) -> dict:
    """Inspect extracted files without executing uploaded code."""

    total_files = 0
    source_files = 0
    extension_counts = {}

    for current_path, directories, filenames in os.walk(
        project_root,
        followlinks=False,
    ):
        directories[:] = [
            directory
            for directory in directories
            if directory not in IGNORED_DIRECTORIES
        ]

        for filename in filenames:
            file_path = Path(current_path) / filename

            if file_path.is_symlink():
                continue

            total_files += 1

            extension = file_path.suffix.lower() or "(no extension)"

            extension_counts[extension] = (
                extension_counts.get(extension, 0) + 1
            )

            if extension in SUPPORTED_EXTENSIONS:
                source_files += 1

    return {
        "total_files": total_files,
        "source_files": source_files,
        "extension_counts": extension_counts,
    }


async def stage_and_extract_zip(
    file: UploadFile,
) -> tuple[Path, Path, str]:

    """
    Validate, save and safely extract an uploaded ZIP archive.

    Returns:
        temp_dir, project_root, safe_filename
    """

    safe_name = validate_zip_filename(file.filename)

    temp_dir = Path(tempfile.mkdtemp(prefix="appscale_"))
    zip_path = temp_dir / "upload.zip"
    extract_path = temp_dir / "project"

    try:
        # 1. Save uploaded ZIP in chunks.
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
                        detail=(
                            "ZIP upload exceeds "
                            f"{MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)} MB"
                        ),
                    )

                output.write(chunk)

        if total_size == 0:
            raise HTTPException(
                status_code=400,
                detail="Uploaded ZIP file is empty",
            )

        # 2. Validate ZIP archive.
        validate_zip_magic_bytes(zip_path)

        # 3. Safely extract archive.
        safe_extract_zip(zip_path, extract_path)

        if not extract_path.exists() or not extract_path.is_dir():
            raise HTTPException(
                status_code=400,
                detail="Unable to extract ZIP project",
            )

        # 4. Select actual project root.
        top_items = [
            item
            for item in extract_path.iterdir()
            if item.name != "__MACOSX"
        ]

        project_root = extract_path

        if len(top_items) == 1 and top_items[0].is_dir():
            project_root = top_items[0]

        # 5. Print ZIP diagnostics.
        diagnostics = inspect_extracted_project(project_root)

        print("\n========== APPSCALE ZIP DEBUG ==========")
        print("Uploaded filename:", safe_name)
        print("ZIP size:", total_size, "bytes")
        print("Extract path:", extract_path)
        print("Extracted top-level items:", list(extract_path.iterdir()))
        print("Selected project root:", project_root)
        print("Project root exists:", project_root.exists())
        print("Total extracted files:", diagnostics["total_files"])
        print("Supported source files:", diagnostics["source_files"])
        print("File extensions:", diagnostics["extension_counts"])
        print("========================================\n")

        if diagnostics["total_files"] == 0:
            raise HTTPException(
                status_code=400,
                detail="The uploaded ZIP archive contains no usable files.",
            )

        if diagnostics["source_files"] == 0:
            print(
                "WARNING: No supported source-code files were detected."
            )

        return temp_dir, project_root, safe_name

    except Exception:
        cleanup_temp_dir(temp_dir)
        raise

    finally:
        await file.close()


def cleanup_temp_dir(temp_dir: Path | None) -> None:
    """Remove temporary upload directory."""

    if temp_dir and temp_dir.exists():
        shutil.rmtree(temp_dir, ignore_errors=True)
