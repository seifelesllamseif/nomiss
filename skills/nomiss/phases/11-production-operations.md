# 11-production-operations: Production operations and observability

Fully written in the blueprint. Read each step's file. Most are `ongoing`:
done means set up and proven, not finished.

- **availability**: Look: uptime monitor, health endpoint; for an app, crash-free rate and store vitals (Play Console, App Store Connect). Missed when nothing checks from outside, or an app's crash-free rate is unknown.
- **service-levels**: Look: SLO docs or dashboards, error budget policy, uptime promises in terms. Ask: what targets matter to users, and what happens when one is missed? Missed when availability is measured but nobody has said what is good enough.
- **logs**: Look: host log retention, log drain, structured logs.
- **metrics**: Look: host analytics, APM, database metrics.
- **error-tracking**: Look: Sentry or similar init in every deployable (web, server, edge functions, workers, cron jobs, mobile app), source map and native symbol upload, release and build tags. Missed when a deployable, especially a payment or webhook path, reports to nothing, or mobile crashes lack version, build and update id.
- **model-monitoring**: (ml) Look: drift and data quality monitors, prediction logs with model version, outcome joins. Ask: how would you know the model got worse, and when do you retrain? Missed when the model is never compared with real outcomes.
- **background-jobs**: Look: job monitoring and failure alerts, every place a schedule is registered (host cron, pg_cron in migrations, provider dashboards), side effects inside webhook handlers and database triggers. `n/a` if there are no jobs. Missed when a schedule skips silently on a missing secret, hardcodes the production URL, or pushes are sent fire-and-forget from a trigger.
- **alerting**: Ask: what wakes you, and where does it go?
- **on-call**: Look: paging schedule, escalation policy, alert routes. Ask: who gets woken, who is next, and can they roll back alone? Missed when alerts go to a channel nobody watches at night.
- **incident-response**: Ask: when it breaks, what do you do first? Is it written down?
- **security-incidents**: Ask: if data leaks, who leads, what is preserved, and who must be told by when? Missed when the only plan is the outage plan.
- **secret-rotation**: Look: the secrets list, provider key pages for legacy keys still active, fallbacks between secrets in code. Ask: how is each secret rotated, by whom, and when was each last rotated? Missed when a server-only key ever reached a browser or repo and nobody can say it was rotated and the old one revoked.
- **backups-and-restore**: Ask: when did you last restore a backup, and how long did it take? Never done without a tried restore.
- **cost**: Look: plans in use. Ask: what is the monthly bill and what spikes it?
