---
status: in-progress
guidance: 1
---

## Decision

The code host's release API (latest version, changelog), domain registries over RDAP, the App Store, Google Play and social sites (`name`), npm, and Homebrew. A failure only breaks the command that needs it: `name` and `update` report it, and everything else works offline.

## Tasks

- Every SDK and API key in the code appears in the list: no SDK or key is used, but the list misses one outside API the code calls: ui/src/avatar.ts:16-25 fetches `https://avatars.githubusercontent.com/u/e?email=<commit author email>` for every author in the map's history when the project is on GitHub. It is also missing from SECURITY.md "What nomiss contacts". The other calls (src/cli/name.rs RDAP, App Store, Google Play, social sites; src/install/release.rs and src/server/update.rs to GitHub) are listed.

## Evidence

- src/cli/name.rs
- src/install/release.rs
- SECURITY.md
- Holds: With one integration made unreachable in a non-production environment, the app behaves as the list says. Checked: with every HTTP(S) proxy variable pointed at a dead port (127.0.0.1:9), the installed 0.2.22 `nomiss self check` printed "latest release unknown: could not reach GitHub to look up the latest release" and exited 0, `nomiss name zzqqnomisstest` printed "unknown, look it up" for all 8 places and exited 0, and `nomiss check` still printed its report: only the commands that need the network lost it.
