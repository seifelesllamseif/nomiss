---
status: in-progress
guidance: 1
---

## Decision

Requests and bugs come in as GitHub issues from forms for a bug, a feature and a step proposal.

## Tasks

- Every story about to be built names a real persona and has acceptance criteria: features are built with no story: 0 issues (`gh api .../issues?state=all`), the feature form (.github/ISSUE_TEMPLATE/feature.yml) asks for no persona or criteria, and map/03-product-definition/personas.md is in-progress.
- Every merged feature pull request links to a story or issue: 0 pull requests (`gh api .../pulls?state=all`): features land as direct commits on main linking no issue.

## Evidence

- .github/ISSUE_TEMPLATE/bug.yml
- .github/ISSUE_TEMPLATE/feature.yml
- .github/ISSUE_TEMPLATE/step.yml
- Holds: No in-progress story is too large to review as a whole. Checked: vacuous: `gh api repos/seifelesllamseif/nomiss/issues?state=all` returns 0, so no story is in progress.
