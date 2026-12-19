# Instructions for AI agents

Two situations. Find yours.

## A. You are working in a project that has a `map/` folder

Follow `skills/nomiss/SKILL.md` in this repo. It covers filling the
map, keeping it current around every task, and what to check before a release.

## B. You are editing this repo (the blueprint)

- One node per file, the format in `README.md`. Keep every section, even if
  short. Plain language: a developer two years in should follow it and learn why
  each step matters, not just what to tick.
- Bump `version` when guidance changes in a way that would change a decision
  already recorded in a project (a new requirement, a reversed recommendation).
  Do not bump for wording, typos or examples. A bump flags every project that
  decided against the old version.
- Never write in **From experience**. It holds the founder's own incidents in
  their words. You may propose an entry; the founder writes it.
- Promoting a project's **For the blueprint** note: put the lesson in the right
  section, bump `version` if it changes guidance, then remove the note from the
  project node.
- No dates, schedules or time estimates in v1.
- Run `npm test` after changing the code.
