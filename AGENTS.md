# Instructions for AI agents

Two situations. Find yours.

## A. You are working in a project that has a `map/` folder

Follow `skills/nomiss/SKILL.md` in this repo. It covers filling the
map, keeping it current around every task, and what to check before a release.

## B. You are editing this repo (the blueprint)

- **Rule 1: a step is a reminder for the reader's agent, not a tutorial.** The
  agent already knows how to do the work; the step says what not to forget.
  Short, plain, imperative lines that fit any product, whatever it is. No
  examples tied to one kind of product, no named products, services, sites or
  tools, no thresholds the agent should pick for its own project. If a line
  only makes sense for some products, say when it applies, in general terms.
  One exception: name a platform when the step exists because of it and is
  useless without its specifics. A mobile app ships through Apple's App Store
  and Google Play, so the store steps name them and their differences. Leave
  out their numbers and dates, which change; say "check the current ones".
  **What breaks** is one general sentence: what goes wrong when the step is
  skipped. See `blueprint/08-implementation/payments.md`.
- In **Guidance**, wrap the one phrase a reader skimming must not miss in
  `==like this==`: a few words, at most one per step. The viewer draws a
  highlighter over it. None is better than two.
- One node per file, the format in `README.md`. Keep every section, even if
  short.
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
- The tool is Rust, laid out in README.md under Code. Run `cargo test` after
  changing it. The page is built from `ui/`: after changing it, run
  `npm run build` in `ui/` and commit `ui/dist/view.html`.
- After changing the skill's wording (`skills/nomiss/`), run
  `tests/agent/run.sh`: a real agent on small projects, checking the skill
  fires where a map exists or nomiss is asked for, and stays out otherwise.
  Each case is a model call, so it is not part of `cargo test`.
