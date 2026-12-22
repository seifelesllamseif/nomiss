---
title: Minimum viable product
version: 1
changeability: moderate
when: [users, money]
ongoing: false
depends_on: [03-product-definition/vision, 03-product-definition/prioritization]
feeds: [03-product-definition/scope-boundaries, 06-architecture/system-design, 10-deployment/launch-approval]
concerns: [risk]
---

## What breaks

Cutting quality instead of features to launch sooner lets real users hit
failures nobody sees or can fix.

## Purpose

The smallest version a real user gets value from. Minimum applies to
features, not quality.

## Guidance

- Define it by one or two jobs a user can finish end to end.
- Write what "worth launching" means and how it is measured; event tracking
  captures it from the first release.
- ==Keep the non-negotiables==: secure authentication, server-side
  authorization, backups, error tracking, account deletion where required,
  and payment correctness if money moves.
- Cut breadth, not depth. Manual work behind the scenes is a fair way to stay
  small.
- Write down each deliberate shortcut as a later task.
- Check it against the code; if written and built differ, update one.
- Usually a key decision for the project map.

## Risks

- An MVP that keeps growing and never launches.
- Cutting quality instead of scope.
- A version so thin nobody can finish the job it tests.
- Shortcuts with no record, so temporary becomes permanent.

## Deliverables

- The jobs it lets a user finish, the success signal, the non-negotiables,
  and the shortcuts with follow-ups.

## Done when

- A new user can complete the core job end to end on the built product.
- The success signal is defined and being tracked.
- Authentication, server-side authorization, backups and error tracking are
  in place, or the reason one is not is written down.
- Every deliberate shortcut is listed with a follow-up.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
