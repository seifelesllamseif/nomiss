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
read another user's orders. The agents decide it, prove it with a test, and
`nomiss check` finds nothing missed.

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

1. **Install.** On macOS or Linux:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/seifelesllamseif/nomiss/main/packaging/install.sh | sh
   ```

   Or `npm install -g nomiss`. Windows, Homebrew and the rest are in [docs/install.md](docs/install.md).
2. **Set up the map** in your project:

   ```bash
   nomiss init       # map/MAP.md, and one pointer line in AGENTS.md or CLAUDE.md
   nomiss serve      # the map on http://127.0.0.1:6420, live
   ```

3. **Ask your agent:** "Fill in the nomiss map for this project." Then run
   `nomiss check` before every merge or deploy, and `nomiss update` now and then.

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

## What it catches

The steps nobody thought to ask about: a restore that was never tested, an
alert nobody gets, a rollback nobody planned, an admin route anyone can call, a
name already taken in the App Store.

## Docs

→ **[Using nomiss](docs/usage.md)**: every command, the live page, what `check` reports, the GitHub Action<br>
→ **[Install, update, uninstall](docs/install.md)**: every installer, and how to remove nomiss cleanly<br>
→ **[File format](FORMAT.md)**: the blueprint, the catalog, a project map, the phases<br>
→ **[The catalog](catalog/README.md)**: tools and services to consider for each step<br>
→ **[How we compare](docs/prior-art.md#how-we-compare)**: Spec Kit, OpenSpec, BMAD, Superpowers, Keel and the rest<br>
→ **[Changelog](CHANGELOG.md)**: what changed in each release

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) first. Everyone here follows the
[code of conduct](CODE_OF_CONDUCT.md). Report security problems privately, as
[SECURITY.md](SECURITY.md) says, not in an issue.

## License

[MIT](LICENSE)
