"""The release tool: change notes become versions, CHANGELOG and manifest follow."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))

from apply_changes import apply, release_notes


def _repo(tmp_path: Path, notes: dict[str, str], changelog: str | None = None) -> Path:
    manifest = tmp_path / "custom_components" / "zephyr_control" / "manifest.json"
    manifest.parent.mkdir(parents=True)
    manifest.write_text(json.dumps({"domain": "zephyr_control", "version": "0.1.0"}, indent=2) + "\n")
    (tmp_path / "changes").mkdir()
    (tmp_path / "changes" / "README.md").write_text("# Change notes\n")
    for name, text in notes.items():
        (tmp_path / "changes" / name).write_text(text)
    if changelog is not None:
        (tmp_path / "CHANGELOG.md").write_text(changelog)
    return tmp_path


def test_notes_become_versions_and_a_changelog(tmp_path: Path) -> None:
    root = _repo(tmp_path, {"a.md": "### First\n- one\n", "b.md": "### Second\n"})
    assert apply(root) == ["0.1.1", "0.1.2"]
    assert json.loads((root / "custom_components/zephyr_control/manifest.json").read_text())["version"] == "0.1.2"
    changelog = (root / "CHANGELOG.md").read_text()
    assert changelog.startswith("# Changelog\n\n## Unreleased\n\n### 0.1.2 — Second\n\n### 0.1.1 — First\n- one\n")
    assert sorted(p.name for p in (root / "changes").iterdir()) == ["README.md"]
    notes = release_notes(changelog, ["0.1.1", "0.1.2"])
    assert notes.index("0.1.2 — Second") < notes.index("0.1.1 — First") and "- one" in notes


def test_nothing_to_do(tmp_path: Path) -> None:
    assert apply(_repo(tmp_path, {})) == []
    assert not (tmp_path / "CHANGELOG.md").exists()


def test_existing_changelog_keeps_older_versions(tmp_path: Path) -> None:
    root = _repo(tmp_path, {"c.md": "### Third\n- three\n"}, "# Changelog\n\n## Unreleased\n\n### 0.1.0 — Old\n- old\n")
    assert apply(root) == ["0.1.1"]
    changelog = (root / "CHANGELOG.md").read_text()
    assert changelog.index("0.1.1 — Third") < changelog.index("0.1.0 — Old")
    assert release_notes(changelog, ["0.1.1"]) == "### 0.1.1 — Third\n- three\n"


@pytest.mark.parametrize("text", ["Third\n", "### 0.2.0 Third\n", ""])
def test_a_bad_note_stops_everything(tmp_path: Path, text: str) -> None:
    root = _repo(tmp_path, {"a.md": "### Good\n", "b.md": text})
    with pytest.raises(ValueError):
        apply(root)
    assert (root / "changes" / "a.md").exists()
    assert json.loads((root / "custom_components/zephyr_control/manifest.json").read_text())["version"] == "0.1.0"
