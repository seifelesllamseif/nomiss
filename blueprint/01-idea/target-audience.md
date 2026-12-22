---
title: Target audience
version: 1
changeability: hard
when: [users]
ongoing: false
depends_on: [01-idea/problem]
feeds: [02-discovery/user-interviews, 03-product-definition/personas, 05-design/accessibility, 06-architecture/personal-data, 08-implementation/localization]
concerns: [privacy, accessibility]
---

## What breaks

Building for the wrong user, or for everyone, gives a product the people who
actually use it cannot work with.

## Purpose

Who the users are decides much of the stack: platform, languages, laws,
devices. Naming them early, and who is excluded, makes those choices on
purpose.

## Guidance

- Name a group narrow enough that you can say where to find some of them.
- Write ==who it is not for==; exclusions let you skip features and compliance
  work.
- Record the facts that shape the build: devices, connection, languages and
  scripts, countries, comfort with technology.
- Note if the buyer and the user differ; that means roles and separate screens
  from the start.
- Check for regulated or vulnerable users and the rules they bring.
- Note known accessibility needs.
- For an existing product, compare the audience the product addresses with who
  actually signs up.

## Risks

- "Everyone" as the audience, so nothing can be ruled out.
- The main device or context found only after launch.
- Buyer and user treated as one, so permissions and billing are rebuilt.

## Deliverables

- The audience and its exclusions, the facts that shape the build, buyer
  versus user, and any regulated groups.

## Done when

- You can name where to find ten people in the audience.
- The exclusions are written and at least one rules out a feature or platform.
- Devices, languages and countries are recorded, or marked as unknown.
- Children, health or financial data are confirmed in or out.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
