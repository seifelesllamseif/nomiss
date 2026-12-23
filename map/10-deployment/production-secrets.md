---
status: done
guidance: 1
---

## Decision

One secret: `HOMEBREW_TAP_KEY`, an SSH key for the tap repository. npm publishes through the workflow's identity, the release through the job token. No code fallbacks for missing secrets.

## Evidence

- .github/workflows/release.yml
- Holds: Every production secret is on the list and set only where the list says. Checked: `gh secret list` shows only HOMEBREW_TAP_KEY; `gh variable list` and the repo's environments are empty; the tap's only deploy key is `nomiss release` (`gh api repos/seifelesllamseif/homebrew-tap/keys`); release.yml uses it only in the homebrew and bottle-formula jobs; npm 0.2.22 was published by trusted publishing (provenance, no NPM_TOKEN secret).
- Holds: The production bundle and mobile build contain no server-only key. Checked: no server and no mobile build; downloaded the five v0.2.22 release tarballs and the npm tarball: `gitleaks dir` found no leaks and `grep -a` for private key headers, npm and GitHub tokens matched nothing.
- Holds: The history scan is clean, or every secret it found has been rotated. Checked: `gitleaks git --log-opts=--all` over 206 commits reported 8 hits, all in dist/view.html at 95df509 and all 40-hex git commit SHAs inside public `https://github.com/<org>/<repo>/tree/<sha>` source URLs of a bundled icon set, not credentials; `trufflehog git file://. --only-verified` found 0 secrets.

## Notes

- Still holds after 0.3.0: the job token now writes only in the jobs that publish (release.yml); the one secret is used in the same two jobs.
- The `verify` job runs on two more machines and reads no secret; neither does the build, now packaging/build.sh.
- Still holds: jobs of release.yml can be run again after a stop halfway; the one secret is used in the same two jobs.
- Still holds: one secret, for the two jobs that write to the tap, which name the environment `release` now.
