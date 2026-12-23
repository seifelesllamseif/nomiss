---
title: Running in containers
version: 1
changeability: moderate
ongoing: true
needs: [backend]
when: [critical, scale]
depends_on: [10-deployment/production-infrastructure, 10-deployment/release-pipeline]
feeds: [11-production-operations/availability, 11-production-operations/metrics, 13-growth/scaling]
concerns: [risk, security, cost]
---

## What breaks

A container platform does exactly what its settings say, so a wrong health
check or limit turns a small fault into every copy restarting at once.

## Purpose

The platform starts, stops, moves and restarts your program by itself. The
program has to be ready for each of those. If the host runs the code for you
and shows none of this, the step does not apply.

## Guidance

- Use ==two separate health checks==. The one that restarts a copy looks only at
  the process itself; the one that takes a copy out of traffic may look at what
  it needs, such as the database.
- Give a slow start its own check, so a copy is not restarted while it is still
  starting.
- When told to stop, keep answering until traffic has moved away, finish what
  is in hand, then exit before the platform kills it.
- Set a memory limit from what you measured. A copy at its processor limit gets
  slow and does not fail, so watch for that by itself.
- Run more than one copy, on different machines, and check that maintenance can
  still move one at a time.
- Keep nothing only inside a container: files, sessions and logs go with it.
- Ship the exact image that was tested, by its checksum, and rebuild when its
  base gets security fixes (see 10-deployment/release-pipeline).
- Decide which services may reach each other and the outside, then try a
  connection each rule should block; some setups accept a rule and enforce
  nothing.
- Give each service only the rights it needs on the platform, and keep its
  settings in the repo, not typed in by hand.

## Risks

- A slow database that restarts every copy of the app.
- A burst of errors at each deploy that nobody connects to it.
- A network rule that is written down and not in force.

## Deliverables

- The checks, limits, copies, stop behaviour and network rules of each service,
  kept as code.

## Done when

- Stopping the database takes copies out of traffic and restarts none.
- A deploy under steady load loses no request.
- A connection a network rule should block was tried and failed.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
