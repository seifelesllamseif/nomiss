---
status: done
key: true
owner: you
approval: none
---

## Decision

One modular monolith, no microservices.

One Next.js app with modules for accounts, rooms, challenges, tasks, progress and notifications. Sensitive logic (scoring, membership, invitations) runs on the server or in Postgres, never trusted from the client. No microservices, no Redis and no load balancer until a measured need appears.

## Evidence

- src/modules/
