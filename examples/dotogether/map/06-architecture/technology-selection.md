---
status: done
key: true
stack: [Next.js, Supabase, PostgreSQL, Resend, PostHog, Sentry]
owner: you
approval: none
---

## Decision

Next.js web app on Supabase, with managed services for everything else.

The web app is installable as a PWA. Supabase provides Postgres, auth and storage. Resend for transactional email, PostHog for product analytics, Sentry for errors, managed hosting. Native apps deferred.

## Rationale

One language and one deploy for a solo build, with managed services for everything that is not the product. Each choice can be swapped later without touching the data model, except Supabase, which is the one to be sure of.

## Evidence

- package.json
- supabase/config.toml
