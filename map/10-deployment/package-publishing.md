---
status: in-progress
guidance: 1
---

## Decision

CI publishes to npm with provenance from the tag, skipping versions already there; the package lists only `bin/`; the README's relative links are rewritten and the release stops if one is left; the `verify` job installs the published package fresh on a machine for each of the five builds.

## Tasks

- [ ] See the fresh install pass on all five builds with the next release: the `verify` job in release.yml now also runs on Linux ARM and on an Intel Mac, which no release has gone through yet.

## Evidence

- packaging/npm/publish.sh
- .github/workflows/release.yml
- Holds: The last release was published by CI, with provenance where supported. Checked: `npm view nomiss@0.2.22 dist` and `npm view nomiss-<os>-<cpu>@0.2.22 dist.attestations` for all five platform packages each show an SLSA v1 provenance attestation; its resolvedDependencies is refs/tags/v0.2.22 at acf8ebe; release run 50957194607 (push of v0.2.22, head acf8ebe) succeeded including the `npm` job.
- Holds: The package's contents have been compared with the intended file list. Checked: downloaded https://registry.npmjs.org/nomiss/-/nomiss-0.2.22.tgz and `tar -tzf` lists LICENSE, bin/nomiss.js, package.json, README.md: the `files: ["bin/"]` in packaging/npm/publish.sh lines 64-77 plus the files npm always adds and the LICENSE/README the script copies (lines 53-59); each platform package has fileCount 2 (binary and package.json).
