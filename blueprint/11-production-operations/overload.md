---
title: Overload
version: 1
changeability: moderate
ongoing: true
needs: [backend]
when: [critical, scale]
depends_on: [11-production-operations/metrics, 08-implementation/error-handling, 09-quality/performance-testing]
feeds: [13-growth/scaling, 11-production-operations/alerting, 06-architecture/scalability]
concerns: [risk, cost]
---

## What breaks

Past its limit a system without a plan slows down for everyone, and the retries
keep it down after the cause is gone.

## Purpose

More demand than the system can carry will come: a launch, a crawler, one heavy
customer, a slow dependency. Decided beforehand, it costs some requests;
undecided, it costs all of them.

## Guidance

- Write down ==what is refused first and what goes last==. What earns money or
  keeps people safe outlives reports and background work.
- Refuse early and cheaply, with an answer that says to come back later. Limit
  every queue, and refuse past the limit instead of making everyone wait.
- Give each request a deadline, pass it along, and drop work whose caller has
  given up.
- Retry at one place in the chain of calls, with waits that grow and vary, and
  a limit on all retries together (see 08-implementation/error-handling).
- Count refused requests as load: have your own clients slow down when they are
  refused.
- Cap how much of each shared resource one customer can use, not only the
  database.
- Decide what can be switched off, or answered from an older copy, to keep the
  rest up.
- Watch refusals, the age of the oldest waiting work and the share of retries,
  and alert on them.
- Test past the breaking point outside production: some requests still succeed,
  and it recovers by itself once the load drops.

## Risks

- A fallback that puts more load on what is already failing.
- One customer's import slowing everyone, with nothing to show whose it is.
- Refusing requests so well that nothing ever adds capacity.

## Deliverables

- The order of refusal, the limits on queues, retries and customers, and what
  can be switched off.

## Done when

- A test past capacity still serves the most important requests, and the system
  recovers without a restart.
- One customer sending far too much is limited while another notices nothing.
- Refusals and waiting work show on a graph and raise an alert.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
