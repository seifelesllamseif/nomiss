# File format

The blueprint, the catalog and a project map, file by file. Back to the [README](README.md).

## The blueprint

```
blueprint/
  11-production-operations/
    _phase.md              the phase: what it covers, why it exists, and
                           `nodes:` its nodes in reading order (a name with
                           no file yet is planned)
    error-tracking.md      a node
    backups-and-restore.md
    ...
```

A node's id is its path without `.md`: `11-production-operations/error-tracking`.

```markdown
---
title: Error tracking
version: 2              # bump when the guidance changes in a way that matters
required_from: 10       # due from this stage on, whatever its own phase
changeability: easy     # easy | moderate | hard: how painful to change later; a hard one is due while its phase runs
key: true               # optional: skipping it hurts users, their data or the money, so a release waits for it; first when it lets someone in or loses data for good
ongoing: true           # set up once, then keeps running after it is "done"
for: [web, mobile]      # optional: only for these project types
needs: [accounts]       # optional: only when the product has one of these features
when: [team, client]    # optional: waits until one of these is true of the project
depends_on: [10-deployment/release-pipeline]
feeds: [08-implementation/error-handling]   # where its findings send work back to
concerns: [security, privacy]               # cross-cutting concerns it carries
---

## What breaks    one sentence: what goes wrong when the step is skipped
## Purpose        why this exists
## Guidance       what normally gets considered or done
## Risks          what goes wrong, and the trade-offs
## Deliverables   what exists when it is complete
## Done when      acceptance criteria, checkable
## From experience  real incidents and near misses, promoted from projects' maps.
```

Steps are short reminders for the reader's agent, written to fit any product;
the agent works out the details for its own project. `blueprint/_system-parts.md`
is not a step: it lists the parts of a running system (cache, queue, CDN,
containers and the rest), what each solves and the sign that it is needed.
Agents use it at technology selection and scalability to say what a project
needs now, later or never.

## The catalog

The blueprint names no products, so it stays true as tools come and go. The
tools live in `catalog/` instead, one file per step: analytics, error
tracking, payments, code review, agent skills and the rest, each with what it
is and when it fits. When a step needs a tool picked, the agent reads the
latest list from GitHub, starts from what the project already uses, suggests
two or three, and records the pick in the step's Decision. Format:
[catalog/README.md](catalog/README.md).

## A project map

```
my-project/
  AGENTS.md                one line pointing at this repo's skill
  map/
    MAP.md                 which blueprint, and what the project is
    11-production-operations/
      error-tracking.md    only nodes the project has touched
```

`MAP.md` holds `stage`, the furthest phase reached, and `types`, what the
project ships: any of web, mobile, desktop, service, library, cli, game, ml,
embedded, extension (`blueprint/_types.md`). A step with `for:` applies only to
those types, so a library never sees app store steps and a web app never sees
firmware updates. No `types` means every step applies.

One product split across repositories (a frontend and a backend) keeps the
product-level phases, 01 to 04 (`level: product` in their `_phase.md`), in one
map. The others say `product: ../frontend` in `MAP.md`: those phases stop
counting there, the viewer says where they are kept, and `check` flags the
line if that folder has no `map/MAP.md`.
The product map can list the others back with `parts: [../backend]`. Either
way, the viewer shows the linked map's decision and status for the same step
under this one's, so one map reads as the whole product.

`features` says what the product does: any of backend, database, accounts,
payments, email, notifications, llm, user-content, webhooks. A step with
`needs:` applies only when the project has one of them, so a command-line tool
with `features: []` never sees payments or email delivery, and a site that
keeps no data never sees the database or backup steps. Until `features` is set
every step applies, and `check` asks for it.

`situation` says who uses it and what hangs on it: any of users, public, money,
client, team, critical, scale (`blueprint/_types.md` says what each means). A
step with `when:` waits until one of its words is true, so a map starts with
the steps that fit now and the others open as the project grows: when a second
person joins, `team` goes on the list, and branching and code review count from
then on. `check` lists the waiting steps under **not yet**, the viewer in its
Not yet tab, and they fail nothing. A step the project already opened counts
whatever is true. `nomiss scan` reads the code and has the questions that set
this line; `init` writes `situation: ask`, and until they are answered `check`
asks for that and nothing else. With no such line every step counts.

`unsure: [money, client]` lists the words of `types`, `features` and `situation`
nobody could say yet. Their steps count as if they were true, and nothing says
that they are. A word leaves the line once it is known, and those of `types` all
do with the first type.

`steps` says how many of them count: `all`, which is what `init` writes, or `fit`,
only those that fit the types, features and situation. Only the person's word
turns `all` into `fit`, on the map or to their agent. With no such line it is `fit`.

`auto: true` has agents decide in place of asking the person, close each step and, started
on the map, go on to the next, once `situation` is answered and the map says what the
project is. `init` writes it and **Auto** on the map changes it; with no such line they
ask. What they decided stands under **For now** in each step.

`who: [03-product-definition Sara, 04-planning Sara]` says who works on which phase:
the phase's folder, then a name. Agents of the others leave its steps alone and `check`
never gives one as the next thing to do; whose agent it is, git's `user.name` says, by
the whole name or the first one. **Share** and **Assign** on the map write it. A phase without a name is anyone's.

`skills_off: [ponytail]` names the skills agents do not use in this project, of those
`catalog/skills.md` lists for each step. The switches on the map write it, and so does
an agent that found one of no help. `nomiss working` hands the others out, `nomiss use
<name>` opens one and records it, and `nomiss working --done` asks what each did.

`replaces: [3f2a1c0]`, which `nomiss init --new` writes, names the commit up to
which git holds an older map that was let go on purpose.

`began: [11, web, backend, users]` is for a project that was under way when its
map began: the phase it was in, and the types, features and situation it had.
Earlier phases then ask only for their key steps, and for the steps that fit
only since the project grew. It stays as it was written; lower its phase to go
through the earlier phases as well.

`without: [payments]` answers a gap that asks about a type, a feature or a team
the code seems to show and the project does not have.

Under its description, `MAP.md` can hold two short lists that every task
reads first:

```markdown
## Rules

- Prices are stored in cents, never as floats. (08-implementation/payments)

## Pitfalls

- The public key only sees published content: preview drafts through the
  preview route. (06-architecture/integrations)
```

**Rules** are decisions that bind every change; **Pitfalls** are traps the
project has already hit, with what to do instead. Each ends with the step it
belongs to, where the full decision lives, and `check` flags a step that does
not exist. How agents should work stays in `AGENTS.md`.

A blueprint node with no file in `map/` is **not started**. That is how an
unopened branch stays visible instead of silently skipped. `check` reports it as
**missed** once it is due: when the project is past its phase, or in it and the
step is key, hard to change later or has `required_from`.

```markdown
---
status: done            # not-started | in-progress | done | deferred | n/a | blocked
key: true               # optional: a key step of this project's own, on top of the blueprint's
stack: [Next.js, React] # optional: tools this step chose; the viewer shows their logos
guidance: 2             # the blueprint version this was decided against
owner: you
approval: none          # none | required | approved
watch: [src/auth]       # optional: files or folders that reopen a done step when they change; default: the files Evidence names
by: worker              # who did the work; needed when MAP.md sets review
---

## Decision       what this project decided: a short sentence, then a line for each detail (required once in progress, unless Tasks says what it waits on)
## For now        what an agent decided without the person, a line each: `- <what>. Could be: <another>; <another>` (optional)
## Evidence       links: commits, PRs, dashboards, docs (required once done)
## Rationale      why                                  (optional)
## Tasks          what is left                         (optional)
## Notes          anything else                        (optional)
## Review         someone else's check against Done when (required when MAP.md sets review)
## For the blueprint  a lesson worth promoting into the blueprint (optional)
## From experience  an incident or near miss here, first person (optional)
## Parts          what the system is made of, a line each: `- <name>, <kind>, <tool>: <what it is for>` (optional)
## Needs          which part needs which: `- <part> > <part>: <what goes between them>` (optional)
## Remembers      what is kept: `- <thing>: <what is kept of it, a comma between each>` (optional)
## Belongs        which thing is another's: `- <thing> > <thing>` (optional)
```

The last four are the lines the map draws as its **System** page, whichever
steps hold them. A `<kind>` is one of the `types` of `map/MAP.md`, `database`
for where things are kept, or `not ours` for a service someone else runs; the
tool is left out while none is picked, and several have commas between them.
`- A > B, later: …` is what A tells B by itself, with nobody waiting. `- <thing>, personal: …` marks what says who
someone is, and `- <thing>, in <part>: …` names the part that keeps it.
`- A > B: <how>` says how one thing is another's where that is not plain
belonging.

Deferred and n/a are decisions, not misses: say why in **Decision**.

Done means every **Done when** line of the blueprint step holds in the code,
not that code exists. A done step's **Evidence** shows each one, beside the
files and commits:

```markdown
## Evidence

- src/session.ts, 39c158e
- Holds: Sessions expire. Checked: src/session.ts sets a 30-minute expiry.
- Holds: Roles are checked on the server. Checked: src/api/orders.ts, `npm test orders`.
```

A line that does not hold yet keeps the step in-progress, with that line under
**Tasks**. `check` reports a done step as a gap when a blueprint Done when line
has no Holds line quoting it, or when it has a `- Fails:` line. Quoting means at
least 80% of the line's words and every no, not or never before `Checked:`
(case, punctuation and markdown aside), something after `Checked:`, and one
Holds line covers one Done when line. A decision
read from a doc, a mockup or a plan the user has not confirmed is not done
either: it is in-progress with a task to confirm it.

A done step is **changed** when the code it follows changes after the step's
file was last committed: the files its **Evidence** names, or its `watch` list.
Deleting one counts. Committing the step again, with the Decision updated or a
note under **Notes** that it still holds, clears it: in the same commit as the
code or a later one, not an earlier one. Commits listed in the repository's
`.git-blame-ignore-revs`, such as a formatting pass, do not count. A step that
is reviewed needs no such note: the change is its reviewer's to weigh.

`review: all` in `MAP.md`, which `init` writes, makes every done step, and
every key step deferred or n/a, wait for a check by someone who did not do the
work; `review: key` asks it only of key steps; `review: none` turns it off. The
reviewer reads the code and the step file, not the worker's account of it, and
writes:

```markdown
## Review

By reviewer, on 3f2a91c.

- Holds: the Decision. Checked: searched src/ for a second place that starts a session; there is none.
- Holds: Sessions expire. Checked: src/session.ts, `npm test session`.
- Fails: Roles are checked on the server. Checked: src/api/orders.ts reads the role from the request.
```

First the **Decision**, which the reviewer tries to prove wrong: it searches the
whole code for the exception to each all, only, every, no, number and list in
it, not just the files the step names. Then one line per **Done when** line,
each quoting its line as a done step's Evidence does. Every line says what was
checked. Deferred and n/a take one line: whether the reason holds. `check`
reports the step as **unreviewed** while it has no review, its review is by its
`by:`, the Decision or a Done when line has no line, a line has nothing after
`Checked:`, a line fails, or the step file or the code it follows changed after
the review. Until a key step waits, or eight steps do, it lists them under
**review later** instead, which fails nothing before a release: one reviewer
takes several in one go. `nomiss review` prints what it needs, and for a step
reviewed before, what changed since.
The review is a commit of its own, after the work: one that also changes the
rest of the step, or a merge that brings in a change the review never saw,
does not count.

For example, `map/06-architecture/authorization.md`, while the agent works on it:

```markdown
---
status: in-progress
guidance: 1
---

## Decision

Every request checks, on the server, that the record belongs to the signed-in
user's account.

## Tasks

- [x] Scope every query to the user's account.
- Answer 404 when an order belongs to someone else.
- Test that one user cannot read another's orders.
```

Once it is done it gets `## Evidence`: the commit, PR or dashboard that proves
it, and a Holds line for each Done when line.

A changed plan replaces the old one in the file. The old one stays in git: the
viewer's **History** tab lists each commit that changed a step and compares
any two versions word by word.

When the blueprint does not fit the project:

- **Skip a phase**: `map/<phase>/_phase.md` with `status: skipped` and the
  reason as its body; one skipped on the page waits for an agent to write it. Its steps stop counting, decided ones too. Delete the file to bring it back.
- **Add a step**: a step file the blueprint lacks, with a `title:` line.
- **Add a phase**: `map/<slug>/_phase.md` with `title:` and
  `after: <blueprint phase>`. Its steps go in the same folder.

Under `nomiss serve` the viewer writes all three for you.

## Phases

Folder names, which are also the first part of every node id:

```
01-idea  02-discovery  03-product-definition  04-planning  05-design
06-architecture  07-foundations  08-implementation  09-quality  10-deployment
11-production-operations  12-analytics-feedback  13-growth  14-maintenance
```

Renaming a node file changes its id; the check reports the old project files as
unknown, so rename both sides together.
