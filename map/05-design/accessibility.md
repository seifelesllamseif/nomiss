---
status: in-progress
guidance: 1
---

## Decision

The map page aims at WCAG 2.2 AA. It is built on accessible primitives; the canvas follows the keyboard's focus and keeps it clear of the panels, focus is always drawn, dialogs, and a field that takes the place of a button, take it and give it back, what is folded away is out of its way, and grey text and focus rings meet contrast in both themes. What the hand does makes a short sound, off with one switch in Settings, and nothing is said by sound alone. What is drawn for the eye only, such as the flower of the Idea page, repeats what stands beside it in words and buttons; so does Nod, its mascot, who keeps still where less motion is asked for, and in whose place Settings put a plain dot that never moves. Where someone set their text large in the browser, the bar on a phone takes a second row before a button in it gets too small to press.

## Rationale

AA is the level laws and buyers name, and it can be tested on each push (axe-core in ui/check.mjs). Building it in is cheap; adding it to a finished canvas is not.

Turned down, all weighed later:

- No written level, since no law asks for one here: then nothing says when a change made it worse.
- AAA: its contrast would rule out most of the page's greys, and the standard itself does not advise it for whole sites.
- Dialogs, menus and tooltips of our own: Base UI brings their keyboard and screen reader behaviour.

What would reopen this: the owner naming another level, or a law that comes to apply (06-architecture/regulations).

## Tasks

- Glass is on at first, at 30%, its clearest (ui/src/prefs.ts): the axe checks in ui/check.mjs run with it in both themes and pass, light glass taking a darker grey for text (ui/src/index.css), but only over what is behind the panels there; text over a busy part of the map is not measured.
- Confirm with the user that WCAG 2.2 AA is the target.
- A screen reader pass through the main flow announces every control with a sensible name and role: not done.

## Evidence

- ui/src/canvas.tsx
- ui/src/index.css
- ui/package.json
- ui/check.mjs
- Holds: Every core flow can be completed by keyboard alone, with focus always visible. Checked: ui/check.mjs tabs through the map with every focused card in view and outlined, and through each dialog; dictating a note, skipping a phase and exporting were done by keyboard in Chrome on 2026-12-22.
- Holds: An automated scan shows no serious issues on the core pages. Checked: axe-core in ui/check.mjs, on every main screen in light and dark (09-quality/accessibility-testing).
