---
status: done
by: claude
guidance: 1
---

## Decision

nomiss's own map is the one place its decisions are recorded: a step's Decision says what was decided, its Rationale why and what was turned down.

- Every decided step that is hard to change later has a Rationale that names what was turned down and what would reopen it. A step that is easy to change gets one only where someone would question it.
- A reversed decision is rewritten in its step, and the old one moves to what was turned down, with why. The words it had stay in git, which the map shows as History.
- "Weighed later" marks an option the history does not show: it was compared on 2026-12-23, not when the choice was made.
- CHANGELOG.md says what changed in each release, not why it was decided.
- CONTRIBUTING.md tells contributors where to look, under Why it is as it is, and code that would look odd points at its step (Cargo.toml).

## For now

- The reasons for the 14 older decisions that are hard to change were written afterwards, from the code, the history and the docs, and wait for the owner to correct them. Could be: only what the history proves, with the reason left open; the owner tells the reasons and an agent writes them down
- A reversed decision is rewritten in its step and git keeps the old words. Could be: a numbered file for each decision that is never edited; a dated list of old decisions in the step

## Rationale

People and agents read the step before they change something, so the reason has to be there and not in a second place that can disagree.

Turned down:

- A folder of numbered records: a second copy of each decision, which nobody would keep in step with the map.
- Commit messages and the changelog alone: they say what changed, and seldom what else was possible.

What would reopen this: several people deciding at once, who need to see a decision proposed before it holds.

## Evidence

- CONTRIBUTING.md
- Cargo.toml
- tests/records.rs
- Holds: Every step marked `changeability: hard` that the project has decided has a record, or a Decision and Rationale in the map, naming the options rejected. Checked: of the hard steps in blueprint/, the 15 with a Decision in map/ were read one by one. 14 name what was turned down; the last, 04-planning/delivery-agreement, is n/a and says there was nothing to choose. `cargo test --locked --test records` fails when one has no Rationale; that it names options is for the reviewer to see. Traced in git: the Node version (68299a7, 53635c8), the npm token (a7357c7, 1911688), pictures by email (feb93b0, 5ac536d), the README's audience (bf36664, d78a9e3) and the size limit (d1d0f6d, 3f32c14, 471d371, c31a713).

## Notes

- Still holds for 0.3.4: the new version number, in Cargo.toml and in the workflow example of docs/usage.md, and how the page's font is made, in CONTRIBUTING.md.
- Still holds: the size limit, in CI and in CONTRIBUTING.md, is 2.3 MB now (03-product-definition/non-functional-requirements).
- Still holds: the lines the System page draws stand in the steps that decide them, beside their Decision.
