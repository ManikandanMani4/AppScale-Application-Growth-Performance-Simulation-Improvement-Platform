import re
import stat
import zipfile
from pathlib import Path, PurePosixPath

from fastapi import HTTPException

MAX_ZIP_ENTRIES = 5000
MAX_EXTRACTED_BYTES = 200 * 1024 * 1024  # 200 MB total
MAX_SINGLE_FILE_BYTES = 25 * 1024 * 1024  # 25 MB per file
CHUNK_SIZE = 64 * 1024
_WINDOWS_DRIVE_RE = re.compile(r"^[a-zA-Z]:")


def _normalize_entry_path(raw_name: str) -> PurePosixPath:
    if "\x00" in raw_name:
        raise HTTPException(status_code=400, detail="Unsafe ZIP entry name detected")
    normalized = raw_name.replace("\\", "/")
    if _WINDOWS_DRIVE_RE.match(normalized) or normalized.startswith("/"):
        raise HTTPException(status_code=400, detail="Unsafe absolute ZIP path detected")
    posix_path = PurePosixPath(normalized)
    if posix_path.is_absolute() or ".." in posix_path.parts:
        raise HTTPException(status_code=400, detail="ZIP path traversal attempt detected")
    return posix_path


def _is_symlink(entry: zipfile.ZipInfo) -> bool:
    unix_mode = entry.external_attr >> 16
    return stat.S_ISLNK(unix_mode)


def safe_extract_zip(
    zip_path: Path,
    destination: Path,
    max_entries: int = MAX_ZIP_ENTRIES,
    max_total_bytes: int = MAX_EXTRACTED_BYTES,
    max_file_bytes: int = MAX_SINGLE_FILE_BYTES,
) -> int:
    """
    Safely extract a ZIP archive while defending against:
    - Path traversal (../, absolute paths, Windows drive letters, backslashes)
    - Symlink escapes
    - Encrypted entries
    - ZIP bombs (enforces streamed byte limits, never trusts entry.file_size alone)
    Returns total extracted bytes.
    """
    dest_resolved = destination.resolve()
    dest_resolved.mkdir(parents=True, exist_ok=True)
    total_extracted = 0

    try:
        with zipfile.ZipFile(zip_path, "r") as archive:
            entries = archive.infolist()
            if len(entries) > max_entries:
                raise HTTPException(
                    status_code=400,
                    detail=f"ZIP contains too many entries (limit: {max_entries})",
                )

            for entry in entries:
                if entry.flag_bits & 0x1:
                    raise HTTPException(
                        status_code=400,
                        detail="Encrypted ZIP files are not supported",
                    )
                if _is_symlink(entry):
                    raise HTTPException(
                        status_code=400,
                        detail="Symbolic links inside ZIP archives are not allowed",
                    )

                rel_posix = _normalize_entry_path(entry.filename)
                if not rel_posix.parts:
                    continue

                target_path = (dest_resolved / Path(*rel_posix.parts)).resolve()
                try:
                    target_path.relative_to(dest_resolved)
                except ValueError:
                    raise HTTPException(
                        status_code=400,
                        detail="Unsafe ZIP extraction target detected",
                    )

                if entry.is_dir():
                    target_path.mkdir(parents=True, exist_ok=True)
                    continue

                target_path.parent.mkdir(parents=True, exist_ok=True)
                file_bytes = 0

                with archive.open(entry, "r") as src, target_path.open("wb") as dst:
                    while True:
                        chunk = src.read(CHUNK_SIZE)
                        if not chunk:
                            break
                        file_bytes += len(chunk)
                        total_extracted += len(chunk)

                        if file_bytes > max_file_bytes:
                            raise HTTPException(
                                status_code=400,
                                detail="A file inside the ZIP exceeds the allowed size limit",
                            )
                        if total_extracted > max_total_bytes:
                            raise HTTPException(
                                status_code=400,
                                detail="Extracted archive exceeds the 200 MB safety limit",
                            )
                        dst.write(chunk)
    except zipfile.BadZipFile:
        raise HTTPException(status_code=400, detail="Invalid or corrupted ZIP file")

    return total_extracted
