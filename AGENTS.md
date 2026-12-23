# Instructions for AI agents

Two situations. In this repo both apply: it keeps its own map of nomiss as a product.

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
- One node per file, the format in `FORMAT.md`. Keep every section, even if
  short.
- `when:` holds a step back until something is true of the project (the words are
  in `blueprint/_types.md`). Give a step one only when the damage it prevents
  cannot happen before then, or costs nobody but the maker some time. Never cut
  a step to make maps smaller: it waits instead.
- `nomiss scan` finds what a project ships and does by `src/scan/signs.txt`. Add
  a sign only if it is rarely wrong: `check` asks about each one a map does not
  list.
- Bump `version` when guidance changes in a way that would change a decision
  already recorded in a project (a new requirement, a reversed recommendation).
  Do not bump for wording, typos or examples. A bump flags every project that
  decided against the old version.
- **From experience** in the blueprint holds real incidents, promoted from
  projects' maps, where each project's agent records its own under the same
  heading. Draft an entry only from one recorded there, with no client or
  personal details, and add it once the founder approves the wording.
- Promoting a project's **For the blueprint** note: put the lesson in the right
  section, bump `version` if it changes guidance, then remove the note from the
  project node.
- No dates, schedules or durations in a step: estimates and milestones are what a project writes, not numbers the blueprint gives.
- The tool is Rust, laid out in CONTRIBUTING.md under Code. Run `cargo test` after
  changing it. The page is built from `ui/`: after changing it, run
  `npm run build` in `ui/` and commit `ui/dist/view.html`, then `cargo build` and
  `npm run check` in `ui/`, which opens the page in Chrome.
- After changing the skill's wording (`skills/nomiss/`), run
  `tests/agent/run.sh`: a real agent on small projects, checking the skill
  fires where a map exists or nomiss is asked for, and stays out otherwise.
  Each case is a model call, so it is not part of `cargo test`.
- Named tools and services go in `catalog/<phase>/<step>.md`, in its entry
  format, never in a step. They are options for the reader, not advice, except
  `catalog/skills.md`: the skills agents open and follow by themselves, one for a
  job, in its own format. Add one only after a real agent used it well on a project. Agents fetch it without asking, so it names one commit, whose files you looked through for anything they run, send or download; look through what changed before moving it.
- Keep the skill a skill: no `context: fork` or other harness settings. The
  integration is the pointer line, the skill, the git pre-commit hook `init`
  adds (git runs it for every agent and person; it only reminds, never blocks)
  and, only on the person's yes (`init` asks once with a new map, or
  `init --agents`), one stop hook per host (Claude Code, Codex,
  Cursor, Gemini CLI) running `nomiss hook stop <host>`. No other agent hooks:
  they break per host, platform and version, and each one is a config to keep
  current. Keep a host's stop hook to its documented event and answer shape.
- An agent pays for every line it reads and writes, and for every turn with all
  it read before. Print what a job needs in one answer, the part that matters
  first since agents cut the end off; what is needed now and then goes in a file
  of its own. `tests/skill.rs` holds the size of what agents read. Never save
  tokens by saying less than the job needs: a map left wrong costs more.
- Never send an agent to a file outside the project, nomiss's own folder included:
  many ask before they read there, and one nobody watches stops. A command prints it.
- Never lose what a user wrote. A file nomiss edits keeps its encoding, line
  endings and every line it does not own; one it cannot read is left alone.
- How the map starts each agent program is `PROGRAMS` in `src/server/programs.rs`.
  Add one, or change its options, only after running it through the map: asking,
  answering and stopping included.
- The project may be a stranger's repository. Write its files with
  `helpers::fs::write_in`, which follows no link out of it, and run git through
  `helpers::git`, which switches off the settings that could mislead it.
- A change to how the parts connect (a service, a program nomiss runs, a release job,
  a place that keeps data) changes `docs/architecture.md` in the same commit, with
  what happens when the new part is slow, down or stops halfway.
- A change a user would notice gets a line in `CHANGELOG.md`, under the next
  version, in plain words with a bold lead. The GitHub release and the map's
  update list show it; `cargo test` fails if the version in `Cargo.toml` has no
  section.
- Never push to `main`: a push goes to `next`, and `main` follows by itself when
  CI is green (CONTRIBUTING.md, Pushing). Look at the run, and fix a red one
  first.
- Before opening a PR, `cargo test` and
  `cargo clippy --all-targets -- -D warnings` pass. Say in the PR what you ran
  and what it printed, and what you could not check.
- This repo's own map is a project like any other: a lesson it teaches goes
  under **For the blueprint** in its step first, then gets promoted as above.

This project keeps a nomiss map in map/ at the repository root: what was decided at each step of the project, with proof. Work that decides or adds something, or touches security, data, money or a release, starts with `nomiss working "<the task in a few words>" --as <your name>`, beside your first look at the code: it prints how to record the work and what the map says about it. Read it whole; there is no need to open map/ or the skill for it. Typos, copy and formatting need none of it. To check, show, fill or release from the map, use the nomiss skill; `nomiss skill` prints it.
