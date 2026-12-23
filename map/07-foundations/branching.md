---
status: in-progress
guidance: 2
---

## Decision

A push goes to `next`; `main` moves there by itself once every check is green, so it never holds what fails one. Nobody works on `next`. A `v*` tag releases, and only an admin can create, move or delete one (ruleset on GitHub). `main` can be neither deleted nor force pushed.

## Tasks

- [ ] Say whether `main` is protected and whether work goes through pull requests (CONTRIBUTING.md asks for PRs, history shows direct commits).

## Evidence

- .github/workflows/next.yml
- .github/workflows/ci.yml
