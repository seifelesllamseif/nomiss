---
status: in-progress
guidance: 1
---

## Decision

Nothing each month: GitHub, the GitHub Actions release runners, npm, the Homebrew tap and Cloudflare Pages are all on free tiers. A domain, once bought, is the first cost.

## Tasks

- Every known cost is listed as one-off or recurring, with who pays it: the domain is not marked one-off or recurring, nobody is named as paying, and the model calls tests/agent/run.sh makes "on your account" (tests/agent/run.sh:4) are not listed.
- The rule at the limit is written and agreed by whoever funds the work: no rule for when a free tier runs out or a cost appears.
- Actual spend has been compared with the budget at the last milestone: no comparison recorded, and map/04-planning/milestones.md is not done.
- Confirm with the user: the rule at the limit and who pays the domain.

## Evidence

- .github/workflows/release.yml
- packaging/npm/publish.sh
- Holds: The recurring cost with no users is written. Checked: the Decision says nothing each month; .github/workflows/release.yml uses only GitHub-hosted runners, GitHub releases, npm and the tap (packaging/npm/publish.sh), with no paid service.
