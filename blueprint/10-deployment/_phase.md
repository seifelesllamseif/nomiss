---
title: Deployment and release
nodes: [deployables, production-infrastructure, dns, accounts-and-access, tls, environment-config, release-pipeline, containers, release-integrity, migrations, production-secrets, backups, staged-rollout, rollback, release-notes, release-checklist, package-publishing, app-versioning, signing-keys, app-store, ota-updates, auto-update, firmware-updates, platform-certification, hardware-certification, legal-pages, vulnerability-reports, early-access, launch-approval, release-retrospective]
---

## Purpose

Deployment gets the product from a merged change to real users, and makes that
road safe to use again. It covers everything that ships, the accounts and
infrastructure it runs on, the domain and certificates in front of it, and how
each release goes out and, when needed, comes back.

Skipped or done by hand, what is live depends on who deployed last and from
which laptop. A preview build points at the production database, a migration
breaks the version still running, a domain lapses on an expired card, a signing
key is lost and the app can never be updated. These failures hit every user at
once.

## How the nodes fit

- **What ships and where**: everything that ships, production infrastructure,
  domain and DNS, accounts and access, TLS and HTTPS.
- **Set up for production**: environment configuration, production secrets,
  backups.
- **How a release goes out**: release pipeline, containers, release integrity,
  production migrations, staged rollout, rollback, release notes, release checklist.
- **Published packages**: package publishing, for a library or command-line
  tool.
- **Installed apps**: app versioning, signing keys and store credentials, app
  store release, over-the-air updates, auto-update for desktop apps, firmware
  updates for devices; each is `n/a` without an app that uses it.
- **Approved to ship**: platform certification for games, hardware
  certification for devices.
- **Ready for outsiders**: vulnerability reports, early access with a small
  group before going wide.
- **Saying go**: legal pages, launch approval.
- **After each release**: release retrospective, so what went wrong changes
  how the next one goes out.

## Feeds back to

A release that cannot be configured cleanly points back to foundations:
environments, secrets, migrations. App store review sends work back to
authentication flows, payments and personal data when it asks for account
deletion, purchase rules or data disclosures. A deployable nobody listed goes
back to infrastructure in architecture.
