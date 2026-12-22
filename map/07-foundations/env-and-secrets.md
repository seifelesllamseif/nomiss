---
status: in-progress
guidance: 1
---

## Decision

No `.env` files. The product reads only `NOMISS_PORT`, `NOMISS_VERSION` and `NOMISS_INSTALL_DIR`. CI holds one secret, `HOMEBREW_TAP_KEY`; npm publishes through the workflow's OIDC identity with no stored token.

## Tasks

- Every env read in the code is in its app's env example, and every variable there is read somewhere: there is no env example or full list. The code reads NOMISS_PORT (src/cli/args.rs:32), NO_COLOR (src/cli/mod.rs:46), HOME or USERPROFILE (src/helpers/path.rs:21), and the installers NOMISS_INSTALL_DIR and NOMISS_VERSION (packaging/install.sh:5, 25; install.ps1:6). The Decision leaves out NO_COLOR and HOME, and NOMISS_VERSION is documented nowhere in docs/ or README.md.
- Starting an app with a required variable removed fails at startup, naming the variable: with HOME and USERPROFILE unset, `nomiss path` printed `.nomiss`, a folder relative to the working directory, and exited 0: src/helpers/path.rs:20-22 falls back to an empty path instead of stopping and naming the variable. The other variables are optional with defaults.

## Evidence

- .github/workflows/release.yml
- .gitignore
- Holds: The code has no fallback from one secret to another, and no production URL as a default. Checked: `env::var` in src/ reads only NOMISS_PORT, NO_COLOR, PATH, HOME and USERPROFILE, none a secret; release.yml reads `secrets.HOMEBREW_TAP_KEY` with no fallback; the URLs hard-coded in src/install/channel.rs, src/install/release.rs, src/server/update.rs and packaging/install.sh are the public release endpoints, which have no non-production counterpart.
