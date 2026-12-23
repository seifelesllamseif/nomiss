---
title: Working with coding agents
version: 1
changeability: easy
ongoing: true
depends_on: [07-foundations/dev-environment, 07-foundations/env-and-secrets, 07-foundations/conventions]
feeds: [08-implementation/code-review, 07-foundations/tooling, 06-architecture/threat-model]
concerns: [security, risk]
---

## What breaks

An agent that can reach everything its owner can will one day delete, publish
or leak something, whatever its instructions say.

## Purpose

Coding agents work fast and with your own rights. Settle once what they can
reach and what they must show, instead of trusting each session to be careful.
If no agent works on the project, this step does not apply.

## Guidance

- Decide where they run, and fence them in with a sandbox or container. A
  permission prompt asks; it does not contain.
- ==Give them nothing that can write to production.== An instruction not to is
  no control.
- Keep production secrets out of every folder they work in; an ignore or deny
  rule does not reliably stop a read.
- List what always waits for a person: deleting data, publishing, paying,
  sending to anyone, changing who has access.
- Treat what they read from outside as untrusted: issues, web pages, packages,
  other people's code. It can steer them (see 06-architecture/threat-model).
- Keep the project's instructions to them short and in one place, and move
  whatever a tool can check into a check (see 07-foundations/conventions).
- Give a task its goal, its limits and what counts as done. Have the agent look
  up facts itself and ask a person only for decisions.
- Want proof with each change, not a claim: what ran and what it showed (see
  08-implementation/code-review).
- Give agents that work at the same time their own copy of the code.
- Let them work unattended on one kind of task first, with a person reading
  every change, and widen it only as the checks prove reliable. Limit what a
  run may spend.

## Risks

- An agent with the owner's keys following a line somebody else wrote.
- A rule everyone believes in that nothing enforces.
- More changes than anyone reads.

## Deliverables

- Where agents run, what they can reach, what waits for a person, and the
  project's instructions to them.

## Done when

- An agent asked to write to production, or to read a production secret,
  cannot, tried once on purpose.
- The list of what waits for a person is where every agent reads it, and each
  item is enforced by something besides that list or is noted as a risk.
- The last few changes by agents each show what was run to prove them.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
