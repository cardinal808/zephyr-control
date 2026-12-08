"""Turn the change notes in ``changes/`` into versions (run by the release workflow on main).

A pull request does not touch ``manifest.json`` or ``CHANGELOG.md``: it adds one file
``changes/<branch>.md`` whose first line is ``### <title>`` (no version number) and whose rest
is the text for the CHANGELOG. After the merge, this script gives every note the next patch
version (oldest note first), puts it at the top of the CHANGELOG under ``## Unreleased``, sets
the version in ``manifest.json`` and removes the note. Two pull requests can then never
conflict on the version or the CHANGELOG. (The same mechanism as ZEPHYR.)

Usage: ``python3 tools/apply_changes.py [repo root]``; prints the new versions, oldest first and
separated by spaces (the release notes hold all of them), or nothing.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

HEADING = re.compile(r"^### (?P<title>.+)$")
VERSION_IN_TITLE = re.compile(r"^\d+\.\d+\.\d+\b")
UNRELEASED = "## Unreleased\n\n"
NEW_CHANGELOG = "# Changelog\n\n" + UNRELEASED
MANIFEST = Path("custom_components") / "zephyr_control" / "manifest.json"


def notes(root: Path) -> list[Path]:
    """The change notes, oldest first (when git added them; else by name)."""
    files = [p for p in sorted((root / "changes").glob("*.md")) if p.name.lower() != "readme.md"]

    def added(p: Path) -> int:
        try:
            out = subprocess.run(
                ["git", "log", "--diff-filter=A", "--format=%ct", "--", str(p.relative_to(root))],
                cwd=root,
                capture_output=True,
                text=True,
                check=False,
            ).stdout.split()
            return int(out[-1]) if out else 0
        except (OSError, ValueError):
            return 0

    return sorted(files, key=lambda p: (added(p), p.name))


def parse(text: str) -> tuple[str, str]:
    """(title, body) of a note; ValueError when the first line is not ``### <title>``."""
    lines = text.strip("\n").splitlines()
    match = HEADING.match(lines[0]) if lines else None
    if match is None:
        raise ValueError("the first line must be '### <title>'")
    title = match.group("title").strip()
    if VERSION_IN_TITLE.match(title):
        raise ValueError("no version number in the title: the workflow adds it")
    return title, "\n".join(lines[1:]).strip("\n")


def bump(version: str) -> str:
    major, minor, patch = (int(x) for x in version.split("."))
    return f"{major}.{minor}.{patch + 1}"


def apply(root: Path) -> list[str]:
    """Apply all notes; the new versions, oldest first (empty: nothing to do)."""
    manifest_path = root / MANIFEST
    changelog_path = root / "CHANGELOG.md"
    files = notes(root)
    if not files:
        return []
    manifest_text = manifest_path.read_text(encoding="utf-8")
    version = json.loads(manifest_text)["version"]
    changelog = changelog_path.read_text(encoding="utf-8") if changelog_path.exists() else NEW_CHANGELOG
    if UNRELEASED not in changelog:
        raise ValueError("CHANGELOG.md has no '## Unreleased' section")
    # Check every note before changing anything: one bad note stops the whole run.
    parsed = [(path, *parse(path.read_text(encoding="utf-8"))) for path in files]
    versions: list[str] = []
    for path, title, body in parsed:
        version = bump(version)
        section = f"### {version} — {title}\n" + (f"{body}\n" if body else "") + "\n"
        changelog = changelog.replace(UNRELEASED, UNRELEASED + section, 1)
        path.unlink()
        versions.append(version)
    manifest_path.write_text(re.sub(r'"version": "[0-9.]+"', f'"version": "{version}"', manifest_text, count=1), encoding="utf-8")
    changelog_path.write_text(changelog, encoding="utf-8")
    return versions


def release_notes(changelog: str, versions: list[str]) -> str:
    """The CHANGELOG sections of these versions, newest first, for the release text."""
    parts = []
    for version in reversed(versions):
        match = re.search(rf"^(### {re.escape(version)}\b.*?)(?=^###? |\Z)", changelog, re.S | re.M)
        parts.append(match.group(1).strip() if match else f"### {version}")
    return "\n\n".join(parts) + "\n"


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--notes":
        # tools/apply_changes.py --notes <root> <version>...: the release text.
        root = Path(sys.argv[2])
        print(release_notes((root / "CHANGELOG.md").read_text(encoding="utf-8"), sys.argv[3:]), end="")
    else:
        print(" ".join(apply(Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve())))
