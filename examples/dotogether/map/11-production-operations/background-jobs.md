---
status: n/a
guidance: 1
owner: you
approval: none
---

## Decision

No job queue in the MVP: invitation and notification emails send inline in the
request through Resend. Revisit when reminders or digests arrive.

## For the blueprint

Inline sends fail as silently as jobs do: the request succeeds, the email never
arrives. The background-jobs guidance should say that "no queue" does not mean
"nothing to monitor", and point inline sends at error tracking.
