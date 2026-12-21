# Security

## Report a vulnerability

Please do not open a public issue. Report it privately on GitHub: the
**Security** tab of this repository, then **Report a vulnerability**
(<https://github.com/seifelesllamseif/nomiss/security/advisories/new>). Only the
maintainer sees it.

Say what is affected, how to reproduce it, and what someone could do with it.

## Supported versions

Fixes go into the latest release. `nomiss update` moves you to it, and
`nomiss self check` says which version you have.

## In scope

- the `nomiss` binary and its commands
- the install scripts (`packaging/install.sh`, `packaging/install.ps1`), the npm
  packages and the Homebrew formula
- the page `nomiss serve` serves (it listens on 127.0.0.1 only)
- the GitHub Action (`action.yml`)
- the skill in `skills/nomiss/`, where its instructions could lead an agent to do
  something unsafe

## What nomiss contacts

It sends no telemetry. It goes online only for these:

- `nomiss name`: domain registries (RDAP), the App Store, Google Play, and the
  social sites it checks a handle on.
- `nomiss update`, `nomiss self check` and the update check on the live page:
  GitHub, for the latest release tag and the changelog.
- The install scripts: GitHub, for the release files and their checksums.
