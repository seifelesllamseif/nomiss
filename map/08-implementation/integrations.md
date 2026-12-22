---
status: in-progress
guidance: 1
---

## Decision

`name` runs each lookup with a 10-second limit; `update` and the page check ask the code host for the latest release and say so when they cannot reach it.

## Tasks

- With each provider blocked or timing out, the app shows the chosen behavior and the failure appears in error tracking: blocked was checked and holds (with every proxy env set to a dead http://127.0.0.1:9, `nomiss name zzqxnomisstest` printed "unknown, look it up" for all eight places and exited 0, and `nomiss update` printed "could not reach GitHub to look up the latest release" and exited 1), but timing out was not exercised for any provider; `name` has curl `--max-time 10` (src/cli/name.rs:94) while the release lookup only sets git's low-speed limit (src/install/release.rs:7), with no connect timeout set, so a hanging connect is untested. The page's avatar lookup (ui/src/avatar.ts:17-18) was not checked either. Error tracking is n/a by design (map/11-production-operations/error-tracking.md), so that half is vacuous.
- Every integration that receives personal data is on the processor list: there is no processor list, and the page sends the email address of every map commit's author to GitHub (ui/src/avatar.ts:15-18, `https://avatars.githubusercontent.com/u/e?email=...`) whenever the project is on GitHub. map/06-architecture/personal-data.md says nomiss sends no personal data, which this contradicts; SECURITY.md's "What nomiss contacts" does not list this lookup either.

## Evidence

- src/cli/name.rs
- src/install/release.rs
- Holds: No non-production environment holds a live key for a provider that sends, charges or writes to real accounts. Checked: .github/workflows/ci.yml uses no secrets (the only env is NOMISS_INSTALL_DIR, lines 28 and 33); the only secret, HOMEBREW_TAP_KEY, is used in release.yml's homebrew and bottle-formula jobs, which run only on a pushed `v*` tag (production release); npm publishes with OIDC (`id-token: write`); `ls -a` shows no .env file in the repository and tests/*.rs name no key.
