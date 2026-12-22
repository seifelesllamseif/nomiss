---
title: Legal and compliance
version: 2
changeability: hard
key: true
when: [public, money, client, team]
ongoing: true
depends_on: [04-planning/business-model, 04-planning/team, 04-planning/resources]
feeds: [06-architecture/regulations, 06-architecture/technology-selection, 06-architecture/personal-data, 10-deployment/legal-pages]
concerns: [risk, privacy]
---

## What breaks

Work with unclear ownership or unlicensed parts cannot be sold, transferred or
defended when someone challenges it.

## Purpose

Settle the business's legal side: who the legal party is, who owns the work,
and what the contracts and licences allow. 06-architecture/regulations decides
which laws apply and what they require of the build; 10-deployment/legal-pages
publishes the terms users see.

## Guidance

- Decide who signs and sells, a person or a company; store and payment
  accounts must carry its name.
- ==Get ownership of the work in writing== from everyone who contributes:
  employees, contractors, freelancers, and, for client work, what transfers to
  the client and what you keep.
- Check the licences of everything used, such as code, fonts, images, models
  and data, against how the product is sold and distributed.
- Read key suppliers' terms: commercial use, liability, and what happens to
  your data if they end the service.
- Sign data processing terms with any supplier that handles personal data
  (see 06-architecture/personal-data).
- Check the product name is free to use where you sell, and free as a domain,
  as social handles and in the app stores before it is bought or announced
  (see 10-deployment/dns).
- Decide on insurance where a failure could cost a client or user money.
- Get professional advice where the stakes are high.

## Risks

- Code written by a contractor who still owns it.
- An asset or model whose licence forbids the commercial use.
- A supplier that can end the service or change terms with no way out.

## Deliverables

- The legal party, signed ownership terms, a licence check, supplier terms
  read, and the insurance decision.

## Done when

- The legal party is chosen and matches the account and payment names.
- Each contributor has signed terms that say who owns their work.
- Every key dependency and asset has its licence checked.
- The name has been checked as a domain, as handles and in the app stores the
  product may use, and the founder has seen what is taken.
- Signed documents are stored where a second person can reach them.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
