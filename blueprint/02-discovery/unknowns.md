---
title: Unknowns
version: 1
changeability: easy
when: [money, client, team]
ongoing: true
depends_on: [01-idea/assumptions, 02-discovery/risks]
feeds: [03-product-definition/scope-boundaries, 06-architecture/decision-records]
concerns: [risk, knowledge-transfer]
---

## What breaks

An open question nobody wrote down gets answered by default in code, and
undoing it later touches everything built on it.

## Purpose

Record the questions discovery left open, so each is answered before the
decision that depends on it.

## Guidance

- List every open question, including ones that feel small.
- For each, name the decision it affects and the step where that decision is
  made.
- Separate the unknowns that block a hard-to-change decision from those that
  do not.
- When a decision cannot wait, choose ==the easiest option to reverse== and
  record the guess as an assumption.
- Make each unknown a Task in the node that needs the answer, with who finds
  out and how.
- Close unknowns as they are answered and move the answer into the node it
  affects.
- For an existing product, collect the TODOs, open questions and placeholders
  left in code and docs.

## Risks

- An unknown silently decided in code.
- A blocking unknown found after the decision it blocks is built.
- Treating every unknown as blocking, so nothing moves.

## Deliverables

- Open questions with the decision each affects, which ones block, and a Task
  for each.

## Done when

- Every open question from discovery is on the list or answered.
- Each unknown names the decision it blocks.
- Each has a Task with a way to find the answer.
- No hard-to-change decision rests on an unknown that is neither answered nor
  recorded as an assumption.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
