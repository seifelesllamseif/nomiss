---
status: in-progress
guidance: 1
---

## Decision

The first release, v0.1.1, went out through the release workflow within two days of the first commit.

## Tasks

- A merge to main deploys to the real host through CI, with no laptop involved: a merge to main does not deploy: release.yml runs on `push: tags: ["v*"]`, so each release starts from a tag pushed by hand. After the tag, building, publishing and verifying run in CI (run 50957194607: build, release, npm, homebrew, bottle, bottle-formula and verify all success).
- Every account it uses belongs to the organization, and a second person can reach it: every account is the maintainer's own and nobody else can reach it: the repository and homebrew-tap belong to the user seifelesllamseif, the only collaborator (admin); `npm view nomiss maintainers` lists one maintainer.
- Every surprise found is recorded in the step it affects: cannot check: no step in map/ has a From experience entry, and nothing records what the first releases ran into (268e312 to 1911688, which include moving npm to trusted publishing and updating action versions).

## Evidence

- 268e312
- .github/workflows/release.yml
- Holds: The app answers on the real domain over HTTPS and reaches its database. Checked: a CLI with no domain of its own and no database; its real hosts are GitHub releases, npm and the Homebrew tap over HTTPS, and release run 50957194607 (v0.2.22) verify jobs installed it from install.sh/install.ps1, npx and brew and ran `--version` successfully on Linux, macOS and Windows.
