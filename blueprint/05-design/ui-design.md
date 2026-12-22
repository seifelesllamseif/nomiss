---
title: UI design
version: 2
changeability: moderate
ongoing: true
for: [web, mobile, desktop, game, extension]
when: [users]
depends_on: [05-design/wireframes, 05-design/prototypes, 03-product-definition/non-functional-requirements]
feeds: [05-design/design-system, 05-design/responsive-behavior, 08-implementation/frontend]
concerns: [accessibility]
---

## What breaks

Visual values typed straight into components turn every rebrand, theme or
state fix into a search through the whole codebase.

## Purpose

Turn wireframes into the final look as decisions the code applies everywhere:
tokens, component states and rules, not pictures to copy.

## Guidance

- Express visual choices as tokens ==named by role, not by value==, so a theme
  changes values, not components.
- Design every state the code renders, focus especially.
- Check contrast against the target while picking colors, not after.
- Design with real, awkward content: long and translated text, right-to-left if
  needed, large numbers, missing images.
- Decide dark mode now, even if the answer is no.
- Check font and icon licenses, and load only the weights you use.
- Keep design files in a workspace the team owns, not a personal account, and
  link each core screen or flow from the project map; the tokens in code are
  the source developers use.
- Record which tool holds the designs and who can open them, and keep an
  export where access could end with a person or a subscription.

## Risks

- Raw colors and sizes scattered through components.
- Mockups with only the default state, so the rest is improvised.
- A palette that fails contrast, found after launch.
- Designs drawn with short text that break with real data or another language.
- Designs in one person's account, gone when they leave or stop paying.

## Deliverables

- Final designs for the core screens with all states, linked from the project
  map; tokens defined in code; a dark mode decision.

## Done when

- Colors, type sizes and spacing in components come from tokens, with no raw
  values outside the theme, or only documented exceptions.
- Every interactive element has a visible focus state.
- Someone on the team who did not make the designs opens every core screen
  from its link in the map.
- Text and essential icon colors pass the contrast target.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
