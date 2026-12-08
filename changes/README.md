# Change notes

A pull request does **not** change `custom_components/zephyr_control/manifest.json` (the version) or `CHANGELOG.md`. It adds one file here instead, named after its branch:

```
changes/<branch>.md
```

```markdown
### Short title of the change
OPDRACHT-… (what it comes from).
- What changed, as it would stand in the CHANGELOG.
```

The first line is `### ` plus the title, **without** a version number. After the merge to `main`, the release workflow (to be added; until then the maintainer moves the note by hand) gives the note the next version, puts it at the top of the CHANGELOG, sets `manifest.json`, removes the note and creates the release. So two open pull requests never conflict on the version or the CHANGELOG, and nobody has to claim a number.

The pull-request check fails when a pull request changes the version in `manifest.json` or edits `CHANGELOG.md`.
