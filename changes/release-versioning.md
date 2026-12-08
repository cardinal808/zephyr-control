### Releases with a version
- After every merge the change notes become versions: the CHANGELOG and the version in `manifest.json` are updated and a release `v<version>` is created, with the notes of that merge. HACS shows the version instead of a commit.
- Optional beta channel (repository variable `BETA_CHANNEL`), and a workflow to make a pre-release stable.
