---
title: Admin and back office
version: 1
needs: [backend, accounts, payments, user-content, webhooks]
when: [money, team, critical, scale]
changeability: moderate
ongoing: true
depends_on: [06-architecture/authorization, 08-implementation/backend, 08-implementation/database]
feeds: [12-analytics-feedback/support, 09-quality/security-testing]
concerns: [security, privacy, risk]
---

## What breaks

Without safe admin tools, manual fixes happen by hand in the production
database, with no check and no record of who changed what.

## Purpose

Someone will have to fix things by hand. This step decides how, and makes
those tools as safe as the rest of the app.

## Guidance

- List the manual fixes and content edits staff will need, and give each a
  tool instead of the database console or a code change.
- ==Check the admin role on the server== for every admin route and action. A
  hidden link protects nothing.
- Give each staff member their own account, with only the rights their job
  needs, behind two-factor sign-in.
- Log every admin action: who, what, on which record, before and after.
- Make destructive and bulk actions hard to do by accident: confirm, preview
  what they will hit, soft delete where possible.
- If you offer impersonation, log it, show it on screen, and block payments
  and password changes during it.
- Show staff only the personal data each task needs. Keep any fix that still
  needs a raw query in a runbook, tried read-only first.
- Have the server refuse a single action that touches far more than usual, or
  takes a running service below what it needs.

## Risks

- Admin endpoints protected only by the UI.
- Console edits with no record, drifting from what the code expects.
- A shared admin login still known by people who left.
- A bulk action run on the wrong filter.

## Deliverables

- A list of manual operations and their tools, server-checked admin routes
  with two-factor sign-in, an audit log, a runbook for raw fixes.

## Done when

- A signed-in non-admin calling each admin endpoint directly is refused.
- Every staff member with admin access has their own account.
- An admin action shows in the audit log with who did it and what changed.
- The common support fixes need no database console.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
