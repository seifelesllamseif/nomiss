---
status: done
guidance: 2
---

## Decision

Only the code host's runners and release storage, the npm registry and the tap repository, all in the maintainer's own accounts: nomiss has no team. All of it is free for public repositories and packages whatever the account's plan, chosen for that. Region does not apply: nothing personal is stored, and the hosts serve their copies from everywhere.

## Evidence

- .github/workflows/release.yml
- Holds: Production shares no project, database or storage bucket with any other environment. Checked: map/07-foundations/environments.md (status n/a) says the only environment is the user's machine, there is no staging; `gh api repos/seifelesllamseif/nomiss/environments` returns none and `gh release list` shows no prereleases. The one non-release npm version, nomiss@0.0.0-stage, is a deprecated publishing placeholder, not an environment.
- Holds: The database connection limit and the peak connection count are both known. Checked: vacuous: nomiss has no database (map/06-architecture/infrastructure.md: no servers of its own; production is GitHub releases, npm and the tap).
- Holds: Every production resource sits in a team-owned account, on a plan chosen on purpose, in a recorded region. Checked: a solo project, so the accounts are its owner's: the repository and the tap under GitHub's seifelesllamseif, npm's owner is seifelesllam (`npm owner ls nomiss`). release.yml uses only GitHub's standard runners, which are free for a public repository, as releases and public npm packages are; the Decision says why no region is recorded. A second person who can reach the accounts is a task in 10-deployment/accounts-and-access.

## Notes

- Still holds after 0.2.26: a release compiles Rust's own library too (packaging/build.sh), seconds more on the same free runners.
