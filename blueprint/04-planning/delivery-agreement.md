---
title: Delivery agreement
version: 1
changeability: hard
key: true
when: [client]
ongoing: false
depends_on: [04-planning/client-expectations, 04-planning/milestones, 04-planning/estimates, 04-planning/legal-and-compliance, 03-product-definition/acceptance-criteria]
feeds: [09-quality/acceptance-testing, 10-deployment/accounts-and-access, 10-deployment/launch-approval, 14-maintenance/documentation]
concerns: [risk, knowledge-transfer]
---

## What breaks

Without agreed terms, every change, sign-off and payment becomes an argument,
and the work can be held hostage by either side.

## Purpose

For work done for a client: the written terms for scope, acceptance, changes,
handover, support and payment. It is `n/a` for your own product.
04-planning/legal-and-compliance covers ownership; 09-quality/acceptance-testing
runs the checks this agreement names.

## Guidance

- Define scope by pointing at the scope boundaries and acceptance criteria.
- For each milestone, say who accepts it, against which criteria, on which
  environment, the review window, and what happens when it passes silently.
- Write the change request path: each change written, sized and priced, and
  ==no change starts without a written yes==.
- List the handover: code, accounts moved to the client's name, credentials,
  data, documentation, and how to deploy (see
  10-deployment/accounts-and-access).
- Set the support period after launch: what it covers (defects in agreed
  scope, not new work), how fast you respond, and what happens after it ends.
- Tie payment to milestones or acceptance: what is paid up front, when
  invoices fall due, and what happens if they are not paid.
- Say when ownership of the work moves to the client, usually on payment.
- Say how either side can end early and what each keeps.

## Risks

- Acceptance with no window, so the last payment waits forever.
- Changes agreed in a call and disputed at the invoice.
- A handover that leaves accounts or keys in your name.

## Deliverables

- A signed agreement covering scope, acceptance, change requests, handover,
  support period, payment terms, ownership and early exit.

## Done when

- The step is `n/a` because there is no client, or the agreement is signed by
  both sides.
- Each milestone has an acceptance owner, criteria and a review window.
- The handover list matches the accounts and access list.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
