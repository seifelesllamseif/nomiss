---
title: TLS and HTTPS
version: 2
changeability: easy
key: true
when: [users, money, critical]
ongoing: true
depends_on: [10-deployment/dns, 10-deployment/production-infrastructure]
feeds: [11-production-operations/availability, 11-production-operations/alerting]
concerns: [security]
---

## What breaks

A certificate that stops renewing, or a redirect loop between proxies, takes
the site down for everyone who opens it.

## Purpose

Every request is encrypted, and certificates keep renewing without anyone
thinking about it. Where the host does this, the step is a line saying so; the
work is the edges it does not cover.

## Guidance

- Record who issues and renews each certificate, and for any you manage
  yourself, ==how renewal fails loudly==.
- On a server you run yourself, renewal is yours: run one real renewal, not
  only the schedule. Renewal over plain HTTP fails while something else holds
  that port, and the server must reload to serve the new certificate.
- Alert on expiry early enough to fix it with nobody around. With HTTPS
  forced, an expired certificate takes the whole site down, not one warning.
- Cover every hostname users or providers reach, including APIs and webhook
  endpoints.
- Decide which one layer ends TLS and redirects to HTTPS: the CDN or proxy in
  front, the host's own proxy, or your web server. Two layers that each
  redirect, or a proxy that speaks plain HTTP to an origin that redirects to
  HTTPS, loop forever. Record which DNS records go through a proxy and which
  point straight at the server.
- Behind a proxy, encrypt from the proxy to the origin with a certificate the
  proxy verifies.
- Redirect HTTP to HTTPS everywhere; add strict transport security only once
  every subdomain serves HTTPS, since it is slow to undo.
- If you restrict which authorities may issue for the domain, include the
  host's.
- Encrypt internal hops too: database, cache, internal services.
- Avoid certificate pinning in installed apps unless there is a rotation plan.
- Remove mixed content.
- After any DNS change, check that renewal still works for every name the
  certificate covers.

## Risks

- A self-managed certificate expiring because renewal broke silently: its
  port taken, or the server never reloaded.
- Two proxies, or a proxy and the origin, redirecting each other in a loop.
- An issuer restriction that blocks the host's renewal.
- Strict transport security on a domain where a subdomain still needs HTTP.

## Deliverables

- Issuer and renewal per hostname, the one layer that ends TLS and redirects,
  which records go through a proxy, and expiry monitoring for any certificate
  the host does not renew.

## Done when

- Every hostname in DNS serves a valid certificate, and plain HTTP redirects to
  HTTPS.
- Every hostname, opened over HTTP and over HTTPS, ends at its page with no
  redirect loop.
- Any certificate you renew yourself has been renewed for real once, and the
  server served the new one.
- The database connection from production requires TLS.
- Any certificate not renewed by the host has an expiry alert, tested once.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
