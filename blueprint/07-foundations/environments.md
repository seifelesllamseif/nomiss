---
title: Environments
version: 1
changeability: moderate
ongoing: false
depends_on: [06-architecture/infrastructure, 07-foundations/dev-environment]
feeds: [07-foundations/env-and-secrets, 09-quality/e2e-testing, 10-deployment/environment-config]
concerns: [risk, privacy]
---

## Purpose

An environment is a full copy of the system: app, database, storage, keys. The
point of having several is that a mistake in one cannot touch another. A
"staging" that shares production's database is not an environment, it is a
second door into production.

## Guidance

- List the environments you actually have (local, preview, staging, production)
  and, for each, which database, storage bucket, auth project and third-party
  accounts it uses. Write it in one place, and delete docs that disagree.
- Production data lives only in production. Local, preview and staging get
  their own databases, filled from seed data or anonymized copies.
- Tests that write data (end-to-end, load, manual QA) run against a
  non-production environment. Give testers their own environment, not prod
  credentials.
- Third parties get test or sandbox accounts outside production: payment test
  mode, a mail sandbox, a separate push project, so a test cannot charge a card
  or message a real user.
- Nothing environment-specific is hardcoded: base URLs, callback URLs, webhook
  endpoints and bucket names come from configuration, so the same build runs
  anywhere.
- Make it obvious where you are: a banner or a different colour outside
  production, and a different name for each database.
- Keep the number small. Every environment has to be kept in step with
  production, and one you cannot keep in step lies to you.

## Risks

- Staging, preview and local all pointing at the production database, so a
  test run or a bad migration damages real data.
- End-to-end or load tests creating users, orders and emails in production.
- Docs contradicting each other about where production runs, so nobody is sure
  which project to back up or restore.
- A URL hardcoded to one environment, so a preview sends users or webhooks to
  production.
- Environments drifting apart until "it worked on staging" means nothing.

## Deliverables

- A table of environments, each with its database, storage, auth and
  third-party accounts.
- Separate databases per environment, with seed data for the non-production
  ones.
- Configuration for every environment-specific URL and name.

## Done when

- No non-production environment, test suite or tester holds production
  database credentials.
- Searching the code finds no hardcoded production URL or project id.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
