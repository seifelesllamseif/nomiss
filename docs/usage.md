# Using nomiss

The commands, the live page, what `check` reports, and the GitHub Action. Back to the [README](../README.md).

## Using it in a project

```bash
nomiss init       # map/MAP.md, a pointer line in AGENTS.md or CLAUDE.md, a commit hook
nomiss serve      # the map on http://127.0.0.1:6420, live
nomiss check      # what is missed, stale or missing evidence
nomiss check --release   # before a release: unfinished key steps fail too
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
project at once.

It also adds one line to the repository's git `pre-commit` hook (made if there
is none; an existing hook keeps every line, and the nomiss line goes right
after its first). Git runs it on every commit, whoever commits: any agent or a
person, so the reminder does not depend on the agent having read the skill.
It runs `nomiss check --staged`, which names each done step whose files the
commit changes while the step file is not in it, and asks to update the step
in the same commit. It never blocks a commit; CI is where the check blocks.
The hook lives in `.git/hooks`, which is not committed: each clone runs
`nomiss init` once to get it. Run `init` twice and nothing changes.

`nomiss init --agents` also adds a stop hook for the agent hosts this project
or this machine uses: Claude Code (`.claude/settings.json`), Codex
(`.codex/hooks.json`), Cursor (`.cursor/hooks.json`) and Gemini CLI
(`.gemini/settings.json`). An existing config keeps everything in it; one that
is not plain JSON (with comments, say) is left alone, with what to add. When an
agent tries to end its turn, `nomiss hook stop <host>` looks at what this session
changed: uncommitted work, and commits since the session began. If that left a
done step behind its code, or a step it changed waits for a review, the agent is
asked to go on, once, with the steps named. Older backlog never holds up a stop;
`check` and CI report it. These configs are committed, so teammates get them;
Codex and Gemini CLI ask each person to trust a project's hooks first. A file it cannot read as
UTF-8 text is left as it was, and `init` then exits 1, as it does when a link
fails.

Every command finds the map by walking up from where it runs, and stops at the
repository root: a worktree or submodule without its own map has none.

Then ask your agent to fill the map ("fill the nomiss map"). The skill has
it set `stage`, walk each phase up to it, find the evidence in the code
(`skills/nomiss/phases.md` says where to look for every step), and ask
you only what the code cannot answer, one question at a time with likely
answers to pick from. A step is done only where the code meets every one of
its **Done when** lines; one the docs, a mockup or a plan describe stays
in-progress, with a task to confirm it with you. From there the agent keeps
the map current around every task, and runs the check before a release.

### An example

```text
$ cd shop && nomiss init
created /Users/you/shop/map/MAP.md
pointed AGENTS.md at the map
linked the skill into /Users/you/.agents/skills
linked the skill into /Users/you/.claude/skills

You:   Fill in the nomiss map for this project.
Agent: Read the code and history, and wrote a step file for each step
       through phase 11, each with its decision and evidence.
       Two things the code cannot tell me:
       1. Can a signed-in user open someone else's order by changing its id?
       2. Is there a way back if a deploy breaks checkout?

$ nomiss check
MISSED: not opened, in a phase this project has already reached (1)
  06-architecture/authorization

BEHIND: still not started, in a phase this project has moved past. Start it. Defer it or mark it n/a only if that is the real decision, with the reason (1)
  10-deployment/rollback

NOT STARTED (34), per phase
  12-analytics-feedback 11, 13-growth 11, 14-maintenance 12
  (nomiss check --json lists each step)

NEXT: 06-architecture/authorization
  read /Users/you/.nomiss/blueprint/06-architecture/authorization.md, then write map/06-architecture/authorization.md with what this project decided

$ nomiss serve
nomiss map for shop: http://127.0.0.1:6420  (live)
```

The online store shipped, and nobody had decided who may read which order, or how to
undo a bad deploy. From then on, the agent opens the steps a task touches
before it starts, and records what it decided when it is done.

## Seeing the map, live

Ask your agent to show you the map, in any words ("show me the plan"), and it
starts the live map and gives you the link. Or run `nomiss serve` next to your
dev server and keep the tab open. It
watches the project's `map/` and the blueprint, and the page reloads whenever an
agent (or you) changes a node. The node you had open stays open. Port 6420, or
the next free one: `serve` says which map or program holds a busy port, and a
second `serve` for a map already open gives that link and exits. Choose another any time with `--port 7000`, or set
`NOMISS_PORT` in your shell profile to change the default. Stop it with the power
button at the top right of the page, or Ctrl-C.

The page also shows who is working. The skill has each agent run `nomiss
working <step> --as <name>` when it starts a step and `--done` when it ends;
subagents use their own names. A star on the step card turns while an agent
thinks and throws sparks while its file changes. A strip above the bottom
toolbar says what each agent is doing, and the sphere at the top right opens
the list of agents with the steps edited lately, even ones no agent reported.
A step file that changes with no agent reporting it still shows work on the
map: as the one agent at work, if only one is, otherwise as "someone", until
an agent reports done or two quiet minutes pass.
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
  then its guidance, folded. A step the catalog has tools for lists them under
  **Tools to consider**, the ones that suit the project's `types`: on the step
  while it is undecided, and in its Guidance tab. Lines on the canvas show what the step depends on
  (solid) and where its findings feed back (dashed).

A node is key when the project or the blueprint marks it `key: true` (skipping
it does real damage), or when the blueprint says it is hard to change later
(`changeability: hard`).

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
- **unfinished** (only with `--release`): a key step (`key: true`, or one the
  blueprint marks hard to change) in a phase at or before the project's `stage`
  that is not settled: `in-progress`, `blocked`, or `not-started` in the current
  phase. Done, deferred and n/a steps and skipped phases are settled. Steps
  already listed as missed or behind stay there.
- **stale**: the blueprint guidance changed since the node was decided
  (`guidance` < the node's `version`). Re-read it and update the node.
- **changed**: a done step whose code changed after its file was last
  committed: a file its Evidence names (or its `watch` list, files or
  folders) changed in a later commit, was deleted, or has uncommitted edits.
  New roles in `src/roles.ts` bring Authorization back. Re-read the step;
  committing it again, updated or with a note that it still holds, clears it.
  Commits listed in `.git-blame-ignore-revs` (a formatting pass) do not count.
  Without git there is nothing to compare, so nothing is reported.
- **unreviewed**: with `review: all` (what `init` writes; `key` for key steps
  only, `none` for no review) in `map/MAP.md`, a done,
  deferred or n/a step that no one but its author (`by:`) has checked: no
  `## Review`, a review by the author, fewer lines than the step's **Done
  when**, a line that does not say what was checked, a line that fails, a
  review committed together with other changes to the step, or a step file
  changed after its review (a merge that brings one in counts).
- **gaps**: a `map/MAP.md` still holding what `init` wrote (the placeholder
  description, empty `types`), in progress with no decision, done with no
  evidence, evidence that names no URL, commit, PR (`#142`) or file that
  exists in the project, or a done step whose Evidence does not show each of
  the blueprint's **Done when** lines holding (`- Holds: <line>. Checked:
  <file, commit or command>`, one each, quoting the line: most of its words in
  order) or has a `- Fails:` line. Commits, and files on another branch written
  `production:src/app.ts`, count only when git has them.
  A folder, or a file under `map/`, is not proof.
- **invalid**: files check cannot trust: no frontmatter, a status that is not
  one of the six, a `stage` that is not a phase number, or merge conflict
  markers left in the file.
- **unknown**: map files that match no step, written or planned (a typo, a
  renamed step, or a step from a newer nomiss).
- **older nomiss**: steps decided on newer guidance than the installed nomiss
  has (`guidance` > the step's `version`), so someone on the team runs a newer
  one. It does not fail the check, but until you run `nomiss update` your
  check can differ from theirs. The map page marks its version with an amber
  dot.
- **blocked**, and **for the blueprint** notes waiting to be promoted.
- **not started**: steps ahead of the stage, or in the current phase, counted
  per phase (`--json` lists each one). A phase marked `scope: later` is never
  reported.

Last comes **NEXT**: the one step to do now, and what to do with it. Invalid
files come first, then an unfinished `map/MAP.md` (no description yet, or no
`types`, which decide what counts), then missed, behind, stale, changed, unreviewed, gaps, unknown,
(with `--release`) unfinished, and only then the earliest step not started. A step whose `depends_on` names a
step the project has not decided yet gives way to that step first. When the
catalog lists tools for a missed or behind NEXT step, the line names the file,
so the agent offers you the ones that fit before doing the work by hand.

`nomiss check --json` prints the same report as JSON for agents and scripts:
every list by name, `failing`, and `next` as `{ "step", "action" }`. Without a
map it prints `{ "error", "fix": "nomiss init", "recovery": "agent" }`.

Exits 1 when anything is missed, behind, stale, changed, unreviewed, invalid, unknown or has a gap,
so an agent or CI can stop on it. A step `in-progress` does not fail it, since
work under way is normal between releases. Before a merge to main, a deploy or a
launch, run `nomiss check --release`, which fails on **unfinished** key steps too:
that is the moment forgotten work should surface, and it needs no dates.

Run any command from anywhere inside the project: it uses the nearest folder up
that has `map/MAP.md`. A new map goes at the root of the git repository, one per
repository, monorepos included.

### What check proves, and what it does not

`check` reads structure: which steps exist, their status, that each Done when
line has a Holds line naming a file, command, commit or link, that a different
name wrote the Review, and that watched files have not moved since. It does not
run the commands, read the links, or judge whether a Decision is right. An agent
or person who writes false lines, sets `review: none`, a low `stage` or a
skipped phase, gets a green check. Each of those is a line in git that a
reviewer can see; read the map's diff in review like the code's.

## Check every pull request

nomiss is also a GitHub Action, [nomiss check on the Marketplace](https://github.com/marketplace/actions/nomiss-check). It installs the binary and runs `nomiss check`,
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
      - uses: seifelesllamseif/nomiss@v0.2.25
```

The tag pins the nomiss version too; use a newer release tag to move up, or
set `with: version:`. Where a run guards a release (a pull request into your
production branch, a deploy workflow), add `with: release: true` (from v0.2.26)
to run `nomiss check --release`. It fetches the full history itself, since
evidence can name a commit or another branch. Linux and macOS runners.
