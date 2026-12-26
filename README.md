<p align="center">
  <a href="https://github.com/seifelesllamseif/nomiss">
    <img src="docs/assets/banner.png" alt="nomiss: nothing in your project gets missed" width="100%">
  </a>
</p>

<p align="center">
  <a href="https://github.com/seifelesllamseif/nomiss/actions/workflows/next.yml"><img alt="CI" src="https://github.com/seifelesllamseif/nomiss/actions/workflows/next.yml/badge.svg?branch=next" /></a>
  <a href="https://www.npmjs.com/package/nomiss"><img alt="npm version" src="https://img.shields.io/npm/v/nomiss?style=flat-square" /></a>
  <a href="https://github.com/seifelesllamseif/nomiss/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/seifelesllamseif/nomiss?style=flat-square" /></a>
  <a href="https://www.npmjs.com/package/nomiss"><img alt="npm downloads a month" src="https://img.shields.io/npm/dm/nomiss?style=flat-square" /></a>
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square" /></a>
  <br>
  <a href="docs/usage.md"><img alt="Works with Claude Code, Codex, Cursor and Gemini CLI" src="https://img.shields.io/badge/works%20with-Claude%20Code%20%7C%20Codex%20%7C%20Cursor%20%7C%20Gemini%20CLI-555?style=flat-square" /></a>
  <a href="docs/install.md"><img alt="Runs on macOS, Linux and Windows" src="https://img.shields.io/badge/runs%20on-macOS%20%7C%20Linux%20%7C%20Windows-555?style=flat-square" /></a>
</p>

**Asked "what did we forget?" a week before launch, an AI agent named 70 of 90 planted
holes. With nomiss the same agent named 89, for the same cost.**

An online store goes live. Any signed-in customer can read another customer's
orders: nobody asked about it, so the AI that built it never said. Ask yours what it
forgot, in any git repository, with nothing to set up:

```bash
npx nomiss forgot
```

It lists what such a project should show and does not, the worst first, each with the
file that says it matters. Error tracking or analytics that is installed but used by no
code is on the list too. It changes nothing and sends nothing. Or ask inside your agent,
which looks deeper:

```text
Claude Code   /plugin install nomiss --marketplace seifelesllamseif/nomiss
Codex         codex plugin marketplace add seifelesllamseif/nomiss
              codex plugin add nomiss@nomiss
```

Then "what did we forget?" is all you say.
[How we measured, and where it did not help](docs/usage.md#what-it-catches-measured).

<p align="center">
  <img src="docs/assets/demo.webp" alt="The nomiss star breaks into three agents, who turn a missed Authorization step into a decided one with tasks and evidence. The map pulls back to all 14 phases, six more subagents join in and close the open steps, nomiss check reports nothing missed, and the agents come back together as the star" width="100%">
</p>

## Keep it from being forgotten again

nomiss is a record, in your repo, of everything your software project has decided,
from idea to retirement, kept current by your AI coding agents: Claude Code, Codex or
any that reads `AGENTS.md`.

**The blueprint** is the whole life of a project in 14 phases and 200 steps
(authorization, backups, rollback, alerting, pricing...), each with what it is
for, what to do and how to know it is done. **The map**, `map/` in your repo,
records what *this* project decided at each step, with evidence. `nomiss check`
lists the steps nobody has decided yet. It checks that proof is written down,
not that it is true: review the map's diff like the code's, and `nomiss prove --run`
runs the tests it names again. Anyone learning reads both: the
blueprint says what and why, real project maps show what it looked like done.

| nomiss is | nomiss is not |
|---|---|
| the whole life of the project | a tool for one change at a time |
| decisions, each with its evidence | a checklist you tick |
| kept current by your agents | one more file you keep up by hand |
| plain markdown in your repo | a service, or an account |
| engineering first, with the planning and business steps it needs | a business-plan template |
| what is decided and what is not | a planner: no dates, timelines or reminders |

## Light on your machine and your tokens

- **One small program.** About 1 MB to download, 1.6 to 2.4 MB on disk with the
  map page in it, plus the 1 MB of guidance it unpacks the first time. It needs
  only git: no runtime, no packages, no account.
- **About 300 tokens in a session** until a task needs more. A typo costs
  nothing extra.
- **One answer when it matters.** Before work that decides something, your agent
  runs one command and gets what the map says about it, in 1,500 to 3,500 tokens,
  instead of reading the whole map.

In our tests a feature cost about 40% more than with no map, down from two to
three times as much in 0.2.25. Part of that is work the map pointed at.
[What it costs, measured](docs/usage.md#what-it-costs-your-agent).

## Quick start

1. **Install.** On macOS or Linux:

```bash
curl -fsSL https://raw.githubusercontent.com/seifelesllamseif/nomiss/main/packaging/install.sh | sh
```

Or `npm install -g nomiss`. Windows, Homebrew and the rest are in [docs/install.md](docs/install.md).

2. **Set up the map** in your project:

   ```bash
   nomiss init       # map/MAP.md, a pointer line in AGENTS.md or CLAUDE.md, a commit hook
   nomiss serve      # the map on http://127.0.0.1:6420, live
   ```

3. **Press Fill the map** on that page and pick your agent, or ask it yourself:
   "Fill in the nomiss map for this project." It reads the code and asks only
   what it cannot find there; "You decide" is always an answer. The map holds
   every step, or only those that fit the project now, as you choose. Then run
   `nomiss check` before every merge, `nomiss check --release` before a deploy
   or launch, and `nomiss update` when it says a newer one is out.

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

## Working with someone

Press **Share** on the map and send the link. They sign with their own name and view it, or
work on the phases you give them, from any browser. [How it works](docs/usage.md#sharing-it).

## Only an idea so far?

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/seifelesllamseif/noguess/main/docs/assets/to-nomiss-dark.webp">
    <img src="https://raw.githubusercontent.com/seifelesllamseif/noguess/main/docs/assets/to-nomiss-light.webp" alt="The flower of noguess folds in and opens as the star of nomiss" width="480">
  </picture>
</p>

[noguess](https://github.com/seifelesllamseif/noguess) is for the time before there is a
project. It turns an idea into versions, keeps what you know apart from what is still a
guess, and hands the one you choose over to nomiss: `npx noguess-cli`, on macOS and Linux.

## Docs

→ **[Using nomiss](docs/usage.md)**: every command, the live page, what `check` reports, the GitHub Action<br>
→ **[Install, update, uninstall](docs/install.md)**: every installer, and how to remove nomiss cleanly<br>
→ **[File format](FORMAT.md)**: the blueprint, the catalog, a project map, the phases<br>
→ **[The catalog](catalog/README.md)**: tools and services to consider for each step<br>
→ **[How it fits together](docs/architecture.md)**: every part, what it talks to, and what happens when one fails<br>
→ **[How we compare](docs/prior-art.md#how-we-compare)**: Spec Kit, OpenSpec, BMAD, Superpowers, Keel and the rest<br>
→ **[Changelog](CHANGELOG.md)**: what changed in each release

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) first. Everyone here follows the
[code of conduct](CODE_OF_CONDUCT.md). Report security problems privately, as
[SECURITY.md](SECURITY.md) says, not in an issue.

## License

[MIT](LICENSE). What it holds of other people's work, with their licences: [THIRD-PARTY.md](THIRD-PARTY.md).
