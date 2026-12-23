---
status: done
guidance: 2
---

## Decision

Only the code host's runners and release storage, the npm registry and the tap repository, all in the maintainer's own accounts: nomiss has no team. All of it is free for public repositories and packages whatever the account's plan, chosen for that. Region does not apply: nothing personal is stored, and the hosts serve their copies from everywhere.

## Rationale

Nothing to run means nothing to pay for, patch or be woken by, and these are the places people install from already.

Turned down, all weighed later:

- A server or download host of our own: a bill and a thing to keep up, to serve files GitHub serves free.
- An organization's accounts instead of the maintainer's: it adds nothing for one person, but moving later changes the address built into the program.
- crates.io: Cargo users install from the repository, and one more registry is one more place a release can stop halfway.
- A second host with copies: GitHub down only delays installs and updates (06-architecture/infrastructure).

What would reopen this: a second maintainer, a free plan that ends, or a feature that needs a server.

## Evidence

- .github/workflows/release.yml
- Holds: Production shares no project, database or storage bucket with any other environment. Checked: map/07-foundations/environments.md (status n/a) says the only environment is the user's machine, there is no staging; `gh api repos/seifelesllamseif/nomiss/environments` returns none and `gh release list` shows no prereleases. The one non-release npm version, nomiss@0.0.0-stage, is a deprecated publishing placeholder, not an environment.
- Holds: The database connection limit and the peak connection count are both known. Checked: vacuous: nomiss has no database (map/06-architecture/infrastructure.md: no servers of its own; production is GitHub releases, npm and the tap).
- Holds: Every production resource sits in a team-owned account, on a plan chosen on purpose, in a recorded region. Checked: a solo project, so the accounts are its owner's: the repository and the tap under GitHub's seifelesllamseif, npm's owner is seifelesllam (`npm owner ls nomiss`). release.yml uses only GitHub's standard runners, which are free for a public repository, as releases and public npm packages are; the Decision says why no region is recorded. A second person who can reach the accounts is a task in 10-deployment/accounts-and-access.

## Notes

- Still holds after 0.3.0: a release compiles Rust's own library too (packaging/build.sh), seconds more on the same free runners.
- Still holds: jobs of release.yml can be run again after a stop halfway; where they run and publish is the same.
