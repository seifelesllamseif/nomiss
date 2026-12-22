---
title: Resources
version: 1
changeability: easy
when: [client, team]
ongoing: true
depends_on: [04-planning/budget, 04-planning/team, 04-planning/milestones, 02-discovery/technical-feasibility]
feeds: [04-planning/dependencies, 06-architecture/technology-selection, 07-foundations/dev-environment, 10-deployment/accounts-and-access]
concerns: [cost, knowledge-transfer]
---

## What breaks

Work stops at the first milestone that needs an account, a device or content
nobody arranged.

## Purpose

List what the work needs besides people and money, and who gets each item.
10-deployment/accounts-and-access covers who can log in to production
accounts; this step makes sure each account and item exists and has an owner.

## Guidance

- List what must exist before building starts and before launch: developer
  and store accounts, domains, hosting, tools, devices to test on, test data,
  design assets, and access to other systems.
- ==Treat content and data as resources==: the text, images, translations and
  starting data the product needs, with who produces each.
- For each item, write who gets it, who owns it, what it costs, and which
  milestone needs it.
- Open accounts in the business's name, not one person's.
- Note which items need verification or approval before they can be used;
  those go to 04-planning/dependencies.
- Check the licence of each asset and tool covers how it will be used (see
  04-planning/legal-and-compliance).
- For client work, list what the client supplies, and agree which milestone
  needs each.

## Risks

- Content that arrives last and forces design changes at the end.
- An account opened under a personal login, lost when that person leaves.
- Testing on the developer's own device only.

## Deliverables

- A resource list with owner, cost, and the milestone that needs each item,
  including content, data and client-supplied items.

## Done when

- Every item the first milestone needs is in hand.
- Each item has an owner, and each account is held by the business.
- Content and data have a named producer.
- Client-supplied items are listed and agreed.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
