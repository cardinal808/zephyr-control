# Change notes

A pull request does **not** change `custom_components/zephyr_control/manifest.json` (the version) or `CHANGELOG.md`. It adds one file here instead, named after its branch:

```
changes/<branch>.md
```

```markdown
### Short title of the change
- What changed, as it would stand in the CHANGELOG.
```

The notes become the public release notes: **English only**, for users. No internal document names (OPDRACHT, SPEC, ONTWERP …), no step codes (C6a, Z9 …), no chat names, no dates of approved mocks, no names of people. `tools/check_change_notes.py` checks this in the pull request.

The first line is `### ` plus the title, **without** a version number. After the merge to `main`, the release workflow (`.github/workflows/release.yaml`, `tools/apply_changes.py`) gives every note the next patch version (oldest first), puts it at the top of the CHANGELOG, sets `manifest.json`, removes the note and creates the release `v<version>` with the notes of that merge. So two open pull requests never conflict on the version or the CHANGELOG, and nobody has to claim a number.

The pull-request check fails when a pull request changes the version in `manifest.json` or adds to `CHANGELOG.md` (removing lines, to clean up, is allowed).

**Beta channel:** with the repository variable `BETA_CHANNEL=true` every release is a pre-release (HACS shows it only to users with beta versions on); *Actions → Promote release* makes a version stable. Without the variable every merge is a normal release.

**A bigger step** (a new minor version): set the version in `manifest.json` on `main` by hand to e.g. `0.2.0` (not in a pull request); the next note then becomes 0.2.1.
