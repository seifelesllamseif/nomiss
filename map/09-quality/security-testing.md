---
status: in-progress
guidance: 3
---

## Decision

Before 0.2.26 two reviewers who had not written the code read it, apart from each other. A finding counted once a test failed without its fix, and what stays open is in SECURITY.md under Known limits. GitHub, not our CI, watches dependencies (alerts and update pull requests) and secrets (scanning and push protection). No outside penetration test: nomiss holds nobody's accounts, money or health data.

## Tasks

- CI runs a dependency audit and secret scan, and blocks on the agreed level: GitHub does both outside CI. A pushed secret is blocked; a vulnerable dependency raises an alert and blocks nothing. Decide whether that is enough, or add an audit to ci.yml.
- No endpoint or table lets one test user reach another's data, or an anonymous caller reach any: a website or another computer gets nothing (tests/server.rs), but another account on the same computer reaches the whole page while it runs. Confirm with the user that the limit in SECURITY.md is acceptable; a one-time code in the link would close it.

## Evidence

- .github/dependabot.yml
- SECURITY.md
- tests/server.rs
- Holds: Every finding is fixed and re-tested, or accepted in writing. Checked: fixed, each with a test that failed first: a website could read, change or frame the map (tests/server.rs); files were written and read through links out of the project (tests/init.rs, tests/actions.rs, tests/page.rs); git settings started programs or changed the result (tests/scan.rs, tests/check.rs); reports and pages in a shared temp folder were open to other accounts (tests/cli.rs); a folder name went into the commit hook unquoted (tests/init.rs); the update script came from main (tests/install.rs). Fixed without a test: the Action pinned to a commit ran the newest release (its step was run by hand for a tag, a branch and a commit), and every release job could write (release.yml). Accepted in SECURITY.md: no login on the live page, checksums that sit beside the files they check, clean filters in a copied .git.
- Holds: The review has run since the last large feature, and each of its findings was confirmed or dismissed by a second check. Checked: it ran after `nomiss scan` (915da33). Confirmed by the tests above. Dismissed after a look at the code: cross-site writes and paths in the page's API (src/server/http.rs, src/server/actions.rs), scripts in map text (escaped before it is shown), version strings from the network.
