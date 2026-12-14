"""Release notes are public: English, and no internal names.

Fails on a change note (``changes/*.md``) or a CHANGELOG line that names an internal document
(OPDRACHT-…, SPEC-…, ONTWERP-…, INVENTARIS-…, IDEE-…, OVERDRACHT-…, PLAN-…), a planning step code
(C1–C9, C6a, Z9, H10 …), a chat (UI-chat, builder-chat …) or a mock date, or that has Dutch words.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

INTERNAL = re.compile(
    r"\b(OPDRACHT|SPEC|ONTWERP|INVENTARIS|IDEE|OVERDRACHT|PLAN)-[\w-]+"
    r"|\b[CZHEDB]\d{1,2}[a-d]?\b"
    r"|\b[\w-]*-chat\b"
    r"|mock approved",
    re.IGNORECASE,
)
DUTCH = re.compile(r"\b(het|een|niet|wordt|voor|naar|geen|ook|laadpaal|apparaat|verwarmen|schaduw|klaar)\b", re.IGNORECASE)


def problems(path: Path) -> list[str]:
    found: list[str] = []
    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if line.startswith("```"):
            continue
        for pattern, what in ((INTERNAL, "an internal name"), (DUTCH, "a Dutch word")):
            match = pattern.search(line)
            if match:
                found.append(f"{path}:{number}: {what} ({match.group(0)!r}); release notes are public, in English")
    return found


def main(paths: list[str]) -> int:
    found = [p for path in paths for p in problems(Path(path))]
    for line in found:
        print(f"::error::{line}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
