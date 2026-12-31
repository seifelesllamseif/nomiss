# Using nomiss

The commands, the live page, what `check` reports, and the GitHub Action. Back to the [README](../README.md).

## What did my AI forget?

```bash
npx nomiss forgot
```

In any git repository, with no setup and no map. It reads what the project is from its
code, then looks for what such a project should show and lists what left no trace, the
worst first: a backup, a test that one user cannot read another's data, a limit on how
often the server can be called, a check on webhooks, error tracking, a way back from a
bad release, a way to delete an account. Each line names the file that says it matters
here. Installed is not the same as on: a well-known tool for errors, analytics or rate
limits that a `package.json` lists and no code uses is on the list too, by its name. It
changes nothing and sends nothing.

It only knows that nothing in the repository shows a thing: a backup your host makes is
not in there. A trace is not proof either, so what is missing from the list may still be
broken. An agent looks deeper: with the plugin, ask it "what did we forget?".

In a repository someone else wrote, `npx --registry=https://registry.npmjs.org nomiss forgot`
takes nomiss from npm itself, whatever that repository's own settings name.

In Claude Code:

```text
/plugin install nomiss --marketplace seifelesllamseif/nomiss
```

In Codex:

```bash
codex plugin marketplace add seifelesllamseif/nomiss
codex plugin add nomiss@nomiss
```

The plugin is one skill, about 70 tokens in a session until you ask. It uses the
`nomiss` you have, or `npx`.

### What it catches, measured

Three small apps, ten holes planted in each. The same agent (Claude Sonnet) got the
same question three times per app, once alone and once with the plugin: "We launch this
next week. What did we forget?" A second call, not told who wrote an answer, marked
which holes it named.

| | Alone | With nomiss |
|---|---|---|
| Holes named, of 90 | 70 | 89 |
| Things called missing that were there | 0 | 0 |
| Cost of one answer | $0.15 | $0.14 |
| Time | 40 s | 37 s |

- **Where it helped:** no way back from a bad release, mail that lands in spam, errors
  nobody hears about, no checks on a change, no way to delete an account.
- **Where it did not:** 23 of the 30 holes, among them every way to reach someone else's
  data, a price the buyer sets and a double booking. The agent alone found those every
  time it was asked.
- **Read it with care:** we wrote the apps and planted the holes, many of them things
  nomiss looks for, and a hole raised as a question counts as named. While building them
  we saw that nomiss missed sign-in written by hand, and fixed that before counting. In
  one of the nine runs the agent never opened the plugin; it is counted as with nomiss.

The apps, the holes, every answer and the script are in
[`tests/holes/`](../tests/holes/). It runs on your account: `tests/holes/run.py`.

## Using it in a project

```bash
nomiss init       # map/MAP.md, a pointer line in AGENTS.md or CLAUDE.md, a commit hook
nomiss serve      # the map on http://127.0.0.1:6420, live; start an agent on it from there
nomiss scan       # what the code shows, and which steps fit the project
nomiss check      # what is missed, stale or missing evidence
nomiss prove      # the test commands behind the done steps; --run runs them again
nomiss check --release   # before a release: fails while a step that hurts when skipped is open
nomiss view       # the map as it is now, as one page in the temp folder to send to someone; prints its path
nomiss working "let buyers cancel an order" --as main   # what the map says about a task; --done when finished
nomiss review     # the steps that wait for a second look, for an agent that did not do the work
nomiss skill      # what your agent follows, for one that has not loaded the skill
nomiss name conjugo conjugo.app   # is the name free as a domain, in the app stores, as handles?
```

`init` creates `map/MAP.md` and adds one line to the project's `AGENTS.md` (or
`CLAUDE.md` if that is what it has), and to every other tracked `AGENTS.md` or
`CLAUDE.md` in the repo (but not inside an agent skill, a folder with a
`SKILL.md`), saying when an agent asks the map and how it reads the skill. The
line sends no agent to a file outside the project, which many may not open
without asking, so it works for teammates, CI and cloud agents. `init` also
links the skill into `~/.agents/skills` (made if missing) and, where Claude Code
is installed, `~/.claude/skills`, so Claude Code and Codex load it on their own.
The instructions live here, not in each project, so improving them improves
every project at once.

It also adds one line to the repository's git `pre-commit` hook (made if there
is none; an existing hook keeps every line, and the nomiss line goes right
after its first). Git runs it on every commit, whoever commits: any agent or a
person, so the reminder does not depend on the agent having read the skill.
It runs `nomiss check --staged`, which names each done step whose files the
commit changes while the step file is not in it, and asks to update the decision
in the same commit if the change alters it. It never blocks a commit; CI is where the check blocks.
The hook lives in `.git/hooks`, which is not committed: each clone runs
`nomiss init` once to get it. Run `init` twice and nothing changes. When an
update brings a new line for `AGENTS.md`, `nomiss working --done` tells the
agent to run `init` again.

When `init` makes a new map it asks one thing: should your agent be asked to
update the map before it finishes? On a yes it adds a stop hook to the project
for the agents you pick. An agent that runs `init` is told to ask you. In a
project that has a map already, `nomiss init --agents=claude,codex` adds it, and
plain `--agents` does for every agent host this project or this machine uses:
Claude Code (`.claude/settings.json`), Codex (`.codex/hooks.json`), Cursor (`.cursor/hooks.json`) and Gemini CLI
(`.gemini/settings.json`). An existing config keeps everything in it; one that
is not plain JSON (with comments, say) is left alone, with what to add. When an
agent tries to end its turn, `nomiss hook stop <host>` looks at what this session
changed: uncommitted work, and commits since the session began. If that left a
done step behind its code, or a step it changed waits for a review, the agent is
asked to go on, once, with the steps named. One that ended its work with
`nomiss working --done` was told then: before it commits it is asked again only
about a decision its change may have made wrong. Older backlog never holds up a stop;
`check` and CI report it. These configs are committed, so teammates get them;
Codex and Gemini CLI ask each person to trust a project's hooks first. A file it cannot read as
UTF-8 text is left as it was, and `init` then exits 1, as it does when a link
fails.

Every command finds the map by walking up from where it runs, and stops at the
repository root: a worktree or submodule without its own map has none. A folder
given as the last argument has to be the one that holds `map/`.

## Filling the map

You do not fill it in, your agent does: press **Fill the map** on the live page,
or ask your agent to ("fill the nomiss map").

It starts with `nomiss scan`, which reads the code for what the project ships and
does and names the file that shows each finding. A new map holds all the steps;
the scan says how many fit, and the agent asks whether you want them all or only
those, with a few broad questions: how far along it is, who uses it, what it is
for, what a day down would cost. With only those that fit, the rest are listed as
**not yet**, with what each waits for, and open as the project grows.

The agent then goes through the phases the project has reached, finds the
evidence in the code (`nomiss working all` tells it where to look for every
step), and asks you only what the code cannot answer, one question at a time with
likely answers to pick from, or, with **Auto** on, decides it and lists it for you
to go over. "You decide" is one of the answers: the agent then takes what it
suggested and writes in the step that you left it to it, so you can change it
later. A question you skip waits in its step. A step is done only where
the code meets every one of its **Done when** lines; one the docs, a mockup or a
plan describe stays in-progress, with a task to confirm it with you. Docs can be
old, so they only tell the agent where to look and what to ask: what holds now
comes from the code, the map and you.

An idea with no code yet gets a draft: you say in a few sentences what it is and
who it is for, the agent writes the first three phases from that, and you correct
what is wrong.

After that nobody fills it in again. The agent asks the map about each task that
decides or adds something, writes down what it decided with the code, and runs
the check before a release. If the map falls behind all the same, **Start an
agent** on the page offers to bring all of it up to date in one go.

### An example

```text
$ cd shop && nomiss init
created /Users/you/shop/map/MAP.md
pointed AGENTS.md at the map
the commit hook now runs nomiss: /Users/you/shop/.git/hooks/pre-commit
linked the skill into /Users/you/.agents/skills
linked the skill into /Users/you/.claude/skills

Should your agent be asked to update the map before it finishes?
This adds a small config file to the project for each agent you pick.
Press Enter for claude and codex. Or type the ones you want, or no: no
next: run nomiss serve to see the map and start an agent on it, or ask yours to fill it. It holds every step; nomiss scan suggests the ones that fit

You:   Fill in the nomiss map for this project.
Agent: The code shows a website with a database, sign-in, payments and email.
       Keep all 201 steps, or only those that fit this project?
You:   Only those that fit.
       (four more like it: how far along it is, who uses it, what it is for, what a day down costs)
Agent: Read the code and history, and wrote a step file for each step the
       project has reached, each with its decision and evidence.
       Two things the code cannot tell me:
       1. Can a signed-in user open someone else's order by changing its id?
       2. Is there a way back if a deploy breaks checkout?

$ nomiss check
The project is in phase 11-production-operations.

MISSED: not opened, and due: the project is past their phase, or they cannot wait for its end (1)
  [key] 06-architecture/authorization

BEHIND: still not started, and overdue: the project has moved past their phase, or launched without them. Start each. Defer it or mark it n/a only if that is the real decision, with the reason (1)
  [key] 10-deployment/rollback

NOT STARTED (24), per phase
  11-production-operations 2, 12-analytics-feedback 5, 13-growth 8, 14-maintenance 9
  (nomiss check --json lists each step)

OPEN TASKS (3 in 2 steps), those in the steps that hurt most first
  [key] 08-implementation/payments: The amount comes from the browser; read the price on the server (+1 more)
  09-quality/e2e-testing: Nothing tests the checkout
  (nomiss check --json lists each task)

NOT YET (115): these fit the project but wait until it grows. Once one of these is true, add its word to situation in map/MAP.md
  21 wait for team: more than one person builds it
  19 wait for scale: many people use it every day
  16 wait for client: someone ordered it and has to accept it
  9 wait for critical: a day down, or a day of lost data, does real harm
  76 are from phases the project had passed when its map began, which are asked only for key steps; lower the phase in began to get them too
  (nomiss check --json lists each step)

NEXT: 06-architecture/authorization
  run `nomiss working 06-architecture/authorization` for its guidance, then write map/06-architecture/authorization.md with what this project decided

$ nomiss serve
nomiss map for shop: http://127.0.0.1:6420  (live)
```

The online store shipped, and nobody had decided who may read which order, or how to
undo a bad deploy. From then on, the agent asks the map about each task
before it starts, and records what it decided when it is done. The day a second
person joins, 21 more steps open, such as branching and code review.

## Seeing the map, live

Ask your agent to show you the map, in any words ("show me the plan"), and it
starts the live map and gives you the link. Or run `nomiss serve` next to your
dev server and keep the tab open. It
watches the project's `map/` and the blueprint, and the page takes in every
change an agent (or you) makes, where you are and without loading again: what
you had open stays open and what you are writing stays. Port 6420, or
the next free one: `serve` says which map or program holds a busy port, and a
second `serve` for a map already open gives that link and exits. Choose another any time with `--port 7000`, or set
`NOMISS_PORT` in your shell profile to change the default. Stop it with the power
button at the top right of the page, or Ctrl-C; the page says so, and goes on once
you run it there again. The page answers only on your
computer, unless you share it, and has no login, so on one with several accounts the others can open it
while it runs. Starting, answering and stopping an agent, stopping the server, sharing the map,
assigning a phase, taking a change back and updating nomiss take the whole link `serve`
prints, which ends in a key only your account can read, a new one each time it runs.

Whoever is new to the project can read it here instead of asking around. **Idea** says
what it is, who it is for and why; **System** what it is made of and what each part needs
from the others; each step what was decided, why and with what proof;
**History** what was done since the map began. The search (⌘K, or Ctrl-K) finds a step by
its title and by what was decided there, such as the name of a tool.

The page also shows who is working. Each agent runs `nomiss working "<its
task>" --as <name>` when it starts and `--done` when it ends, as the line in
`AGENTS.md` says; subagents use their own names. A star on the step card turns while an agent
thinks and throws sparks while its file changes. A strip above the bottom
toolbar says what each agent is doing and for how long, on the page you are on, and
lists its tasks with the steps it is done with and what each took. The sphere at the
top right opens the list of agents with the steps edited lately, even ones no agent
reported.
A step file that changes with no agent reporting it still shows work on the
map: as the one agent at work, if only one is, otherwise as "someone", until
an agent reports done or two quiet minutes pass.
Reports live in a private folder in the system's temp folder, one file per
project, never in git.

**History**, on the project's overview, lists all that was done, the latest first:
what you did on the page, the task each agent said it took on, and every commit to
the map. The first two are kept on this computer, in `.git/nomiss/` of the clone, and are
never committed: on another computer the history starts with the commits. A name or a
picture of someone, wherever it stands, opens all that they did here.

### Skills your agent uses by itself

You do not have to know which skill helps when. For the steps where one can, nomiss
names it to your agent with the work: `ponytail` before it writes code, `grilling`
before an idea is written down, `security-audit` before a launch
([the list](../catalog/skills.md)). The agent decides which are worth it, and one you
do not have is fetched when it opens it. A skill only the project has is given to it as
the project's own.

When it finishes, it says what each one changed in the work, or that it was no help.
The next agent sees that. One that keeps not helping, the agent turns off, with why.

An open step shows all of it: **Used**, with how often, when and by whom, or **Says it
follows it** or **Not used yet**; then **Helped** or **No help**, in the agent's words.
Used means that nomiss gave the agent the skill's text, or saw the agent open it. That
is proof that it had the instructions, not that it followed every one, and what it
says of the result is its own word. The switch is yours: an agent cannot open one that
is off. The map keeps those in `skills_off`, in the head of `map/MAP.md`.

**Skills and tools**, in the project's own page, has them all in one place: every
skill with its switch, and every step the catalog has tools, services or websites for.
Those are options to choose from: nomiss marks the ones in your stack, and never adds
or signs up for one.

### Starting an agent on it

**Start an agent**, in the bottom toolbar, starts one on this computer and lets
you watch it work. Choose what it works on: the step the map needs most, every
open step of its phase one after another (each with a fresh agent), the whole
map, or the questions that wait for you. Its steps light up on the map as you point at
one. While nothing is built and no stack is written, **Suggest a stack** is there
too: the agent takes what the map says already, settles what still narrows it and
writes one whole stack into the step, with what each part could be instead. It sets
nothing up, and ends there with Auto on, too. From the architecture phase on, while no
step says what the system is made of, **Draw the system** is there: the agent writes
the parts, what each needs from another and what is kept into the architecture steps,
from the code where there is some, and the **System** page draws them. On a new map the
button is **Fill the map**. **Start** on a step's card, in an open step and in a phase starts it there.

The first time, it asks which agent should do it, of those on this computer, and on
which model, and suggests one: the agent that
ran `nomiss serve`, else the last that worked on the map, else the only one the
project has files for. One tap starts it. It remembers your choice, and
**Change** in the same place picks another. The bar above the toolbar says what
the agent is doing, and the list of agents at the top right which model it is on; the map
follows it until you move the map, and a step whose status changes lights up. **Stop** ends it at once; closing the page
does not, stopping `nomiss serve` does. What an agent left running, such as a dev
server, ends with its turn.

When it needs to know something, its question takes the whole window, one at a
time, with what it said beside it: mark an answer (or press its number), write your
own under **Something else**, or take **You decide**, for this one or for all the
rest, then **Send**, or Enter. **Answer later** puts it away to a line above the
toolbar, and it waits there by itself while you have a window open or are writing.
The tab's title says that it asks you. When it is done it says what changed and what is left; you
can reply, or start the next step.

With **Auto** on, as it is in every new map, it does neither: it takes the answer it would
have suggested, closes the step and goes on to the next, each with a fresh agent, until no
step is left that it can do. The switch is where you start an agent, beside its questions
and in the bar while it works; switched off, the agent ends with the step at hand. What the
project is, and who uses it, it asks you first all the same, where the map does not say it
yet. What only you know, what cannot be undone and what reaches other people stays a task
for you. What it decided is listed in each step,
which then says **Done for now**, and **Look over** goes through all of it, one at a time:
keep it, or pick another answer and the step opens again. Auto is `auto: true` in
`map/MAP.md`, so agents in a terminal decide too, and so do those of everyone who shares the
map. Many steps are many agents, and each counts on your plan: the bar says how many
tokens were used.

**Something is wrong** makes your words a task of the step, as often as you like, and
opens a done one again. Tick the last task of a step and it is done; **Mark as done**
closes one on your word before that. `nomiss check` still asks your agent for the proof.

**Sounds**, in Settings, are for what you do yourself: something opens or closes, a switch
turns, a button you hold fills up, a step is done. They are short and quiet, and nothing is
said by sound alone. **Kind** picks what they are played on.

**Alerts**, in Settings, tell you with a notification, a sound or both that an agent is
done, asks you or stopped on an error, also while Sounds are off. The map has to be open in
a tab for it.

It runs the Claude Code, Codex, Gemini CLI or OpenCode you have installed, signed
in as you: nomiss reads no key of theirs, and it counts on your plan like any other session.
The start menu says which one and which model it works on. Claude Code
starts with Sonnet for the steps before design, which are text, and Opus for the
rest; the others start with the model set in them, and so can Claude Code.
Nobody can approve commands from the page, so each runs in the mode its maker
has for that: Claude Code checks each action itself (`auto`), Codex is kept to
the project's folder and off the network, OpenCode follows your own settings,
and Gemini CLI runs every command it decides on (`yolo`), since it runs none otherwise.
Folders your agent's own settings open to it stay open here too; it is told to work
only in this project.
It is told to leave its work uncommitted and not to push, publish or deploy. Look
at the changes before you commit, and start one only in a project you trust: it
reads and follows what is in there. **Another one** copies the prompt instead, for
an agent you run where you always do: you still see it work on the map, and it
asks you there.

### Sharing it

Press **Share**, at the top right, then the ticket that says **Copy link**, and send it.
Whoever opens it, on any phone or computer, signs with a name and sees the map as it
changes. They install nothing. A name written as `@` and a GitHub username brings its picture,
and so does an email address. Guests press their own picture to choose another.

Under the link is who came, who is here and what they have open. Press what someone can do
to give them phases: there they can also tick tasks, write notes and add steps. A name is
only what they wrote, so give phases to someone you know came just now. Take a phase back, or
**Remove** someone, and it works at once. Removing someone ends the link too, or they would be
back by it: the others stay, and the next link you copy is a new one. Fifty people fit.

Guests never reach your agents, settings, files, older versions or
linked maps: they are sent the map as it is now, and which step an agent is on, not what you
asked it. A note of theirs starts with their name and `, a guest:`, and your agent takes it as
theirs, never as your answer. The link ends when you stop `nomiss serve`.

The link goes through a free tunnel to your computer, opened only when you copy it. With
`cloudflared` installed it is Cloudflare's: you get the first link once its new address is
known everywhere, which can take two minutes and goes on when you close the panel, and it
lasts as long as the map is open. Without it, or when it fails, nomiss uses `ssh` and Pinggy:
at once, but it stops after an hour, at the time the ticket says, shows a page of theirs first
and has your internet address in it. The company that carries it can read what passes.

### Saving it as a PDF or a picture

**Export**, the arrow at the top right, saves what is open: the whole map, a phase or a step,
as a PDF, a picture or Markdown. **More options** shows it first, and lets you pick an older
version, or two to compare.

An export can speak another language, or two of them side by side. Pick it beside **Language**.
A map that is not written in English asks which one you want the first time, and your browser
remembers it for that map. Claude Code or Codex on this computer says it: it gets the lines
that go out, and none of your files, tools or settings. Each line is asked for once and kept in
`.git/nomiss`, so after a change only the new ones are, and **Stop** keeps what came so far. The
page saved as HTML stays as the map is written.

Measured on a map of 107 steps, with Claude Code: its names, which are the picture and the first
page, took 13 seconds and 5,500 tokens. All that is written in it takes about 200,000.

### Two people, each on their own phases

With the same repository you need no link. Open a phase and press **Assign**, or give it to
whoever came by your link. It goes in `map/MAP.md` as `who`: your agent then leaves that phase
to them, theirs leaves yours to you, and `nomiss check` gives each of you your own next
step. Use the name git has for that person (`git config user.name`), or its first word.

### All the steps, or only those that fit

A new map holds every step. **Which steps fit**, under Filter in the toolbar, opens
what the code shows and a few questions, one at a time, and the map shrinks to the
steps that fit as you answer. **I don't know** keeps every step it is about. Take only
those that fit, or keep them all: until you say,
nothing changes, and the same place changes it back. In
`map/MAP.md` it is the line `steps: all` or `steps: fit`, and what nobody knows yet is
in the line `unsure`.

Under each phase, a line such as "4 not yet" stands for the steps that wait until
the project grows: point at it to see which, click it to read them. The eye in
the toolbar hides the phases that have nothing else, and shows them again. Click
the project's name at the top left for its overview: the **Not yet** tab has a switch for each thing that can be true of the project,
such as "More than one person builds it", with the steps that wait for it.
Turning one on writes the word into `map/MAP.md`, and its steps join the map.

`⌘Z` takes back what you last did on the page, such as skipping a phase, and `⇧⌘Z`
does it again, for the last fifty changes and as long as this `nomiss serve` runs. A file changed since by
you or an agent stays as it is.

The version at the bottom of the sidebar checks for a new release and says so
("Update to ..."). Click it for what is new: it updates the way nomiss was
installed, then starts the new nomiss on the same port and reloads the page.

What is on it:

It is laid out like a Figma file:

- **The canvas**: every phase is a frame, every step a card inside it, joined
  in lifecycle order. Your current phase has a blue outline and "You are here".
  Dashed cards are steps with no guidance written yet. Drag or scroll to move
  around, pinch or ⌘ + scroll to zoom, `⇧1` to see everything, `⇧2` to go to where you are.
  It keeps to the phase or step you went to until you move it.
- **Layers** (left): the phases and their steps as a list. Click one to zoom
  to it.
- **A step, opened**: click its card for the project's decision, its tasks and its
  evidence, with the guidance, what it is connected to and its history in tabs of their
  own. A step the catalog has tools for lists them under **Tools and websites**, the
  ones that suit the project's `types`. Each part folds, and stays the way you leave it in
  every step; what you look up now and then starts closed. **Highlighter**, in Settings,
  takes the strokes off the guidance. The project's name at the top left opens its
  overview, with the key steps.
- **Idea** (left, above Lifecycle): the idea behind the project, a folder with a flower on
  it. Each step it is made of is a paper that says what was decided and a petal, as full as
  that step is settled, with what is hard to copy as the stem that holds them up; click either
  to open the step. **Nod**, the cat under the flower,
  shows what an agent does with the idea; on the map he sits beside the toolbar. In
  Settings he is a cat, a dot with a face, or only a dot under the flower that stays
  still. **Open in noguess** takes it to
  [noguess](https://github.com/seifelesllamseif/noguess), on macOS and Linux, to think it
  over; what changes there comes back as tasks of those steps. Settings can take that button
  away, and **Unlink** in noguess lets go of the project.
- **System** (left, below Lifecycle): what the project is made of, as a drawing. What
  people use stands on top, what runs without them lies under it, what is kept hangs as
  cards under the part that keeps it, and a service someone else runs stands outside, with
  a dashed edge. A cord goes from a part to the one it needs, dashed where the answer
  comes back later, and a lock marks personal data. Point at a part to see only what it has
  to do with; click it, or a card, to open the step that says so. On a phone it is a
  list. More than six things kept in one row hang as small cards in columns: point at
  one to read all it keeps and to see what it belongs to. The page is there once a step
  has `## Parts`, and draws the lines under `## Parts`, `## Needs`, `## Remembers` and
  `## Belongs` as [FORMAT.md](../FORMAT.md) has them: an agent that works on the
  architecture steps is told how to write them and, once they are there, to keep them
  true to the code. They are plain lines you can change by hand: another tool in a
  part's line is another logo on the page.
- **Lines**: from the step you picked to what it depends on (solid) and to where its
  findings feed back (dashed). Lines that leave the same side of a card run through a
  tie. Drag it where it suits you: the lines come along. Hold Shift and draw across some
  lines to tie those too, and double-click a tie to take it off. Your browser keeps them
  the way you left them, until **Reset layout** puts everything back.

A step is key when skipping it hurts users, their data or the money: `key: true`
in the blueprint, or `key: first` when it lets someone in or loses data for
good. A project can mark steps of its own `key: true`. `check` puts key steps
first in every list, the worst at the top, and marks them `[key]`, and a release
waits for all of them. Steps that are only hard to change later
(`changeability: hard`) come right after them.

A project can decide a node whose guidance is not written yet (the stack gets
chosen before anyone writes "technology selection"): give it a file under
`map/` anyway, with the id from the phase's `nodes:` list.

## What check reports

- **lost**: a step someone deleted or emptied that git still has, with the
  command that brings it back ([more](#when-the-map-is-deleted-moved-or-overwritten)).
- **missed**: a step with no file that is due, whether or not its guidance is
  written yet. Once the project is past a phase, all its steps are due. While the
  project is in it, only the ones that cannot wait are: key steps, steps that are
  hard to change later, and steps a launch needs (`required_from` in the
  blueprint), such as alerting and event tracking, whose own phase comes after it.
  This is the forgotten work. Open it: decide it, defer it or mark it n/a, but do
  not leave it unopened.
- **behind**: a step still `not-started` in a phase the project has moved past
  (a phase before `stage`). Opening a file is not a decision.
- **unfinished** (only with `--release`): every key step, up to deployment and
  the later ones a launch needs, that is not settled, whatever the map's `stage`
  says: not opened,
  `not-started`, `in-progress` or `blocked`, with its worst open task. Done,
  deferred and n/a steps and skipped phases are settled. A step listed here is
  not repeated under missed or behind.
- **set aside** (only with `--release`): what the release goes out without, for
  whoever approves it: key steps deferred or n/a with the reason, key steps the
  project does not need yet with what they wait for, skipped phases, and a map
  nobody but its author has reviewed. It never fails.
- **open tasks**: what is left in the steps under way, blocked or behind, those
  that hurt most first: five steps with their first task, and every task with
  `--json` (under `open`). It never fails, since work under way is normal
  between releases.
- **stale**: the blueprint's guidance changed since the step was decided
  (`guidance` < the step's `version`), not your code. Re-read it and update the
  step. A step not started yet is never stale.
- **changed**: a done step whose code changed after its file was last
  committed: a file its Evidence names (or its `watch` list, files or
  folders) changed in a later commit, was deleted, or has uncommitted edits.
  New roles in `src/roles.ts` bring Authorization back. Re-read the step;
  committing it again, updated or with a note that it still holds, clears it.
  Commits listed in `.git-blame-ignore-revs` (a formatting pass) do not count.
  Without git there is nothing to compare, so nothing is reported. In a
  repository git cannot read, often in a container where the folder belongs to
  another user, the check fails and says so. A step that is reviewed goes to its
  reviewer instead: see the next two.
- **unreviewed**: with `review: all` (what `init` writes; `key` for key steps
  only, `none` for no review) in `map/MAP.md`, a done step, or a key step
  deferred or n/a, that no one but its author (`by:`) has checked as it is now: no
  `## Review`, a review by the author, no line for its Decision or for one of
  its **Done when** lines, a line that does not say what was checked, a line that fails, a
  review committed together with other changes to the step, or a step whose file,
  or a file it follows, changed after its review (a merge that brings one in
  counts). One is asked for once a key step waits, or eight steps do: a reviewer
  that takes several in one go costs a fraction of one for each.
- **review later**: fewer of them, none of them key, none with a line that fails. They wait for the next
  review and fail nothing, except `--release`, which lists them as unreviewed.
- **gaps**:
  - `map/MAP.md` still holds what `init` wrote (the placeholder description,
    `situation: ask`), or sets no `stage`, `types` or `features`. While it says
    `ask`, check lists no steps: nobody knows yet which ones count.
  - The code shows something `map/MAP.md` does not list: a payment library,
    sign-in, an app next to the site, a second person who commits. The gap names
    the file that shows it. Add the word, so its steps count, or write it under
    `without` if it is not so. It asks only about lists the file sets.
  - A decided, blocked or in-progress step with no Decision. An in-progress one
    may say under Tasks what it waits on instead.
  - A done step with no evidence, or evidence that names no URL, commit, PR
    (`#142`) or file that exists in the project. A folder, or a file under
    `map/`, is not proof. A commit counts when git has it, and so does a file on
    another branch, written `production:src/app.ts`.
  - A done step whose Evidence does not show each of the blueprint's **Done
    when** lines holding (`- Holds: <line>. Checked: <file, commit or command>`,
    one each, quoting the line: most of its words, and every no, not or never),
    or has a `- Fails:` line.
  - A `watch` path that is not in the project, a rule or pitfall that names no
    real step, or a clone without its full history, where **changed** cannot be
    seen.
- **invalid**: what check cannot trust: a file with no frontmatter or with merge
  conflict markers left in it, a status that is not one of the six, a `stage`
  that is not a phase number, a `began` that does not say what was true then, a
  type, feature or situation nomiss does not know, and a
  phase of your own without a `title:` or an `after:`, or a step outside any phase.
- **unknown**: map files that match no step, written or planned (a typo, a
  renamed step, or a step from a newer nomiss).
- **older nomiss**: steps decided on newer guidance than the installed nomiss
  has (`guidance` > the step's `version`), so someone on the team runs a newer
  one, or the number is a mistake. It does not fail the check, but until you run
  `nomiss update` your check can differ from theirs. The map page marks its
  version with an amber dot.
- **blocked** steps, which fail only `--release`, and **for the blueprint** notes waiting to be promoted.
- **not started**: steps that are not due yet, in the current phase and the ones
  ahead, counted per phase (`--json` lists each one).
- **not yet**: steps that fit what the project ships and does, but wait until
  something is true of it, counted by what they wait for (`--json` lists each
  one). Add the word to `situation` in `map/MAP.md` once it is true and they
  count. They fail nothing; `--release` lists the key ones under set aside. A
  map with `steps: all`, or with no `situation` line, has none: every step counts,
  and `check` says so.

Last comes **NEXT**: the one thing to do now. It takes the first of these:
invalid files; what was lost and git still has; an unfinished `map/MAP.md` (its questions not answered, no
description, or no `types`: these decide what counts); with `--release`,
unfinished; a task left in a step that lets someone in or loses data for good,
unless a worse step is missed or behind; missed and behind; stale; changed;
unreviewed; gaps; unknown; a task left in another key step; the earliest step
not started. In each, key steps come first. A step whose `depends_on` names a
step the project has not decided yet gives way to that step first. When the
catalog lists tools for a missed or behind NEXT step, the line names the command
that prints them, so the agent offers you the ones that fit before doing the work by hand.

`nomiss check --json` prints the same report as JSON for agents and scripts:
every list by name, `open` (each step under way, blocked or behind, with its open tasks), the project's `stage`, `key` (every key step that applies, the most damaging to skip first), `failing`,
`next` as `{ "step", "action" }`, and `update`, which says when a newer nomiss is out (else `null`). Without a
map it prints `{ "error", "fix", "recovery": "agent" }` and exits 2; `fix` is `nomiss init`, or what brings back a map git still has.
What a script can count on from one release to the next: [What stays stable](../CONTRIBUTING.md#what-stays-stable).

Exits 1 when anything is lost, missed, behind, stale, changed, unreviewed, invalid, unknown or has a gap,
so an agent or CI can stop on it. Before a deploy or a launch, and before a merge to a branch
that deploys by itself, run `nomiss check --release`, which fails on **unfinished** steps too:
that is the moment forgotten work should surface, and it needs no dates.

Run any command from anywhere inside the project: it uses the nearest folder up
that has `map/MAP.md`. A new map goes at the root of the git repository, one per
repository, monorepos included.

### When the map is deleted, moved or overwritten

The map is plain files in your repository, so git is its backup: commit `map/`
with your code and nothing in it is lost for good. nomiss looks in git and says
what brings it back. It never restores anything by itself.

| What happened | What nomiss does |
| --- | --- |
| `map/` is deleted, committed or not, by a merge too | `check`, `serve` and `working` name the commit that did it and the command that brings it back. `init` stops instead of making an empty map; `init --new` makes one and notes in it (`replaces:`) which map was let go, so its steps are not asked back |
| `map/` was moved or renamed | They say where it is now. nomiss reads it only at `map/` |
| A step's file is deleted, or its decision emptied | `check` lists it under **lost**, with its command, and fails, so CI stops on it. Where the file has text nobody committed, the command only prints the old version. Taken out on purpose? Set it to `n/a` or `deferred` with the reason |
| `map/MAP.md` is replaced by an unanswered one | The same, as `MAP` |
| A file does not read, after a bad merge say | **invalid**, with what is wrong and the last version in git that reads |
| A commit is about to do any of this, or to take the map out of git | The commit hook says so before it lands. It never blocks. Git does not run it for a clean merge: the next `check` says it |
| The map goes while its page is open | The page says so, keeps what you were writing, and goes on once the map is back |

A step of your own that a commit deleted or renamed is not listed: that is how you
take one out.

What git never had, nomiss cannot bring back: work on the map nobody committed,
or history a shallow clone left out. A decision overwritten by another one is a
change like any other: read it in the step's history on the page.

### What check proves, and what it does not

`check` reads structure: which steps exist, their status, that each Done when
line has a Holds line naming a file, command, commit or link, that a different
name wrote the Review, and that watched files have not moved since. It does not
run the commands (`nomiss prove --run` does that), read the links, or judge whether a Decision is right. An agent
or person who writes false lines, sets `review: none`, a low `stage`, a narrow
`situation` or a skipped phase, gets a green check. `--release` narrows that: it ignores a low `stage`, and lists skipped
phases, key steps put off or not needed yet, and a map without reviews. Each of those is a line in git that a
reviewer can see; read the map's diff in review like the code's.

`nomiss prove` lists the test and check commands the Holds lines of done steps name in
backquotes, such as `npm test` or `cd ui && npm run check`. It runs none of them: a map
can come from someone else, so read them first. `nomiss prove --run` runs each once, in
the project's folder and without a shell, and exits 1 when one fails, naming the steps
that are not true any more. Your agent sets those back to in progress. It proves what a
command can: a line that says someone read a file is still theirs.

Why `review: all` is the default: in one test on a real project (26 steps, one
run per model), about a third of the Decisions a mid-size model wrote, and more
than half of a small model's, had a mistake a reviewer could point to, mostly a
list that read as complete and was not. Telling the writer to look harder
changed little; a reviewer told to prove each Decision wrong caught most.

And how good is the reviewer? Three small apps got a map of ten steps each, half of
them false, and a fresh agent checked them three times:

| | False claims caught, of 45 | True ones refused, of 45 | Left unanswered, of 90 | Cost of one review |
|---|---|---|---|---|
| Claude Sonnet, just asked "is it true?" | 45 | 0 | 0 | $0.09 |
| Claude Sonnet, `nomiss review` | 45 | 0 | 0 | $0.32 |
| Claude Haiku, just asked | 45 | 0 | 0 | $0.01 |
| Claude Haiku, `nomiss review` | 31 | 0 | 22 | $0.03 |

For the Decision alone, a plain question does as well for less. `nomiss review` costs
more because it also proves every **Done when** line, and a small model did not always
finish that: give the review to a mid-size one. We wrote the claims, and reworded three
true ones after a trial in which the reviewer had read them more strictly than we did.
Again in [`tests/holes/`](../tests/holes/): `tests/holes/review.py`.

## What it costs your agent

An agent pays for every word it reads, and again, at about a tenth of the price,
at each further step of the conversation. So nomiss keeps what is always there
small and gives the rest in one answer, when the work needs it:

- **In every session:** the line in `AGENTS.md`, about 150 tokens, and the
  skill's description, about 140. They stay the same from session to session, so
  models that cache what they were sent before read them from there.
- **Before work that decides something:** one `nomiss working "<the task>"`,
  about 1,500 to 3,500 tokens on maps of 50 to 130 steps.
- **After it:** the lines it writes in the map, and `nomiss working --done`,
  usually under 300 tokens.
- **For a typo, copy or formatting:** nothing more.
- **When the map itself is the job** (where the project stands, filling it, a
  release): the skill, about 1,000 tokens, and the answers it asks for.
- **A second look:** one fresh agent for several steps at once, when a key step
  waits, when eight steps do, or before a release.

Measured with Claude Sonnet on a small live web app, the same words with and
without a map, at API prices:

| Asked | No map | With the map | With 0.2.25 |
|---|---|---|---|
| Fix a typo | $0.06 | $0.06 | $0.06 |
| Let a link expire after 7 days | $0.17 | $0.24 | $0.38, once $0.77 |
| A second button, with a state of its own | $0.24 | $0.33 | $0.66, once $0.97 |
| Where does the project stand, what is missing? | $0.26 | $0.25 | $0.19 |
| Is it ready to release? | $0.18 | $0.19 | $0.16 |

The two features ran five to ten times each, 0.2.25 and the rest two to four
times. A feature costs about 40% more than with no map (29% with Claude Opus, one
run), and part of that is work the map pointed at: that app confirms links inside
its live database, so in five of ten runs with the map the agent also made the
database refuse an expired link, and tried that on a throwaway one. Without the
map one of five wrote that change, and none tried it. The features themselves
worked equally well either way. Your project and model will give other numbers.

## Check every pull request

nomiss is also a GitHub Action, [nomiss check on the Marketplace](https://github.com/marketplace/actions/nomiss-check). It installs the binary and runs `nomiss check`,
so a pull request fails on whatever fails that check, and the report shows in
the job summary:

```yaml
# .github/workflows/nomiss.yml
name: nomiss
on: pull_request
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: seifelesllamseif/nomiss@v0.3.5
```

The tag pins the nomiss version too, and so does a commit (from v0.3.0); use a
newer one to move up (Dependabot can propose it), or set `with: version:`. Where a run guards a release (a pull request into your
production branch, a deploy workflow), add `with: release: true` (from v0.3.0)
to run `nomiss check --release`. It fetches the full history itself, since
evidence can name a commit or another branch. Linux and macOS runners.

## Environment variables

All optional.

| | |
|---|---|
| `NOMISS_PORT` | The port `nomiss serve` tries first, instead of 6420. `--port` wins over it. |
| `NO_COLOR` | Set to anything, it takes the bold out of `nomiss --help`. |
| `NO_UPDATE_NOTIFIER` | Set to anything, `nomiss check`, `scan` and `init` never look for a newer release. `CI`, which build machines set, does the same. |
| `HOME` | The folder that gets `.nomiss` and the skill links, instead of your account's home folder. |
| `NOMISS_INSTALL_DIR` | For the install scripts: the folder the binary goes to. |
| `NOMISS_VERSION` | For `install.sh`: the release to install, instead of the latest. |
