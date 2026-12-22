---
status: in-progress
guidance: 1
---

## Decision

Bugs go to GitHub issues through a bug form; security problems go to a private advisory.

## Tasks

- Every bug source named above feeds the tracker: user reports go to GitHub issues (.github/ISSUE_TEMPLATE/bug.yml) and security reports to private advisories (config.yml, SECURITY.md), but nothing feeds bugs found in testing (CI or release verify failures) into the tracker, and error tracking is n/a by design. Record that testing bugs are fixed directly, or route them to issues.
- No bug is open without a severity and an outcome: bug.yml has no severity field and there is no severity scale or label set in the repository; the open issues could not be checked from the local repository.
- No blocker is open at release: no record of a pre-release triage; open issues could not be checked from the local repository.

## Evidence

- .github/ISSUE_TEMPLATE/bug.yml
- SECURITY.md
