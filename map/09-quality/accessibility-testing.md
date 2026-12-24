---
status: in-progress
guidance: 1
---

## Decision

`npm run check` in ui/ opens the page in Chrome, in CI on every push and pull request: axe-core on every main screen in light and dark, and a keyboard pass over the map and its dialogs. Phone width and 200 percent zoom were checked by hand before 0.3.0. No screen reader has been tried.

## Tasks

- Every main flow has been completed using only a keyboard, and with a screen reader on each platform the product supports: by keyboard all of them are done (the canvas, a step, the overview, search, settings, adding a phase, dictating a note, skipping a phase, exporting). No screen reader pass.
- Main screens stay usable at 200 percent zoom and the largest mobile text size: the zoom half is done (the canvas and an open step at 720 by 450); a phone's largest text size is not.

## Evidence

- ui/src/canvas.tsx
- ui/src/palette.tsx
- ui/src/components/ui/tabs.tsx
- ui/src/index.css
- ui/check.mjs
- Holds: Automated checks run in CI with no unresolved violations on main pages. Checked: the `page` job in .github/workflows/ci.yml runs ui/check.mjs: the map, every tab of a step and of the overview, the note panel, settings, search and Add phase, light and dark, and the page of the idea, light on a wide screen and dark on a small phone. Read and judged harmless: links between steps taken for skip links (that rule is off), an agent's badge that is not in its card's name (the agents bar says it), and cards under 24 pixels on a phone's zoomed-out map (the sidebar and search reach the same steps).
