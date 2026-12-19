from main import ScanRequest, build_house
from pathlib import PurePosixPath
import pytest
from fastapi import HTTPException


def test_house():
    rooms = build_house(ScanRequest())["rooms"]
    assert {"auth", "db", "src", "utils", "tests"} <= rooms.keys()
    for folder, objects in rooms.items():
        for obj in objects:
            assert str(PurePosixPath(obj["file"]).parent) == folder
            assert "snippet" not in obj


def test_invalid_house():
    with pytest.raises(HTTPException):
        build_house(ScanRequest(repo_url="file:///tmp"))


def test_full_text_inventory(tmp_path):
    from engine.house import inspect_house
    for folder in ("first", "last"):
        (tmp_path / folder).mkdir()
    for i in range(401):
        (tmp_path / "first" / f"{i}.py").write_text("x = 1")
    (tmp_path / "last" / "late.py").write_text("def append(x=[]):\n    return x")
    (tmp_path / "last" / "data.bin").write_bytes(b"\x00")
    result = inspect_house(tmp_path)
    assert result["files"] == 402
    assert "first" in result["rooms"]
    assert any(x["file"] == "last/late.py" for x in result["rooms"]["last"])
