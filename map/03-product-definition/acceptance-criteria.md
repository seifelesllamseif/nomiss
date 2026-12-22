---
status: in-progress
guidance: 2
---

## Decision

A change is finished when `cargo test` and `cargo clippy --all-targets -- -D warnings` pass on all three OSes in CI; skill wording changes also pass `tests/agent/run.sh`.

## Tasks

- The core flows' criteria each map to an automated test: tests exist for init, check, hook and the page (tests/*.rs), but no criteria for the core flows are written anywhere to map them to.
- Every measured criterion has a launch bar and a level past which more work is not worth it, and each launch bar is met before launch: only the sizes have a measured bar (what agents read, tests/skill.rs, and the program, ci.yml); no level past which more work stops paying is written, and no other measured criterion (check speed, agent pass rate in tests/agent/run.sh) has a bar.
- Reviews check the definition of done, visibly in the pull request or review notes: `gh api repos/seifelesllamseif/nomiss/pulls?state=all` returns 0: every change lands as a direct commit to main, with no pull request or review note.

## Evidence

- .github/workflows/ci.yml
- CONTRIBUTING.md
- Holds: Every story in progress has checkable criteria, including at least one unhappy path. Checked: vacuous: `gh api repos/seifelesllamseif/nomiss/issues?state=all` returns 0, so there are no stories in progress.
