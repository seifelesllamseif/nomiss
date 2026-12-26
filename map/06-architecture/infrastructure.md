---
status: done
guidance: 1
by: claude
watch: [.github/workflows, packaging]
---

## Decision

nomiss runs no server or database of its own: everything it ships is kept by GitHub or npm, on free plans for public projects, and runs on the user's computer or in their CI. Neither host asks for a region.

| What | Host and account | Put there by |
|---|---|---|
| The code, with the plugin, the Nix flake, the Action and the install scripts | GitHub, `seifelesllamseif/nomiss` | next.yml, which moves `main`; a `v*` tag for the Action's versions |
| CI and the release | GitHub Actions, the same repository, standard runners only | ci.yml, next.yml, release.yml |
| The programs for five targets, their checksums and two Homebrew bottles | GitHub releases, the same repository | release.yml, jobs `release` and `bottle` |
| Six npm packages: `nomiss` and one for each target | `registry.npmjs.org`, owner `seifelesllam` | release.yml, job `npm` |
| The Homebrew formula | GitHub, `seifelesllamseif/homebrew-tap` | release.yml, jobs `homebrew` and `bottle-formula` |
| The Action's listing | GitHub Marketplace | GitHub, from the newest release; the versions to pick from by hand |

The landing page is in the nomiss-site repository, whose map says where it is hosted.

**Set only on a website**, so no file here brings it back. The command shows what it is now:

| Setting | Must be | Read it with |
|---|---|---|
| Rules for `main` | not deleted, not force pushed, nobody exempt | `gh api repos/seifelesllamseif/nomiss/rulesets/30028656` |
| Rules for `v*` tags | only an administrator makes, moves or deletes one | `gh api repos/seifelesllamseif/nomiss/rulesets/30295918` |
| What a workflow may do | read, unless its file asks for more | `gh api repos/seifelesllamseif/nomiss/actions/permissions/workflow` |
| The secret `HOMEBREW_TAP_KEY` | the private half of the tap's key | `gh secret list` (its name only) |
| The environment `release` | for `v*` tags | `gh api repos/seifelesllamseif/nomiss/environments` |
| The tap's deploy key `nomiss release` | may write | `gh api repos/seifelesllamseif/homebrew-tap/keys` |
| Secret scanning, push protection, Dependabot's security updates | on | `gh api repos/seifelesllamseif/nomiss --jq .security_and_analysis` |
| Private vulnerability reports, which SECURITY.md sends people to | on | `gh api repos/seifelesllamseif/nomiss/private-vulnerability-reporting` |
| npm trusted publishing, on each of the six packages | this repository and `release.yml` | each package's settings on npmjs.com, signed in |
| The Marketplace listing | published, with the terms accepted | <https://github.com/marketplace/actions/nomiss-check> |

**Limits**, and how far away they are: 20 jobs at once and 5 of them on Macs (a release uses 2 Macs at a time), 6 hours a job (under 4 minutes in the release of 0.3.1), 2 GiB a release file (1.3 MB), 10 GB advised for a repository (81 MB). Releases have no limit on downloads.

**Single points of failure**: GitHub, accepted, since a nomiss already installed works without it and only installs, updates and releases wait; and the one person who holds the accounts, not accepted, a task in 10-deployment/accounts-and-access.

## For now

- The settings that live only on a website are listed here with the command that reads each. Could be: files in the repository that a script applies; an infrastructure tool.
- Depending on GitHub for nearly everything is accepted. Could be: a copy of the repository and the releases on a second host.

## Rationale

Nothing to run means nothing to pay for, patch or wake up for. A handful of settings that rarely change do not earn a tool and a state file to guard; a list with commands is enough to notice a change and set them again.

## Evidence

- .github/workflows/release.yml
- .github/workflows/next.yml
- packaging/npm/publish.sh
- docs/architecture.md
- docs/install.md
- action.yml
- Holds: The table, the deploy workflows, the server config and the docs all name the same hosts. Checked: the table was compared with the jobs of release.yml and next.yml, packaging/, docs/install.md and docs/architecture.md, and with the hosts: release v0.3.1 has the five programs, checksums and two bottles, the six npm packages and the tap's formula say 0.3.1. `cargo test --test architecture` fails when the code or a workflow names a host docs/architecture.md lacks. There is no server config.
- Holds: No production setting that matters exists only in a dashboard, or each one that must is listed. Checked: each command in the second table was run on 2026-12-23 and showed what the table says, but for the environment, which is for the owner to make. npm's settings page needs a sign-in and was not opened: the signed record of each package's 0.3.1 (`https://registry.npmjs.org/-/npm/v1/attestations/<package>@0.3.1`) names this repository and release.yml.
- The limits are from GitHub's own pages, Actions limits, About releases and Repository limits, read on 2026-12-23.

## Notes

- Still holds: the launcher npm installs hands its process over to the program now (packaging/npm/nomiss/bin/nomiss.js); what is published, where and by what is the same.
- Still holds: that launcher looks first whether the file may be run; what is published, where and by what is the same.
- Still holds: a CI job ends after 20 minutes at the latest now; a push and a release wait for the same jobs as before.
- Still holds: the size limit, in CI and in CONTRIBUTING.md, is 2.37 MB now (03-product-definition/non-functional-requirements).
- Still holds: only the words of the `forgot` skill in packaging/plugin changed; what is published, where and by what is the same.
