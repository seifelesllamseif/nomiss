# Changelog

What changed in each release, newest first. The map page shows these when it
checks for updates, and each release on GitHub carries its section.

## 0.2.26

- **The map starts with the steps that fit, and grows with the project.** `nomiss scan` reads your code for what it ships and does, naming the file behind each finding, and gives your agent a few broad questions to ask you: how far along it is, who uses it, what it is for, what a day down would cost. The map then starts with the steps that fit your answers. The rest are listed as Not yet, with what each waits for (users, a client, a second person on it), and join the map once that is true. A web app one person is still building starts with 15 steps to settle instead of 91; the other steps are still there, waiting. Maps you already have keep every step until you run the scan and answer.
- **Your agent spends far fewer tokens on the map.** It used to read the rules, the check and the guidance of every step it touched one by one, so a feature cost two to three times what it costs without a map. Now one command prints what the task needs, and a feature costs about 40% more, with the map kept as well as before. A typo costs nothing extra. [What it costs, measured](docs/usage.md#what-it-costs-your-agent). In a project you already have, run `nomiss init` once: it renews the line in `AGENTS.md` that tells agents so, and your agent is reminded to.
- **Ask the map in your own words.** `nomiss working "let buyers cancel an order"` prints how to record the work, your rules and pitfalls, and the steps the task touches: what was decided there, what is still open and what the guidance asks. `nomiss working --done` then says what the map still lacks for that work, or that nothing does. While a map is being filled, `nomiss working all` prints every step to write.
- **Your agent never has to leave the project.** `nomiss check` and the line in `AGENTS.md` named files in nomiss's own folder. Some agents ask you each time before they open a file outside the project, and one that nobody watches stopped there with the work undone. Everything it needs now comes out of a command: `nomiss skill` prints what it follows, and `nomiss working <phase>/<step>` a step's guidance.
- **One second look for several steps.** A reviewer was started after every change, and each costs as much as a small task of its own. `nomiss check` now asks for one when a key step waits, when eight steps do, or before a release; until then the steps are listed under Review later, which fails nothing. `nomiss review` gives a fresh agent all it needs: the steps, what has to hold, and for a step reviewed before, what changed since.
- **A phase asks for its worst first.** While the project is in a phase, `nomiss check` calls only the steps that cannot wait missed: those that hurt when skipped, those that are hard to change later and those a launch needs. The rest of the phase is listed as not started, and is due once the project is past it.
- **Turn growth on from the map.** A Not yet tab on the project's overview has a switch for each thing that can be true, such as "More than one person builds it", with the steps that wait for it. Each phase says how many of its steps wait, and you can read them there.
- **Check notices when the project outgrows its map.** When the code shows a payment library, sign-in, a second person committing or anything else `map/MAP.md` does not list, `nomiss check` says so and names the file, so its steps start to count. Add the word, or write `without: [payments]` if it is not so. A map that lists its types and features may see this the first time.
- **Two maps open at once, each on its own page.** When port 6420 is taken, `nomiss serve` says by which map (or program) before moving to the next port, so nobody opens the first map thinking it is the second. Running `nomiss serve` again for a map already open gives its link instead of starting a second server.
- **Proof has to quote the line.** `nomiss check` used to count a done step's Holds lines, so one line repeated passed. Now each of the step's Done when lines needs its own Holds line quoting it (case, punctuation and markdown aside, most of its words, and every "no", "not" or "never"), in Evidence and in a Review, and the gap names the lines still unproven. Done steps with reworded or summed-up Holds lines will show up: quote the line in them.
- **A check before a release.** `nomiss check --release` fails until every step up to deployment that hurts users, their data or the money when skipped is settled, opened or not, whatever stage the map says: a project about to launch hears about its missing backups, rollback and secrets, with the worst open task of each. It also lists what the release goes out without: key steps deferred or n/a with the reason, skipped phases, and a map nobody has reviewed. Agents run it before a deploy or a launch. The GitHub Action takes `release: true`. The plain `nomiss check` fails on nothing new here.
- **Check says what is wrong, not only where.** `nomiss check` named steps, so an open door in the sign-in looked the same as an unwritten document. It now shows the open tasks themselves, the ones in the steps that hurt most first, and NEXT points at a hole already found in sign-in, access, payments or backups before it asks for a step nobody opened.
- **Reviews test the decision itself.** A reviewer now starts by trying to prove the step's Decision wrong, searching the whole code for the exception to each "all", "only", "every" or number in it, and `nomiss check` asks for that line. On a real project where 10 of 26 done steps said something false, a small model caught 3 of them with the old instructions and 7 with these, a larger one 8 and then 10 (one run each). Steps already reviewed wait for that line.
- **The most damaging steps come first.** Every list in `nomiss check`, and NEXT, starts with the key steps and marks them `[key]`: first those that let someone in or lose data for good when skipped, then those that hurt users, their data or the money in another way. Steps that are only hard to change later follow. An agent filling a map writes them first and asks about them first.
- **A map with fewer files.** An agent filling a map writes only the steps that are due, not a file for each step it could think of, and leaving out a step nobody is hurt by (no app store for a website) no longer waits for a reviewer. Until the scan's questions are answered, `nomiss check` asks for that alone instead of listing every step.
- **Small changes stay small.** Fixing a typo, copy, formatting or a comment no longer sends your agent to the map at all. Decisions, features, security, data, money and releases still do, and so does anything it is unsure about.
- **Key means one thing: it hurts when skipped.** Backups, rollback, production secrets, environments, CI, access-control testing, alerting, error tracking, logs, security incidents, TLS, DNS, cost, accounts and access, security patches, accessibility, legal pages and a few more are now key, because skipping them hurts users, their data or the money, though they are easy to change. Steps that are only hard to change later, such as technology selection, no longer are. Key steps are what `review: key` asks a second look for and what `--release` waits for. The map marks them from the start, not only once decided, and calls them Key steps.
- **Data has its own word.** `features` now has `database`: any place the project keeps data of its own, a file store and the device included. A site whose only server code is a contact form no longer gets the database and backup steps, and an app that works offline gets them without the server ones. If your map lists `backend` alone, `nomiss check` asks which it is.
- **Less noise.** A step not started yet is no longer reported as stale, the stale list says it is the guidance that changed and not your code, and only a done step is asked for proof, not one still in progress.
- **Nothing written where you happened to be.** Run with no `HOME` set, as some build machines do, nomiss unpacked its files into the current folder. It now uses your account's home folder, or stops and says to set `HOME`.
- **Tests and docs that never left one machine.** The repository step (now version 3) asks that a fresh clone has the tests, docs, migrations and agent instructions the team relies on, and that the ignore file hides none of them. Maps that decided this step on the old version show it as stale.
- **What the check proves, said plainly.** The README and usage docs now say `nomiss check` checks that proof is written down, not that it is true, and that the map's diff deserves the same review as the code's.
- **An incident reopens the decisions it proved wrong.** Tell your agent what went wrong, such as a backup that did not restore, and it records it in the step, sets that step back to in progress with the fix as a task, and does the same for the steps that should have stopped it or noticed it sooner.
- **The licences come along.** nomiss is built from other people's open source, and their licences ask to travel with it. They are in [THIRD-PARTY.md](https://github.com/seifelesllamseif/nomiss/blob/main/THIRD-PARTY.md) and in every install, beside nomiss's own.
- **`init` warns when git ignores the agent file.** If `AGENTS.md` or `CLAUDE.md` is in `.gitignore`, the pointer to the map would stay on your machine; `init` now says so.
- **Agent skills in your repository are left alone.** `init` added its line to the agent files of skills kept in a repository, and those belong to whoever wrote the skill. It no longer touches a folder with a `SKILL.md`; take the line out of any it reached.
- **A clearer gap for folder evidence.** Evidence that names only a folder now says to name the file.
- **A clearer agents bar.** Its four buttons look alike, and a filled one is on: follow (a target), every agent's tasks (a checklist), clear, and minimize, which shrinks the bar to "2 agents at work" and opens it again. It used to hide the bar with no way back until an agent did something new.
- **Merge conflicts in the map are caught.** When two people edit the same step, or `map/MAP.md`, and git leaves conflict markers in it, `nomiss check` now reports the file as invalid, with what to do, instead of reading it as if nothing were wrong.
- **A map that says nothing no longer passes.** A `map/MAP.md` with no `stage`, or one past the last phase, got a green check or a wrong list; `nomiss check` now says what to write. A phase of your own without `after:`, or a step outside any phase, was never counted, not even by `--release`: both are reported now.
- **Skipped means skipped.** Steps already decided in a phase you skip stop being reported as stale, changed or unreviewed.
- **You hear when a newer nomiss is out.** `nomiss check`, `scan` and `init` end with a line that says so, with a link to what is new, and your agent passes it on and offers to update. They look on GitHub once a day, in the background, so nothing waits for it. Never in CI, and `NO_UPDATE_NOTIFIER` turns it off. On the map page, the version in the sidebar becomes "Update to ...".
- **`nomiss update` never goes backwards on pnpm.** For its first day pnpm passes over a new release, so an update could leave you where you were or put an older nomiss back. It now asks for the release by its number, which pnpm installs.
- **Looking for an update needs no SSH key.** With git set to turn GitHub addresses into SSH ones, `nomiss update`, `nomiss self check` and the map page used your key, or asked for its passphrase, to read a public list. They no longer do.
- **A warning when a teammate runs a newer nomiss.** If steps on the map were decided on newer guidance than your copy has, `nomiss check` says so first and the map page puts an amber dot on its version, with what to do: `nomiss update`, so you both see the same check. It does not fail the check.
- **A third of the size.** On a Mac with Apple silicon the program is 1.3 MB, down from 4.2 MB, and its download 0.9 MB, down from 1.7 MB. On Linux and Windows it is 1.5 to 1.8 MB, down from 4.3 to 4.9 MB. It answers the same and as fast, on a repository of 30,000 files too. Our checks fail if it ever passes 2 MB.
- **Starts on a new Windows.** `nomiss.exe` needed a file, `VCRUNTIME140.dll`, that Windows does not have until some other program brings it, so on a freshly installed PC it would not start. It no longer needs it.
- **Paths stay paths.** A step id inside a file path, such as `map/10-deployment/dns.md`, is no longer turned into a link with the step's title.
- **Cutting the output short is no longer a crash.** `nomiss check | head` ended with a panic message once `head` had enough; it now just ends.
- **Your own changes are yours.** Skipping a phase, adding a step or leaving a note on the map page no longer shows up in the agents bar as "someone" at work.
- **Safe on a repository you did not write.** A cloned project can hold a link that points at a file of yours, and `nomiss init`, the stop hook or a click on the map page would have written there; nomiss now writes and reads only inside the project. A repository hidden in one of its folders can no longer make git start a program when you run `nomiss scan` or `nomiss check`.
- **Only your own computer's page reads your map.** While `nomiss serve` ran, a website you visited could trick the browser into reading the map, or show it in a hidden frame and catch your clicks. It now answers only at 127.0.0.1 and localhost, and no website can frame it.
- **Only the page's own scripts run.** The map page shows text from your repository. Each page now tells the browser to run only the scripts nomiss put in it, so nothing written in a map can run as a program.
- **Private in the temp folder.** What agents report, and the page `nomiss view` writes, could be read or replaced by other accounts on a shared Linux computer. They now live in a folder only you can open.
- **Your git settings no longer change the answer.** Colours, prefixes or line numbers switched on in your own git settings made reviewed steps show as changed, or left the scan empty.
- **An apostrophe in a folder's name no longer blocks commits.** With the map in a folder such as `bob's app`, the commit hook broke every commit. If yours does, delete the nomiss line from `.git/hooks/pre-commit` and run `nomiss init` there again.
- **Pinned means pinned.** The GitHub Action pinned to a commit now runs the nomiss of that commit, not the newest release, and `nomiss update` takes its install script from the release it installs.
- **The map works from the keyboard.** Tabbing to a card brings it into view, clear of the panels and the small overview; closing search returns you to where you were; a note can be dictated, and its panel left, without a mouse; the text of an open step shows when it has the focus; and focus rings and grey text are darker in the light theme.
- **Search finds the steps that wait.** Looking for a step the project has not grown into said "Nothing found"; it now shows up, marked not yet.
- **The page keeps what you are writing.** When an agent changed the map, the page reloaded and wiped the phase you were typing or the note you were dictating. It now waits until you are done.
- **A save that fails says so.** Adding a step, ticking a task, turning on growth, skipping a phase or dictating a note could fail without a word. The page now gives the reason, and a dictated note stays on screen to correct and save again, also when the speech service breaks off.
- **The page knows when nomiss stopped.** Stop `nomiss serve` in the terminal and the page says so; start it again and the page goes on where it was. If another project's map now has the address, the page does not turn into it.
- **No pass when git cannot look.** In a container the project often belongs to another user, and git refuses to read it. `nomiss check` then saw no changed code and could pass. It now fails and says why, and `nomiss scan` no longer claims the folder is not in git.

## 0.2.25 (2026-12-22)

- **The nomiss star in the sidebar.** The map's header and overview wear the real logo, not a placeholder.
- **Fold or unfold every phase at once.** A button at the end of the Layers heading.
- **A way to the source.** The update popup links to the repository on GitHub, for issues and releases.
- **A clearer Lifecycle icon.** A route, in place of a blank page.

## 0.2.24 (2026-12-22)

- **Ask to see the map.** Say "show me the map" or "open the plan" in any words, and the agent starts the live map and gives you the link. No command to remember.
- **See what changed between versions.** The versions menu says how many steps each commit changed. While an older version is on screen, a strip says how many steps differ from now, with a way back, and each of those steps is marked with what it is now.
- **You are where the work is.** "You are here" and "Go to phase" now point at the first phase that still has open steps, not the furthest one reached. The top bar still says how far the project got.
- **No commit emails on the page.** The map used to look up authors' avatars on GitHub by their commit email, and every downloaded copy of the page carried those emails. Now it holds only a GitHub username, taken from a GitHub no-reply address; other authors get initials.
- **Steps named in the text are links.** Where guidance, a decision or evidence names another step (14-maintenance/technical-debt), the page shows its title as a link that opens that step's guidance.
- **The map page wears the nomiss star.** Its tab icon, and its icon when installed as an app, are now the star logo in cream on black, with the app's colours to match.
- **Clearer controls.** Menus and tooltips open clear of the bars instead of over them. Copy link and the export menu say what they cover: a step, a phase or the whole map. The layout button shows only once you have moved a phase, as Reset layout. Shorter text in the agents list and the stop prompt. Links in the text are white and underlined instead of blue. Tools to consider sits right under a step's guidance, and says so when the catalog has none for it yet.

## 0.2.23 (2026-12-22)

- **Done means proven, line by line.** A done step's Evidence now shows each of its blueprint step's Done when lines holding, one `- Holds: <the line>. Checked: <the file or command>` line each, and `nomiss check` reports a done step that has fewer, or a `- Fails:` line, as a gap. A file that exists, a server that starts or a mockup that renders is no longer enough. Maps whose done steps were marked on the old rule show these gaps until each step is checked, or set back to in-progress with the missing lines as Tasks.
- **Filling a map no longer decides for you.** An agent filling a map marks a step done only where the code meets every Done when line. A decision it reads from docs, plans, reports or mockups stays in-progress with a task to confirm it with you, until you answer.
- **The catalog shows up where you decide.** A step the catalog has tools for now lists them on the map, under Tools to consider, filtered to what the project ships. When `nomiss check` names such a step as NEXT, it points at the list, and the skill has the agent offer you two or three that fit when it starts a step, not only when you ask it to pick a tool.
- **New maps ask for a second look.** `nomiss init` now writes `review: all`, so every decided step waits for a check by someone who did not do the work. Set `key` or `none` in `map/MAP.md` to relax it; existing maps keep what they have.

## 0.2.22 (2026-12-22)

- **A security review run more than once, and security events logged.** The security testing step (now version 3) asks to run the review again after each large feature and before each launch, more than once since each run finds different holes, and to have a separate reviewer confirm or dismiss each finding before acting on it. It names what must never be downloadable from the live site: env files, the repository folder, backups and source maps. The logs step (now version 2) asks to log failed sign-ins, denied requests, rate limits hit and admin actions, with who tried and no secret, and to alert on a sudden rise. The catalog adds Cloudflare's security audit skill. Maps that decided these steps on the old versions show them as stale.

## 0.2.21 (2026-12-22)

- **The live map moves even when the agent never reports.** A step file that changes while no agent has reported that step now shows on the map as work in progress: on the card, in the strip at the bottom and in the top bar's count. When one agent is at work, the edit counts as that agent's, so the map follows it from step to step; otherwise it shows as "someone". It clears when an agent reports done or after two quiet minutes. The skill also now has an agent filling a map run `nomiss working` before each step it writes and `--done` at the end.

## 0.2.20 (2026-12-22)

- **Launch when every launch bar is met, not most.** The acceptance criteria step (now version 2) asks to give each measured criterion two bars, the level below which it cannot launch and the level past which more work is not worth it, and to launch only when every launch bar is met. The AI features step (now version 5) asks to bring each model feature up to its bar or cut it before launch, since a feature that is only right most of the time teaches users not to trust the whole product. Maps that decided these steps on the old versions show them as stale.
- **A first result worth sharing.** The onboarding step (now version 2) asks, where a product grows by people showing it to each other, to check that the first result a new user gets still makes sense as a screenshot or shared link on its own. Maps that decided this step on version 1 show it as stale.
- **Works in Safari, not only where you built it.** The compatibility step (now version 2) asks to check each newer CSS and script feature against the oldest browser of each engine you support before using it, with a fallback or without it, to check animations and scrolling for lag on each engine on a real device, to run the browser tests on every engine, and to make the wide layout work by touch for tablets that ask for the desktop site. The responsive behavior step (now version 2) asks to check the widths between breakpoints and, where tablets are supported, both orientations on a real tablet. The catalog lists feature support tables, linters and ways to test on devices you do not have.
- **No fake testimonials or frozen numbers on the site.** The conversion step (now version 2) asks to show only testimonials, reviews, logos and results that are real and agreed to, and to take every number on a public page from its source when the page is built or loaded: user counts from the data, rounded down to the last milestone if you show round figures, and the year from the current date. A figure that cannot be live names its source and when it was checked. The frontend step (now version 3) counts a prototype's sample testimonials and figures as placeholders, so the search for placeholders before release finds them. Maps that decided these steps on the old versions show them as stale.

## 0.2.19 (2026-12-21)

- **No redirect loops, and no certificate left to expire.** The TLS step (now version 2) asks to pick the one layer that ends HTTPS and redirects to it (the CDN or proxy in front, the host's proxy, or your own web server), since two that each redirect loop forever, and to record which DNS records go through a proxy. On a server you run yourself, it asks for one real renewal, not only the schedule (renewal fails while its port is taken, and the server must reload), and an expiry alert early enough to fix it with nobody around. Maps that decided this step on version 1 show it as stale.
- **A status page when users cannot tell their connection from an outage.** The availability step now says when to add one: once users or clients report outages your checks do not see, or ask whether it is down. Host it apart from the product and feed it from the outside checks, and check from the reporter's region before calling it their side. The catalog adds status page and free or self-hosted options next to the uptime monitors.
- **Your own error pages, even when the server is down.** The error handling step (now version 2) asks to replace the framework's and the host's default not-found and error pages with the product's own, in its language and look, and, where pages come from your own server, to keep a static error page that the host or CDN serves when that server is down. The catalog lists how common hosts and proxies serve such pages. Maps that decided this step on version 1 show it as stale.

## 0.2.18 (2026-12-21)

- **A step an agent marks done can wait for a second pair of eyes.** With `review: all` in `map/MAP.md`, every done, deferred and n/a step counts only once someone who did not do the work has checked it: the step says who did it in `by:`, and the reviewer writes a `## Review` section with one line per Done when line, holds or fails, each naming the file it read or the command it ran. `nomiss check` reports the step as **unreviewed** while there is no review, the review is by the step's author, a line fails or says nothing was checked, or the step changed after the review, including in a commit that also touches the review or a merge from another branch. `review: key` asks it only of key steps and the ones hard to change. The skill tells the agent to commit its work, hand it to a fresh reviewer with only the step, its Done when lines and the code, never its own summary, and to ask you when it cannot start one. The map lists these under Needs attention.
- **Every commit reminds whoever makes it.** `nomiss init` now adds a line to the repository's git pre-commit hook, keeping anything already in it. On each commit it names the done steps whose files the commit changes without the step itself (`07-foundations/tooling: package.json`) and asks to update them in the same commit. Git runs it for any agent and for you, so it works even when an agent never opened the skill. It never blocks a commit. Run `nomiss init` again in an existing project, and once in each new clone, to get it.
- **An agent cannot quietly stop with the map behind.** `nomiss init --agents` adds a stop hook for Claude Code, Codex, Cursor and Gemini CLI, for the ones this project or machine uses, keeping everything already in their config. When the agent tries to finish, the hook looks only at this session's work (uncommitted changes and commits since the session began). If that left a done step behind its code, or a changed step still waiting for its review, the agent is asked to go on, once, and told which steps. Older backlog never holds it up.

## 0.2.17 (2026-12-21)

- **A done step comes back when its code changes.** `nomiss check` reports a done step as **changed** when a file its Evidence names changed in a commit after the step was decided, was deleted, or has uncommitted edits: add new roles to the file Authorization names, and Authorization asks to be re-read. Committing the step again, with the decision updated or a note that it still holds, clears it. A step can list `watch: [src/auth]` to follow a folder instead, and a watch path that is not in the project is reported. Formatting commits listed in `.git-blame-ignore-revs` do not count. Renames and changes made inside a merge count; a shallow clone, which has no history to compare against, is reported as a gap instead. The GitHub Action fails a pull request on it, and the map lists it under Needs attention.
- **Evidence in any language.** A file named in Arabic or any other script now counts as evidence; before, only ASCII names did. So does a root file with no extension, such as `LICENSE` or `Makefile`, and the target of a markdown link, `[the route](app/api/route.ts)`.
- **A static site skips the backend steps.** A new feature, `backend`, means code or data of your own on a server: API routes, server functions, jobs, a database or file storage. Eighteen steps (backend, API, database, migrations, backups, application logs, background jobs, admin and their follow-ups) now apply only with `backend`, `accounts`, `payments`, `user-content` or `webhooks`. A map with `features: []` and a backend of its own should add `backend`; steps it already has a file for keep counting either way.
- **A question you have not answered yet is not a miss.** When filling a map, the agent asks at most ten questions; the rest, and any you skip, now open their step as in progress with the question under Tasks, and the check accepts that without a Decision. Before, those steps stayed missed until answered.
- **Client work skips the client's phases.** When the code shows a project built for a client, the agent asks whether the idea and discovery were the client's, and if so skips those two phases instead of listing them as missed.
- **No more stale steps on a fresh map.** The skill now says each step file's `guidance` comes from `nomiss data`; agents that guessed it saw steps reported as stale on day one.
- **Rules and Pitfalls name their step in parentheses.** The skill said brackets, which the check never read, so a wrong step name there went unnoticed. It now says parentheses, as FORMAT.md does.
- **`nomiss working` says what it recorded.** It used to print nothing, so an agent could not tell it worked.
- **`nomiss data | head` no longer crashes.** A closed pipe ends the output quietly instead of panicking.
- **The behind message no longer suggests dodging.** It now says to start the step, and to defer it or mark it n/a only when that is the real decision.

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
