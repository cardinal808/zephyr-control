"""Remove the internal reference lines from the notes of every published release (run by hand).

A line goes when it starts with an internal document name (OPDRACHT-…, SPEC-…, ONTWERP-…,
INVENTARIS-…, IDEE-…, OVERDRACHT-…, PLAN-…), as the CHANGELOG had them. Uses ``gh`` with
GH_TOKEN and GH_REPO; DRY_RUN=true only lists.
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import tempfile

REFERENCE = re.compile(r"^(OPDRACHT|SPEC|ONTWERP|INVENTARIS|IDEE|OVERDRACHT|PLAN)-")
DROPPED = {"- Starting the appliances follows in the next release (C3)."}


def gh(*args: str) -> str:
    return subprocess.run(["gh", *args], check=True, capture_output=True, text=True).stdout


def main() -> None:
    dry = os.environ.get("DRY_RUN", "true").lower() == "true"
    repo = os.environ["GH_REPO"]
    releases = json.loads(gh("api", "--paginate", f"repos/{repo}/releases?per_page=100", "--jq", "[.[] | {id, tag_name, body}]"))
    for release in releases:
        body = release.get("body") or ""
        lines = body.split("\n")
        kept = [line for line in lines if not REFERENCE.match(line) and line.strip() not in DROPPED]
        if kept == lines:
            continue
        print(f"{release['tag_name']}: {len(lines) - len(kept)} line(s) removed")
        if dry:
            continue
        with tempfile.NamedTemporaryFile("w", suffix=".md", delete=False) as handle:
            handle.write("\n".join(kept))
        gh("api", "-X", "PATCH", f"repos/{repo}/releases/{release['id']}", "-F", f"body=@{handle.name}", "--jq", ".tag_name")


if __name__ == "__main__":
    main()
