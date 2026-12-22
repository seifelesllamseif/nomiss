---
title: Abuse prevention
version: 1
changeability: moderate
ongoing: true
needs: [accounts, user-content, payments]
when: [public]
depends_on: [06-architecture/threat-model, 08-implementation/auth, 08-implementation/admin]
feeds: [11-production-operations/cost, 11-production-operations/alerting]
concerns: [security, cost, risk]
---

## What breaks

Anything free, public or posted by users gets abused once found: fake
accounts, spam, scraping, fraud, and bills nobody approved.

## Purpose

Abuse is normal use by the wrong people. Plan for it wherever the product
gives something away, pays per call, or shows one user's content to others.

## Guidance

- List what can be abused: sign-up, free tiers and trials, invites, messages
  and email the product sends, paid third-party calls, uploads, public pages,
  search.
- Rate limit each one per account, per device or network, and overall.
- Add sign-up friction only where abuse appears or costs money: email or phone
  checks, a challenge, a wait before costly actions.
- Cap what one account can spend, and ==alert when abuse runs up cost==.
- If users post content others see, let users report and block, send reports
  to a review queue, and decide what is removed and how fast.
- Give moderators tools that act and record: who did what to which account or
  content, and why. Let users appeal.
- Watch payments and referrals for fraud: stolen cards, self-referral,
  repeated trials.
- Make limits and bans adjustable without a deploy.

## Risks

- A free tier or open endpoint used as someone else's free compute.
- The product sending spam for abusers and losing its sender reputation.
- Moderation by direct database edits, with no record and no appeal.
- Friction so heavy that real users leave.

## Deliverables

- The list of what can be abused, a limit on each, spend caps and alerts, and
  for user content a report, block and review flow with an audit trail.

## Done when

- Every item on the list has a limit, tested by going past it.
- A scripted burst of sign-ups or paid calls is stopped and raises an alert.
- A reported item reaches the review queue, and the moderator's action is
  recorded.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
