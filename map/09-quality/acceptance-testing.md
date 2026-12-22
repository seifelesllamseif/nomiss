---
status: in-progress
guidance: 1
---

## Decision

The owner accepts a release when CI is green on the commit and the release's verify job passes.

## Tasks

- The acceptor has used the release build themselves against the agreed criteria: nothing in the repository records the owner using a release build; the Decision accepts on CI and the verify job, which only runs `--version` (.github/workflows/release.yml:157-167), and no agreed acceptance criteria for a release are named.
- A written acceptance names the build and the accepted known issues: no written acceptance exists for any release (CHANGELOG.md sections list changes, not an acceptance or known issues).
- Every blocking finding is fixed and re-accepted: no record of findings or re-acceptance exists to check.

## Evidence

- .github/workflows/ci.yml
- .github/workflows/release.yml
