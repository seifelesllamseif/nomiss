---
title: Discovery and validation
nodes: [user-interviews, market-research, user-needs, user-workflows, validation-experiments, technical-feasibility, business-feasibility, risks, unknowns, go-or-stop]
---

## Purpose

Discovery tests the idea against reality before the architecture is built
around it. It talks to real users, looks at what others built, tries the
riskiest technical parts for real, and writes down what could go wrong and
what is still unknown. It is the cheapest point in the project to find out the
idea is wrong.

Skipped, the facts it would have found still arrive, just later: how much data
users have, which devices they use, the provider API that cannot do what the
concept needs. By then they arrive as bug reports, rewrites and migrations.

## How the nodes fit

- **Learn from people**: user interviews, market research.
- **Turn it into needs**: user needs, user workflows.
- **Test the weak spots**: validation experiments, technical feasibility,
  business feasibility.
- **Track what is left**: risks, unknowns.
- **Decide**: go or stop, with the reason written down.

Business feasibility is usually `deferred` or `n/a`, because pricing and the
business model are outside v1; its engineering share, what one user costs to
serve, is still worth writing down. Interviews, market research, risks and
unknowns are `ongoing`: they stay open as the project learns more.

## Feeds back to

Discovery mostly sends work back to the idea: an interview or experiment that
breaks an assumption means rewriting assumptions, the problem or the concept.
Risks and unknowns stay open into architecture, where each should end up as a
decision record or an answered question.
