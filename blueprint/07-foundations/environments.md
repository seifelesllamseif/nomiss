---
title: Environments
version: 1
changeability: moderate
key: true
when: [users, money, critical]
ongoing: false
depends_on: [06-architecture/infrastructure, 07-foundations/dev-environment]
feeds: [07-foundations/env-and-secrets, 09-quality/e2e-testing, 10-deployment/environment-config]
concerns: [risk, privacy]
---

## What breaks

Environments that share production's database or accounts let tests and
mistakes reach real users and real data.

## Purpose

Several environments exist so a mistake in one cannot touch another. One that
shares production's resources is a second door into production.

## Guidance

- List the environments you have and, for each, the database, storage, auth
  and third-party accounts it uses. Keep it in one place.
- ==Keep production data only in production==; other environments get seed or
  anonymized data.
- Run tests that write data, and give testers access, outside production.
- Use test or sandbox accounts for third parties outside production, so a test
  cannot charge or message a real user.
- Take environment-specific URLs, callbacks and names from configuration, not
  code.
- Make it obvious which environment you are in.
- Keep the number small enough to keep each in step with production.

## Risks

- Non-production environments pointing at the production database.
- Tests creating real records or sending real messages in production.
- A hardcoded URL sending users or events from a preview to production.
- Docs disagreeing about where production runs, or environments drifting
  until a pass outside production means nothing.

## Deliverables

- A table of environments with their resources, separate databases with seed
  data, and configuration for every environment-specific URL and name.

## Done when

- No non-production environment, test suite or tester holds production
  database credentials.
- Searching the code finds no hardcoded production URL or project id.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
