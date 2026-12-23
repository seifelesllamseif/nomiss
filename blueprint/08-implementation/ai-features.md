---
title: AI features
version: 6
changeability: moderate
ongoing: true
needs: [llm]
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

- Treat everything the model reads as untrusted, notes it saved for itself
  included. Give it no tools or data the current user could not reach
  themselves; ==the prompt is not a lock==.
- Filter retrieval and cached answers by the caller's access before anything
  reaches the model, and run the model's tools with the user's own rights, not
  a service key.
- Require authentication and an admin role on every write to the knowledge
  base: ingest, re-index, delete.
- Limit cost per user (rate, input size, a budget) and alert on spend.
- If the model can act (send, delete, pay, change data), decide which actions
  wait for the user to confirm; once it has read untrusted content, all with
  consequences do. Cap the steps, tokens and time of each run.
- Log ids and usage by default, full text only with a reason and a retention
  period. List the provider as a processor.
- Pin the exact model version in production. Watch the provider's
  deprecation notices and plan each switch before the old version is retired.
- Keep a set of real questions with good answers, and rerun it whenever the
  prompt or retrieval changes and before any model change goes live. How to
  judge them is in 09-quality/ai-answers.
- A model feature that is not right nearly every time costs the trust of the
  whole product: one bad result and users stop relying on any of it. Bring it
  up to its bar or cut it before launch.
- After launch, watch answer quality and cost per request over time, so drift
  shows before users report it.
- Offer a path to a human, mark answers as AI, and handle the provider being
  slow or down.
- Start with the simplest prompt or single call that works; add steps, tools or
  an agent only where it falls short.
- Check the output with plain code before anything uses it: shape, allowed
  values, ranges. Check again on every model change.
- Never load an image or open a link the model wrote unless the user asks; both
  carry data out.
- If it searches your content, match exact words as well as meaning, and keep
  with each passage which document and section it came from.
- Keep what stays the same at the start of the prompt and what changes at the
  end, so the provider's cache can work.

## Risks

- An open ingest endpoint that lets anyone change what the feature answers
  from.
- One user running up the bill.
- An agent looping for hours, or taking an action nobody approved.
- The model revealing its instructions, other users' data or its tools.
- Confident wrong answers no one measured.
- A feature that works most of the time shipped anyway, teaching every
  regular user that the product cannot be trusted.
- A model retired or changed under the feature without a rerun of the
  evaluation set.

## Deliverables

- Role-checked knowledge base writes, per-user limits, a spend alert, a
  logging rule, a pinned model version, an evaluation set with its last run, a human handoff, an
  outage fallback, and for models that act, the actions that need confirming and
  the caps on a run.

## Done when

- An unauthenticated or non-admin call to every ingest or delete endpoint is
  refused.
- A user hitting the limit is stopped with a clear message.
- The evaluation set has been run against the model and prompt in production.
- Every model feature that ships meets its bar on the evaluation set; any that
  did not was fixed or removed.
- Production calls a pinned model version, and someone receives the
  provider's deprecation notices.
- Answer quality and cost per request are tracked over time.
- Where the model acts, an action that needs confirming waits for it, and a
  run stops at its cap.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
