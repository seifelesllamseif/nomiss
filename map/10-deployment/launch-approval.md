---
status: in-progress
guidance: 2
---

## Decision

The maintainer decides; pushing a tag is the go.

## Tasks

- The approver is named and the go criteria were agreed before the launch: the step names the maintainer and says the tag push is the go, but no go criteria are recorded anywhere.
- Error tracking, alerting, uptime checks, logs, a tested restore and event tracking are in place, or the approver saw each gap and accepted it: error-tracking, alerting and event-tracking are n/a in the map, but nothing records the approver accepting the uptime, logs and restore gaps for the launch.
- The decision, its conditions and the people watching after launch are recorded: no launch decision with conditions, and nobody named as watching after launch.

## Evidence

- .github/workflows/release.yml
