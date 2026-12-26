---
status: done
guidance: 1
---

## Decision

The code host's release tags and changelog, its author pictures on the map page (by username, which its list of the map's commits gives: without an account, or through the person's own `gh` for a private repository), GitHub and Gravatar for the picture of a guest who signs with a username or an email, domain registries over RDAP, the App Store, Google Play and social sites (`name`), npm, and Homebrew. The agent programs the person has (Claude Code, Codex, Gemini CLI, OpenCode) are run as they are, signed in as the person, with the model set there; nomiss reads none of their keys. Claude Code and Codex also say an export in another language, started without tools, files or settings. noguess, where the person has it, is started on the project to think its idea over and stays open without nomiss; without it the page leads to where it is from. The link to a shared map goes through a tunnel program the person has: `cloudflared` (Cloudflare) first, else `ssh` to Pinggy, whose tunnel ends after an hour; neither is given an account, key or setting, and when both fail the page says so and names what to install. `check`, `scan` and `init` look for a newer release once a day, in the background, and never wait for the answer. A failure only breaks the command that needs it: `name` and `update` report it, a daily look that fails says nothing, and everything else works offline, the map page without the pictures.

## For now

- A new link is copied only once its address works, which can take two minutes with `cloudflared`. Could be: copied at once, with a word that it works a little later; through Pinggy first, at once but for an hour.

## Evidence

- src/server/share.rs
- src/cli/name.rs
- ui/src/avatar.tsx
- src/server/faces.rs
- src/install/release.rs
- src/cli/update.rs
- src/server/programs.rs
- src/server/noguess.rs
- SECURITY.md
- Holds: Every SDK and API key in the code appears in the list. Checked: no SDK or key is used; every outside address in the code is in the Decision and in SECURITY.md under What nomiss contacts: src/cli/name.rs (registries, stores, social sites), src/install/release.rs and src/server/update.rs (GitHub), ui/src/avatar.tsx (GitHub pictures).
- Holds: With one integration made unreachable in a non-production environment, the app behaves as the list says. Checked: with every HTTP(S) proxy variable pointed at a dead port (127.0.0.1:9), the installed 0.2.22 `nomiss self check` printed "latest release unknown: could not reach GitHub to look up the latest release" and exited 0, `nomiss name zzqqnomisstest` printed "unknown, look it up" for all 8 places and exited 0, and `nomiss check` still printed its report: only the commands that need the network lost it. On 0.3.0, with the same dead proxy and the daily look due, `nomiss check` printed its report as before and the look left no answer.
- Each agent program was run through the map: started on a step, asked, answered and done. Claude Code and Codex with real models; Gemini CLI and OpenCode as installed, against a stand-in for the model's server, and for real only as far as their refusal: Google no longer serves Gemini CLI to personal accounts, and OpenCode's free limit was reached. A small Codex model asks in about two runs of three and otherwise leaves the open facts as tasks. When one fails (signed out, limit reached, a wrong key, a model the plan lacks), the page shows its own words.
- Cursor's program is not among them: it was signed out here, so it could not be run through the map.

## Notes

- The agent programs are found only in the full paths on `PATH`; which ones, and how each is run, is the same.
- The look for a newer release tries the changelog with a time limit first and git only when that worked, so no connection ends in seconds (src/server/update.rs); no service was added.
- How each agent program is run is the same; each now also has the variable and the files that tell it is the one in use, for the suggestion.
- Tried for real: Claude Code and Codex, given a small task on a test project, each opened the skill they were handed before writing code.
- The agent picks, judges and drops skills by itself. Tried for real with only a plain task: Claude Code and Codex opened one, then said what it changed, once `nomiss working --done` refused to end before that. Shown one that had been no help twice, Claude Code turned it off; Codex left it closed and did not turn it off.
- Still holds: no service was added. The plugin's and the docs' `npx` lines name npm's own registry.
- The page shows what the person did with their own picture: the name git has for them (`me`, never sent to a guest) finds it among the map's authors; no service was added.
- Still holds: a guest's note is marked with their name after its day; what guests get and what agents are told of it is otherwise the same.
- Still holds: no service was added. ssh is given a name that is nobody's, and a request that came in the clear is sent to https.
- Agents are started with --model where the person chose one, or where their maker has names that follow the newest: Claude Code gets Sonnet for the phases before design and Opus after. Run for real on 2026-12-23: each step on its model, both closed, on to the next by itself. What each program says it used is read from its own output; Gemini CLI's is from its source and not tried, since it refuses this account.
- Still holds: no service was added. docs/architecture.md says for each what happens when it is slow, down or answers twice.
- Still holds: Auto is on in every new map now, and an agent on it is told to leave what cannot be undone and what reaches other people to the person; a way in that closed is told apart from the new one by its process, not its address.
- Run for real for the languages of an export, on 2026-12-24: Claude Code put a phase into French and Codex a step into Arabic, both every line, with code, links, tables and bold as they were. The stand-in of ui/check.mjs loses a line, fails and is slow.
- Still holds: no service was added. All lines of an export are asked for over one connection, said by the same two programs, four runs at a time (`AT_ONCE` in src/server/words.rs), and the first that fails ends the rest and says why.
- Still holds: the guests' door tells the browser to come back by https only (`SAFE` in src/server/share.rs); no service was added, and the tunnels bring https already.
- Both tunnels tried for real as a guest in a browser, from the link to the map, a reload and the link opened again. Cloudflare publishes a new name after 40 seconds to two and a half minutes, so the link waits for it, and `ssh` takes over when it does not come (`named` in src/server/share.rs). Pinggy shows a page of its own first, whose button goes on only at an address without a `#`.
- noguess is a program on this computer, and no service was added: it is given the folder of the project and says its address, or why it has none, within ten seconds, or it is ended with all it started (`an_idea_opens_in_noguess_and_stays_open_there` in tests/server.rs).
- Still holds: nothing here changed; a guest's page asks once more when an answer is lost in the tunnel.
- Still holds: no service was added. The parts of the stack link to their own websites (`SITES` in ui/src/stack.tsx), which the browser opens when a person presses one and nomiss never asks. noguess keeps its link to a project until Unlink there; nomiss knows of none and only shows the way to it.
- Still holds: no service was added. Languages are named by the browser itself (`Intl` in ui/src/languages.tsx), in their own words too, and what someone types is looked for in those. What is taken out of a guest's name as they come in changes nothing of what GitHub or Gravatar is asked for their picture.
