---
status: in-progress
guidance: 1
---

## Decision

On every push to main and every PR: clippy and tests on Linux, macOS and Windows, the PowerShell installer under PowerShell 7 and 5.1, and the GitHub Action on a fresh map that must fail. A release runs all of it again before it builds. CI can read the repository and write nothing.

## Tasks

- A pull request with a deliberate lint error, type error and failing test shows three failed checks and cannot be merged: a PR can merge with failing checks: main has no branch protection (`gh api .../branches/main/protection`: 404) and its only ruleset (30028656) has deletion and non_fast_forward rules, no required status checks. Lint and tests are two steps of one `test` job per OS, not separate checks, and the page's TypeScript is never type-checked or built in ci.yml. The latest run on main (50962368692, f6e7d91) failed `test (windows-latest)`.

## Evidence

- .github/workflows/ci.yml
- Holds: No CI script ends in a command that forces success. Checked: ci.yml, release.yml and action.yml have no `|| true` or `exit 0`; ci.yml's `continue-on-error` on the action step is followed by `test "${{ steps.check.outcome }}" = failure`, action.yml's `set +e` step ends `exit $code`, the PowerShell steps end `exit $LASTEXITCODE`, and release.yml's npx retry loop ends `exit 1`.
