---
title: Project structure
version: 1
changeability: moderate
ongoing: false
depends_on: [06-architecture/architecture-pattern, 07-foundations/repository]
feeds: [07-foundations/tooling, 08-implementation/documentation, 10-deployment/deployables]
concerns: [knowledge-transfer, security]
---

## What breaks

A muddled layout leads to duplicate code fixed in one place only, and server
code leaking into the client.

## Purpose

The layout is the first map anyone reads. It should say where a feature lives
and where new code goes.

## Guidance

- Follow the framework's conventions first.
- Group code one way, by feature or by type, and keep to it.
- Keep ==server-only code apart from client code==, with the boundary enforced by
  the build.
- In a monorepo, keep deployables apart from shared packages, each app
  buildable on its own. The list of apps starts 10-deployment/deployables.
- Keep generated code in one marked place and never edit it by hand.
- Decide once where tests, scripts, migrations and docs live, and describe
  non-obvious top-level folders in the README.
- Delete dead folders.

## Risks

- Server code imported into the client, shipping a secret with it.
- Two folders doing the same job, so a fix lands in only one.
- An old app folder still deployed by a forgotten hook.
- Generated files edited by hand, then overwritten.

## Deliverables

- A layout that follows the framework and is grouped one way, an enforced
  server/client boundary, and README lines for non-obvious folders.

## Done when

- Every top-level folder is either obvious from its name or described in the
  README, and none is dead.
- Importing a server-only module into client code fails the build.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
