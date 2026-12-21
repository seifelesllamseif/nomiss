# Changelog

What changed in each release, newest first. The map page shows these when it
checks for updates, and each release on GitHub carries its section.

## 0.2.16 (2026-12-21)

- **The skill links on a fresh machine.** `nomiss init` used to skip the skill link when `~/.agents/skills` did not exist yet, so agents never loaded it. It now makes that folder, and links into `~/.claude/skills` wherever Claude Code is installed.
- **`nomiss working <step> --done` works.** With `--done` the step was read as the project folder, so ending a named step failed with "No map/MAP.md". `--done` alone still works.
- **The README on npm shows its images and links.** npmjs.com cannot follow the README's relative paths, so the banner, the film and the docs links were broken there. The published copy now points them at the release on GitHub, and the release stops if one is left.
- **A shorter check on a new map.** Steps not started are counted per phase on a few lines instead of one line each, so a new map no longer prints almost two hundred lines. `nomiss check --json` still lists every step.
- **A new README.** A banner, a short film of the live map with agents and subagents at work, a quick start and a docs list. The reference moved out of it, nothing dropped: the file format is in `FORMAT.md` (which the skill now reads), the commands, live page and check in `docs/usage.md`, installing and removing in `docs/install.md`.
- **Update from the map.** The version at the bottom of the sidebar checks for a new release, lists what changed, and updates when you hold the button. The map starts again on the new version by itself.
- **Check the name before buying the domain.** Domain and DNS, and Legal and compliance, now ask your agent to check the name as social handles and in the app stores first, and to tell you what is taken with close alternatives. It warns and never blocks: a website-only product may not need the rest.
- **`nomiss name`.** Looks a name up as a domain, in the App Store and Google Play, and as a handle on YouTube, TikTok, Instagram, Facebook and X, so your agent can tell you what is taken before you buy the domain. Pass close variants to check them too.
- **Controls on the agent strip.** Follow moves the map to the step an agent is on as it moves. The task list shows every agent with its step's tasks, the next one turning. The broom clears agents that finished or went quiet, and stop hides the strip until an agent does something new.
- **The project dialog has tabs.** Summary, Needs attention, Phases, Key decisions and People, like the step and phase dialogs, with plain lists.
- **Highlights in the summary.** The words that matter in About, Rules and Pitfalls are highlighted, as in the guidance.
- **Dialogs fit a phone.** The tabs sit in a row above the content.
- **A quieter bottom bar.** Zoom is back at the top; the theme and minimap live in Settings.
- **The hand tool only moves.** A click picks a step and shows its connections, without opening it; holding Space works the same, even right after closing a dialog.
- **You are here stays on one line.**

## 0.2.15 (2026-12-21)

- **See who is working.** Agents report the step they are on, and the map shows a star on its card, a strip above the toolbar and a list of agents and steps edited lately.
- **A bigger bottom bar** with zoom, theme, minimap and auto layout, that drops tools on small screens.
- **Almost no CPU when idle.** With no map page open, nomiss serve stops watching files.
- **A lighter skill.** Agents read 40% less of it on every task.
- **New guidance** from comparing the blueprint with ByteByteGo's guides: concurrent writes, cookie sessions, half-finished workflows, ledgers, scoped keys, field encryption and more.
- **Diagrams and design files.** Keep diagrams as text in the repository, and design files in a workspace the team owns. New catalog lists of architecture styles, diagram tools and design tools.

## 0.2.14 (2026-12-21)

- **Choose where the code lives.** The repository and documentation steps ask for the Git host on purpose and one home per kind of document, with a catalog of hosts.

## 0.2.13 (2026-12-21)

- **Tasks are a checklist.** Round checks that fill, a strike across done lines and a done count.
- **Stopping asks first,** and says how to open the map again.
- **Help sits in the sidebar footer** beside Settings and the version.

## 0.2.12 (2026-12-20)

- **New steps for agents and installs.** Agent readiness covers what agents need to use a site; installable web app covers the manifest and icons. Link previews join acquisition.
- **Phases have tabs** like steps, and the guidance highlight scrolls with its text.
- **Catalog additions:** agent-readiness checkers, link preview tools and agent skills for review, accessibility and UI polish.

## 0.2.11 (2026-12-20)

- **A clearer command line.** Help lists usage, commands and options; a typo gets a suggestion of what you meant.

## 0.2.10 (2026-12-20)

- **Check maps on pull requests** with the nomiss GitHub Action.
- **Release retrospectives** and notarized desktop apps join the blueprint.
- **Notes keep Windows line endings,** and skipping a phase never overwrites one you wrote.
