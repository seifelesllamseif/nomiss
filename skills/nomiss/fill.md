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
2. Run `nomiss scan`. It lists what the code shows, each finding with the file
   that shows it, and a few broad questions with their choices.
   - Open each file it names and drop what is not so. Add what it did not see:
     whether people publish content for others to see is always yours to judge.
   - Ask its questions now, before any other and before writing a step, one at
     a time in your tool's question prompt, with its words and its choices.
     They are broad on purpose: the user answers from what they know, not from
     a document. Leave out one the user has answered already. No question
     prompt? Send them all as your reply and end your turn there: the answers
     come in the next message. Never answer them yourself, unless you were told
     that nobody will: then take what the user has said, before anything the
     code, the README and the history point to, the wider answer when unsure, and
     say in the report which you took.
3. Write the answers into the head of `map/MAP.md`:
   - `stage`: the furthest phase reached. The first question gives it; what runs
     can show more: deployed to production → at least 10, real users → 11,
     analytics in place → 12. One map per repository, at its root, even in a
     monorepo: it is the furthest phase any shipped part has reached, and a part
     that is behind (the mobile app still in store review) says so in each
     step's **Decision** ("web: done; iOS: in review").
   - `types` and `features`: what the repository ships and does, as you found it.
     `features: []` for none.
   - `situation`: every word an answer set, `[]` when none did.
   - `began`, for a project already under way: the stage, then every word of
     `types`, `features` and `situation`, such as `began: [11, web, backend,
     users]`. Earlier phases then ask only for their key steps, and for what the
     project grows into later. Leave it out when the user wants the earlier
     phases on the map too.

   `nomiss check` now counts the steps that fit. Those under NOT YET wait until
   the project grows: write none of them.

   Built for a client? They usually made the idea and discovery decisions. Ask;
   if they did, skip 01-idea and 02-discovery (`map/<phase>/_phase.md` with
   `status: skipped` and that reason). Product definition and planning stay:
   scope, expectations and the delivery agreement are yours.
4. Write a step file, `map/<phase>/<step>.md`, for each step that
   `nomiss check --json` lists under `missed`, in that order: the ones that do
   the most damage when skipped come first (who can read what, secrets,
   backups). Write none for those under `not_started`: they are not due yet, and
   check lists them without a file. Run `nomiss working <phase>/<step> --as
   <your name>` when you start on a phase, with its first step, so whoever has
   the map open sees where the fill is. A subagent uses its own name.
   For each step, use the phase's file in [phases/](phases/) to find the
   evidence. `nomiss check --json` has what its file has to say under
   `guides`: the step's `version`, which is the file's `guidance`, and its
   **Done when** lines. Read the blueprint step itself where the code leaves you
   in doubt.
   - Found it in the code: the decision in one sentence, the files or commits
     as **Evidence**. Write what the code does, not what the README or the
     design says it does: before all, only, every, no, never, a number or a
     list, search the whole code for the exception. Then check each of the
     step's **Done when** lines against the code. **Done only when every line
     holds**, each written into Evidence as `- Holds: <the line>. Checked: <the
     file you read or the command you ran>`. A file that exists, a server that
     starts, or a page that renders is not proof that the line holds. Any line
     that does not hold: `in-progress`, with that line under **Tasks**.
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
     **Tasks**, the worst first: what is wrong, where, and who it hurts, not
     "review authorization". This is the point of the map: say it plainly, and
     check shows it. In a phase the
     project has moved past, check reports a not-started step as **behind**.
     Leave it that way until it is really started or decided; that report is
     the point.
   - Cannot tell from the code: collect it as a question.
5. Ask the collected questions, at most ten on top of the scan's, those on key steps first, one at a time in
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
6. Mark `key: true` only on a step the blueprint does not mark and that hurts
   users, their data or the money here when skipped: a release waits for it.
7. Move what existing TODO or checklist files say into the steps they belong
   to, then tell the user which files are now redundant. Delete them only when
   asked. Conventions any change could break (money in cents, one source of
   content) go under **Rules** in `map/MAP.md`, known traps under
   **Pitfalls**, each ending with its step and with the few words that carry
   it in `==like this==`.
8. When every step is written, run `nomiss working --done --as <your name>`,
   then `nomiss check`, and report the result, then say where the map came
   from: the steps read from the code, the steps the user answered, and the
   questions still open. Say in one line how many steps wait and what opens
   them (NOT YET). Never write a guess as a decision. Many steps done
   on a first fill is a sign of thin proof: re-read their Holds lines, then
   have them reviewed (SKILL.md, "After").

For a new idea with no code, ask the scan's questions the same way, before any
step, and take `types` and `features` from what the user says it will be and do.
With those answered, walk the steps of phases 01 to 03 that count as an
interview: one phase at a time, the questions from its file in
[phases/](phases/), the answers written into the steps as you go. No question
prompt for these? Write each step of the phase anyway, as
`in-progress` with its questions under **Tasks** (`- Ask the user: …`), so the
map shows what waits on the user. Stop at the end of each phase and show what
was recorded. If you can search the web, search existing-alternatives and
market-research yourself before asking: write what you found with links and
keep both `in-progress` until the user confirms (market-research until they
have used the main competitors). Never narrow the idea to make an answer
easier; a cut goes in scope-boundaries with who asked for it.
