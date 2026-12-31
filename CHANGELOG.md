# Changelog

What changed in each release, newest first. The map page shows these when it
checks for updates, and each release on GitHub carries its section.

## 0.3.5 (2027-01-01)

- **The system, drawn.** A map has a third page, **System**: what the project
  is made of, as a picture. What people use stands on top, what runs without
  them lies under it, what is kept hangs as cards under the part that keeps
  it, and a service someone else runs stands outside. A cord goes from a part
  to the one it needs, dashed where the answer comes back later; a lock marks
  personal data. Many things kept hang as small cards in columns, and pointing
  at one shows all it keeps and what it belongs to. Point at a part to see
  only what it has to do with, click it to open the step that says so; on a
  phone it is a list. It is drawn from
  plain lines under four headings in the architecture steps (`## Parts`,
  `## Needs`, `## Remembers`, `## Belongs`, in FORMAT.md), which you can change
  by hand. An agent that works on those steps is told how to write them, to
  show you the parts before anything is built on them and to keep the lines
  true once they are there, and from the
  architecture phase on **Draw the system** starts one on it, from the code
  where there is some.
- **A stack, suggested.** While nothing is built and no stack is written,
  **Suggest a stack** is one of the things an agent can be started on, and an
  agent asked for the stack in a terminal does the same. It takes what the map
  says already (what the project ships and does, who it is for, its smallest
  version), settles only what still narrows it, such as what ships first, one
  store or both and what you know well, and writes one whole stack into the
  step, with what each part could be instead. On Auto it picks, and **Look
  over** lets you keep or change each part. It sets nothing up: that stays a
  task of the step. A project whose code is there already is not offered one:
  its files show its stack.
- **Much more to choose a stack from.** The catalog's list for the stack was one
  essay. It now has frameworks, databases and hosts for pages that only inform,
  web apps, phone apps, desktop apps and games, each with when it fits; a step's
  **Tools and websites** shows the ones for what your project ships.
- **A question has the whole window.** What an agent asks came up in a small
  card above the toolbar. It takes the window now, one question at a time in
  large type, with what the agent said beside it. A press marks an answer and
  **Send** sends it, so a slip of the finger starts nothing. **Answer later**
  puts it away to one line above the toolbar, and it waits there by itself
  while you have a window open or are writing. A screen reader hears the
  question as the window opens, and an answer you marked is forgotten once
  its question is answered or stopped from somewhere else.
- **Your own press is not taken for an agent's.** On a slow or busy computer
  the map could take a change you made on the page for an agent's work: it
  showed someone writing in that step and, with Follow on, went there. It knows
  what it wrote itself by the file now, however late it looks.
- **A phase you add is a phase of its own.** The map called it 01+ and its
  window Phase 1.5 of 15, as if it were a part of phase 1, and its steps had two
  stray letters before their names. It goes by its name now, with the mark of a
  phase where the others have their number, on the map, in lists and in exports,
  and the last phase is 14 of 14 again. While you are in it another one can be
  added, too: that answered Bad request.
- **A name in Arabic is cut at its end.** Where a name read from right to left
  had no room, its first words went; now the last ones do, as in any other name.
- **What a guest may do stays beside the sidebar.** With many phases to work on,
  the list of them lay over it on a tablet.
- **Phases given one right after the other all count.** Pressed quickly in
  Share, only the last one was kept, and of two taken away the first came back.
  Remove right after that no longer says They are not here any more, and who may
  work is no longer shown as Can view after a slow answer.
- **You keep your place when the list of languages closes.** In Safari and
  Firefox, too, the keyboard is still in the export window then.
- **An agent answers for a skill once, and the map counts it once.** One that
  did several pieces of work in a session was asked again, at the end of each,
  what every skill it had opened since the start had changed, and the map
  counted it as used again. Now it is asked about those it opened since its
  last piece ended, and the map shows each of them once for that, at the time
  and the step it was opened.
- **History counts an agent's tokens once.** After some 600 reports in one
  place, the tokens of a piece of work already done could be added up twice.
- **Wires without ties.** Settings has **Cable ties**: switched off, each
  wire on the map runs by itself. The ties you moved or made are kept and
  come back with the switch.
- **A tool's link leaves the map open.** The name of a tool under **Tools and
  websites** opens its site in a new tab, as its icon already did.
- **Somewhere to try a change first.** The Environments step now asks for a
  place to try a change before production, or a written line on how a change
  is checked when production is the only one. A project that settled this step
  before is asked to look at it again.

## 0.3.4 (2026-12-28)

- **Can it be copied overnight?** A new step, What is hard to copy, for what strangers use or what has to earn money: write the one request that would have an agent copy it, see what that copy lacks, and build on that from the first version on. On the Idea page it is the stem of the flower.
- **An agent at work, seen from the Idea page too.** Starting one there no longer takes you to the map. The bar above the toolbar has the step's whole name again and says for how long the agent is on it and on what it does now. Its list keeps the steps it is done with and what each took, and a long task is two lines at most. No "someone" stays behind after a step your own agent did.
- **The map stays with you.** It keeps to the phase or the step you went to, whatever opens on it and however small the window gets, until you move or zoom it yourself, which also ends Follow. The zoom menu says where it goes: See everything, Go to phase 6, Go to this step.
- **See what an agent would work on.** Each thing you can start one on lights up its steps on the map as you point at it. The map moves only where they are out of sight, and is as it was once you close the card.
- **Agent and model in one step.** From Claude Code on one model to Codex on another is one press now, and what an agent works on is apart from how it works.
- **"I don't know" is an answer.** Every question of Which steps fit ends with it. The steps it is about stay on the map, and the map says that nobody knows yet instead of saying that it is so.
- **PDF first, in any language.** The export menu begins with the PDF and ends with Markdown. Other… opens all languages, each under its own name, and finds one by either name. A long list opens where the one you have is.
- **Lists open inside their window.** What, Version, Compare with and After take the place of what is under them instead of lying over the window, and Escape closes the list alone. On a phone held sideways a window keeps to the screen and scrolls.
- **Panels stay on the screen.** Settings, Help and the version left it when a phone was turned or the window got narrow, and with large text only a strip of them was there. On half of a laptop's screen the toolbar lay over the buttons they open from.
- **Guests get in with a phone held sideways.** The button under their name lay below the end of the screen.
- **A phase you can read.** On half of a laptop's screen the map opened with three phases too small to read, and Go to phase did nothing. It shows the one you are in now, at full size.
- **The last task closes its step.** Tick it and the step is done, with nothing else to press, unless another box in it is still open; untick it and the step is open again. **Mark as done** is at the top now, beside Start an agent, and answers at once.
- **Nothing jumps.** Something is wrong turns into the field you write in and back, buttons slide in and out, a heading goes with its text, and a panel that folds no longer flashes back to its full height. Glass is blurred all the way while a panel grows.
- **Each part of a step folds.** Close what you do not need, and it stays closed in every step until you open it. What you look up now and then, such as evidence, notes and tools, starts closed, and what you write opens the part it goes to.
- **You have a name here.** What you did says your name with your picture, where it said "the user", and a name or a picture opens all that person did on the map, from the search too.
- **Compare opens under what you press.** Compare with latest showed its answer at the top of the page, out of sight.
- **More can be pressed.** The names in the stack and the icon and name of a tool open their websites, and Copy link shows that it copied.
- **Two more switches in Settings.** Highlighter takes the strokes off the guidance, and Open in noguess takes that button off the Idea page. In noguess, Unlink lets go of the project.
- **The idea is a folder.** Its papers, one for each step it is made of, lie in it and fan out as you open it: white by day, black by night. A paper and its petal light up together under the pointer, and either opens the step.
- **Nod is a cat.** The dot under the flower grew ears, whiskers and a tail. He thinks and types while an agent does, tilts his head while it waits for your answer, says hello, is glad when a step is done, and can be petted, carried off and thrown, against a bar or a card too: wherever he ends up, he goes back to his place. When he holds up a paw, give him a high five. White in the dark, black in the light. On the map he sits beside the toolbar, and he lives in noguess too. In Settings he can be the dot with a face again, or only a dot under the flower that stays still.
- **Quick hands, quiet sounds.** One sound ends the one before it, and many in a row get softer.
- **Printing leaves your theme alone.** It could turn the page white, and a PDF in another language could lose its colors and its columns.
- **One update at a time.** Two open pages that both update no longer run it twice.
- **Large text on a small phone.** The Idea page stands in one column then, and the bar of an agent no longer writes its name over its buttons.
- **Writing in Japanese or Chinese.** The Enter that ends a word adds no step, picks nothing in a search, and in Safari sends no note any more.
- **`nomiss forgot` finds more.** A word that only looks like the thing kept lines quiet: "scrollbar" stood for Rollbar, "is entry" for Sentry and an `Access-Control-Allow-Origin` header for a test of who may see what, so many a project was never told that nothing says when it breaks for a user. Pictures and the project's own map do not count any more either, and files such as `clock.ts` are read, not taken for lock files.
- **A key's name, never the key.** Agents are told to write on the map which secrets there are and where each is set, never the secret itself.
- **The skill can be added from skills.sh.** `npx skills add seifelesllamseif/nomiss` left it out over one colon. It takes it now, and the skill says how to get nomiss where it is missing.
- **Installed is not the same as on.** When a `package.json` lists a well-known tool for errors, analytics, rate limits or webhooks and no code uses it, `nomiss forgot` says so, by its name.
- **Ask the way people ask.** "Do we have analytics?", "is the stack stable?", "set up CI" or "users can't log in" now leads an agent to the step it is about, and the search on the map finds what was decided, such as the name of a tool, not only titles. Technology selection is called Technology stack now, and Event tracking Analytics events.
- **Reminded only of the steps that matter.** A step whose evidence names a whole folder was brought up at every commit that changed a file in it, and as an agent finished, though `nomiss check` does not follow that folder. Now neither does. A file you moved counts as one the agent changed.

## 0.3.3 (2026-12-25)

- **The idea has a page of its own.** Idea, above Lifecycle, draws it as a flower: a petal for each step it is made of, as full as that step is settled, with what was decided beside it. A petal or a line opens its step, and the dot under the flower thinks, writes and is glad with the agent that works on them. Open in noguess takes the idea there to think it over, and what changes comes back as tasks.
- **What was decided, in plain words.** Where one line says what a step decided, in the overview and in a phase, it showed the marks of a list, a table or a link along with the words. It says the words now.
- **Large text on a phone.** With large text set in the browser, the bar at the bottom squeezed its small buttons to nothing. It takes a second row now.
- **The agents bar in Firefox.** The dots at the end of a long step were drawn over its last letters. It is cut off cleanly now.
- **A shared map keeps up.** Someone you let in could go on seeing the map from before a change, when their line dropped at that moment or two of them asked at once. Their page asks again now until it has it. On a slow computer they also waited for the map one after the other; now they get it together.
- **The picture of the map in Safari and Firefox.** Shown small, its longest names ran to the edge of their card. They keep their place now.
- **Two fingers zoom on a phone.** The map comes closer or goes away between them, where it jumped to one side before. And a phase you were moving stays where it is when the phone takes the finger away, instead of going along with the next one.
- **A cable tie is easy to take at any zoom.** The room around it shrank with the map, so a finger missed it with much of the map in view. And while you draw across lines, how many you meet stands over the cards, where it was half hidden under them.
- **A large map opens in a third of the time.** The page asked git about every commit and file its evidence names, one after the other. It asks for all of them at once now, so a map that took two seconds opens in less than one, and a change on it shows up as soon. `nomiss check` is quicker too.

## 0.3.2 (2026-12-24)

- **Auto: it decides and keeps going.** It is on in every new map, and off in one you have already. The switch is where you start an agent, beside its questions, and in the bar while it works. It stops asking, takes the answer it would have suggested, closes the step and goes on to the next, each with a fresh agent, until nothing is left that it can do. Switch it off and it ends with the step at hand. What only you know, what cannot be undone and what reaches other people still waits for you. It is one line in the map, so an agent in your terminal follows it too.
- **Done for now.** What an agent decided without you is listed in its step, with the other answers it could have been, and the step has a mark of its own. Look over goes through them one at a time: keep it, or pick another, and the step opens again with that as its task. `nomiss check` lists them too, and a release says which key ones nobody looked at.
- **Which model.** The start menu says which model your agent works on, and Change picks another. Claude Code starts with Sonnet for the steps that are text and Opus for those that are code; the others start with the model set in them.
- **Alerts.** Settings can tell you with a notification, a sound or both when an agent is done, asks you or stops on an error, each with its own sound. It starts at none, and works while the map is open in a tab.
- **What you do can be heard.** Up as something opens and down as it closes, a note for each phase of the overview, clicks that climb as you hold a button, a chord when a step is done. All of it is short and quiet, in one key, on one of four kinds of instrument, with one switch in Settings.
- **Cable ties on the lines.** The lines from a step to what it depends on run through a tie where they leave the card. Pull it and they come along, swinging. Hold Shift and draw across some lines to tie those too, double-click to cut a tie, and Reset layout puts all of it back.
- **One link, and they sign it.** Share is a ticket: press it, and the link is copied. Whoever opens it finds a tag on a cord with the map's own flower, writes their own name on it and is in, to view, until you give them phases from the list below the ticket. You no longer write down who comes. Remove someone and the link ends with them, while the others stay. When the way in had to open anew, they come back under the name they had, and nobody who only holds the door keeps the others out.
- **Shared links open.** Without `cloudflared` on your computer a link goes through Pinggy, whose page comes first, and its **Enter site** did nothing. It leads on to your map now, and the ticket says until when that link works. With `cloudflared`, a new link could lead nowhere for a minute or two: it is copied once it works, and closing the panel does not give it up.
- **A safer door for guests.** Whoever opened a shared map comes back over a secure connection only, and the page that lets them in runs no script but its own.
- **An export in your language, or in two.** Pick a language beside the PDF or the picture, or two that then stand side by side. A map you did not write in English asks which one you want the first time. Claude Code or Codex on your computer says it: it gets those lines and nothing else, and each line is asked for once.
- **The map goes on without its terminal.** A map whose terminal was closed, or that an agent started and left, stopped as soon as it had something to say there, Update among it. It goes on now.
- **A done step is not the end.** Something is wrong, on any step with a decision, takes your words as its task, as often as you have something to say, and opens a done step again. Mark as done, beside the tasks, closes a step on your word.
- **What it used.** The bar, the card at the end, each step of a longer run and the history show the tokens an agent started from the map used.
- **The bar stays small.** The agents bar stays minimized when a question is answered or the page is reloaded, shows each task whole and scrolls to the last one, and no longer calls the agent you started someone.
- **Nothing is missed on the page.** An agent's report that came together with a change to a step did not show until the next one. A heading or a task inside a code sample is no longer read as one of the step's own.
- **What agents write is laid out.** A table in a step was shown as raw lines and a link as its address. Tables, links, lists inside lists and code samples now show as they were meant, a wide table scrolls by itself on a phone, and each **Done when** line that holds has a check, with its proof under it.
- **Old docs are not proof.** An agent filling or working on the map takes the docs in your project as a hint of where to look and what to ask. What holds now comes from the code, the map and you, and it writes that in the map and leaves the old doc alone.
- **A decision you can skim.** A step's Decision was one block of large text. Its first sentence stands out now and the rest is a list of points, and agents are told to write it that way.
- **The map lands on the step.** Starting an agent moved the map to its step and then past it, to an empty place. It stops at the step now.
- **Enter opens the card again.** After you had dragged the map, the next Enter on a card did nothing.
- **Settings and Help fit a small phone.** They scroll there now, where their top was out of reach.
- **An update cut short leaves the old nomiss.** The install script puts the new program beside the old one and swaps them at the end, and gives up on a connection that stalls. On Linux, Update on the map works too when nomiss was updated elsewhere while the map was open. And what you changed in nomiss's own files in `~/.nomiss` stays kept when an update ends halfway.
- **Two versions, told apart by words.** A step's history compared Arabic, Russian or Chinese letter by letter. It compares whole words now, in any language.
- **A PDF keeps the shape of a step.** Code, small headings and quotes in a step came out of an export as one line of text. They look like what they are now.
- **Windows line endings are no change.** A step whose file ends its lines as Windows does was listed as not committed, though nothing in it had changed.
- **The highlighter goes over code too.** A phrase with code in it was only underlined.
- **Installed with npm, it runs alone.** A Node process of some 40 MB stayed beside `nomiss serve`. The program takes its place now, except on Windows.
- **What you can build on.** CONTRIBUTING.md says which parts of nomiss a script can count on, what counts as breaking one, and that a release that does raises the second number of the version and says so first.
- **An app's title stays on its line.** `nomiss name` prints titles from the app stores, which anyone can write. A line break or a terminal code in one is taken out now.
- **Glass blurs again.** Cards and menus over the map blur what is behind them, so their text can be read.

## 0.3.1 (2026-12-23)

- **Glass, if you like it.** In Settings, Glass lets the map show through the bars, panels and menus, lit along their edges like the dictation button, with a slider for how much that opens below it. In Chrome and Edge the glass bends what is behind it along its rim, as a lens does. It is on at first, at its clearest.
- **Highlights work around code.** A highlighted phrase with code in it is underlined with the marker instead, so the code no longer covers the highlight.
- **Notes say when.** A note taken on the page is saved with its day and shows it, the dialog closes once a spoken note is saved, and dictation is grey like the rest of the page.
- **Move and Hand side by side.** Both tools are on the toolbar, in one track like the choices in Settings, and what you did shows with your own picture in History.
- **What did my AI forget?** `npx nomiss forgot` says it for any project, with no setup and no map: the backup, limit, access test or way back that nothing in the repository shows, the worst first, each with the file that says it matters. Asked that question with nomiss, the same agent named 89 of 90 planted holes instead of 70 ([how it was measured](docs/usage.md#what-it-catches-measured)).
- **A plugin for Claude Code and Codex.** Install nomiss from inside your agent and ask it what you forgot. It runs that command, looks deeper itself and offers to fix the first.
- **Proof you can run again.** `nomiss prove` lists the test commands behind the steps that are done, and `nomiss prove --run` runs them and names the steps that are not true any more. It never runs one you did not ask for.
- **Five new steps, 200 in all.** Working with coding agents: what they can reach, what waits for a person and what proof they bring. Files and uploads. Checking AI answers. Running in containers. Overload. A small project gets only the first; the others show up when the product has what they are about, or has grown enough to need them.
- **Sharper steps.** Lessons from real outages, breaches and slow databases are now in the steps they belong to, each a line or two: retries that make an overload worse, pull requests that reach your secrets, backups nobody restored, a health check that restarts everything at once. Some of these steps ask for something new, so a map that decided one of them before is asked to look again.
- **Setup asks whether your agent should keep the map true.** With a new map, `nomiss init` asks once if your agent should be asked to update it before it finishes, and for which agents. Enter says yes for Claude Code and Codex, where it was tried for real; a no adds nothing. An agent that does the setup asks you instead of deciding. Projects that have a map are not asked: there, `nomiss init --agents=claude,codex` adds it.
- **A deleted map comes back.** When someone deletes, moves or empties the map, or one step of it, nomiss says what happened and gives the git command that brings the newest version back, in `check`, on the open page and at the commit that does it. `nomiss init` no longer puts an empty map where one was: `nomiss init --new` does, if you want that. A file it cannot read comes with the last version it could.
- **The page holds up when the map does not.** A status with a typo used to blank the whole page; now that step says it cannot be read, and why, and so does a file with a merge conflict. When the map or the server is gone the page says so, takes no clicks or keys meanwhile, and keeps what you were writing. A tick lands on the task you clicked, also when an agent changed the list a moment before. Titles such as "#1 priority", "[Later] rework" or "2026" stay as you wrote them. Long paths and links no longer run off a phone. On a branch from before the map, nomiss names the branch that has it.
- **Icons of our own.** The map has its own set of icons, each with a cut line and a solid piece, and each moves a little when you press it: the gear turns, the book opens, the link comes apart and closes. With reduced motion on they stay still.
- **Sharp or round.** Corners, in Settings, changes the boxes and the icons of the map together: round bends every corner of the icons too. It starts round.
- **Share your map.** Share gives you a link for a friend, who opens it on any phone or computer and installs nothing. They can view, or work on the phases you tick: tasks, notes and new steps. Or switch on one link for anyone, who says a name and can view. You see who is here and what they have open, and can remove them at any moment. Links end when you stop the map.
- **Real faces.** The people in your commits show with their GitHub picture, whatever email they commit with, also in a private repository when you have `gh`. Invite someone by `@username` or by email and their picture comes along, and a guest can press theirs to choose a photo. Nobody's email is sent to GitHub or reaches the page.
- **Each on their own phases.** Assign a phase to someone, and your agent leaves it to them while theirs leaves yours to you. `nomiss check` gives each of you your own next step. It is kept in the map, so it works for two people with the same repository too.
- **Write a note, not only say it.** A step has a button for a typed note beside the one for a spoken one.
- **The right skill at the right step, by itself.** Your agent is now told which skills can help with the step it works on, such as `ponytail` before it writes code or `grilling` before an idea is settled. It picks the ones worth it, fetches what is missing, says what each changed when it is done, and turns off one that keeps not helping. Each step shows which were used, how often, when, by whom and what they did, with a switch that has the last word.
- **Tools and websites beside the skills.** A step lists both, with the tools in your stack marked. Skills and tools, on the project's page, shows everything the catalog has for your project in one place.
- **Works in a locked-down agent right after an update.** An agent that may not write in your home folder could not run a freshly updated nomiss. Now it can.
- **One agent suggested, the rest a tap away.** Start an agent used to list every agent on your computer. Now it suggests one, the agent that opened the map, or the last that worked on it, or the only one your project has files for, and the others are under Another agent. A page left open from an earlier `nomiss serve` says that its link is old before it asks you anything.
- **Small things on the page.** The steps that wait unfold in place as ordinary cards, tools to consider show their icons, the filter menu has the history, the button to your phase is back at the bottom, the settled count climbs to where it stands, and a phase you are dragging no longer jumps when the map changes. You can dictate a note on a step nobody has decided yet. What your browser's search finds on the map is no longer left under the sidebar.
- **The stop hook catches more.** An agent that is about to finish now sees more of each decision its change may have made wrong and is told to read all of it, and one that was already told and carried on is asked once more. Before, it could note that a decision still held when it did not.
- **More to choose from in the catalog.** Guides and tools for system design, reliability, secrets, AI features and more.
- **A copy to send holds only what the map says now.** The page `nomiss view` writes, and the HTML you save from the map, no longer carry what a step said before, your commits, the address of your code or what linked maps decided. Your own live page still shows all of it.
- **What a guest gets, and what a guest writes.** Someone you share the map with is sent the map as it is now and which step an agent is on: not its past, not where your code is, not what you asked the agent. A note of theirs starts with their name, and your agent takes it as theirs, never as your answer. Whoever comes by the link for anyone cannot take the name of someone on the map; invite that name and the real person gets a link of their own.
- **Only your own page decides who is in.** Sharing, removing someone, assigning a phase, taking a change back, stopping an agent or the server and updating nomiss from the page need the link `nomiss serve` printed. A page left open from an earlier run says that its link is old.
- **Safer in a repository you did not write.** nomiss reads only real files, of up to 16 MB, and a map only when it is the project's own, not a link to one elsewhere. A skill the catalog names is fetched at the commit that was looked through even when the repository brings a copy, and one that only the repository has is given to your agent as the project's own, not as nomiss's. nomiss and the agents it starts leave out the relative folders of your `PATH`, so a program in the repository never stands in for `git` or `curl`. The plugin and the docs take nomiss from npm itself, whatever registry the repository names.
- **Nothing hidden in a note.** Characters that do not show are left out of a note, a title or a reason written on the page, and one that opens a comment (`<!--`) is refused with a sentence that says so.
- **Undo keeps the last fifty changes.** It kept every one before, for as long as the map was open. One that could not be written can be tried again.
- **A write is whole or not at all.** What nomiss writes into the map takes the file's place only once it is complete: a full disk or a stopped program leaves what was there.
- **Sharing holds up.** One guest's open connections do not keep the others out, you can remove someone while the map cannot be read, a second address that starts like a guest's name is not taken for that guest, a guest adds up to a hundred steps to a phase, a picture is a small JPEG, and a link typed with `http` is sent on to `https`.
- **`check` is harder to quiet.** A review that says Fails fails the check instead of waiting for the next review, a watched path that leads out of the project no longer hides changes to the other steps, and a `map/MAP.md` that is a link out of the project is reported as no map.
- **Files you put beside nomiss's own survive an update.** Like the ones you edited, they are kept in `~/.nomiss/edits`.
- **A little smaller.** The list of changes inside the program is packed with its other files.

## 0.3.0 (2026-12-23)

- **Start your agent from the map.** The live map has a button that starts the agent you choose, of the ones you have installed (Claude Code, Codex, Gemini CLI or OpenCode, signed in as you and with your model), on one step, on every open step of a phase or on the whole map. You watch it move from step to step, and each step turns green in front of you. What it needs to know it asks you there, one question at a time, with likely answers to click, your own words, or "You decide". It leaves its changes uncommitted, so you can look first, and Stop ends it. For any other agent it copies the prompt.
- **You never fill in a map yourself.** On a new map the first button is Fill the map: your agent reads the project, writes the steps and asks only what it cannot find, and you can leave any answer to it. An idea with no code gets a draft to correct instead of an interview. When a map falls behind, one button has an agent bring all of it up to date, and another has it ask you the questions that still wait.
- **All 195 steps, or only the ones that fit: you decide.** A new map holds every step. `nomiss scan` reads your code for what it ships and does, naming the file behind each finding, and suggests a smaller map from a few broad questions: how far along the project is, who uses it, what it is for, what a day down would cost. Say yes and only the steps that fit count; the rest wait under Not yet and join as the project grows into them (users, a client, a second person on it). A web app one person is still building then has 15 steps to settle instead of 91. On the map itself, Which steps fit in the filter menu asks the same questions one at a time, and the steps that do not fit leave the map as you answer, right where you are looking; it changes your mind back too. Maps you already have stay as they are.
- **Your agent spends far fewer tokens on the map.** It used to read the rules, the check and the guidance of every step it touched one by one, so a feature cost two to three times what it costs without a map. Now one command prints what the task needs, and a feature costs about 40% more, with the map kept as well as before. A typo costs nothing extra. [What it costs, measured](docs/usage.md#what-it-costs-your-agent). In a project you already have, run `nomiss init` once: it renews the line in `AGENTS.md` that tells agents so, and your agent is reminded to.
- **The map knows when you are there.** Go to phase shrinks to a lit icon while your phase is in view, and says where it goes once you move away.
- **Nothing jumps any more.** Steps that do not fit fade out and the others glide together, cards and the side panel grow and shrink to what they hold, the highlight in a dialog slides to the tab you pick, and its old content fades out before the new comes, in every place with tabs. Moving to the next or previous step, or up to the phase, changes only the words, which rise softly into place; the window behind them stays still. The tool you pick in the toolbar slides too. Dialogs grow out of what you clicked and close the same way. With reduced motion on, things only fade.
- **The page never loads again.** A change to the map, by you or an agent, shows where you are: no flicker, and the step you have open stays open.
- **See what waits, or put it away.** Point at "12 not yet" under a phase and its steps unfold; click one to read it. A phase where all of them wait says "12 not yet" instead of "0 of 0 settled", and opens on them. The eye in the toolbar hides the phases that have nothing else yet: they fade, the others glide together, and it stays that way until you show them again.
- **Exports worth sending.** Save as PDF makes a document in your project's own name: a cover with how far you are, a page that opens each phase, then what was decided, with real status icons, tables and page numbers. The flower on it is drawn from your project's name and opens petal by petal with what you settle: on the cover for the whole project, on each phase's page for that phase. The picture of the whole map comes in two rows you can read, not one long strip. The export window shows both before you save them: the real first page and the real picture of the map, phase or step you pick, and each saves with one click. A switch leaves out the legend under the picture. Choosing a version to compare with no longer breaks it.
- **Your progress as a skyline.** The overview shows a tower for each phase and a block for each step, coloured by how it stands. A phase with nothing in it yet says how many steps wait.
- **Move around with one tool.** Drag from anywhere to move the map, and a phase by its title. Everything you can click shows it, and ⌘B or Ctrl+B opens and closes the sidebar, whose button stays in place.
- **Settings, help and updates open beside the map.** What you change in the settings shows at once, help has a tab for the marks and one for the keys, and none of them covers the list of phases.
- **Skip a phase in one press.** The page no longer asks why; before a release `nomiss check` has your agent write the reason. Hiding a phase in one browser is gone, and what was hidden shows again.
- **Everything that was done, in one place.** The project's overview has a History: what you did on the page, what each agent worked on and every commit to the map, the latest first, with who, when and which steps. It is kept in the clone's own git folder, so it stays when the temp folder is emptied and is never committed.
- **Take it back.** ⌘Z, or the arrow in the toolbar, takes back what you last did on the page: a skipped phase, a tick, a note, a step you added. ⇧⌘Z does it again. A file your agent changed since stays as it is, and the page says so. A skipped phase has Bring back right under its name too.
- **Fewer buttons, less in the way.** The three filters and the count of steps are now one Filter button with the number of steps it shows; Still open, Key steps and Which steps fit are in it. The way back to your phase is the first button of the toolbar. In a dialog, what you need less often, such as History and Details, stands at the bottom.
- **The rain stays behind your work.** Changing between light and dark used to cover the whole screen; now it rains on the background only, and the cards and panels follow at the end.
- **Checking for updates offline ends.** It kept turning with no internet; now it says you are offline.
- **Adding a phase is one small sheet.** Its name, what it is for and where it goes, with nothing around them to read.
- **One way to move around.** Every step, phase and project page has the same path at the top: click a name to go up, its arrow to pick another, or the left and right keys for the one before and after. Menus are rounder and roomier, a step not started yet has a dashed ring, and a key step has the same star on its card, in the help and in the toolbar.
- **Every step says what it is for.** A phase's list of steps shows a line under each name until your project's own decision takes its place.
- **Your other tools keep their files.** The skill told agents never to create a `TODO.md` or `NOTES.md` in a project with a map, so a tool that hands work over through such a file was at odds with it. An agent still starts no plan of its own beside the map, but a file you or another tool asks for is written as asked.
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
- **A map with fewer files.** An agent filling a map writes only the steps the project has reached, not a file for each step it could think of, and leaving out a step nobody is hurt by (no app store for a website) no longer waits for a reviewer. Until the scan's questions are answered, `nomiss check` asks for that alone instead of listing every step.
- **Small changes stay small.** Fixing a typo, copy, formatting or a comment no longer sends your agent to the map at all. Decisions, features, security, data, money and releases still do, and so does anything it is unsure about.
- **Key means one thing: it hurts when skipped.** Backups, rollback, production secrets, environments, CI, access-control testing, alerting, error tracking, logs, security incidents, TLS, DNS, cost, accounts and access, security patches, accessibility, legal pages and a few more are now key, because skipping them hurts users, their data or the money, though they are easy to change. Steps that are only hard to change later, such as technology selection, no longer are. Key steps are what `review: key` asks a second look for and what `--release` waits for. The map marks them from the start, not only once decided, and calls them Key steps.
- **Data has its own word.** `features` now has `database`: any place the project keeps data of its own, a file store and the device included. A site whose only server code is a contact form no longer gets the database and backup steps, and an app that works offline gets them without the server ones. If your map lists `backend` alone, `nomiss check` asks which it is.
- **Less noise.** A step not started yet is no longer reported as stale, the stale list says it is the guidance that changed and not your code, and only a done step is asked for proof, not one still in progress.
- **Your line in `map/MAP.md` stays whole.** A switch on the page that turns a situation on or off broke the line when its value was in quotes, and dropped words written without brackets. It now changes the value as nomiss reads it, and your note after it stays. An indented paragraph in a step no longer vanishes from the page.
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
- **A third of the size.** On a Mac with Apple silicon the program is 1.4 MB, down from 4.2 MB, and its download 0.9 MB, down from 1.7 MB. On Linux and Windows it is 1.5 to 1.8 MB, down from 4.3 to 4.9 MB. It answers the same and as fast, on a repository of 30,000 files too. Our checks fail if it ever passes 2 MB.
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
- **The page keeps what you are writing.** When an agent changed the map, the page reloaded and wiped the phase you were typing or the note you were dictating. It stays now.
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
