---
title: Conventions
version: 1
changeability: easy
when: [team]
ongoing: true
depends_on: [06-architecture/technology-selection, 07-foundations/repository]
feeds: [07-foundations/ci-foundations, 07-foundations/tooling, 08-implementation/code-review]
concerns: []
---

## What breaks

Conventions no tool enforces drift, so review is spent on style and mismatched
names across boundaries become runtime bugs.

## Purpose

Conventions make code read as if one person wrote it and catch a class of bugs
before review. They only work when a tool enforces them.

## Guidance

- Use a formatter with its defaults and shared editor settings, run on save
  and in CI.
- Turn on lint rules that catch bugs, not only style. Add the ones that would
  have caught your recent bugs.
- Turn on strict type checking from the start, where the language has it.
- Agree naming where it crosses boundaries: files, database objects, env vars,
  API fields. Map between styles in one place.
- Pick a commit message style if anything reads the history; otherwise a short
  imperative summary is enough.
- Require a reason next to every disabled rule.
- ==Encode conventions as config or checks==. Agents follow config, not prose.
- When a mistake or a review comment comes back, turn it into a rule a tool
  checks, not another line of instructions.
- Never leave a comment that excuses a shortcut; agents read it as permission
  to repeat it.
- Keep a short glossary of the product's own words, and use them in code, data,
  screens and docs.

## Risks

- Lint and format rules that run nowhere.
- Strict typing left off, so type errors show up at runtime.
- Rule disables spread across the code with no reasons.
- Different conventions in each app of a monorepo.

## Deliverables

- Formatter, linter and strict type config committed.
- Naming rules across boundaries, and a commit message rule if anything reads
  the history.

## Done when

- Formatting, lint and type checks pass on the whole codebase, and CI fails
  when any of them fails.
- Every rule disable in the code has a reason next to it.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
