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

## Who it's for

Indie developers and small teams, up to about ten people, shipping something
people use: a website, an app, an API, a game. Big companies already have a
process and people for all of this; nomiss is that process for a team that
has none yet.

- **You build on weekends.** Back after two weeks away, `nomiss check` says
  which step you stopped at, and what you never got to: analytics, backups,
  the privacy policy.
- **You build with an agent.** Ask one to "build me an app" and you get the
  app, without analytics, error tracking or a way back from a bad deploy. With
  the map, it works through every step and records what it decided.
- **Something smaller?** A library or a command-line tool lists its `types` in
  the map, and the steps it does not need drop out.

## See it in action

<p align="center">
  <img src="docs/assets/demo.webp" alt="The nomiss star breaks into three agents, who turn a missed Authorization step into a decided one with tasks and evidence. The map pulls back to all 14 phases, six more subagents join in and close the open steps, nomiss check reports nothing missed, and the agents come back together as the star" width="100%">
</p>

An online store is live and nobody decided its authorization: any signed-in user could
read another user's orders. The agents decide it, prove it with a test, and
`nomiss check` finds nothing missed.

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
