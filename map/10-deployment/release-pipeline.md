---
status: done
guidance: 2
---

## Decision

Pushing a `v*` tag runs CI's checks on that commit, builds five targets with packaging/build.sh, publishes a release with checksums and the CHANGELOG section, then npm, the Homebrew formula and bottles, and installs the result on a machine for each of the five builds.

One thing is done by hand: ticking the release for the GitHub Marketplace, since GitHub offers no command for it. On the release's page: Edit, tick Publish this Action to the GitHub Marketplace, Update release. Little waits for it: the page names the newest release by itself and a workflow gets the Action from the tag; only the versions to pick from on that page are the ticked ones. The first three npm versions (0.0.0-stage, 0.1.0 and 0.1.1) were published by hand, before the workflow existed.

## Tasks

- [ ] Have GitHub itself require the checks on main: a push goes to `next` first (.github/workflows/next.yml), but nothing refuses one sent straight to main. A release is safe without it, since it runs the checks itself. The `v*` tags are protected: only an administrator makes, moves or deletes one (ruleset 30295918).

## Evidence

- Holds: A failing test on main blocks the production deploy. Checked: the first run for v0.3.0 (51198734171, at 19cd76f) failed in the `page` job on 2026-12-23; its build, release, npm and homebrew jobs never ran and npm stayed at 0.2.25. The fixed commit 7d5e237 went through run 51199540183.
- .github/workflows/release.yml
- packaging/build.sh
- Holds: The live version of each deployable can be matched to a commit. Checked: npm nomiss@0.2.22 provenance names refs/tags/v0.2.22 at acf8ebe; `git log -1 v0.2.22` is acf8ebe; the tap's Formula/nomiss.rb is version 0.2.22 with urls and bottle root_url on the v0.2.22 release; release run 50957194607 head_sha acf8ebe; the Action and the flake are the repo at a tag.
- Holds: Every deployable reaches production only through its pipeline, and any manual step has a recorded reason and exact command. Checked: release.yml publishes the binaries, npm, the formula and its bottles; `npm view nomiss time` shows every version since 0.2.0 minutes after its tag. The one manual step, the Marketplace tick, has its reason and its clicks in the Decision and in CONTRIBUTING.md, Release.

## Notes

- Still holds: the pipeline is the same; the program's size limit in CI's checks is 2.1 MB now.
- The size limit went from 2.1 to 2.3 MB: the skills an agent picks and judges by itself took the Windows program to 2.16, and inviting people comes next.
- Still holds: the program gained `forgot` and `prove`, the docs a section on each and on what nomiss catches.
- Still holds: CONTRIBUTING.md gained how a push reaches main (07-foundations/branching).
- Still holds after 0.3.1 (release run 51278449568): its first try stopped at a page test before anything was published, and running the failed job again published it. The test clicked in the moment the card takes no answer; ui/check.mjs waits for the button first now, and passed 48 of 48 runs on a busy computer, where it had failed 7.
- The size limit went from 2.3 to 2.35 MB: Auto, alerts and the choice of a model took the Windows program to 2.32.
- A release that stopped halfway is finished with Re-run failed jobs, never all jobs (CONTRIBUTING.md, Release; docs/architecture.md): `bottle` replaces the file it left, and the two jobs that write to the tap commit only what changed. Read, not run yet: only a release runs them.
- Still holds: `homebrew` and `bottle-formula` name the environment `release`, which changes nothing until it is set up (06-architecture/threat-model). Read, not run.
- Still holds after 0.3.2 (release run 51617384387): every job went through at the first try, the two that write to the tap and the five machines that install it included.
- Still holds: the size limit, in CI and in CONTRIBUTING.md, is 2.37 MB now (03-product-definition/non-functional-requirements).
