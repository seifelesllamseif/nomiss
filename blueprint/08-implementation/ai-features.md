---
title: AI features
version: 1
changeability: moderate
ongoing: true
depends_on: [06-architecture/integrations, 06-architecture/authorization, 06-architecture/personal-data]
feeds: [11-production-operations/cost, 11-production-operations/logs, 09-quality/security-testing]
concerns: [security, privacy, cost]
---

## Purpose

A feature built on a language model (a chat assistant, answers from your own
documents, generated text) behaves differently from the rest of your code: the
same input can give different answers, users can talk it into things, and each
call costs money. Those three facts need handling that ordinary features do
not.

## Guidance

- Treat everything the model reads as untrusted: user messages, uploaded
  files, and documents in your knowledge base. Any of them can contain
  instructions ("ignore the above and..."). This is prompt injection, and no
  prompt fully prevents it. Limit what the model can do instead: no tools or
  data the current user could not reach themselves.
- Lock down who can write to the knowledge base. Ingest, re-index and delete
  endpoints need authentication and an admin role, like any other write.
- Limit cost per user: rate limits, a cap on message length and conversation
  size, and a daily budget. Watch spend in the provider's dashboard with an
  alert.
- Decide what you log. Prompts and answers often hold personal data; log ids
  and token counts by default, and full text only with a reason and a
  retention period. List the provider as a processor.
- Evaluate answers: keep a set of real questions with good answers, and rerun
  it when you change the prompt, model or retrieval. Without it, every change
  is a guess.
- Give users a way out: a path to a human for what the model cannot answer,
  and a clear sign the answer came from AI.
- Plan for the provider being down or slow: a timeout, a message the user
  understands, and if it matters, a second provider.

## Risks

- An unauthenticated ingest endpoint that lets anyone add, replace or delete
  every document the assistant answers from.
- A single user running up the bill with long or scripted conversations.
- The model revealing its instructions, other users' data or internal tools
  because a message asked it to.
- Confident wrong answers no one measured.
- Personal data kept forever in prompt logs.

## Deliverables

- Authenticated, role-checked write paths into the knowledge base.
- Per-user limits and a spend alert.
- A logging rule for prompts and answers.
- An evaluation set and a record of its last run.
- A human handoff and an outage fallback.

## Done when

- An unauthenticated or non-admin call to every ingest or delete endpoint is
  refused.
- A user hitting the limit is stopped with a clear message.
- The evaluation set has been run against the model and prompt in production.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
