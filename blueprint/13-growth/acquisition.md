---
title: Acquisition and discoverability
version: 1
changeability: moderate
ongoing: true
depends_on: [08-implementation/frontend, 08-implementation/deep-links, 10-deployment/dns]
feeds: [12-analytics-feedback/funnels, 13-growth/conversion, 13-growth/answer-engines]
concerns: [privacy]
---

## What breaks

Public pages that look empty to crawlers and link previews, or a signup source
dropped on the way, leave the product unfindable and growth unexplained.

## Purpose

People cannot use what they cannot find. Search, shared links, store listings
and referrals all depend on what the code renders and remembers.

## Guidance

- Check where users actually come from before optimising a channel.
- Pages meant to be found return their content and metadata in the server
  response; check with ==a plain request that runs no scripts==.
- Give each public page its own title, description, canonical URL and preview
  tags, and redirect duplicate URLs to one.
- Generate the sitemap from data, allow indexing in production, and keep
  preview and staging out of search.
- Choose URLs carefully; once indexed, every change needs permanent redirects.
- Being quoted by AI assistants is its own step: 13-growth/answer-engines.
- Keep the visit's source through signup and store it on the account, after
  consent where required (see 06-architecture/personal-data); check referral
  programs for abuse.
- If it runs on phones, links should land on the right screen after install
  (see 08-implementation/deep-links).

## Risks

- Indexing rules copied from staging, removing production from search.
- Staging or preview pages indexed.
- Client-only rendering that crawlers and previews see as empty.
- Changed URLs without redirects, losing every inbound link.

## Deliverables

- Server-rendered public pages with metadata, a sitemap, indexing rules, and
  signup source stored per account.

## Done when

- A plain request for each public page type returns its real content and
  metadata.
- Staging and preview deployments are not indexable.
- A test signup from a tagged link shows its source on the account.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
