---
status: done
key: true
owner: you
approval: none
---

## Decision

Ship the core loop only: rooms, challenges, tasks, self-reported completion, progress and a leaderboard.

In: accounts and profiles, private rooms with invitations, public challenge discovery, challenge creation, tasks and targets, self-reported completion, personal and room progress, simple points and a leaderboard, basic notifications, privacy settings. Deferred: GPS, wearable and photo verification, AI-generated challenges, direct messages, payments, complex ranking, a social feed, automated moderation.

## Rationale

A challenge is the shared commitment, a task is an activity inside it. Public challenges bring moderation, spam and abuse risk, so reporting, blocking and ownership controls ship with the MVP even though automated moderation does not.

## Evidence

- docs/mvp-scope.md
