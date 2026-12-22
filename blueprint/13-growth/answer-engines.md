---
title: AI answers and citations
version: 1
changeability: moderate
when: [public]
ongoing: true
depends_on: [13-growth/acquisition, 08-implementation/frontend, 06-architecture/security-and-privacy]
feeds: [12-analytics-feedback/funnels, 13-growth/conversion, 13-growth/agent-readiness]
concerns: [privacy, risk]
---

## What breaks

People ask an assistant instead of searching. With the crawlers that answer
questions blocked by a copied rule, or the facts scattered and told
differently on every profile, the answer names someone else or gets the
product wrong.

## Purpose

Being found now includes being quoted. An assistant has to be let in, find
plain facts it can repeat, and recognise the product as one thing across the
web, the code repository included.

## Guidance

- Decide per kind of crawler: one building a search index, one fetching a page
  live to answer a question, one collecting training data. Write the decision
  in the crawler rules, by name, and check what each one actually honours.
- Keep private content behind sign-in, not only out of the crawler rules:
  those rules are a request, not a lock.
- Tell ==the same facts in the same words everywhere you appear==: the name,
  the one-line description, who it is for. Site, store listings, social
  profiles and the repository.
- Describe the main things (the organization, the product, the people, the
  works) with structured data in the server response. Give each a stable id
  and list the official profiles, so they read as one entity.
- Put the facts an answer needs in plain text near the top: what it is, who
  makes it, where, since when, what it costs. Answers quote sentences, not
  layouts or images.
- Offer a short guide to the site for language models at the conventional
  path, with links to plain-text versions of the key pages.
- Publish figures people will quote (prices, counts, versions) as data with a
  date, so answers cite the current ones.
- Agents that act on the product, not only read it: see
  13-growth/agent-readiness.
- A public repository is a landing page too: a one-line description, topics,
  a link to the site, a social preview image, a licence, and a README whose
  first screen says what it is and how to start. Link the site back to it.
- Ask the common assistants about the product and its category, and record
  what they say and cite. Ask again after changes.

## Risks

- One rule blocking every AI crawler, so nothing can cite you; or training
  allowed when only search was meant.
- Names and descriptions that differ by profile, so answers merge you with
  someone else or say nothing.
- Structured data claiming what the page does not show, which search engines
  treat as spam.
- Different content for crawlers than for people.
- Facts only in images or rendered by scripts.
- Old figures quoted long after they changed.

## Deliverables

- Crawler rules by purpose, structured data for the main entities, a guide for
  language models, matching profiles linked both ways, and a record of what
  assistants say.

## Done when

- The crawler rules match the decision for each kind of crawler.
- Structured data validates and matches the visible text.
- Asking the assistants about the product returns the right description and
  links back, or the gap is recorded with what was changed.
- Every profile and the repository link to the site, and the site to them.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
