---
title: TLS and HTTPS
version: 1
changeability: easy
ongoing: true
depends_on: [10-deployment/dns, 10-deployment/production-infrastructure]
feeds: [11-production-operations/availability, 11-production-operations/alerting]
concerns: [security]
---

## What breaks

A certificate that stops renewing shows users a full-page warning, and they
leave.

## Purpose

Every request is encrypted, and certificates keep renewing without anyone
thinking about it. Where the host does this, the step is a line saying so; the
work is the edges it does not cover.

## Guidance

- Record who issues and renews each certificate, and for any you manage
  yourself, ==how renewal fails loudly==.
- Cover every hostname users or providers reach, including APIs and webhook
  endpoints.
- Redirect HTTP to HTTPS everywhere; add strict transport security only once
  every subdomain serves HTTPS, since it is slow to undo.
- If you restrict which authorities may issue for the domain, include the
  host's.
- Encrypt internal hops too: database, cache, internal services.
- Avoid certificate pinning in installed apps unless there is a rotation plan.
- Remove mixed content.

## Risks

- A self-managed certificate expiring because renewal broke silently.
- An issuer restriction that blocks the host's renewal.
- Strict transport security on a domain where a subdomain still needs HTTP.

## Deliverables

- Issuer and renewal per hostname, HTTPS redirects, and expiry monitoring for
  any certificate the host does not renew.

## Done when

- Every hostname in DNS serves a valid certificate, and plain HTTP redirects to
  HTTPS.
- The database connection from production requires TLS.
- Any certificate not renewed by the host has an expiry alert, tested once.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
