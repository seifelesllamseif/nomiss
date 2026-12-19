---
title: Email delivery
version: 1
changeability: moderate
ongoing: true
depends_on: [08-implementation/notifications, 10-deployment/dns]
feeds: [11-production-operations/alerting]
concerns: [risk, privacy]
---

## Purpose

Sending an email is one API call. Getting it into the inbox, not spam, is a
separate job, and it fails quietly: the provider says "sent", the user never
sees it, and sign-up or password reset is broken for them without any error.

## Guidance

- Send from your own domain, not the provider's shared one, and use a
  subdomain for sending (for example `mail.example.com`) so its reputation is
  kept apart from your main domain.
- Set up SPF, DKIM and DMARC for the sending domain. Major inbox providers now
  reject or junk mail without them. Start DMARC at `p=none` with reports, then
  tighten.
- Handle bounces and complaints: receive the provider's events (they are
  webhooks), stop sending to addresses that hard-bounce or complain, and keep a
  suppression list. Repeatedly sending to dead addresses damages your
  reputation for everyone.
- Keep transactional mail (receipts, resets, sign-in links) apart from
  marketing: different streams or subdomains, so a marketing complaint spike
  cannot block password resets.
- Marketing mail needs consent and a working one-click unsubscribe.
- Know the provider's limits: sends per second and per day, and what happens
  when you hit them. Queue sends instead of firing them all at once.
- Use a sandbox or test address in non-production environments, so tests
  cannot email real people.

## Risks

- Missing DKIM or DMARC, so mail lands in spam and nobody notices.
- A marketing send that triggers complaints and gets the shared domain
  blocked, taking transactional mail with it.
- Hitting a daily limit during a launch, so sign-up emails stop.
- Staging emailing real users from copied data.

## Deliverables

- A sending domain with SPF, DKIM and DMARC records.
- Bounce and complaint handling with a suppression list.
- Separate streams for transactional and marketing mail.
- Known provider limits, and queued sending.

## Done when

- A test email to Gmail and Outlook arrives in the inbox, and its headers show
  SPF, DKIM and DMARC passing.
- A hard bounce adds the address to the suppression list.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
