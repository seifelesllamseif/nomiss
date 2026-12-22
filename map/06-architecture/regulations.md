---
status: in-progress
guidance: 1
---

## Decision

No specific law identified: nomiss collects no personal data and sends no telemetry; it runs on the user's machine. It is open source under MIT.

## Tasks

- Every area above is marked applies or does not, with a reason: the Decision says "No specific law identified" without going through the areas: data protection where users live, sector rules, age rules, accessibility law, payment, consumer and tax rules, export or data-location rules; none is marked applies or not.
- Every requirement points at the step that builds it: cannot check until the areas are assessed: no requirement is recorded, and whether there are none depends on the line above.
- The list was checked against the markets and data in the current plan: no markets are named, and the data it rests on does not match the code: it says nomiss "collects no personal data", but ui/src/avatar.ts sends commit author emails to avatars.githubusercontent.com, and `nomiss name` sends typed names to registries and stores (map/06-architecture/personal-data).

## Evidence

- SECURITY.md
- LICENSE
