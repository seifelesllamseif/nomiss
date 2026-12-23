---
title: Development environment and foundations
nodes: [repository, branching, conventions, project-structure, dev-environment, environments, env-and-secrets, coding-agents, local-services, ci-foundations, first-deploy, migrations, logging, tooling]
---

## Purpose

Foundations are the setup every line of code runs on: the repository, how work
reaches main, the rules tools enforce, how a fresh clone becomes a running app,
which environments exist and how config and secrets reach them. They are cheap
at the start and disruptive to fix later, when there is history to rewrite and
habits to change.

Skipped, the gaps show up as daily friction and then as accidents: "works on my
machine", an unreviewed push to main that ships, a staging that shares
production's database, a key in the repo, a database nobody can rebuild from
the migrations, logs nobody can search during the first outage.

## How the nodes fit

- **Where code lives**: repository, branching, conventions, project structure.
- **Running it locally**: development environment, local services, tooling.
- **Keeping environments apart**: environments, environment variables and
  secrets.
- **Who else writes the code**: coding agents, what they reach and what they
  must show.
- **Checks and history**: CI foundations, migrations, logging.
- **Proving the road**: first deploy, a trivial version of the real app on the
  real host and domain.

Several nodes have a later counterpart: migrations become production
migrations, logging becomes production logs, secrets become production secrets.
This phase sets them up; deployment and operations make them safe in
production.

## Feeds back to

Findings here usually come from later: a release that only works from one
laptop, a restore that cannot rebuild the schema, a preview build pointed at
the wrong environment. Each sends work back to the matching foundation, and
documentation upkeep sends you back to the development environment when the
README stops being true.
