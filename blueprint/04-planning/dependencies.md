---
title: Dependencies
version: 1
changeability: easy
when: [money, client, team]
ongoing: true
depends_on: [04-planning/milestones, 04-planning/resources, 02-discovery/risks]
feeds: [02-discovery/risks, 06-architecture/integrations, 08-implementation/payments, 10-deployment/release-checklist]
concerns: [risk]
---

## What breaks

A launch waits on an approval, a review or someone else's work that nobody
asked for in time.

## Purpose

List what the plan waits on outside the team's control, and start it early.
These are dependencies of the plan; 06-architecture/integrations covers how the
code depends on outside services.

## Guidance

- List each outside party the plan waits on: provider account and business
  verification, store and platform review, certification, legal review, other
  teams' work, hardware supply, and client decisions or content.
- For each, write what is needed, from whom, and which milestone is blocked
  without it.
- ==Start the slow ones first==; approvals and reviews often take longer than
  the build they gate.
- For each critical one, write the fallback: another provider, a manual
  process, or cutting the feature.
- Check what each outside party may refuse, and what a refusal changes in the
  plan.
- Write the order between milestones and between people, so parallel work
  does not wait on itself.
- Keep the status of each one where the team sees it, with who chases it.

## Risks

- Account verification started after the feature is built, holding the launch.
- A store or platform rejection that needs a redesign.
- A client decision that blocks a milestone with nobody chasing it.

## Deliverables

- A list of outside dependencies with owner, what each blocks, fallback and
  status.

## Done when

- Every outside dependency names the milestone it blocks and who chases it.
- The slow approvals and reviews have been started.
- Each critical dependency has a fallback, or the risk is accepted in
  writing.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
