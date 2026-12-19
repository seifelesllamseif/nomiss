---
title: Payments
version: 1
changeability: hard
ongoing: true
depends_on: [06-architecture/integrations, 07-foundations/environments, 08-implementation/webhooks]
feeds: [08-implementation/background-jobs, 11-production-operations/alerting, 09-quality/e2e-testing]
concerns: [security, risk]
---

## Purpose

Payment bugs cost money directly and break trust fast: a customer charged
without access, or given access without paying. The happy path (checkout, then
a success page) is the easy part. The work is in everything that happens after:
refunds, disputes, retries and events that arrive late or twice.

## Guidance

- The provider is the source of truth. Grant access, credits or orders from a
  verified webhook event, never from the success redirect. Users close tabs,
  and anyone can visit the success URL.
- Handle the full lifecycle, not just "paid": failed payment, refund (full and
  partial), dispute, subscription renewal, cancellation and expiry. Decide what
  each does to the user's access.
- Events arrive twice and out of order. Store each event id and skip ones you
  have seen; decide from the current state of the payment, not from the order
  events came in. See 08-implementation/webhooks.
- Keep the webhook handler small: verify, record, acknowledge. Run side effects
  (shipping, emails, posts to a community chat, invoices) as background jobs,
  so one slow call cannot make the provider retry and run everything again.
- Keep your own payments table keyed by the provider's ids, and reconcile it
  against the provider regularly: every paid charge has access, every access
  has a charge.
- Test mode and live mode are separate worlds: separate keys, separate webhook
  endpoints, separate signing secrets. Check which one each environment uses.
- Payment failures are errors, sent to error tracking and alerting, not just
  printed to the console.

## Risks

- Access granted on the redirect, so a closed tab means a paid user without
  access, and a shared link means access without payment.
- Refunds and disputes that leave access in place, found months later.
- A test-mode signing secret on the live webhook endpoint, so every real event
  fails verification and nobody is told.
- Duplicate events granting twice, or a late "failed" event revoking a payment
  that later succeeded.
- Failures logged with `console.error` that no one ever reads.

## Deliverables

- A payments table with provider ids and status, and an events table for
  deduplication.
- Handlers for paid, failed, refunded, disputed and (if used) subscription
  events, each with its effect on access.
- A reconciliation check against the provider.
- Alerts on payment and webhook failures.

## Done when

- In test mode, a payment with the redirect closed still grants access, and a
  refund removes it.
- Replaying the same event twice changes nothing the second time.
- Production's webhook endpoint uses the live signing secret, confirmed by a
  real event.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
