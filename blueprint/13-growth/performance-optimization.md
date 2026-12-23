---
title: Performance optimization
version: 1
changeability: easy
when: [scale]
ongoing: true
depends_on: [11-production-operations/metrics, 09-quality/performance-testing]
feeds: [08-implementation/frontend, 08-implementation/database, 06-architecture/scalability]
concerns: [cost]
---

## What breaks

Tuning what is easy to measure, on fast hardware, misses what makes real users
on slow devices wait and leave.

## Purpose

Slow products lose users quietly and rank lower in search. Optimisation means
finding where real users' time goes and fixing that.

## Guidance

- ==Measure real users in the field==, on mobile and the slow tail, and on the web
  track loading, responsiveness and layout shift; use lab tools to debug.
- Check media first: sized for the display, modern formats, deferred below the
  fold, dimensions set.
- Ship less client code, and question every third-party script.
- Cache on purpose, with explicit rules for what is public, what is per user,
  and how it is invalidated.
- On the backend, start from slow queries and work that belongs in a
  background job (see 11-production-operations/metrics).
- If it runs on phones, measure start time, scrolling on low-end devices and
  app size.
- Add a performance budget to CI where the stack supports it.
- Before adding a cache, check how often the same request really comes back.
  When data changes, write the source first and then delete the copy. Spread
  expiry times, so entries do not all expire together.

## Risks

- A personalised response cached by a shared cache and served to others.
- Stale caches after a deploy pointing at deleted assets.
- A good lab score while field data stays bad.
- Small code tweaks while one script or query costs more than all the rest.

## Deliverables

- Field data for key pages or screens, caching and media rules, the slowest
  queries with fixes, a budget in CI where possible.

## Done when

- Key pages meet the recognised "good" thresholds for loading,
  responsiveness and layout shift in field data, or the gap and cause are
  recorded.
- No authenticated response is cacheable by a shared cache.
- The top slow queries are fixed or explained.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
