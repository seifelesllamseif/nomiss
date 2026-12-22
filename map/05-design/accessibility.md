---
status: in-progress
guidance: 1
---

## Decision

The map page aims at WCAG 2.2 AA. It is built on accessible primitives; the canvas follows the keyboard's focus and keeps it clear of the panels, focus is always drawn, dialogs take it and give it back, and grey text and focus rings meet contrast in both themes.

## Tasks

- Confirm with the user that WCAG 2.2 AA is the target.
- A screen reader pass through the main flow announces every control with a sensible name and role: not done.
- Every core flow can be completed by keyboard alone, with focus always visible: still to try are writing a note, skipping a phase and exporting (09-quality/accessibility-testing).

## Evidence

- ui/src/canvas.tsx
- ui/src/index.css
- ui/package.json
