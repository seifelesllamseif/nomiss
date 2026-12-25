---
status: in-progress
guidance: 2
---

## Decision

On every push to `next`, before `main` moves to it (next.yml), and on every PR: clippy and tests on Linux, macOS and Windows, the program people download (packaging/build.sh: it runs on this repository and stays under 2.37 MB), the page (its types, its build, which must give the committed file, and `npm run check` in Chrome), the PowerShell installer under PowerShell 7 and 5.1, and the GitHub Action on a fresh map that must fail. A release runs all of it again before it builds. A job that hangs ends after 20 minutes. CI can read the repository and write nothing, so a pull request from a stranger runs with no secret and no cache a release uses.

## Tasks

- [ ] Pin the workflows' steps to exact commits: they name tags (`actions/checkout@v7` and three more, all GitHub's own), and a tag can move; release.yml runs them beside the right to publish. Dependabot can keep commit pins current.
- A pull request with a deliberate lint error, type error and failing test shows three failed checks and cannot be merged: a PR can merge with failing checks: main has no branch protection (`gh api .../branches/main/protection`: 404) and its only ruleset (30028656) has deletion and non_fast_forward rules, no required status checks. Lint and tests are two steps of one `test` job per OS, not separate checks; a type error in the page fails the `page` job.

## Evidence

- .github/workflows/next.yml
- .github/workflows/ci.yml
- packaging/build.sh
- ui/check.mjs
- Holds: No CI script ends in a command that forces success. Checked: ci.yml, release.yml and action.yml have no `|| true` or `exit 0`; ci.yml's `continue-on-error` on the action step is followed by `test "${{ steps.check.outcome }}" = failure`, action.yml's `set +e` step ends `exit $code`, the `page` job's steps are plain commands and ui/check.mjs exits 1 on any failure, the PowerShell steps end `exit $LASTEXITCODE`, and release.yml's npx retry loop ends `exit 1`.

## For the blueprint

- Give every job a time limit: one that hangs says nothing, and holds the next change back for hours.
