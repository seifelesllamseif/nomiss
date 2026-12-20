---
title: Email delivery
version: 2
changeability: moderate
ongoing: true
needs: [email]
depends_on: [08-implementation/notifications, 07-foundations/first-deploy]
feeds: [11-production-operations/alerting]
concerns: [risk, privacy]
---

## What breaks

Mail the provider reports as sent lands in spam, and sign-up, resets and
receipts fail without any error.

## Purpose

Sending is one call. Reaching the inbox is a separate job that fails quietly.

## Guidance

- Send from your own domain, on a subdomain kept apart from the main one.
- ==Set up SPF, DKIM and DMARC== for it. Start DMARC in report mode, then tighten.
- Handle bounce and complaint events and keep a suppression list (see
  08-implementation/webhooks).
- Keep transactional and marketing mail on separate streams. Marketing needs
  consent and one-click unsubscribe.
- Start approvals early: domain verification, the provider's review before it
  allows production sending, and any sender registration can take days to
  weeks.
- Know the provider's sending limits and queue sends.
- Keep non-production environments from emailing real people.

## Risks

- Missing authentication records, so mail lands in spam unnoticed.
- A marketing send that gets the domain blocked, taking transactional mail
  with it.
- Hitting a sending limit during a launch.
- Staging emailing real users from copied data.

## Deliverables

- An authenticated sending domain, bounce and complaint handling with a
  suppression list, separate streams, and queued sending within known limits.

## Done when

- A test email to the major inbox providers arrives in the inbox, with SPF,
  DKIM and DMARC passing in its headers.
- A hard bounce adds the address to the suppression list.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
