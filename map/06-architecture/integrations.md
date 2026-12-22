---
status: done
guidance: 1
---

## Decision

The code host's release tags and changelog, its author pictures on the map page (by username, for people who commit with its no-reply address), domain registries over RDAP, the App Store, Google Play and social sites (`name`), npm, and Homebrew. `check`, `scan` and `init` look for a newer release once a day, in the background, and never wait for the answer. A failure only breaks the command that needs it: `name` and `update` report it, a daily look that fails says nothing, and everything else works offline, the map page without the pictures.

## Evidence

- src/cli/name.rs
- ui/src/avatar.ts
- src/install/release.rs
- src/cli/update.rs
- SECURITY.md
- Holds: Every SDK and API key in the code appears in the list. Checked: no SDK or key is used; every outside address in the code is in the Decision and in SECURITY.md under What nomiss contacts: src/cli/name.rs (registries, stores, social sites), src/install/release.rs and src/server/update.rs (GitHub), ui/src/avatar.ts (GitHub pictures).
- Holds: With one integration made unreachable in a non-production environment, the app behaves as the list says. Checked: with every HTTP(S) proxy variable pointed at a dead port (127.0.0.1:9), the installed 0.2.22 `nomiss self check` printed "latest release unknown: could not reach GitHub to look up the latest release" and exited 0, `nomiss name zzqqnomisstest` printed "unknown, look it up" for all 8 places and exited 0, and `nomiss check` still printed its report: only the commands that need the network lost it. On 0.2.26, with the same dead proxy and the daily look due, `nomiss check` printed its report as before and the look left no answer.
