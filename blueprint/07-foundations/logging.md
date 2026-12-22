---
title: Logging
version: 1
needs: [backend, accounts, payments, user-content, webhooks]
when: [users, critical]
changeability: moderate
ongoing: false
depends_on: [06-architecture/technology-selection, 07-foundations/conventions]
feeds: [11-production-operations/logs, 11-production-operations/error-tracking, 08-implementation/error-handling]
concerns: [privacy, security]
---

## What breaks

Logs in mixed formats with no shared ids cannot say what happened to one
request, and may hold data they should not.

## Purpose

Pick one logger and one set of fields early, so production logs can be
searched by request or user. Where logs go and how long they stay is
11-production-operations/logs.

## Guidance

- Use one logger per runtime instead of bare prints, and check it works in
  every runtime you deploy to.
- Write structured logs in production, one object per line.
- Agree the field names once, including a request id and user id, and use them
  everywhere.
- Define what each level means, and keep debug off in production.
- Redact secrets, auth headers, cookies and personal data
  ==in the logger itself==, not at each call site.
- Log user ids, not emails or names.
- Lint against bare prints in application code.

## Risks

- Each service logging its own format, so one request is followed by hand.
- Full request bodies logged, with passwords and personal data inside.
- A logger that silently does nothing in one runtime.
- Everything at one level, so the error line is lost in noise.

## Deliverables

- One structured logger per runtime with agreed fields, level meanings and
  redaction.

## Done when

- Every deployable writes structured logs with the agreed fields.
- A test log call containing a token, a password and an email comes out
  redacted.
- Lint fails on a bare print in application code.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
