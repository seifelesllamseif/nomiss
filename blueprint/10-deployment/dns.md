---
title: Domain and DNS
version: 1
changeability: moderate
ongoing: true
depends_on: [10-deployment/production-infrastructure]
feeds: [10-deployment/tls, 10-deployment/accounts-and-access, 08-implementation/email-delivery, 08-implementation/deep-links]
concerns: [security, risk]
---

## What breaks

A domain that lapses or is mismanaged takes email, sign-in links and the whole
product down at once, and may be lost for good.

## Purpose

The domain is the one piece nobody can rebuild; everything users saved or
receive hangs off it.

## Guidance

- Write down the registrar and the DNS host, their accounts, and two people
  with access (see 10-deployment/accounts-and-access).
- Turn on ==auto-renew with a working card==, the registrar lock, and renewal mail
  to an address the team reads.
- Keep the records in the repo, exported or as code, with a note on what each
  non-obvious one is for.
- Remove records pointing at things you no longer run, to prevent subdomain
  takeover.
- Set mail authentication for every domain that sends mail, and a deny-all
  policy on domains that send none (see 08-implementation/email-delivery).
- Pick one canonical host and redirect the others.
- Lower record lifetimes before a move and raise them after.

## Risks

- Renewals failing silently to an old card or address.
- A dangling record turned into a phishing page on your subdomain.
- Deleting an unexplained verification record and breaking a service.
- A hurried change with no record of the old value.

## Deliverables

- Registrar, DNS host, accounts and access written down; the zone in the repo
  with notes.

## Done when

- Auto-renew and the registrar lock are on, and two people can log in to the
  registrar and the DNS host.
- Every record points at something that exists and is still in use.
- Mail-sending domains pass mail authentication checks.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
