# Using nomiss

The commands, the live page, what `check` reports, and the GitHub Action. Back to the [README](../README.md).

## Using it in a project

```bash
nomiss init       # map/MAP.md, and one pointer line in AGENTS.md or CLAUDE.md
nomiss serve      # the map on http://127.0.0.1:6420, live
nomiss check      # what is missed, stale or missing evidence
nomiss view       # the map once, as a static page in /tmp
nomiss working 08-implementation/frontend --as main   # agents run this; --done when finished
nomiss name conjugo conjugo.app   # is the name free as a domain, in the app stores, as handles?
```

`init` creates `map/MAP.md` and adds one line to the project's `AGENTS.md` (or
`CLAUDE.md` if that is what it has), and to every other tracked `AGENTS.md` or
`CLAUDE.md` in the repo, pointing at the skill. The line names no path on your
machine, so it works for teammates, CI and cloud agents. It also links that skill into `~/.agents/skills`
(made if missing) and, where Claude Code is installed, `~/.claude/skills`, so Claude Code and Codex load it
on their own. The
instructions live here, not in each project, so improving them improves every
project at once. Run it twice and nothing changes. A file it cannot read as
UTF-8 text is left as it was, and `init` then exits 1, as it does when a link
fails.

Every command finds the map by walking up from where it runs, and stops at the
repository root: a worktree or submodule without its own map has none.

Then ask your agent to fill the map ("fill the nomiss map"). The skill has
it set `stage`, walk each phase up to it, find the evidence in the code
(`skills/nomiss/phases.md` says where to look for every step), and ask
you only what the code cannot answer, one question at a time with likely
answers to pick from. From there the agent keeps
the map current around every task, and runs the check before a release.

## Seeing the map, live

Run `nomiss serve` next to your dev server and keep the tab open. It
watches the project's `map/` and the blueprint, and the page reloads whenever an
agent (or you) changes a node. The node you had open stays open. Port 6420, or
the next free one. Choose another any time with `--port 7000`, or set
`NOMISS_PORT` in your shell profile to change the default. Stop it with the power
button at the top right of the page, or Ctrl-C.

The page also shows who is working. The skill has each agent run `nomiss
working <step> --as <name>` when it starts a step and `--done` when it ends;
subagents use their own names. A star on the step card turns while an agent
thinks and throws sparks while its file changes. A strip above the bottom
toolbar says what each agent is doing, and the sphere at the top right opens
the list of agents with the steps edited lately, even ones no agent reported.
Reports live in the system's temp folder, one file per project, never in git.

The version at the bottom of the sidebar checks for a new release (a dot marks
one) and updates the way nomiss was installed, then starts the new nomiss on
the same port and reloads the page.

What is on it:

It is laid out like a Figma file:

- **The canvas**: every phase is a frame, every step a card inside it, joined
  in lifecycle order. Your current phase has a blue outline and "You are here".
  Dashed cards are steps with no guidance written yet. Drag or scroll to move
  around, pinch or ⌘ + scroll to zoom, `⇧1` to fit everything.
- **Layers** (left): the phases and their steps as a list. Click one to zoom
  to it.
- **Inspector** (right): with nothing selected, the project's progress bar and
  its key decisions. Select a step to see the project's decision and evidence,
  then its guidance, folded. Lines on the canvas show what the step depends on
  (solid) and where its findings feed back (dashed).

A node is key when the project marks it `key: true`, or when the blueprint
says it is hard to change later (`changeability: hard`).

A project can decide a node whose guidance is not written yet (the stack gets
chosen before anyone writes "technology selection"): give it a file under
`map/` anyway, with the id from the phase's `nodes:` list.

## What check reports

- **missed**: a step with no file, in a phase at or before the project's
  `stage`, whether or not its guidance is written yet. This is the forgotten
  work. Open it: decide it, defer it or mark it n/a, but do not leave it
  unopened.
- **behind**: a step still `not-started` in a phase the project has moved past
  (a phase before `stage`). Opening a file is not a decision.
- **stale**: the blueprint guidance changed since the node was decided
  (`guidance` < the node's `version`). Re-read it and update the node.
- **gaps**: a `map/MAP.md` still holding what `init` wrote (the placeholder
  description, empty `types`), in progress with no decision, done with no
  evidence, or evidence that names no URL, commit, PR (`#142`) or file that
  exists in the project. Commits, and files on another branch written
  `production:src/app.ts`, count only when git has them.
  A folder, or a file under `map/`, is not proof.
- **invalid**: files check cannot trust: no frontmatter, a status that is not
  one of the six, a `stage` that is not a phase number.
- **unknown**: map files that match no step, written or planned (a typo, or a
  renamed step).
- **blocked**, and **for the blueprint** notes waiting to be promoted.
- **not started**: steps ahead of the stage, or in the current phase, counted
  per phase (`--json` lists each one). A phase marked `scope: later` is never
  reported.

Last comes **NEXT**: the one step to do now, and what to do with it. Invalid
files come first, then an unfinished `map/MAP.md` (no description yet, or no
`types`, which decide what counts), then missed, behind, stale, gaps, unknown,
and only then the earliest step not started. A step whose `depends_on` names a
step the project has not decided yet gives way to that step first.

`nomiss check --json` prints the same report as JSON for agents and scripts:
every list by name, `failing`, and `next` as `{ "step", "action" }`. Without a
map it prints `{ "error", "fix": "nomiss init", "recovery": "agent" }`.

Exits 1 when anything is missed, behind, stale, invalid, unknown or has a gap,
so an agent or CI can stop on it. Run it before every merge or deploy: that is
the moment forgotten work should surface, and it needs no dates.

Run any command from anywhere inside the project: it uses the nearest folder up
that has `map/MAP.md`. A new map goes at the root of the git repository, one per
repository, monorepos included.

## Check every pull request

nomiss is also a GitHub Action. It installs the binary and runs `nomiss check`,
so a pull request fails while the map has anything missed, behind, stale or
without evidence, and the report shows in the job summary:

```yaml
# .github/workflows/nomiss.yml
name: nomiss
on: pull_request
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: seifelesllamseif/nomiss@v0.2.16
```

The tag pins the nomiss version too; use a newer release tag to move up, or
set `with: version:`. It fetches the full history itself, since
evidence can name a commit or another branch. Linux and macOS runners.
