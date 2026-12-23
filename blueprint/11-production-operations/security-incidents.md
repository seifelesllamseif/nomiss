---
title: Security incidents
version: 1
changeability: easy
key: true
when: [users, money, critical]
ongoing: true
depends_on: [11-production-operations/incident-response, 11-production-operations/logs, 11-production-operations/secret-rotation, 06-architecture/personal-data]
feeds: [06-architecture/threat-model, 09-quality/security-testing, 14-maintenance/security-patches]
concerns: [security, privacy, risk]
---

## What breaks

A breach handled like an outage loses the evidence, leaves the attacker in,
and misses the time the law gives for telling people.

## Purpose

An outage ends when service is back. A security incident ends when the
attacker is out, the hole is closed and the right people have been told.

## Guidance

- Define security severity levels, from suspected to confirmed with personal
  data exposed, and who is called at each.
- Name who leads, with a backup, and who decides on telling users and
  authorities. Get legal advice for any exposure of personal data.
- ==Preserve evidence before cleaning up==: snapshot affected systems, export
  logs, record times and every action taken.
- Contain: rotate exposed secrets and keys, revoke sessions and tokens,
  disable affected accounts or features, close the hole.
- Work out what was reached, whose data and since when, from the logs and the
  data inventory (see 06-architecture/personal-data).
- Check whether the law that applies requires telling users or authorities,
  and within what time. The clock usually starts when you learn of it.
- Write the user notice plainly: what happened, what data, what you did, what
  they should do.
- Review afterwards: the cause, why it was not caught, and follow-up work
  tracked to done.
- For a leaked secret, search its use from the day it first appeared, not from
  the day it was found.

## Risks

- Logs that do not reach back far enough, or were never kept.
- Rotating one secret and missing others the attacker could see.
- A late or vague notice, which costs more trust than the breach.
- Cleanup that wipes the record of what was taken.

## Deliverables

- A written procedure with severity levels, roles, containment steps,
  notification rules for the law that applies, a notice template, and a record
  of each incident.

## Done when

- A practice breach has been walked through using only the procedure.
- The procedure names who decides on notification and the time limits that
  apply.
- Every security incident has a review with its follow-up work recorded.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
