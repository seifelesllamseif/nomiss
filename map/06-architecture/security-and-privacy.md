---
status: done
guidance: 3
---

## Decision

The live page binds 127.0.0.1 only; guests the person invites come through a tunnel to a listener of their own, which checks their cookie and their phases at every request (src/server/share.rs). The page itself answers only to a 127.0.0.1 or localhost Host header, can be framed only by pages on this computer and by editors, and takes a write only as JSON and never from another origin. Starting an agent from it, answering or stopping one, stopping the server, letting someone in or out, saying whose a phase is, taking a change back and updating also take the key in the link `serve` prints, new for each server. A guest, and a copy made to send (`nomiss view`, the HTML the page saves), get the map as it is now and nothing else (`for_others` in src/page/data.rs); a guest's note starts with their name, and what does not show is left out of all the page writes. The page runs only the scripts nomiss put in it: each page carries a random word, and a script without it is refused by the browser. nomiss reads and writes a project's files only inside the project, links followed, reads one only when it is a file of 16 MB at most (`read` and `whole` in src/helpers/fs.rs), takes a `map` or a `MAP.md` that is a link out of the project for no map, puts what it writes in a file's place whole (`swap`), and what it keeps in the temp folder is private to the user. It starts no program from a relative folder of PATH. The install scripts verify the archive's sha256 from `checksums.txt` before installing; `nomiss prove` shows the test commands a map names and runs them only with `--run`, without a shell, since a map can come from a stranger; no telemetry; npm packages are published with provenance.

## Evidence

- src/server/share.rs
- src/server/http.rs
- packaging/install.sh
- packaging/npm/publish.sh
- SECURITY.md
- src/page/render.rs
- src/server/run.rs
- ui/check.mjs
- Holds: Every public write endpoint has auth or a rate limit, and a scripted burst against one is cut off. Checked: the only public ones are a guest's three (`change` in src/server/share.rs), open while someone is invited: without the cookie of a live invitation each answers 403 before its body is read, a request has ten seconds in all, of 64 at once whoever showed no cookie gives way to the next, or else the guest who holds the most places, and a guest adds nothing to a step file past 256 KB and no step to a phase that has a hundred (tests/server.rs). On the person's own page there is none: src/server/mod.rs binds 127.0.0.1 only, `handle` in src/server/routes.rs refuses every request without a 127.0.0.1 or localhost Host, and `write` refuses any POST /api/* that comes from another origin or is not JSON (tests/server.rs); a program on the same computer that sends no Origin gets through, which SECURITY.md names under Known limits, but not to `/api/run`, `/api/reply`, `/api/halt`, `/api/stop`, `/api/key`, `/api/invite`, `/api/uninvite`, `/api/who`, `/api/undo`, `/api/redo` and `/api/update` without the key (tests/server.rs); the writes left without it change a step of the map, which Undo or git takes back. nomiss runs no other server.
- Holds: Searching the production bundle finds no server-only key. Checked: grep for private-key, GitHub token, npm token, AWS, Slack and `sk-` patterns in ui/dist/view.html and the released binary /opt/homebrew/Cellar/nomiss/0.2.22/bin/nomiss: 0 matches each; the code reads no secret (the only one, HOMEBREW_TAP_KEY, is used in release.yml).
- Holds: A header scanner shows transport security, a content security policy and frame protection on the production site. Checked: the only site this repository serves is the live page (the landing page has its own map in nomiss-site). `curl -D -` against a running server for 0.3.0 shows `Content-Security-Policy: frame-ancestors 'self' http://localhost:* http://127.0.0.1:* …`, and the page itself carries `default-src 'none'; script-src 'nonce-…'`; `scripts` in ui/check.mjs plants a script in a map and fails if it runs, and did fail with the policy taken out. Transport security does not apply: the page is plain HTTP on 127.0.0.1 and never leaves the computer.

## Notes

- Still holds after 0.3.0: once a day `check`, `scan` or `init` lists nomiss's release tags on GitHub, in the background; it sends nothing about the user or the project, and SECURITY.md lists it. A tag counts only when it is three numbers (`parts` in src/install/release.rs), so no tag can put words in front of an agent.
- `nomiss working`, `review` and `skill` print the project's own map and diff, or nomiss's own texts, to the agent, and change nothing. The page's wording for a step that waits for a review changed, not what it may run.
- An agent started from the page can open every folder its own settings allow. One was seen reading another project here; each is now told which folder is the project and to work in no other. That is an instruction, not a lock (docs/usage.md says so).
- The second click of a double one, however slow, no longer picks an agent and starts it (`Choices` in ui/src/ask.tsx, `agents` in ui/check.mjs). What may start one is the same.
- A phase's list shows each step's purpose as plain text (`textContent` in ui/src/dialogs.tsx), so nothing in it can run.
- The map keeps its place while someone answers which steps fit; nothing it reads or sends changed.
- The button to the current phase shows when you are there; nothing the page reads or sends changed.
- The smoother motion reads and sends nothing.
- The redrawn sheet for a new phase sends what it sent before, to this computer only.
- The path on every dialog reads what the page already holds and sends nothing.
- The redrawn menus send nothing.
- The page fetches the map from `/data` instead of loading again: the same content as the page, on the same address, with the same check of the host (src/server/routes.rs; both path lists in tests/server.rs). The PDF and picture are made in the browser and sent nowhere.
- The steps that wait, shown under the pointer, are already in the page; that the phases that wait are hidden is kept in this browser only.
- The slide of a highlight and the words in the help send and keep nothing.
- The export window draws its first page and picture from what the page already holds; both are still made in the browser and sent nowhere.
- That the legend is left out of exports is kept in this browser only.
- Taking a change back goes through the same key and host checks as making it (both path lists in tests/server.rs), takes no text or path from the page, and writes only files the page itself changed since the server started.
- The history holds the task in the agent's own words, step ids and times, on this computer only, in the clone's git folder; `/history` has the same check of the host (tests/server.rs), and a link in a copied .git leads no write elsewhere.
- The page's checks wait for a slow machine and look for their exact sentence; the page and what it sends did not change.
- Still holds on version 3 of the guidance: nomiss takes no uploads, and the addresses it fetches are its own releases, its catalog and the sites `nomiss name` asks, none given by a user.
- nomiss names the git command that brings a lost map back and never runs it. A file name in it is quoted, since a stranger's repository chose it (tests/lost.rs). The page refuses writes while the map is gone.
- A step or phase in a write from the page may now have capitals, dots and underscores in its name; it still starts with a letter or digit and holds no slash, so it cannot leave the map (src/server/actions.rs). The page takes no input at all while the map or the server is gone, and refuses writes to a MAP.md it cannot read.
- A note from the page may start the file of a step nobody opened yet, only for a step the blueprint or the map has (src/server/actions.rs).
- Still holds: the page was only made smaller; what it reads, sends and allows is the same.
- Still holds: only the drawings of the icons changed.
- Still holds: the corners of the page became a setting, kept in the browser with the others.
- Still holds: starting an agent and answering it take the key as before; the page can now ask whether its key is good (`key` in src/server/routes.rs), which tells nothing else. The card no longer says that an agent works as the person; SECURITY.md and docs/usage.md do.
- Still holds: only the drawings of the icons changed again.
- Skills others wrote are handed to agents now: only those of catalog/skills.md, the person's own copy before the project's. An agent fetches one that is missing without asking, at the one commit the list names, whose files were looked through first; no link is followed and nothing in it is run (src/skills.rs).
- A guest may set their own picture: only GitHub's and Gravatar's addresses or a small JPEG, PNG or WebP are taken (`face` in src/server/share.rs, tried in tests/server.rs).
- Still holds: the page lost a library and gained nothing that reads or sends.
- Still holds: in Share the phases open inside the panel, below their row, and one switch lets in anyone with the link; what each may do is the same.
- Sharing was tried against before its release. Fixed, each with a test that failed first and tried again on the built program: a name given at the link for anyone could be someone else's (`a_walk_in_cannot_pass_for_someone_who_was_asked_in`), guests were sent more than the map as it is (`a_guest_is_sent_the_map_as_it_is_and_nothing_else`), a guest's note could read as the person's or hide words (`a_guests_note_says_first_whose_it_is_and_hides_nothing`), what can be taken back and what a guest adds had no end (`what_can_be_taken_back_and_what_a_guest_adds_to_a_step_has_an_end`), unfinished requests held the door (`whoever_only_holds_the_door_keeps_no_guest_out`), a copy to send held the map's past (`the_page_view_writes_has_the_map_as_it_is_now_and_nothing_of_its_past`, `scripts` in ui/check.mjs), a link in a clone was read without end or out of the project (`a_link_to_what_never_ends_is_not_read`, `only_a_file_of_a_size_is_read`, `a_projects_skill_is_read_only_inside_the_project_and_after_the_copy_nomiss_fetched`), the plugin took nomiss from the registry a repository names (`every_npx_line_an_agent_is_given_names_the_registry`), and who works on what changed without the key (`who_works_on_what_changes_only_with_the_key`).
- Still holds: the page now gets `me`, the name in git's settings of whoever serves the map, so their own changes show with their picture; a guest gets null there (src/server/share.rs), as with the GitHub repository.
- Still holds: Move and Hand became the Settings choice with icons; nothing else changed.
- Still holds: the bend at the glass rim is drawn in the browser from the panel's own size; nothing is read or sent for it.
- Still holds: a guest's note is marked with their name after its day; what guests get and what agents are told of it is otherwise the same.
- The rest of that review was each fixed, dismissed with a reason or written in SECURITY.md under Known limits. Fixed, each with a test that failed first: one guest's connections kept the others out (`a_guest_who_holds_the_door_keeps_no_other_guest_out`), the way in stayed open or answered in the clear when it should not (`the_way_in_closes_and_opens_only_as_it_should`), a guest added steps without end (`a_guest_adds_steps_only_up_to_a_number_and_nothing_once_they_are_out`), a look for a release was repeated and run in the project (`a_look_for_a_new_release_is_not_repeated_and_not_run_in_the_project`), a project's own skill was given as nomiss's (`a_projects_own_skill_comes_after_the_checked_one_and_says_whose_it_is`), a write that could not finish emptied the file (`a_write_that_cannot_finish_leaves_the_file_as_it_was`), a map or its head that is a link was read (`a_map_that_is_a_link_out_of_the_project_is_not_read`), a program of the project could stand in for git (`a_program_in_the_project_does_not_stand_in_for_git`), nomiss among a project's packages took the project for its source (`nomiss_among_a_projects_packages_does_not_take_the_project_for_its_source`), a remote that only held GitHub's name was asked there (`only_a_remote_at_github_names_a_repository_there`), projects shared a file for reports (`every_project_has_its_own_file_for_reports`), a watched path out of the project hid the others and taking a skip back deleted through a link (tests/check.rs, tests/server.rs), and an update dropped a file someone added (tests/unpack.rs).
- Still holds: tried once through the real ssh tunnel on an empty map before 0.3.1. It takes the name `nomiss`, says how a request came (`http` was sent on to `https`, `https` answered), and joining set a Secure cookie and gave the map.
- Still holds: a page test in ui/check.mjs waits better; nothing else changed.
- Still holds: Auto is written, and a step is settled, closed or opened again from the page, only with the key of the link; a guest has none of them. An agent on Auto is told to leave what cannot be undone and what reaches other people to the person, and its own permission mode still holds (src/server/routes.rs, src/cli/working.rs). A model's name is checked before it goes on a command line.
- Still holds: text of the map is escaped before anything else, and a link takes only an http or https address; tables, lists in lists and links of agents are laid out now (tests/page.rs).
- Still holds: only where the map stops when an agent starts, and its page check, changed.
