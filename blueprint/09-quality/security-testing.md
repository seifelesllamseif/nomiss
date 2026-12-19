---
title: Security testing
version: 1
changeability: moderate
ongoing: true
depends_on: [06-architecture/security-and-privacy, 06-architecture/authorization, 08-implementation/api, 08-implementation/auth]
feeds: [08-implementation/api, 08-implementation/auth, 14-maintenance/security-patches]
concerns: [security, privacy]
---

## What breaks

An app nobody has tried as the wrong user lets one person reach another's data
through ordinary holes that were easy to check.

## Purpose

Test from the attacker's side: what can someone do who is not supposed to.
Most breaches in small apps come from a few ordinary holes, each checkable.

## Guidance

- ==Test access control first==: with two accounts, and two tenants if any, try
  every endpoint that takes an id with the other's ids, and signed out. If
  the client reaches the database directly, check every table's rules the
  same way.
- Check that sign-out and password changes end old sessions.
- Run a dependency audit and secret scan in CI and decide what blocks a merge.
  Rotate any secret found in history (11-production-operations/secret-rotation).
- List public endpoints, and check each validates input and has a rate limit
  that triggers.
- Check what a scanner sees: HTTPS only, security headers, cookie flags,
  CORS, nothing debug or private served publicly.
- If it accepts uploads, check them on the server and serve them so they
  cannot run as pages. If it has AI features, try prompt injection against
  what the model can reach (08-implementation/ai-features).
- Re-test after each fix. If it handles money, health or many people's
  personal data, consider an outside penetration test before launch.

## Risks

- Auditing dependencies while the real hole is a missing ownership check.
- Testing an environment whose access rules differ from production.
- Audit warnings piling up until all are ignored.
- Findings recorded and never fixed, or secrets deleted and never rotated.

## Deliverables

- Access control tests across users and tenants, audit and secret scanning in
  CI, a list of public endpoints with their limits, and a record of findings.

## Done when

- No endpoint or table lets one test user reach another's data, or an
  anonymous caller reach any.
- CI runs a dependency audit and secret scan, and blocks on the agreed level.
- Every finding is fixed and re-tested, or accepted in writing.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
