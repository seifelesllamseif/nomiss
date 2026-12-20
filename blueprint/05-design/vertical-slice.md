---
title: Vertical slice
version: 1
changeability: moderate
ongoing: false
for: [game]
depends_on: [05-design/prototypes, 03-product-definition/mvp, 02-discovery/go-or-stop]
feeds: [03-product-definition/scope-boundaries, 03-product-definition/prioritization, 06-architecture/technology-selection, 05-design/design-approval]
concerns: [risk, cost]
---

## What breaks

Full production starts on a core loop nobody proved fun and a content plan
nobody timed, and the game runs out of money or players.

## Purpose

A game has two questions a design document cannot answer: is it fun, and how
long does it really take to make. A first playable answers the first, a
vertical slice at final quality the second, before the team scales up.

## Guidance

- Build a first playable to answer one question: is the core loop fun to
  repeat. Placeholder art is enough.
- Watch players outside the team play it, and note where they lose interest
  (see 05-design/usability-testing).
- Then build a vertical slice: a short piece of the game at final quality in
  art, audio, feel and performance on target hardware.
- ==Time every piece of content== made for the slice, and multiply out to the
  full game to check scope and budget.
- Include the hard parts, such as the heaviest scene on the weakest target
  hardware and saving, not only the showcase moment.
- Decide from it: continue, cut scope, change the loop, or stop, and record
  why (see 02-discovery/go-or-stop).
- Decide which slice code is kept; kept code is reviewed as production code.

## Risks

- A loop assumed fun because the team enjoys playing it.
- A polished showcase hiding how long content really takes.
- Production starting with a scope the slice showed is unaffordable.

## Deliverables

- A first playable with what playtests showed, a vertical slice at final
  quality, measured production time per content type, and the decision taken.

## Done when

- Players outside the team have played the first playable, and their
  reactions are recorded.
- The slice runs at final quality on the lowest target hardware.
- Full-game scope is estimated from measured content times, and the decision
  is recorded.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
