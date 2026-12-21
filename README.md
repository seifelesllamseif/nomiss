# nomiss

Everything a software project needs, from idea to retirement, written down once
so it stops living in one head. Two halves:

- **The blueprint** (`blueprint/`): general guidance, one markdown file per
  node. What the activity is for, what to do, what goes wrong, and how to know
  it is done, with room for the real incidents projects record. Written by
  hand, reused everywhere.
- **A project map** (`map/` inside each project's repo): what *this* project
  decided for each node, and the evidence. Kept current by the AI agents that
  work on the project, instead of the TODO.md and CHECKLIST.md files they would
  otherwise scatter around.

Anyone learning reads both: the blueprint says what and why, the real project
maps show what it looked like when it was done.

Engineering first, with the planning and business steps a project needs. No
dates, timelines or reminders.

## See it in action

A shop that is live with paying customers:

```text
$ cd shop && nomiss init
created map/MAP.md
pointed AGENTS.md at the map

You:   Fill in the nomiss map for this project.
Agent: Read the code and history, and wrote a step file for each step
       through phase 11, each with its decision and evidence.
       Two things the code cannot tell me:
       1. Has a restore from a backup ever been tested?
       2. Who is told when the site goes down?

$ nomiss check
MISSED: not opened, in a phase this project has already reached (2)
  11-production-operations/alerting
  11-production-operations/backups-and-restore

BEHIND: still not started, in a phase this project has moved past. Decide it, defer it with a reason, or mark it n/a (1)
  10-deployment/rollback

$ nomiss serve
nomiss map for shop: http://127.0.0.1:6420  (live)
```

The shop shipped, and nobody had decided how to roll back, who hears about an
outage, or whether a backup restores. From then on, the agent opens the steps
a task touches before it starts, and records what it decided when it is done.

## Install with your AI

Paste this into Claude Code, Codex or any agent that can run commands:

```text
Install nomiss (https://github.com/seifelesllamseif/nomiss): on macOS run
`brew install seifelesllamseif/tap/nomiss`, anywhere else `npm install -g nomiss`.
Then run `nomiss init` in this repository, read the skill it points AGENTS.md
(or CLAUDE.md) at, and fill in the map from the code and git history. Ask me
only what the code cannot answer, one question at a time. Finish with `nomiss check`.
```

## Install

On macOS or Linux:

```bash
curl -fsSL https://raw.githubusercontent.com/seifelesllamseif/nomiss/main/packaging/install.sh | sh
```

On Windows, in PowerShell:

```powershell
irm https://raw.githubusercontent.com/seifelesllamseif/nomiss/main/packaging/install.ps1 | iex
```

Or with a package manager:

| | |
|---|---|
| Homebrew | `brew tap seifelesllamseif/tap`, then `brew install nomiss` |
| npm | `npm install -g nomiss` |
| pnpm | `pnpm add -g nomiss` |
| bun | `bun add -g nomiss` |
| Yarn 1.x | `yarn global add nomiss` |
| Nix | `nix profile install github:seifelesllamseif/nomiss` |
| Cargo | `cargo install --git https://github.com/seifelesllamseif/nomiss` |

Every one of them installs the same single binary. The npm, pnpm, bun and Yarn
packages start it through a small Node launcher, so those four need Node. To try
it without installing: `npx nomiss check`, `bunx nomiss check`, or
`nix run github:seifelesllamseif/nomiss -- check`.

Then, in your project: `nomiss init`. On first run nomiss unpacks the blueprint
and the skill to `~/.nomiss` (`nomiss path` prints it). Built in a clone with
`cargo build --release`, it reads the clone instead, so blueprint edits show at
once. The earlier Node version is archived at
[nomiss-node](https://github.com/seifelesllamseif/nomiss-node).

To update, run `nomiss update`: it looks up the latest release and updates the
way nomiss was installed (`brew upgrade`, `npm install -g nomiss@latest`, the
install script, and so on). Where it cannot replace itself (Windows, Nix, a
clone) it prints the command to run instead. `nomiss self check` says whether
this install is current and whole: the version, other copies on `PATH`, files
in `~/.nomiss` edited by hand, and the skill links. An update never drops
those edits: it copies them to `~/.nomiss/edits/` first.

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
      - uses: seifelesllamseif/nomiss@v0.2.15
```

The tag pins the nomiss version too; use a newer release tag to move up, or
set `with: version:`. It fetches the full history itself, since
evidence can name a commit or another branch. Linux and macOS runners.

## Uninstall

nomiss writes only to the places below, so removing them removes it.

In each project:

- Remove the pointer line from every `AGENTS.md` and `CLAUDE.md`: the one that
  starts `This project keeps a nomiss map`. `git grep -l "keeps a nomiss map"`
  lists them.
- Delete `map/` only if you no longer want the record. It is plain markdown
  and yours; it does no harm left in place.

On the machine, in this order:

1. Remove the skill links. They are links, so this removes only the links:

   ```bash
   rm -f ~/.agents/skills/nomiss ~/.claude/skills/nomiss
   ```

   On Windows: `cmd /c rmdir "%USERPROFILE%\.agents\skills\nomiss"` and the same for
   `.claude`; `rmdir` removes the link without following it.
2. Remove `~/.nomiss` (`nomiss path` prints it). Copy out anything you edited
   there, and `~/.nomiss/edits/`, first.
3. Remove the binary the way you installed it:

   | | |
   |---|---|
   | Homebrew | `brew uninstall nomiss`, then `brew untap seifelesllamseif/tap` |
   | npm | `npm uninstall -g nomiss` |
   | pnpm | `pnpm remove -g nomiss` |
   | bun | `bun remove -g nomiss` |
   | Yarn 1.x | `yarn global remove nomiss` |
   | Nix | `nix profile remove nomiss` |
   | Cargo | `cargo uninstall nomiss` |
   | Install script | `rm ~/.local/bin/nomiss` (or the `NOMISS_INSTALL_DIR` you set) |
   | Windows script | delete `%LOCALAPPDATA%\nomiss` and remove its `bin` from your user `PATH` |

## How nomiss compares

**vs. [Spec Kit](https://github.com/github/spec-kit), [OpenSpec](https://github.com/Fission-AI/OpenSpec) and [BMAD](https://github.com/bmad-code-org/BMAD-METHOD)**:
they take one change from a spec to merged code, and stop at the merge. nomiss
covers the life of the whole project, including the half after launch where
projects lose data and users: restores that were never tested, alerts nobody
gets, incidents, feedback, maintenance, retirement. Use one of them for each
change, and nomiss for what the project as a whole has not decided yet.

**vs. [Superpowers](https://github.com/obra/superpowers)**: a way for the agent
to work (brainstorm, plan, test first, review). It keeps no record of what the
project decided. nomiss keeps that record, with evidence, and checks it.

**vs. [Task Master](https://github.com/eyaltoledano/claude-task-master)**: tasks
from a PRD, finished when the tasks are. nomiss asks about what was never on the
list.

**vs. production readiness checklists** (Google SRE, Mercari): deeper on launch
day, silent before and after it. nomiss goes less deep on the launch and covers
the rest.

**vs. [Keel](https://github.com/joseconti/keel-skill) and [Shipyard](https://github.com/lgbarn/shipyard)**:
the closest idea, from idea to the first release. Keel's gates refuse to move on
without proof, which nomiss does not do yet. Shipyard ends at the first
release; Keel adds maintenance after it, and uptime and backups for its project
website, but no error tracking, incident response or growth for the product. Keel is also one 130 KB skill, past the 20 KB that
survives compaction.

**vs. nothing**: the steps that hurt later (no tested restore, no rollback, an
admin route anyone can call) are the ones nobody thinks to ask about. nomiss
asks every time, for any stack.

The research behind this, with sources: [docs/prior-art.md](docs/prior-art.md).

## The blueprint

```
blueprint/
  11-production-operations/
    _phase.md              the phase: what it covers, why it exists, and
                           `nodes:` its nodes in reading order (a name with
                           no file yet is planned)
    error-tracking.md      a node
    backups-and-restore.md
    ...
```

A node's id is its path without `.md`: `11-production-operations/error-tracking`.

```markdown
---
title: Error tracking
version: 2              # bump when the guidance changes in a way that matters
required_from: 10       # missed from this stage on, when earlier than its own phase
changeability: easy     # easy | moderate | hard: how painful to change later
ongoing: true           # set up once, then keeps running after it is "done"
for: [web, mobile]      # optional: only for these project types
needs: [accounts]       # optional: only when the product has one of these features
depends_on: [10-deployment/release-pipeline]
feeds: [08-implementation/error-handling]   # where its findings send work back to
concerns: [security, privacy]               # cross-cutting concerns it carries
---

## What breaks    one sentence: what goes wrong when the step is skipped
## Purpose        why this exists
## Guidance       what normally gets considered or done
## Risks          what goes wrong, and the trade-offs
## Deliverables   what exists when it is complete
## Done when      acceptance criteria, checkable
## From experience  real incidents and near misses, promoted from projects' maps.
```

Steps are short reminders for the reader's agent, written to fit any product;
the agent works out the details for its own project. `blueprint/_system-parts.md`
is not a step: it lists the parts of a running system (cache, queue, CDN,
containers and the rest), what each solves and the sign that it is needed.
Agents use it at technology selection and scalability to say what a project
needs now, later or never.

## The catalog

The blueprint names no products, so it stays true as tools come and go. The
tools live in `catalog/` instead, one file per step: analytics, error
tracking, payments, code review, agent skills and the rest, each with what it
is and when it fits. When a step needs a tool picked, the agent reads the
latest list from GitHub, starts from what the project already uses, suggests
two or three, and records the pick in the step's Decision. Format:
[catalog/README.md](catalog/README.md).

## A project map

```
my-project/
  AGENTS.md                one line pointing at this repo's skill
  map/
    MAP.md                 which blueprint, and what the project is
    11-production-operations/
      error-tracking.md    only nodes the project has touched
```

`MAP.md` holds `stage`, the furthest phase reached, and `types`, what the
project ships: any of web, mobile, desktop, service, library, cli, game, ml,
embedded, extension (`blueprint/_types.md`). A step with `for:` applies only to
those types, so a library never sees app store steps and a web app never sees
firmware updates. No `types` means every step applies.

One product split across repositories (a frontend and a backend) keeps the
product-level phases, 01 to 04 (`level: product` in their `_phase.md`), in one
map. The others say `product: ../frontend` in `MAP.md`: those phases stop
counting there, the viewer says where they are kept, and `check` flags the
line if that folder has no `map/MAP.md`.
The product map can list the others back with `parts: [../backend]`. Either
way, the viewer shows the linked map's decision and status for the same step
under this one's, so one map reads as the whole product.

`features` says what the product does: any of accounts, payments, email,
notifications, llm, user-content, webhooks. A step with `needs:` applies only
when the project has one of them, so a command-line tool with `features: []`
never sees payments or email delivery. Until `features` is set every step
applies, and `check` asks for it.

Under its description, `MAP.md` can hold two short lists that every task
reads first:

```markdown
## Rules

- Prices are stored in cents, never as floats. (08-implementation/payments)

## Pitfalls

- The public key only sees published content: preview drafts through the
  preview route. (06-architecture/integrations)
```

**Rules** are decisions that bind every change; **Pitfalls** are traps the
project has already hit, with what to do instead. Each ends with the step it
belongs to, where the full decision lives, and `check` flags a step that does
not exist. How agents should work stays in `AGENTS.md`.

A blueprint node with no file in `map/` is **not started**. That is how an
unopened branch stays visible instead of silently skipped.

```markdown
---
status: done            # not-started | in-progress | done | deferred | n/a | blocked
key: true               # optional: show it under Key decisions
stack: [Next.js, React] # optional: tools this step chose; the viewer shows their logos
guidance: 2             # the blueprint version this was decided against
owner: you
approval: none          # none | required | approved
---

## Decision       what this project decided            (required once in progress)
## Evidence       links: commits, PRs, dashboards, docs (required once done)
## Rationale      why                                  (optional)
## Tasks          what is left                         (optional)
## Notes          anything else                        (optional)
## For the blueprint  a lesson worth promoting into the blueprint (optional)
## From experience  an incident or near miss here, first person (optional)
```

Deferred and n/a are decisions, not misses: say why in **Decision**.

A changed plan replaces the old one in the file. The old one stays in git: the
viewer's **History** tab lists each commit that changed a step and compares
any two versions word by word.

When the blueprint does not fit the project:

- **Skip a phase**: `map/<phase>/_phase.md` with `status: skipped` and the
  reason as its body. Its steps stop counting. Delete the file to bring it back.
- **Add a step**: a step file the blueprint lacks, with a `title:` line.
- **Add a phase**: `map/<slug>/_phase.md` with `title:` and
  `after: <blueprint phase>`. Its steps go in the same folder.

Under `nomiss serve` the viewer writes all three for you.

## Phases

Folder names, which are also the first part of every node id:

```
01-idea  02-discovery  03-product-definition  04-planning  05-design
06-architecture  07-foundations  08-implementation  09-quality  10-deployment
11-production-operations  12-analytics-feedback  13-growth  14-maintenance
```

Renaming a node file changes its id; the check reports the old project files as
unknown, so rename both sides together.

## Code

```
src/
  cli/        the commands: init, check, view, data, serve, working, name, path, self check, update
  model/      a markdown file: frontmatter values, sections, task and note edits
  store/      the blueprint and a project's map, loaded from disk
  check/      what is missed, behind, stale or unproven
  page/       the data the page shows, and the page itself
  server/     the live page: HTTP, the writes it allows, file watching, updating from the page
  install/    how this copy was installed, how to update it, the latest release
  helpers/    files, git, paths, text
  activity.rs what agents say they are on, kept in the temp folder, never in git
  assets.rs   the files built into the binary, unpacked to ~/.nomiss with a record
tests/        one file per area; tests/agent/ runs a real agent on the skill
catalog/      tools and services to consider, one file per step
packaging/    the installers, npm launcher and Homebrew formula the release uses
ui/           the page (React), built into ui/dist/view.html
```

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
machine, so it works for teammates, CI and cloud agents. It also links that skill into `~/.agents/skills` and
`~/.claude/skills`, so Claude Code and Codex load it on their own. The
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
- **not started**: steps ahead of the stage, or in the current phase. A phase
  marked `scope: later` is never reported.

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

## Status

Every step of every phase has guidance written. The `From experience`
sections fill from real projects: your agent records each incident or near
miss under `## From experience` in that project's step file, the viewer shows
it beside the guidance, and the ones worth sharing are promoted into the
blueprint. None has been promoted yet, so every blueprint step's From
experience is still empty.
