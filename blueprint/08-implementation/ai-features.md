---
title: AI features
version: 2
changeability: moderate
ongoing: true
depends_on: [06-architecture/integrations, 06-architecture/authorization, 06-architecture/personal-data]
feeds: [11-production-operations/cost, 11-production-operations/logs, 09-quality/security-testing]
concerns: [security, privacy, cost]
---

## What breaks

A model given more data or power than its user will hand it out when asked,
and a feature with no limits runs up cost nobody capped.

## Purpose

Model-based features give varying answers, can be talked into things, and
cost money on every call. Each of those needs handling.

## Guidance

- Treat everything the model reads as untrusted. Give it no tools or data the
  current user could not reach themselves; ==the prompt is not a lock==.
- Filter retrieval by the caller's access before anything reaches the model,
  and run the model's tools with the user's own rights, not a service key.
- Require authentication and an admin role on every write to the knowledge
  base: ingest, re-index, delete.
- Limit cost per user (rate, input size, a budget) and alert on spend.
- Log ids and usage by default, full text only with a reason and a retention
  period. List the provider as a processor.
- Keep a set of real questions with good answers, and rerun it whenever the
  prompt, model or retrieval changes.
- Offer a path to a human, mark answers as AI, and handle the provider being
  slow or down.

## Risks

- An open ingest endpoint that lets anyone change what the feature answers
  from.
- One user running up the bill.
- The model revealing its instructions, other users' data or its tools.
- Confident wrong answers no one measured.

## Deliverables

- Role-checked knowledge base writes, per-user limits, a spend alert, a
  logging rule, an evaluation set with its last run, a human handoff and an
  outage fallback.

## Done when

- An unauthenticated or non-admin call to every ingest or delete endpoint is
  refused.
- A user hitting the limit is stopped with a clear message.
- The evaluation set has been run against the model and prompt in production.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
