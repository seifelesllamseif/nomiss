---
title: Security testing
version: 4
changeability: moderate
when: [users, critical]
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

- ==Test access control first==, automated in CI with two identities (see
  09-quality/access-control-testing). If the client reaches the database
  directly, check every table's rules with only the public key too.
- Run a dependency audit and secret scan in CI and decide what blocks a merge.
  Rotate any secret found in history (11-production-operations/secret-rotation).
- List public endpoints, and check each validates input and has a rate limit
  that triggers.
- Check what a scanner sees: HTTPS only, security headers, cookie flags,
  CORS, nothing debug or private served publicly: env files, the repository
  folder, backups, source maps.
- If it accepts uploads, check them on the server and serve them so they cannot
  run as pages. If it has AI features, try prompt injection against what the
  model can reach (08-implementation/ai-features), changing the attack as it
  fails, and again on each new model or prompt.
- Try to break every new feature and code change before it merges: as the
  wrong user, with hostile input, too much of it, and in the wrong order. Let
  someone who did not write it do that, an agent on another model if agents
  review.
- Run a whole review before each launch. An automated or agent review finds
  different holes on each run: run it more than once, and have a separate
  reviewer confirm or dismiss each finding before acting on it.
- Re-test after each fix. If it handles money, health or many people's
  personal data, consider an outside penetration test before launch.

## Risks

- Auditing dependencies while the real hole is a missing ownership check.
- Testing an environment whose access rules differ from production.
- Audit warnings piling up until all are ignored.
- Findings recorded and never fixed, or secrets deleted and never rotated.
- One review treated as complete, when another run would have found other
  holes, or its unchecked findings sending the fixes the wrong way.

## Deliverables

- Access control tests across users and tenants, audit and secret scanning in
  CI, a list of public endpoints with their limits, and a record of findings.

## Done when

- No endpoint or table lets one test user reach another's data, or an
  anonymous caller reach any.
- CI runs a dependency audit and secret scan, and blocks on the agreed level.
- Every finding is fixed and re-tested, or accepted in writing.
- Every feature and code change since the last release was tried against by
  someone who did not write it, and each finding was confirmed or dismissed by
  a second check.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
