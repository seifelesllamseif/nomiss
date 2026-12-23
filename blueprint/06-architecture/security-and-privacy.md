---
title: Security and privacy
version: 3
changeability: moderate
key: first
ongoing: true
depends_on: [06-architecture/api-contracts, 06-architecture/authorization, 06-architecture/integrations]
feeds: [06-architecture/personal-data, 08-implementation/api, 09-quality/security-testing, 10-deployment/production-secrets]
concerns: [security, privacy]
---

## What breaks

Plain holes such as an open endpoint, an unlimited form or a secret in the
client get found by bots first, and cost data or money.

## Purpose

Walk everything the public internet can reach and close the plain holes before
they are built in. Personal data has its own step:
06-architecture/personal-data.

## Guidance

- List ==every public entry point==, including webhooks, file storage and live
  channels, and mark which need auth.
- Rate-limit every public write, and add bot protection to forms that send
  messages or create accounts.
- Validate input on the server (see api-contracts), and treat uploads as
  hostile: check type and size, and never serve them as runnable content (see
  08-implementation/uploads).
- Escape output; never render user content as raw markup.
- If the server fetches URLs users give, block internal addresses, the host's
  own credentials address included. Check the address the name resolves to,
  connect to that one, and check every redirect again.
- Keep secrets server-only, and search the built client for keys. Fail at
  start when a secret is missing, never fall back to a default in code.
- Mark every response that depends on who asks as private and uncacheable,
  and keep shared caches and the CDN from caching them by address alone.
- Serve API docs, debug pages and stack traces only outside production, or
  behind the admin sign-in.
- Set security headers and limit cross-origin access to your own origins.

## Risks

- A public write endpoint with no auth or rate limit.
- A message-sending form abused to send thousands of messages billed to you.
- A server-only key shipped in a client build.
- User content rendered unescaped in an admin page.

## Deliverables

- Every public entry point marked auth or public with its rate limit, bot
  protection on message and sign-up forms, and security headers.

## Done when

- Every public write endpoint has auth or a rate limit, and a scripted burst
  against one is cut off.
- Searching the production bundle finds no server-only key.
- A header scanner shows transport security, a content security policy and
  frame protection on the production site.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
