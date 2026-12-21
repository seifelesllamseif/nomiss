<p align="center">
  <a href="https://github.com/seifelesllamseif/nomiss">
    <img src="docs/assets/banner.png" alt="nomiss: nothing in your project gets missed" width="100%">
  </a>
</p>

<p align="center">
  <a href="https://github.com/seifelesllamseif/nomiss/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/seifelesllamseif/nomiss/actions/workflows/ci.yml/badge.svg" /></a>
  <a href="https://www.npmjs.com/package/nomiss"><img alt="npm version" src="https://img.shields.io/npm/v/nomiss?style=flat-square" /></a>
  <a href="https://github.com/seifelesllamseif/nomiss/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/seifelesllamseif/nomiss?style=flat-square" /></a>
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square" /></a>
</p>

**nomiss is a record, in your repo, of everything your software project has
decided, from idea to retirement, kept current by your AI coding agents.**
It is for anyone building with Claude Code, Codex or any agent that reads
`AGENTS.md`.

**The blueprint** is the whole life of a project in 14 phases and 195 steps
(authorization, backups, rollback, alerting, pricing...), each with what it is
for, what to do and how to know it is done. **The map**, `map/` in your repo,
records what *this* project decided at each step, with evidence. `nomiss check`
lists the steps nobody has decided yet. Anyone learning reads both: the
blueprint says what and why, real project maps show what it looked like done.

| nomiss is | nomiss is not |
|---|---|
| the whole life of the project | a tool for one change at a time |
| decisions, each with its evidence | a checklist you tick |
| kept current by your agents | one more file you keep up by hand |
| plain markdown in your repo | a service, or an account |
| engineering first, with the planning and business steps it needs | a business-plan template |
| what is decided and what is not | a planner: no dates, timelines or reminders |

## See it in action

<p align="center">
  <img src="docs/assets/demo.webp" alt="The nomiss star breaks into three agents, who turn a missed Authorization step into a decided one with tasks and evidence. The map pulls back to all 14 phases, six more subagents join in and close the open steps, nomiss check reports nothing missed, and the agents come back together as the star" width="100%">
</p>

A shop is live and nobody decided its authorization: any signed-in user could
read another user's orders. The lead agent and its subagents (`lead › api`,
`lead › tests`) write the decision, tick off the tasks and attach the test that
proves it. The step takes its place on the map, the map
pulls back to all 14 phases, six more subagents join in and close what is still
open, and `nomiss check` finds nothing missed.

<details>
<summary><strong>The same thing in a terminal</strong></summary>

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

BEHIND: still not started, in a phase this project has moved past. Decide it, defer it with a reason, or mark it n/a (1)
  10-deployment/rollback

NOT STARTED (34), per phase
  12-analytics-feedback 11, 13-growth 11, 14-maintenance 12
  (nomiss check --json lists each step)

NEXT: 06-architecture/authorization
  read /Users/you/.nomiss/blueprint/06-architecture/authorization.md, then write map/06-architecture/authorization.md with what this project decided

$ nomiss serve
nomiss map for shop: http://127.0.0.1:6420  (live)
```

The shop shipped, and nobody had decided who may read which order, or how to
undo a bad deploy. From then on, the agent opens the steps a task touches
before it starts, and records what it decided when it is done.

</details>

<details>
<summary><strong>What does a step in the map look like?</strong></summary>

`map/06-architecture/authorization.md`, while the agent works on it:

```markdown
---
status: in-progress
guidance: 1
---

## Decision

Every request checks, on the server, that the record belongs to the signed-in
user's account.

## Tasks

- [x] Scope every query to the user's account.
- Answer 404 when an order belongs to someone else.
- Test that one user cannot read another's orders.
```

Once it is done it gets `## Evidence`: the commit, PR or dashboard that proves
it. Every field is in [FORMAT.md](FORMAT.md).

</details>

## Quick start

Install nomiss. On macOS or Linux:

```bash
curl -fsSL https://raw.githubusercontent.com/seifelesllamseif/nomiss/main/packaging/install.sh | sh
```

On Windows, in PowerShell:

```powershell
irm https://raw.githubusercontent.com/seifelesllamseif/nomiss/main/packaging/install.ps1 | iex
```

Prefer a package manager? `brew install seifelesllamseif/tap/nomiss` or
`npm install -g nomiss`; pnpm, bun, Yarn, Nix and Cargo are in
[docs/install.md](docs/install.md).

Then, in your project:

```bash
cd your-project
nomiss init       # map/MAP.md, and one pointer line in AGENTS.md or CLAUDE.md
nomiss serve      # the map on http://127.0.0.1:6420, live
```

`init` links the skill for Claude Code and Codex; any other agent that reads
`AGENTS.md` finds it through the pointer line. Now ask your agent: **"Fill in
the nomiss map for this project."** It reads the code and history, writes a step
file for each step it finds evidence for, and asks you only what the code cannot
answer, one question at a time. Then `nomiss check` before every merge or deploy.

<details>
<summary><strong>Want your AI to do the install?</strong></summary>

Paste this into Claude Code, Codex or any agent that can run commands:

```text
Install nomiss (https://github.com/seifelesllamseif/nomiss): on macOS run
`brew install seifelesllamseif/tap/nomiss`, anywhere else `npm install -g nomiss`.
Then run `nomiss init` in this repository, read the skill it points AGENTS.md
(or CLAUDE.md) at, and fill in the map from the code and git history. Ask me
only what the code cannot answer, one question at a time. Finish with `nomiss check`.
```

</details>

## Why nomiss

Spec tools plan, build and verify one change at a time. The steps that hurt a
project later are the ones nobody thought to ask about: a restore that was
never tested, an alert nobody gets, a rollback nobody planned, an admin route
anyone can call, a name already taken in the App Store.

- **The whole lifecycle**: 14 phases and 195 steps, from idea and discovery through
  deployment, operations, growth and maintenance.
- **Nothing silently skipped**: a step with no file in a phase you have reached
  is *missed*, and `nomiss check` fails until it is decided, deferred or marked
  n/a.
- **Proof, not ticks**: a done step names a commit, PR, file or URL that exists.
- **Your agents keep it**: the skill has them open the steps a task touches
  before they start and record the decision when they finish. No TODO.md,
  CHECKLIST.md or PLAN.md scattered around.
- **A live map**: `nomiss serve` shows every phase and step on a canvas, which
  agents are working where, their tasks, and what each step connects to.
- **Any stack, any agent**: one binary, plain markdown, Claude Code, Codex or
  anything that reads `AGENTS.md`.

## Docs

→ **[Using nomiss](docs/usage.md)**: every command, the live page, what `check` reports, the GitHub Action<br>
→ **[Install, update, uninstall](docs/install.md)**: every installer, and how to remove nomiss cleanly<br>
→ **[File format](FORMAT.md)**: the blueprint, the catalog, a project map, the phases<br>
→ **[The catalog](catalog/README.md)**: tools and services to consider for each step<br>
→ **[Prior art](docs/prior-art.md)**: the research behind nomiss, with sources<br>
→ **[Changelog](CHANGELOG.md)**: what changed in each release

## How we compare

**vs. [Spec Kit](https://github.com/github/spec-kit), [OpenSpec](https://github.com/Fission-AI/OpenSpec) and [BMAD](https://github.com/bmad-code-org/BMAD-METHOD)**:
they plan and build one change at a time, from a spec to code checked against
it, and BMAD scales that method to long-lived systems. None keeps a standing
record of what the project as a whole has decided across its life, or asks
about what no change brought up: restores that were never tested, alerts nobody
gets, incidents, feedback, maintenance, retirement. Use one of them for each
change, and nomiss for what the project as a whole has not decided yet.

**vs. [Superpowers](https://github.com/obra/superpowers)**: a way for the agent
to work (brainstorm, plan, test first, review). It tracks progress on each
plan, but keeps no record of what the project as a whole decided. nomiss keeps
that record, with evidence, and checks it.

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
website, but no error tracking, incident response or growth for the product. Keel is also one 130 KB skill; nomiss keeps
its skill under 20 KB, small enough to stay whole in an agent's context.

**vs. nothing**: the steps that hurt later (no tested restore, no rollback, an
admin route anyone can call) are the ones nobody thinks to ask about. nomiss
asks every time, for any stack.

## Updating nomiss

```bash
nomiss update
```

It looks up the latest release and updates the way nomiss was installed
(`brew upgrade`, `npm install -g nomiss@latest`, the install script, and so
on), and never drops files you edited in `~/.nomiss`. The live page can do it
too: the version at the bottom of the sidebar. `nomiss self check` says whether
this install is current and whole. More in [docs/install.md](docs/install.md).

## Status

Every step of every phase has guidance written. The `From experience`
sections fill from real projects: your agent records each incident or near
miss under `## From experience` in that project's step file, the viewer shows
it beside the guidance, and the ones worth sharing are promoted into the
blueprint. None has been promoted yet, so every blueprint step's From
experience is still empty.

## Contributing

Improvements to the blueprint, the catalog and the tool are welcome. Read
[CONTRIBUTING.md](CONTRIBUTING.md) first: the rules for writing a step, and the
checks a pull request must pass. Everyone here follows the
[code of conduct](CODE_OF_CONDUCT.md). Found a security problem? Report it
privately, as [SECURITY.md](SECURITY.md) says, not in an issue.

## License

[MIT](LICENSE)
