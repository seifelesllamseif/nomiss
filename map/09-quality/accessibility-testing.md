---
status: in-progress
guidance: 1
---

## Decision

The map page was checked by hand-run scripts before 0.2.26: an automated scan of every screen in both themes and at phone width, a keyboard pass, and 200 percent zoom. Nothing of it runs in CI, and no screen reader has been tried.

## Tasks

- Automated checks run in CI with no unresolved violations on main pages: the scan (axe-core 4.14.1 in Chrome) was run by hand. It still reports three things, each read and judged harmless: an agent's badge on a card is not in the card's name (the agents bar says it), cards smaller than 24 pixels on a phone's zoomed-out map (the sidebar and search reach the same steps), and links between steps taken for skip links.
- Every main flow has been completed using only a keyboard, and with a screen reader on each platform the product supports: by keyboard, the canvas, a step, the overview, search, settings and Add a phase are done; writing a note, skipping a phase and exporting are not. No screen reader pass.
- Main screens stay usable at 200 percent zoom and the largest mobile text size: the zoom half is done (the canvas and an open step at 720 by 450); a phone's largest text size is not.

## Evidence

- ui/src/canvas.tsx
- ui/src/palette.tsx
- ui/src/components/ui/tabs.tsx
- ui/src/index.css
