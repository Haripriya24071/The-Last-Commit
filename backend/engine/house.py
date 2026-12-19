"""Source inventory for the forest entrance. Never run repository code."""
from contextlib import contextmanager
from pathlib import Path, PurePosixPath
import re
import stat
from tempfile import TemporaryDirectory, TemporaryFile
from zipfile import BadZipFile, ZipFile

import httpx
from fastapi import HTTPException

from detectors.base import get_scan_files
from detectors.registry import default_scanner

LIMIT = 150 * 1024 * 1024


@contextmanager
def public_snapshot(url):
    match = re.fullmatch(
        r"(?:https://)?github\.com/([a-zA-Z0-9_-]+)/([\w.-]+?)(?:\.git)?/?", url.strip()
    )
    if not match or match[2] in (".", ".."):
        raise HTTPException(400, "Use github.com/owner/repository.")
    # Anonymous download avoids inheriting any developer Git credentials.
    archive = f"https://codeload.github.com/{match[1]}/{match[2]}/zip/HEAD"
    with TemporaryDirectory() as directory, TemporaryFile() as fp:
        root = Path(directory)
        try:
            with httpx.stream("GET", archive, timeout=35) as response:
                response.raise_for_status()
                for chunk in response.iter_bytes():
                    if fp.tell() + len(chunk) > LIMIT:
                        raise HTTPException(413, "The archive exceeds 150 MB.")
                    fp.write(chunk)
            with ZipFile(fp) as source:
                if sum(entry.file_size for entry in source.infolist()) > LIMIT:
                    raise HTTPException(413, "The extracted house exceeds 150 MB.")
                for entry in source.infolist():
                    if entry.is_dir() or stat.S_ISLNK(entry.external_attr >> 16):
                        continue
                    parts = PurePosixPath(entry.filename).parts[1:]
                    if not parts or ".." in parts or "\\" in entry.filename:
                        continue
                    dest = root.joinpath(*parts)
                    if not dest.resolve().is_relative_to(root):
                        continue
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    dest.write_bytes(source.read(entry))
        except (httpx.HTTPError, BadZipFile, OSError) as exc:
            raise HTTPException(422, "Cannot read that public repository. Check the address.") from exc
        yield root


def inspect_house(path):
    files = get_scan_files(path)
    rooms = {}
    for file in files:
        rooms.setdefault(file.relative_to(path).parent.as_posix(), [])
    for finding in default_scanner.scan_repository(path, max_findings=None):
        folder = str(PurePosixPath(finding.file).parent)
        rooms.setdefault(folder, []).append(finding.model_dump(include={
            "file", "line", "type", "explanation", "suggestion", "role"
        }))
    return {"files": len(files), "rooms": rooms}
