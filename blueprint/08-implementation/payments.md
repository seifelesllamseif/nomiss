---
title: Payments
version: 5
changeability: hard
key: first
ongoing: true
needs: [payments]
depends_on: [06-architecture/integrations, 07-foundations/environments, 08-implementation/webhooks]
feeds: [08-implementation/background-jobs, 11-production-operations/alerting, 09-quality/e2e-testing]
concerns: [security, risk]
---

## What breaks

Payments trusted from the browser leave paying customers without access and
give access to people who never paid.

## Purpose

Payment bugs cost money and trust directly. Checkout is the easy part; the
work is everything after it.

## Guidance

- Grant access only from ==the provider's verified event==, never from the
  return page.
- Cover the whole lifecycle: failed, refunded, disputed, renewed, cancelled,
  expired. Decide what each does to access.
- Expect events twice and out of order: deduplicate, and decide from the
  payment's current state.
- Take prices from your own catalogue on the server, never from the request,
  and refuse quantities that make no sense.
- Keep the event handler small; run side effects as background jobs.
- Keep your own payment records keyed by the provider's ids, and reconcile
  them with the provider.
- If the product holds balances or credits, record each change as an entry
  and derive the balance from them; never overwrite it in place.
- Taking more than one currency: store with each payment its currency, the
  rate used and the amount settled, so refunds return the right sum.
- Start the provider's account verification early: business and identity
  checks and any review of what you sell can take days to weeks, and live
  payments wait on them.
- Keep test and live keys, endpoints and secrets apart in every environment.
- Report payment failures to error tracking, not only to logs.
- Send an idempotency key with every charge and refund, so a retry after a
  timeout never takes the money twice.

## Risks

- Paid users without access, or access without payment.
- Refunds and disputes that leave access in place.
- A secret from the wrong mode that fails every event without telling anyone.
- A balance changed in place that nobody can explain or rebuild.

## Deliverables

- Payment and event records, a handler per event type, a reconciliation
  check, alerts.

## Done when

- A payment grants access with the return page closed, and a refund removes it.
- Replaying an event changes nothing.
- Production has verified a real event with the live secret.
- Where the product holds balances, each one can be rebuilt from its entries.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
