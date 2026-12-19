---
status: done
guidance: 1
owner: you
approval: none
---

## Decision

Sentry for frontend and backend, one project, release set to the commit sha on
every deploy, source maps uploaded by the build. User id attached, never email.

Treated as errors, not just exceptions: invitation token rejected as expired or
revoked more than 5 times in an hour from one IP, Resend send failures, and any
RLS denial on `room_members` (a denial there means the client tried to read a
room it is not in, which is either a bug or a guessed id).

## Rationale

The leaderboard and room membership are where a silent bug costs trust, so RLS
denials are tracked as signals rather than filtered as noise.

## Evidence

- sentry.client.config.ts, sentry.server.config.ts
- next.config.ts: withSentryConfig, sourcemaps upload
- lib/db/rls-denied.ts: reports RLS denials to Sentry with the table name

## Notes

Test event thrown from /api/debug-sentry in production showed release sha and
user id. Route removed after.
