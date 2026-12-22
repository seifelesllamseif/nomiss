# Filling the map

For an existing codebase, the code answers most questions. Ask only what it
cannot.

1. If there is no `map/MAP.md`, run `nomiss init`. Write two or three
   sentences under its heading: what the project is, who uses it, whether it is
   live, with the one thing a reader must not miss in `==like this==`. Then find what runs: the branch the deploy workflow ships from. If it
   is not the checkout (a stale `main`, production on `production`), survey
   that branch with `git show <branch>:<file>` without switching the checkout
   (it may hold uncommitted work), cite it as `<branch>:<file>`,
   and keep the map on the branch the team merges into.
   One product in several repositories (a frontend and a backend): each gets
   its own map, and the product-level phases (01 to 04) live in one of them.
   The others point there with `product: ../<that repo>` in `map/MAP.md`.
2. Set `stage` in `map/MAP.md` to the furthest phase reached. Signals: deployed
   to production → at least 10; real users → 11; analytics in place → 12. Code
   being written, not live → 8. Only an idea → 1. One map per repository, at
   its root, even in a monorepo: `stage` is the furthest phase any shipped part
   has reached, and a part that is behind (the mobile app still in store
   review) says so in each step's **Decision** ("web: done; iOS: in review").
   Built for a client (the README, AGENTS.md or history says so)? The client
   usually made the idea and discovery decisions. Make that one of the
   questions: if they were the client's, skip 01-idea and 02-discovery
   (`map/<phase>/_phase.md` with `status: skipped` and that reason). Product
   definition and planning stay: scope, expectations and the delivery
   agreement are yours.
3. Set `types` in `map/MAP.md` to what the repository ships, every one that
   applies: `types: [web, service]`, `types: [mobile, service]`,
   `types: [library]`. The names are in the blueprint's `_types.md`. Read
   them from the code: what the build produces, what gets deployed or
   published. Steps meant for other types drop out of the check and the view.
   When the project starts shipping something new (a mobile app next to the
   site), add its type and say so. Set `features` the same way, to what the
   product does (`features: [backend, accounts, email]`, `features: []` for
   none), read from the code: server code or a database, sign-in, a payment
   provider, a mail sender, calls to a model, content users publish for
   others to see.
4. Write the key steps first: `nomiss check --json` lists them under `key`, the
   most damaging to skip first (who can read what, secrets, backups, the way
   back from a bad release). Then walk the phases from 01 up to `stage` for the
   rest. Report to the live map as you go: run `nomiss working <phase>/<step> --as <your name>` before writing
   each step's file, in the loop too when a script writes them, so whoever
   has the map open sees where the fill is. A subagent uses its own name.
   For each step in the phase's `nodes:`
   list, use the phase's file in [phases/](phases/) to find the evidence, then
   write the step's file (`map/<phase>/<step>.md`). Writing many at once from a
   script? `nomiss data` lists every step that applies, in order, under
   `phases[].items[]` with its `id`, `version` and `status`; leave out a phase
   with `skipped` set. Each
   file's `guidance` is that step's `version` from `nomiss data`, never a guess:
   a lower one shows as stale.
   - Found it in the code: the decision in one sentence, the files or commits
     as **Evidence**. Write what the code does, not what the README or the
     design says it does: before all, only, every, no, never, a number or a
     list, search the whole code for the exception. Then read the blueprint step's **Done when** and check
     each line against the code. **Done only when every line holds**, each
     written into Evidence as `- Holds: <the line>. Checked: <the file you
     read or the command you ran>`. A file that exists, a server that starts,
     or a page that renders is not proof that the line holds. Any line that
     does not hold: `in-progress`, with that line under **Tasks**.
   - Found it only in docs, plans, notes, generated reports, mockups or a
     prototype: a draft, not a decision. `in-progress`, its Decision as the
     draft says it, and under **Tasks** `- Confirm with the user: <the
     decision>`. Only the user's answer to a question makes it decided; never
     ask one question and confirm many steps with it.
   - Clearly does not apply (no mobile app, so no app store): `status: n/a`,
     one line why.
   - Chosen to leave for later: `status: deferred`, one line why and when it
     would matter (a size, a load, an event; never a date).
   - Not done, and it should be: `status: not-started` or `in-progress` with
     **Tasks**. This is the point of the map: say it plainly. In a phase the
     project has moved past, check reports a not-started step as **behind**.
     Leave it that way until it is really started or decided; that report is
     the point.
   - Cannot tell from the code: collect it as a question.
5. Ask the collected questions, at most ten, those on key steps first, one at a time in
   your tool's question prompt (choices the user clicks): say "Question 2 of
   7 (Discovery)", give the two to four likely answers the code points to as
   options, and let the user type their own. Each question asks one thing:
   who it is for and who it is not for are two questions. Write each answer
   into its step before asking the next; an answer that leaves part of its
   question open gets a follow-up question, not a silent task. Only without a question prompt, ask them all in
   one message, grouped by phase, each answerable in a line. A subagent cannot
   ask: it returns the questions to its parent, which asks. A question that is skipped,
   dismissed or comes back empty is not an answer, and neither is one past the
   tenth: open its step as `in-progress` with `- Ask the user: <the question>`
   under **Tasks** and no Decision. The map then shows it waiting on the user,
   not missed.
6. Mark `key: true` on the few decisions that shape everything else: the stack,
   the architecture, the MVP scope, the data model.
7. Move what existing TODO or checklist files say into the steps they belong
   to, then tell the user which files are now redundant. Delete them only when
   asked. Conventions any change could break (money in cents, one source of
   content) go under **Rules** in `map/MAP.md`, known traps under
   **Pitfalls**, each ending with its step and with the few words that carry
   it in `==like this==`.
8. When every step is written, run `nomiss working --done --as <your name>`,
   then `nomiss check`, and report the result, then say where the map came
   from: the steps read from the code, the steps the user answered, and the
   questions still open. Never write a guess as a decision. Many steps done
   on a first fill is a sign of thin proof: re-read their Holds lines, then
   have them reviewed (SKILL.md, "After").

For a new idea with no code, walk phases 01 to 03 as an interview instead:
one phase at a time, the questions from its file in [phases/](phases/), the answers
written into the steps as you go. No one to answer (you are a
subagent, or the run cannot ask)? Write each step of the phase anyway, as
`in-progress` with its questions under **Tasks** (`- Ask the user: …`), so the
map shows what waits on the user. Stop at the end of each phase and show what
was recorded. If you can search the web, search existing-alternatives and
market-research yourself before asking: write what you found with links and
keep both `in-progress` until the user confirms (market-research until they
have used the main competitors). Never narrow the idea to make an answer
easier; a cut goes in scope-boundaries with who asked for it.
