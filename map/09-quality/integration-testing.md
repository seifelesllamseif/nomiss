---
status: done
guidance: 1
---

## Decision

Tests run the commands against map folders and small git repositories built on disk, and against the running server: init, scan, check, the live page, actions, unpack, install. The page itself is opened in Chrome on a running server (ui/check.mjs).

## Evidence

- tests/cli.rs
- tests/init.rs
- tests/scan.rs
- tests/actions.rs
- tests/server.rs
- tests/unpack.rs
- tests/working.rs
- ui/check.mjs
- Holds: CI builds a fresh database from the migrations and runs the integration tests on every pull request. Checked: nomiss has no database or migrations (map/MAP.md `features: []`, no migrations folder), so the database half is vacuous; .github/workflows/ci.yml runs on pull_request, and its test job runs `cargo test --locked --no-fail-fast`, which runs tests/cli.rs, init.rs, actions.rs, unpack.rs and the rest on Linux, macOS and Windows.
- Holds: A test proves one user cannot reach another's data on every endpoint that takes an id. Checked: vacuous; nomiss has no accounts or users (map/MAP.md `features: []`), and its only server listens on 127.0.0.1 for the one person running it; tests/server.rs shows a website gets nothing from it.
- Holds: The tests' configuration names no production database or live key. Checked: there is no database; `grep -rn 'https\?://' tests/*.rs` finds only fixture strings; tests/common/mod.rs builds projects in temp folders; ci.yml's test job uses no secrets.

## Notes

- Still holds after 0.3.0: tests/cli.rs adds `check_fails_on_unfinished_work_only_before_a_release`, run on map folders on disk like the rest, and tests/scan.rs runs the scan on small repositories, one per thing it has to tell apart. tests/server.rs starts the real server and speaks to it as a website would. The `page` job in ci.yml adds ui/check.mjs, with a project and a server of its own for each check, and uses no secrets either. The test of a repository git refuses to read runs without the machine's own git settings: GitHub's machines trust every folder, so git never refused there.
- tests/cli.rs now also holds the names of the commands, the options, the Action's inputs and the `check --json` fields, and tests/page.rs that a page runs only its own scripts; `scripts` in ui/check.mjs shows it in Chrome. A test that reads one of the repository's files goes line by line: Windows checks them out with its own line endings, which CI caught.
- tests/install.rs runs a nomiss installed outside the checkout, with a git of its own that answers for GitHub, so the daily look for a newer release is tested without going online (not on Windows, where that git cannot stand in).
- ci.yml also fails when the release build passes 2.3 MB. The integration tests run as before.
- tests/working.rs runs `nomiss working` and `nomiss review` on small repositories: what a task in words finds, what `--done` says is missing, and what a reviewer gets after the code changed.
- tests/server.rs also starts a stand-in agent through the server: it asks, is answered, goes on to the next step, fails, is stopped, and ends with nomiss.
- tests/server.rs also runs an agent that leaves a program talking, and one that ignores being told to end; tests/frontmatter.rs changes a value in each way a person writes one.
- The stand-in agent of tests/server.rs also hears which folder is the project, and links a file by its path, which the page shows by name.
- `agents` in ui/check.mjs also double clicks slowly, which once started an agent on a slow machine of CI.
- `fitting` in ui/check.mjs also takes all the steps back from the bar on a phone and finds the answers kept.
- `fitting` in ui/check.mjs also checks that the map stays where the person was looking.
- `going` in ui/check.mjs checks the button to the current phase, there and away.
- `fitting` also checks that what fades out is gone afterwards; each motion was looked at frame by frame at a tenth of its speed, in Chrome only.
- The page check waits for a reload and for what fades out instead of counting on a fast computer: two of its checks failed only on the slower one that runs them on GitHub.
- `moving` in ui/check.mjs walks the path on every dialog: up, beside and down.
- The redrawn menus are covered by `moving` and by what opens a menu in the other page checks.
- ui/check.mjs also has `dragging` (map, phase, sidebar, theme, offline) and `exporting` (every phase in the picture, no name of ours in the document), looks for controls without the pointer, and runs six checks at a time. `writing` found that adding a phase left the page blank: the overview was drawn before the phase was there. Safari and Firefox were not tried.
- `waiting` in ui/check.mjs opens the list under a phase, hides the phases that wait, and finds them hidden after a new visit. `writing` failed on GitHub because an older answer of `/data` could win over a newer one: `load` in ui/src/data.ts now drops it, and the check passed 6 of 6 with the processor slowed three times.
- `tabbing` in ui/check.mjs switches every tab of the help, a step, a phase and the overview and fails when the old text vanishes at once: the help had its fade written, but it never ran.
- `tabbing` in ui/check.mjs also goes to the next, the previous and up, and fails when the old page vanishes at once; `choosing` picks a phase in the export window and saves its picture and document. Both fail on the page as it was. It showed that picking a version to compare with had stopped the page with an error: a heading in that list stood outside its group.
- `tabbing` failed on GitHub's slower machine, where the fade was over before the first look; it now slows the page's animations ten times, waits for a panel to have opened, and passed with the processor slowed six times. `waiting` finds a phase that waits saying so, and `choosing` turns the legend off.
- tests/server.rs takes a skip back, does it again, and finds a file changed since left alone; `undoing` in ui/check.mjs does it with the keys and the arrows.
- tests/server.rs reads the history after the temp folder lost its reports; `undoing` in ui/check.mjs finds the page's and an agent's lines in it.
- `keyboard` and `tabbing` failed on GitHub by looking too early or too late: the first now waits for the map to stop where the focus went, the second slows the page fifty times.
- `dragging` failed once 0.3.0 was tagged: the page then lists what changed in it, with the words the check looked for. It now takes only the exact sentence.
- tests/lost.rs deletes, moves, empties and breaks a committed map, then runs the command nomiss prints and checks the map is whole again; ui/check.mjs does it under an open page.
- `handmade` in ui/check.mjs opens a map with what people write by hand (an unknown status, a number for a title, a broken link, words without an end) on a small phone, and ticks a task after the list changed; `gone` presses keys and clicks over the notice.
- `icons` in ui/check.mjs presses a button and looks that its icon moves, comes to rest, and stays still for who asked for less motion; `dragging` failed now and then because a phase let go jumped when the map was read again, which is fixed.
- The page's checks cover the choice of corners, kept after a reload, and that what the browser scrolls to is not under the sidebar.
- `the_agent_a_project_is_likely_worked_on_with_is_offered_first` in tests/server.rs covers the suggestion; `agents` in ui/check.mjs covers an old link and the folded list.
- tests/skills.rs covers what an agent is given, what it opened and what it is sent back for; `skills` in ui/check.mjs covers what a step shows.
- Still holds: tests/skills.rs covers the whole loop, a commit the catalog does not name included, and two real-agent cases check that an agent judges and drops a skill by itself.
- Sharing is tested through its own door with a stand-in for the tunnel program (tests/server.rs, `inviting` in ui/check.mjs); the real tunnels were tried by hand from the internet.
- The lookup of authors is tested with a stand-in `curl` and `gh`, and pictures in `inviting` with GitHub's addresses answered by the check itself.
- Still holds: the program gained `forgot` and `prove`, the docs a section on each and on what nomiss catches.
- The door is also tested for what a guest is sent, whose name a walk-in may take, requests that never finish and what a guest can fill (tests/server.rs); a link to what never ends is tried with a pipe, so a failing test waits instead of taking memory (tests/cli.rs).
- Still holds: ui/check.mjs now also checks that a spoken note closes its dialog once saved, and that a note is saved with its day and shows it.
- Still holds: three tests wait for the result and not for a fast computer.
- The door is also tested for one guest holding it against another, the way in closing and opening as it should, how many steps a guest adds, and a late write after someone is put out (tests/server.rs); a write that cannot finish, a map or head that is a link, a program of the project in PATH and nomiss among a project's packages (tests/cli.rs); an added file at an update (tests/unpack.rs); a long name, a name twice and a refused stop on the page (ui/check.mjs).
- Still holds for 0.3.1: the new version number, the README opening with `npx nomiss forgot` and the measured answer, and a page test that waits better.
- Still holds after 0.3.1 (release run 51278449568): its first try stopped at a page test before anything was published, and running the failed job again published it. The test clicked in the moment the card takes no answer; ui/check.mjs waits for the button first now, and passed 48 of 48 runs on a busy computer, where it had failed 7.
- New: the page check named deciding (Auto from step to step, the model, a sound for each alert, looking over, closing and opening again), and server tests for the same; all were run on this change.
- The size limit went from 2.3 to 2.35 MB: Auto, alerts and the choice of a model took the Windows program to 2.32.
- The size limit went from 2.35 to 2.37 MB: Nod and the folder of the Idea page are 11.5 KB packed, where 1.5 were left. Dropping what merges class names would give 9 back and a style that is overridden could come out wrong; a stronger minifier gives 1.
- Still holds: Nod is drawn anew as a cat that changes shape, 1.8 KB less packed than before; `idea` in ui/check.mjs sees him do what an agent does, and the rest of him is tried in noguess, which has the same files.
- Still holds: only where the map stops when an agent starts, and its page check, changed.
- The install script is tested with a curl and an mv of the test's own that stops halfway (tests/install.rs), an unpacking that ends halfway keeps the edits (tests/unpack.rs), and tests/architecture.rs holds docs/architecture.md to the hosts and release jobs in the code.
- New: a test that a new map has Auto on and asks until it says what the project is; the page check waits until the page has heard that a step closed, and the drawing test reads Windows line endings.
- New: the page checks `sounding` and `tying`, and `inviting` plays one link for everyone; tests/server.rs has a name that is taken, a link taken back while someone writes, and a server whose terminal closed.
- New: `speaking` and `asking` in ui/check.mjs put exports into other languages with a stand-in agent, one read right to left and two side by side, lose a line, and stop halfway; `reading` looks where the highlighter goes and what two versions differ in; tests/server.rs has a line said once and kept, and an agent that ends when nobody waits.
- New: `telling` in ui/check.mjs takes a text apart without a page, `speaking` counts one request for all pages of an export, tests/server.rs puts a map into two languages at once and has a translation that fails say why, and tests/page.rs reads a step with Windows line endings.
- Still holds: the guests' door tells the browser to come back by https only (`SAFE` in src/server/share.rs); tests/server.rs reads that header at the door and that the person's own page has none.
- New: a unit test asks a name server of its own until the name is there (src/server/share.rs); `inviting` in ui/check.mjs has a link that takes its time while its panel is closed and opened again, and guests who come by both forms of the address; tests/server.rs reads until when a way in lasts. The stand-in for the tunnel says what the real one does.
- New: `idea` in ui/check.mjs: the folder opens and shuts with its papers, a petal is as full as its step is settled, a paper and a petal open it, Nod shows what an agent does and is glad when a step is done, noguess opens, fails and is missing, the map stays where someone left it and a link to one of its steps leads there, a tall card on the bar hides no step for good, and all of it fits a small phone with twice the text. tests/server.rs starts a stand-in for noguess that goes on without nomiss, one that fails, and none.
- New: tests/server.rs has three guests ask at once on a computer where one look at the map takes seconds, and the map change while one of them waits; `inviting` in ui/check.mjs drops the line of a guest twice as a change comes. The stand-in for the tunnel there closed by itself after 100 seconds, which on a slow machine of CI was before the last new link, and that puts everyone out, as it should: it stays open now until nomiss ends.
- New: `pinching` in ui/check.mjs puts two fingers on the map of a phone, lifts one, comes down with a second beside one that moves a phase, and has the phone take a finger away; `tying` takes a tie from beside it with the map far away, and puts a second finger beside the one that holds a tie or draws a line. Each fails on the page as it was.
- Each page check closes its pages when it ends. Thirty of them went on drawing until the last one was through, so on a slow runner two checks ran out of time and a third did not come to its end; all of them together take two thirds of the time now. `sounding` tells sounds apart by the call that makes them; by a clock, one with a pause in it counted as two on a slow runner.
- A page check listens for a file or an answer before the click that brings it. `speaking` began to listen after the click: a file that came while the run was held up went unheard, and the check waited for it until its time was over.
- New: `folding`, `closing` (on a phone too) and `naming` in ui/check.mjs: a part of a step stays closed in every step and after a reload, and opens when something is written into it; the last task closes the step before the server has said so, and an older map that comes late does not take that back; the field that takes a button's place comes and goes without a jump, looked at ten times slower; a name opens what that person did, from the history and the search too. `idea` and `landing` start an agent on the Idea page, which stays. Each fails on the page as it was. tests/step_file.rs ticks the last task of a step in every state, and tests/server.rs as a guest, for whom the step stays open.
- New: `company` in ui/check.mjs: Nod is a cat, a dot with a face or only a dot, also for who had switched him on or off before; he stands on the edge of the settings as one chooses, on a phone too, and goes home from wherever on the map he is thrown, which fails on the page as it was. That he keeps still in the hand, in each frame, is tried in noguess, which has the same files.
- New: `going` in ui/check.mjs makes the window small and large again with a phase in view, points at what an agent could work on, and moves the map by hand: the phase stays in sight, the steps of an offer alone stand out and the map goes back after, and what the hand did stays. `agents` picks a program and its model in one step, and takes whatever other programs the computer has between the two it brings; `which steps fit` answers every question with "I don't know", looks at `unsure` in the map, and answers again. tests/server.rs sends two updates at once and guests with names only their spaces tell apart; tests/step_file.rs leaves a box open that the page does not list.
- `choosing` watches from inside the page for what fades out as another page is chosen: asked from outside, it was over before the question came on a busy computer.
- New: `choosing` in ui/check.mjs picks from a list inside its window, finds window and list in sight on a phone held sideways, and presses twice where a list opens, `speaking` closes the list of languages alone with Escape from elsewhere in it, `going` moves the map by hand while an offer is shown, `landing` zooms by hand while it follows an agent, and `which steps fit` has an agent write a feature where nobody knew, then opens the questions and only looks. Each fails on the page as it was. `going`, `company` and `writing` wait until something is so, up to thirty seconds where Nod walks home, since a slow runner is not there after a fixed moment. tests/check.rs and tests/server.rs have "I don't know" to what the project is, and guests with unseen signs in their names.
- New in tests/scan.rs: a tool that a package.json lists and nothing uses is said by name, one that code, a script or a setting names is not, and lock files, pictures, the map and words that only look like a tool are no trace; the many ways one thing is written are found; tests/working.rs asks questions as someone new to a project would and reports of what does not work, also in Arabic and French, and wants their step first.
- `deciding` in ui/check.mjs waits for the card that asks which agent before it presses the name of a model: on a slow computer it pressed that name on the card before, where it stands too.

## From experience

- My stand-in for the tunnel only printed an address, so every test passed while the real one shows a page of its own first, and its button did nothing at our links. Without `cloudflared`, nobody I shared a map with could get to it in 0.3.1. The links have another form now, and I go through both real tunnels as a guest before sharing changes.
