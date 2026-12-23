---
title: Quality assurance
nodes: [unit-testing, integration-testing, e2e-testing, functional-testing, regression-testing, accessibility-testing, compatibility, performance-testing, model-evaluation, ai-answers, access-control-testing, security-testing, acceptance-testing, bug-triage]
---

## Purpose

Quality checks that the product does what was asked, keeps doing it after every
change, and holds up for people and devices the team does not use. Its output
is not a coverage number but checks that can say no, so a release is safe
because something looked, not because nobody complained yet.

Skipped, "tested" means "I clicked around". The same corners are missed every
release, fixed bugs come back, one user can reach another's data because nobody
tried, and slow pages lose users who never report it.

## How the nodes fit

- **Automated layers**: unit testing, integration testing, end-to-end testing.
- **Against the requirements**: functional testing, acceptance testing.
- **Keeping it fixed**: regression testing, bug triage.
- **For everyone, on everything**: accessibility testing, compatibility,
  performance testing, security testing.
- **Nobody reaches what is not theirs**: access control tests, automated with
  two identities.
- **Models**: model evaluation, for a project that trains its own; checking AI
  answers, for one that calls somebody else's.

Every node is `ongoing`: the checks run on every change or every release, and
the CI from foundations is what lets the automated ones block a bad change.

## Feeds back to

Most findings go back to implementation: a failing integration or security test
to the API, backend or auth, an accessibility or compatibility failure to the
frontend. Some go further: a performance limit to scalability in architecture,
an accessibility problem in a shared component to the design system. Bug triage
decides where each one goes and how urgently.
