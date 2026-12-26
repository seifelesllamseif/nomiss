---
status: done
guidance: 1
---

## Decision

CI publishes to npm with provenance from the tag, skipping versions already there; the package lists only `bin/`; the README's relative links are rewritten and the release stops if one is left; the `verify` job installs the published package fresh on a machine for each of the five builds.

## Rationale

What people install must be what the tagged code builds, with no key around that could publish anything else.

Turned down:

- A token kept in the repository (`NPM_TOKEN`, in a7357c7): whoever gets it can publish. Trusted publishing took its place in 1911688.
- Publishing by hand, as the first versions were: nothing then ties a package to a commit.
- A script that downloads the program while npm installs: many turn such scripts off, and it would fail behind a proxy. npm picks the package for the system by itself (weighed later).
- All five programs in one package: everyone would download five to use one (weighed later).

What would reopen this: npm changing how it picks a package for a system, or how it trusts a workflow.

## Evidence

- Holds: A fresh install of the published version ran on each supported platform. Checked: in release run 51199540183 (v0.3.0) the `verify` jobs on Windows, Linux Intel, Linux ARM, macOS ARM and macOS Intel each installed 0.3.0 by the install script and by npx, and by brew from the bottle on both Macs; all passed.
- packaging/npm/publish.sh
- .github/workflows/release.yml
- Holds: The last release was published by CI, with provenance where supported. Checked: `npm view nomiss@0.2.22 dist` and `npm view nomiss-<os>-<cpu>@0.2.22 dist.attestations` for all five platform packages each show an SLSA v1 provenance attestation; its resolvedDependencies is refs/tags/v0.2.22 at acf8ebe; release run 50957194607 (push of v0.2.22, head acf8ebe) succeeded including the `npm` job.
- Holds: The package's contents have been compared with the intended file list. Checked: downloaded https://registry.npmjs.org/nomiss/-/nomiss-0.2.22.tgz and `tar -tzf` lists LICENSE, bin/nomiss.js, package.json, README.md: the `files: ["bin/"]` in packaging/npm/publish.sh lines 64-77 plus the files npm always adds and the LICENSE/README the script copies (lines 53-59); each platform package has fileCount 2 (binary and package.json).

## Notes

- The README names 200 steps instead of 195; its links did not change.
- Still holds: the README's new link is a relative one like the others, rewritten when the package is made.
- Still holds: only the program's size in the README changed.
- Still holds: the README has a section on working with someone; the package is the same.
- Still holds: only the program's size in the README changed.
- Still holds for 0.3.1: the new version number, the README opening with `npx nomiss forgot` and the measured answer, and a page test that waits better.
- The size limit went from 2.3 to 2.35 MB: Auto, alerts and the choice of a model took the Windows program to 2.32.
- Still holds: the README's new link to docs/architecture.md is a relative one like the others, rewritten when the package is made; the npm job is the same.
- Still holds: the README says that guests write their own name; its links did not change.
- Still holds: only the address of the README's CI badge changed.
- Still holds: the README names noguess, whose pictures and link are full addresses, so nothing of them is rewritten.
- Still holds: the README says one thing more of what `forgot` lists; what is published and how is the same.

## For the blueprint

- Publish a first version as soon as the name is chosen, before it stands in a README, a picture or a film: a registry can refuse a name that looks free, for being close to another one.

## From experience

- I took an empty page on npm for a free name. `npx noguess` stood in the README of noguess, in its docs and in the last seconds of its film when npm refused the first publish: a package `no_guess`, with one version from 2023, was too close. It is `noguess-cli` there now, and all of that was written and drawn again.
