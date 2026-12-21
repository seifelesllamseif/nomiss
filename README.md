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

Everything a software project needs, from idea to retirement, written down once
so it stops living in one head. **The blueprint** says what each step is for,
what to do and how to know it is done. **A project map**, `map/` in your repo,
records what *this* project decided at each step, with evidence. Your AI agents
keep the map current around every task, and `nomiss check` says what nobody
has decided yet. Anyone learning reads both: the blueprint says what and why,
the real project maps show what it looked like when it was done.

Our philosophy:

```text
→ the whole life of the project, not one change
→ decisions with evidence, not a checklist
→ kept current by your agents, not by you
→ plain markdown in your repo, no service, no account
→ engineering first, with the planning and business steps it needs
→ no dates, timelines or reminders
```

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

</details>

<details>
<summary><strong>What does a step in the map look like?</strong></summary>

`map/11-production-operations/alerting.md`, while the agent works on it:

```markdown
---
status: in-progress
guidance: 1
---

## Decision

Page the on-call phone when checkout errors pass a few a minute or the
payments webhook stops answering.

## Tasks

- [x] Alert on checkout error rate.
- Alert when the webhook fails twice in a row.
- Send alerts to the on-call phone, not only email.
```

Once it is done it gets `## Evidence`: the commit, PR or dashboard that proves
it. Every field is in [FORMAT.md](FORMAT.md).

</details>

## Why nomiss

Spec tools take one change from a spec to merged code. The steps that hurt a
project later are the ones nobody thought to ask about: a restore that was
never tested, an alert nobody gets, a rollback nobody planned, an admin route
anyone can call, a name already taken in the App Store.

- **The whole lifecycle**: 14 phases, from idea and discovery through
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

Now ask your agent: **"Fill in the nomiss map for this project."** It reads the
code and history, writes a step file for each step it finds evidence for, and
asks you only what the code cannot answer, one question at a time. Then
`nomiss check` before every merge or deploy.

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

## Docs

→ **[Using nomiss](docs/usage.md)**: every command, the live page, what `check` reports, the GitHub Action<br>
→ **[Install, update, uninstall](docs/install.md)**: every installer, and how to remove nomiss cleanly<br>
→ **[File format](FORMAT.md)**: the blueprint, the catalog, a project map, the phases<br>
→ **[The catalog](catalog/README.md)**: tools and services to consider for each step<br>
→ **[Prior art](docs/prior-art.md)**: the research behind nomiss, with sources<br>
→ **[Changelog](CHANGELOG.md)**: what changed in each release

## How we compare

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
checks a pull request must pass.

## License

[MIT](LICENSE)
