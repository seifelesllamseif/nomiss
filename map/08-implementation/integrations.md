---
status: in-progress
guidance: 1
---

## Decision

`name` runs each lookup with a 10-second limit; `update` and the page check ask the code host for the latest release and say so when they cannot reach it. `check`, `scan` and `init` ask it once a day without waiting: a process of its own keeps the answer for the next run (`notice` in src/cli/update.rs); when none came, the next day's look asks again. In a sandbox without the network or the home folder (Codex's), they only pass on what a run outside it found.

## Tasks

- With each provider blocked or timing out, the app shows the chosen behavior and the failure appears in error tracking: blocked was checked and holds (with every proxy env set to a dead http://127.0.0.1:9, `nomiss name zzqxnomisstest` printed "unknown, look it up" for all eight places and exited 0, and `nomiss update` printed "could not reach GitHub to look up the latest release" and exited 1), but timing out was not exercised for any provider; `name` has curl `--max-time 10` (src/cli/name.rs:94) while the release lookup only sets git's low-speed limit (src/install/release.rs:7), with no connect timeout set, so a hanging connect is untested. The page's avatar lookup (ui/src/avatar.tsx:17-18) was not checked either. Error tracking is n/a by design (map/11-production-operations/error-tracking.md), so that half is vacuous.

## Evidence

- Holds: Every integration that receives personal data is on the processor list. Checked: SECURITY.md, What nomiss contacts, is that list: GitHub gets the username of a commit's author for their picture, and of a guest who signs with one, Gravatar the fingerprint of an email a guest signs with (ui/src/avatar.tsx, src/server/join.html, never the email itself), and the sites `nomiss name` asks get the name typed. The daily look for a release sends neither (src/install/release.rs).
- src/cli/name.rs
- src/install/release.rs
- Holds: No non-production environment holds a live key for a provider that sends, charges or writes to real accounts. Checked: .github/workflows/ci.yml uses no secrets (the only env is NOMISS_INSTALL_DIR, lines 28 and 33); the only secret, HOMEBREW_TAP_KEY, is used in release.yml's homebrew and bottle-formula jobs, which run only on a pushed `v*` tag (production release); npm publishes with OIDC (`id-token: write`); `ls -a` shows no .env file in the repository and tests/*.rs name no key.
