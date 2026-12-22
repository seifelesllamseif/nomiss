---
status: in-progress
guidance: 2
---

## Decision

Only the code host's runners and release storage, the npm registry and the tap repository; all owned by the maintainer's accounts.

## Tasks

- Every production resource sits in a team-owned account, on a plan chosen on purpose, in a recorded region: the accounts are the maintainer's own (GitHub user seifelesllamseif, npm owner seifelesllam per `npm owner ls nomiss`, tap seifelesllamseif/homebrew-tap), but the step records no plan for any of them and does not say that the region does not apply.

## Evidence

- .github/workflows/release.yml
- Holds: Production shares no project, database or storage bucket with any other environment. Checked: map/07-foundations/environments.md (status n/a) says the only environment is the user's machine, there is no staging; `gh api repos/seifelesllamseif/nomiss/environments` returns none and `gh release list` shows no prereleases. The one non-release npm version, nomiss@0.0.0-stage, is a deprecated publishing placeholder, not an environment.
- Holds: The database connection limit and the peak connection count are both known. Checked: vacuous: nomiss has no database (map/06-architecture/infrastructure.md: no servers of its own; production is GitHub releases, npm and the tap).
