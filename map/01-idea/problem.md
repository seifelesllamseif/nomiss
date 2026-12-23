---
status: in-progress
guidance: 1
---

## Decision

Software projects ship with whole areas nobody decided (a restore never tested, an alert nobody gets, a rollback nobody planned), because nothing records what each step of the lifecycle decided.

## Rationale

The gap is what no change brings up, so a person and an agent both miss it: each only sees the task at hand.

Turned down:

- Planning and building one change at a time: spec tools do that well already and stop at merge (docs/prior-art.md).
- The days around launch only: launch checklists cover them, and the losses that hurt come before and after too.
- Following a formal standard: complete, but too heavy for a small project to track.

What would reopen this: a tool that keeps such a record for the whole life of a project, or people saying that they knew what was open and lacked something else.

## Tasks

- The problem fits in one sentence and names a specific group of people: the Decision's sentence names "software projects", not a group of people; README.md:16 says "anyone building with Claude Code, Codex or any agent", which is not specific, and map/01-idea/target-audience.md is still in-progress.
- The success sign is something the system could detect or count: no success sign is written in this step, README.md or docs/; nomiss sends no telemetry (SECURITY.md:29), so a sign it could count (e.g. steps moved from missed to decided) has to be chosen and written.
- Someone outside the project can read it and say who it is not for: nothing written says who it is not for; map/01-idea/target-audience.md has this as an open question for the owner.
- Confirm with the user: the specific group the problem is for, and who it is not for.

## Evidence

- README.md
- Holds: It describes today's situation without naming the product or a feature. Checked: the Decision sentence in this file (areas nobody decided, a restore never tested, an alert nobody gets) names neither nomiss nor a feature.
