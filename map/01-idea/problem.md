---
status: done
guidance: 1
by: claude
---

## Decision

People who build and run software with a coding agent ship it with whole areas nobody decided (a restore never tested, an alert nobody gets, a rollback nobody planned) and find out when that area is first needed, because they and the agent each see only the task at hand.

Whoever joins such a project later has the other half of it: they cannot see what it solves, why it is built the way it is, or whether what is installed is in use, and have to ask the people who were there.

It is not for software built without a coding agent.

Solved, for a project, when each release goes out with `nomiss check --release` reporting nothing missed and nothing unfinished.

## For now

- The problem is the one of people who build and run software with a coding agent. Could be: indie developers and small teams only; anyone who ships software, with an agent or not.
- It is not for software built without a coding agent; this stays in the map, out of the README and the docs. Could be: not for teams that already run a heavy process standard; not for a throwaway weekend project; no limit at all.
- The sign it is solved is a release that goes out with `nomiss check --release` passing. Could be: outside users who keep their map current, which nomiss cannot count without asking them; fewer planted holes missed in the measured test.

## Rationale

The gap is what no change brings up, so a person and an agent both miss it.

- **Who said the second half:** the owner, who joined projects that were already running and had to ask others what was there and what was on.
- **What is lost:** data that cannot be restored, one user reading another's data, a bad release with no way back, an outage nobody hears of.
- **How often:** not measured on real projects. Each time it can cost the data, the users or the money.
- **When it bites:** at the launch, the first restore, the bad release or the incident. The system has to have asked before then: as work starts and before a release.
- **Against what nomiss claims:** its flows (`forgot`, `check`, the map) find and record what nobody decided. "Nothing gets missed" (README.md) says more: `check` sees that proof is written, not that it is true, and a step the blueprint lacks is not asked about.
- **The sign's limit:** each project can read it, but nomiss sends no telemetry (SECURITY.md), so it cannot be counted across users.

Turned down:

- Planning and building one change at a time: spec tools do that well already and stop at merge (docs/prior-art.md).
- The days around launch only: launch checklists cover them, and the losses that hurt come before and after too.
- Following a formal standard: complete, but too heavy for a small project to track.

What would reopen this: a tool that keeps such a record for the whole life of a project, or people saying that they knew what was open and lacked something else.

## Evidence

- README.md
- Holds: The problem fits in one sentence and names a specific group of people. Checked: the first sentence of the Decision in this file, which names people who build and run software with a coding agent.
- Holds: It describes today's situation without naming the product or a feature. Checked: the same sentence names neither nomiss nor a feature.
- Holds: The success sign is something the system could detect or count. Checked: `nomiss check --release` run in this repository exits 1 and lists the unfinished steps, so passing or not is detected.
- Holds: Someone outside the project can read it and say who it is not for. Checked: the third paragraph of the Decision in this file.

## Notes

- Still holds: the README names noguess for the time before there is a project; the problem nomiss solves is the same.
- What a map gives someone new to a project was tried on this one: five questions (what it solves, why this stack, is there analytics and is it on, who tests a change, what is open), the same agent twice with the map and twice without it. With it each answer came with its reason and place, in half the time and with less than half of what the agent reads. Without it no reason for the stack was found and both ended by sending the reader to a person. One project, its own, and four runs: a sign, not a measurement.
