---
title: Conversion
version: 2
changeability: easy
when: [money]
ongoing: true
depends_on: [12-analytics-feedback/funnels, 08-implementation/auth, 08-implementation/payments]
feeds: [13-growth/experimentation, 05-design/user-flows, 13-growth/iteration]
concerns: []
---

## What breaks

A signup or checkout that loses what the visitor was doing, or fails without an
error, reads as users losing interest.

## Purpose

Conversion is visitor to user, and free to paying. Much of the drop is code: a
slow page, a form that loses input, an error nobody sees.

## Guidance

- Define each conversion step as a pair of events and know the rate.
- Keep the visitor's state and input across signup, and return them to what
  they were doing.
- ==Ask only for what is needed now==; ask for the rest later.
- Make forms fill automatically, show errors by the field, and keep input on
  failure; check the verification email arrives (see
  08-implementation/email-delivery).
- Show only testimonials, reviews, ratings, logos and results that are real,
  from people who agreed to be shown. A prototype's samples are placeholders
  (see 08-implementation/frontend).
- Take every number on a public page from its source when the page is built
  or loaded: counts from the data, the year from the current date. A round
  figure rounds down from the live count. One that cannot be live names its
  source and the date it was checked.
- Report failed signups and payments to error tracking with a reason.
- Measure speed on landing and signup pages on mobile (see
  13-growth/performance-optimization).
- Change one thing at a time, ideally as an experiment (see
  13-growth/experimentation).

## Risks

- A drop blamed on marketing when a deploy broke signup on one platform.
- Bot signups inflating the rate.
- Dark patterns that convert now and cost trust and refunds later.
- Raising signups while activation falls.
- Sample testimonials or invented figures from a prototype shipped as real.
- A count or year typed into the page that goes stale while it still reads as
  current.

## Deliverables

- Events and a rate per conversion step, state kept across signup, failures
  reported with a reason, and a source for every testimonial and figure on
  public pages.

## Done when

- The visitor-to-user rate, and if paid the user-to-customer rate, can be
  stated from the data.
- Starting an action logged out, signing up and returning lands the user back
  on it with input intact.
- A forced signup failure shows up in error tracking.
- Every testimonial, logo and figure on public pages traces to a real source,
  and no count or year on them is typed in by hand.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
