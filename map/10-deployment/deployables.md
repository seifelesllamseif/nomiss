---
status: done
guidance: 1
---

## Decision

One `v*` tag ships everything below through `.github/workflows/release.yml`, but for one tick by hand.

| What | Where it runs | How it ships | Which version is live |
|---|---|---|---|
| The binary, five targets, and the install scripts | the user's computer, from GitHub's releases | the tag | `gh release view --repo seifelesllamseif/nomiss` |
| npm: a launcher and one package per target | the user's computer, from npm | the tag | `npm view nomiss version` |
| The Homebrew formula, with bottles for two Macs | the user's computer, from the tap | the tag | `Formula/nomiss.rb` in the tap |
| The GitHub Action | the user's workflow, at the tag it names | the tag | the newest `v*` tag |
| Its Marketplace listing | GitHub's page | the newest release shows by itself; the versions to pick from are ticked by hand (10-deployment/release-pipeline) | <https://github.com/marketplace/actions/nomiss-check> |
| The plugin for Claude Code and Codex, one skill (packaging/plugin) | the user's agent, from this repository | every push to `main` | the commit |
| The Nix flake | the user's computer | every push to `main` | the commit |

The skill, blueprint, catalog and page travel inside the binary. How each is pulled back is in CONTRIBUTING.md, A bad release (10-deployment/rollback). The landing page is a separate repository.

## Evidence

- .github/workflows/release.yml
- packaging/npm/publish.sh
- packaging/homebrew/formula.sh
- action.yml
- flake.nix
- CONTRIBUTING.md
- Holds: For every deployable, someone other than the author can say where it runs, ship it and roll it back using only the list. Checked: the table names where each runs and what ships it; the section of CONTRIBUTING.md it points at has the commands for the release and its install scripts, npm and the tap, and says why the Action's tag stays; the flake follows `main`, so reverting there is its way back. Trying them is a task in 10-deployment/rollback.
- Holds: The live version of each can be compared with main, and the ones shipped by hand are marked as such. Checked: each command in the last column was run: the release, npm, the formula and the newest tag all say 0.2.25, as Cargo.toml on `main` does. The Marketplace page names v0.2.25 as the latest and offers only v0.2.16 to pick; its row says that part is by hand.

## Notes

- The program is less than a third of its size since 0.3.0 (Cargo.toml, build.rs, packaging/build.sh); what ships, and how, is the same.
- `nomiss review` and `nomiss skill` are two more commands of the same binary; what ships, and how, is the same.
- Still holds: the README gives the size and the tokens a section of their own, and the size limit in CONTRIBUTING.md is 2.1 MB now.
- Still holds: the size limit in CONTRIBUTING.md is 2.3 MB now.
- Still holds: CONTRIBUTING.md gained how a push reaches main (07-foundations/branching).
- Still holds for 0.3.1: the new version number, the README opening with `npx nomiss forgot` and the measured answer, and a page test that waits better.
- The size limit went from 2.3 to 2.35 MB: Auto, alerts and the choice of a model took the Windows program to 2.32.
- Still holds: what ships, and how, is the same; a release that stopped halfway can be finished by running its failed jobs again.
- Still holds for 0.3.4: the new version number, in Cargo.toml and in the workflow example of docs/usage.md, and how the page's font is made, in CONTRIBUTING.md.
- Still holds: the size limit, in CI and in CONTRIBUTING.md, is 2.3 MB now (03-product-definition/non-functional-requirements).
- Still holds: 0.3.5 ships by its tag as every version does; the workflow example in docs/usage.md names it.
