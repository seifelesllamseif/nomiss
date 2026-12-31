---
status: done
guidance: 2
---

## Decision

One crate, a library and a thin binary, split by area (cli, model, store, scan, check, page, server, install, helpers). The blueprint, catalog and skill are files built into the binary and unpacked to `~/.nomiss`.

## Parts

- nomiss, cli, Rust: reads the map, checks it and serves its page
- The map page, web, React: shows the map and takes what the person changes
- A coding agent, not ours, the person's own: does the work a step asks for
- GitHub, not ours, GitHub: holds the releases, the catalog and skills
- A way in, not ours, Cloudflare: lets invited guests in, Pinggy where it cannot

## Needs

- The map page > nomiss: reads the map, sends changes
- nomiss > The map page, later: says that the map changed
- nomiss > A coding agent: starts it on a step
- A coding agent > nomiss: asks the map, reports its work
- nomiss > GitHub: looks for a release, fetches a skill
- nomiss > A way in: opens the map to guests

## Remembers

- The map, in nomiss: each step, what was decided, its proof
- History, in nomiss: who changed what, what agents did
- The blueprint, in nomiss: the steps, the catalog, the skill

## Rationale

One thing to install, update and test, which works offline and whose guidance always fits its version.

Turned down:

- Node scripts with the files beside them, the first version (`cli.mjs`, `map.mjs`, `view.mjs`, 68299a7): they need Node on each computer. Replaced in 53635c8 and archived.
- The blueprint in each project: improving it would then reach nobody. A map names steps, and the guidance stays with nomiss.
- Fetching the guidance when it is needed: no network, no answer, and `check` could change its mind with no update (weighed later). The catalog is the exception: an agent may read the newest from GitHub when it picks a tool.
- Several crates: nobody else uses the parts, and folders keep them apart well enough (weighed later).
- A server of ours that holds the maps: they belong in the repository, beside the code they speak of.

What would reopen this: a second program that needs some of the parts, or a feature that needs a server of ours.

## Evidence

- CONTRIBUTING.md
- src/lib.rs
- src/assets.rs
- Holds: The folder structure and the deployables list match the named pattern. Checked: Cargo.toml is one [package] with no workspace; src/main.rs only calls `nomiss::cli::run` and keeps a closed pipe from ending in a panic; src/lib.rs declares exactly the areas named (helpers, activity, assets, check, cli, install, model, page, scan, server, store); build.rs packs blueprint/, catalog/, skills/, ui/dist/view.html and src/server/join.html into the program, and src/assets.rs unpacks them. Every deployable in map/10-deployment/deployables.md ships that one binary: packaging/npm/nomiss/bin/nomiss.js only starts it, action.yml installs it with packaging/install.sh, packaging/homebrew/formula.sh points at the release archives.
- Holds: Anyone on the project can say which deployable a given feature runs in. Checked: there is one deployable; CONTRIBUTING.md "Code" maps every area, the page included (ui/ built into ui/dist/view.html, served by src/server), to its folder in it, and the PR check is the same binary run by action.yml.

## Notes

- Still holds after 0.3.0: `--release` is a flag on check in the same binary, and action.yml passes it through with a `release` input. The page's rebuilds change no boundary (it now tells by its open line whether its server is there), nor does action.yml picking the version of the commit it is pinned to. `src/scan/` is a new area: it reads a project's code for what it ships and does, and both `nomiss scan` and `check` use it. THIRD-PARTY.md is built in and unpacked with the rest.
- The daily look for a newer release changes no boundary: it is git, which nomiss runs already, left to finish by itself.
- `nomiss working`, `review` and `skill` are commands of the same binary; no boundary moved.
- The page can start an agent program: src/server runs it as a child process and ends it with nomiss. No boundary moved.
- The fixes to starting an agent stay inside src/server; no boundary moved.
- What an agent started from the page is told, and how its words are read, changed inside src/server; no boundary moved.
- The page was rebuilt for a click it now ignores; no boundary moved.
- The page shows what a step is and what each is for; no boundary moved.
- Finding out which steps fit no longer moves the view; no boundary moved.
- The page reads its own view to tell whether the current phase is in it; no boundary moved.
- What fades, grows and glides is moved by the page alone, after it has drawn; no boundary moved.
- The sheet that adds a phase was redrawn and more of the toolbar slides; both stay in the page.
- One path on every dialog moves between project, phases and steps; it only changes which one the page shows.
- Menus were redrawn; nothing else moved.
- The page takes in a change through `/data` and draws itself anew from it (`take` in ui/src/data.ts); it loads again only when another version of nomiss answers.
- Hiding the phases that wait only changes what the page draws; the map's files and its exports keep every phase.
- Tabs that fade and highlights that slide stay in the page.
- The export window shows the same document and picture it saves, drawn by the same code (`Doc` and `graphSvg` in ui/src/export.tsx), so the two cannot differ.
- A step, a phase and the project now fill one frame (`Side` in ui/src/dialogs.tsx) with a `Page` of plain data, so moving between them redraws only what differs.
- What the page changed is remembered by the server while it runs (src/server/undo.rs), the text of the file before and after, and nowhere else; taking it back writes the old text only when the file is still as the page left it.
- What the page and the agents did is a file of lines in the clone's git folder (src/log.rs), shown with the commits as the project's history (ui/src/past.tsx); an agent that may not write there reports to the temp folder as before, and the server takes it over.
- Still holds: what git has of a lost map is read in one more file of the check area, src/check/lost.rs.
- Still holds: the README gives the size and the tokens a section of their own, and the size limit in CONTRIBUTING.md is 2.1 MB now.
- Still holds: a step that cannot be read has a status of its own on the page, worked out from what `check` found (src/page/step.rs).
- Still holds: the page has icons of its own in ui/src/icons.tsx; nothing else moved.
- Still holds: the page was only made smaller.
- Still holds: only the drawings of the icons changed.
- Still holds: the corners of the page became a setting in ui/src/prefs.ts, beside the others.
- Still holds: the server says which agent to suggest with the rest of `/activity`; the page only shows it.
- Still holds: the round icons are bent from the same drawings in the page.
- Still holds: which skills fit a step is decided in src/skills.rs, by the program; the page shows it. Where the home folder cannot be written, the files nomiss ships go to the temp folder (src/assets.rs).
- Still holds: the page only shows what each skill did, from the log it already reads.
- Still holds: guests come in by a second listener of the same process; no new part to run.
- Still holds: pictures of people need no library.
- Still holds: the program gained `forgot` and `prove`, the docs a section on each and on what nomiss catches.
- Still holds: the page lost a library and gained nothing that reads or sends.
- Still holds: in Share the phases open inside the panel, below their row, and one switch lets in anyone with the link; what each may do is the same.
- Still holds: the map for a guest or for a copy to send is the same build with less in it (`for_others` in src/page/data.rs), and the changelog is packed with nomiss's other files; no new part.
- Still holds: notes with their day, Glass in Settings and grey dictation are the page alone; the parts and how they talk are the same.
- Still holds: Move and Hand became the Settings choice with icons; nothing else changed.
- Still holds: the bend at the glass rim is drawn in the browser from the panel's own size; nothing is read or sent for it.
- Still holds: a guest's note is marked with their name after its day; the parts are the same.
- Still holds: CONTRIBUTING.md gained how a push reaches main (07-foundations/branching).
- Still holds: no new part. A file nomiss writes takes its place whole (`swap` in src/helpers/fs.rs), the two lists `scan` reads are packed with nomiss's other files, and PATH is cut to its absolute folders as nomiss starts.
- Still holds for 0.3.1: the new version number, the README opening with `npx nomiss forgot` and the measured answer, and a page test that waits better.
- Still holds: Auto is one line in map/MAP.md, so a terminal agent and the map follow the same one; the page packs only the last two releases of the changelog, for a small program (build.rs).
- Still holds: only the size limit in README.md or CONTRIBUTING.md changed.
- Still holds: a test in tests/hook.rs no longer depends on who runs it, and the view lands on the step it goes to; no file or part moved.
- Still holds: the page shows a decision as a sentence and points, and takes more than one thing that is wrong with a step.
- Still holds: read again when Auto became the default in new maps; it adds no key, no setting from outside, no service and nothing about a person.
- Still holds: the page a guest comes to is packed like the map page (build.rs, src/assets.rs); no new part.
- Still holds: what an export says in another language is asked of an agent program, started as the others are (src/server/words.rs), and npm's launcher hands its process over to the program; no new part.
- Still holds: npm's launcher looks first whether the file may be run, and says so when it may not; no new part.
- Still holds: the page a guest comes to reads the word of its link from either form of the address; no new part.
- Still holds for 0.3.3: the new version number, in Cargo.toml and in the workflow example of docs/usage.md.
- Still holds: src/server/noguess.rs is one more file of the server, for macOS and Linux.
- Still holds: what a guest gets is kept a little longer and counted sooner, in the same file of the server.
- Still holds: how the map takes fingers changed in the page only.
- Still holds: the name of the person comes from one place (`me` in src/store/project.rs), and what a tick closes from another (`tick` in src/model/step_file.rs); no part was added.
- Still holds: what nobody knows is read in one place (`unsure` in src/store/project.rs) by the check, the scan and the page, what the project is among it, and a guest's name is judged and cleaned in one (`join` in src/server/share.rs); no part was added.
- Still holds: what `forgot` and the two searches gained stays in the files they had, and the patterns share one function in src/helpers/pattern.rs. The page gained no part: one style rule says the same another way, and Nod leaves a panel that has grown up to the end of the window.
- Still holds: whether a step follows a file is asked in one place (`follows` in src/check/mod.rs) for a commit and for the end of a piece of work; no part was added.
- Still holds: how a wire on the map is drawn changed in the one file noguess has too (ui/src/ties.ts); no part was added.
- Still holds: the seventh paper and the stem are drawn by the one file the other six are (ui/src/idea.tsx); no part was added.
- Still holds: when the list of languages closes, the page puts the focus back into its window; nothing between the parts changed.
- Still holds: what stands where a phase has its number is said in the two files the views already share (ui/src/data.ts, ui/src/status.tsx), and a long name is cut where it stands, at its own end by one line in ui/src/index.css. Who is here is taken in as the map is, a newer answer never undone by an older one (ui/src/agents.tsx, ui/src/data.ts); no part was added.
- Still holds: how a stack is suggested is one more file of the skill (skills/nomiss/stack.md), printed by the brief `nomiss working` already makes (`brief` in src/cli/working.rs), and one more offer among those the page has (ui/src/run.tsx); no part was added.
- New: what nomiss is made of stands under Parts, Needs and Remembers above, as docs/architecture.md draws it and coarser, so the map's System page shows it. The page that draws it is one more file of the page (ui/src/system.tsx) and how to write the lines two more of the skill (skills/nomiss/system.md, kept.md), printed by the brief `nomiss working` already makes; no part was added.
- Still holds: a question's window is the dialog the page had (ui/src/components/ui/dialog.tsx), filled by the file that held its card (ui/src/run.tsx, ui/src/ask.tsx), and the server keeps how it left its own writes in a list where it kept a map (src/server/watch.rs); no part was added.
- Still holds: whether wires are tied is one more setting of the page, kept in the browser with the others (ui/src/prefs.ts); no part was added.
