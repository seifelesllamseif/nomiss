---
title: Market research
version: 1
changeability: easy
when: [money]
ongoing: true
depends_on: [01-idea/existing-alternatives, 01-idea/opportunity-assessment]
feeds: [03-product-definition/scope-boundaries, 06-architecture/technology-selection, 06-architecture/integrations]
concerns: []
---

## What breaks

The product launches without features every user treats as standard, because
nobody used the existing products for the real task.

## Purpose

Competitors' products, reviews and docs show what users expect, what they
complain about, and what is hard to build.

## Guidance

- Use the main competitors hands-on for the real task; note what is standard
  and what is missing.
- Read ==the worst reviews== and open feature requests; count recurring
  complaints, which point to the hard parts of the domain.
- Read their API docs, import and export formats, and integrations.
- Read pricing limits and public incident history as hints of what is costly
  to serve and what reliability users tolerate.
- Look for products that failed, and why.
- Record what you will deliberately not do; it feeds scope boundaries.
- Repeat it when the market changes.

## Risks

- Copying a competitor's features, including the ones users complain about.
- Launching without a basic feature everyone expects.
- Learning only from marketing pages.

## Deliverables

- Competitors with strengths and weaknesses, standard features, recurring
  complaints, and expected formats and integrations.

## Done when

- At least the main competitors have been used hands-on, not only read about.
- The standard features are listed and each is in scope or explicitly out.
- Recurring complaints are written down with what the product will do about
  them.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
