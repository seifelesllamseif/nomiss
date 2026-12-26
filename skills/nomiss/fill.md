# Filling the map

You fill it, not the user: the code answers most of it. Ask them only what they alone can know or choose, and let them leave any of it to you.

1. **Look.** `nomiss init` when there is no `map/MAP.md`, then `nomiss scan`: it lists what the code shows, each finding with the file that shows it, and a few broad questions with their choices. Open each file it names and drop what is not so. Add what it did not see: whether people publish content for others to see is always yours to judge.
   - Survey what runs: the branch the deploy ships from. If that is not the checkout (a stale `main`, production on `production`), read it with `git show <branch>:<file>` and cite it as `<branch>:<file>`. Switch nothing, it may hold uncommitted work, and keep the map on the branch the team merges into.
   - One product in several repositories: each gets its own map, and the product-level phases (01 to 04) live in one of them. The others point there with `product: ../<that repo>` in `map/MAP.md`.

2. **Ask the scan's questions now**, before any other and before writing a step, one at a time in your tool's question prompt, with its words and its choices. They are broad on purpose. Leave out one the user has answered already. No question prompt? Send them all as your reply and end your turn there: the answers come in the next message. Never answer them yourself, unless the user leaves one to you or you were told that nobody will: then take what the user has said, before anything the code, the README and the history point to, the wider answer when unsure, and say in the report which you took.

3. **Write `map/MAP.md`.** Under its heading, two or three sentences: what the project is, who uses it, whether it is live, with the one thing a reader must not miss in `==like this==`. In its head:
   - `stage`: the furthest phase any shipped part has reached, one map per repository even in a monorepo. The first question gives it; what runs can show more: deployed to production → at least 10, real users → 11, analytics in place → 12. A part that is behind says so in each step's **Decision** ("web: done; iOS: in review").
   - `steps`: `fit` when the user picks only those that fit or leaves that to you, else `all` stays, and so does every step.
   - `types` and `features`: what the repository ships and does, as you found it. `features: []` for none.
   - `situation`: every word an answer set, `[]` when none did; no such line with `steps: all`.
   - `began`, with `steps: fit` and a project already under way: the stage, then every word of the three lists, such as `began: [11, web, backend, users]`. Earlier phases then ask only for their key steps, and for what the project grows into later. Leave it out when the user wants the earlier phases on the map too.

   Built for a client? They usually made the idea and discovery decisions. Ask; if they did, skip 01-idea and 02-discovery (`map/<phase>/_phase.md` with `status: skipped` and that reason). Product definition and planning stay: scope, expectations and the delivery agreement are yours.

4. **Write the steps that are due.** `nomiss check; nomiss working all --as <your name>` lists them under MISSED, the most damaging to skip first, and prints for each where its answer usually sits in a codebase (**Look**), the question for the user when the code cannot answer (**Ask**), the sign that it was skipped, not just unwritten (**Missed when**), its `guidance` number and its **Done when** lines. `nomiss working <phase>/<step>` prints a step's guidance, for where the code leaves you in doubt. Survey the code for all of them, then write each as `map/<phase>/<step>.md`, many files in one command. Write none for NOT STARTED or NOT YET: they are not due.
   - Found in the code: the decision in one sentence, the files or commits as **Evidence**. Write what the code does, not what the README or the design says it does: before all, only, every, no, never, a number or a list, search the whole code for the exception. **Done only when every Done when line holds** in the code, each written into Evidence as `- Holds: <the line>. Checked: <the file you read or the command you ran>`. A file that exists, a server that starts, or a page that renders is not proof that the line holds. Any line that does not hold: `in-progress`, with that line under **Tasks**.
   - Found only in docs, plans, notes, generated reports, mockups or a prototype, which can be old: where to look and what to ask, never Evidence, unless the step is about that doc. A draft, not a decision. `in-progress`, its Decision as the draft says it, and under **Tasks** `- Confirm with the user: <the decision>`. Only the user's answer to a question makes it decided; never ask one question and confirm many steps with it.
   - Clearly does not apply (no mobile app, so no app store): `status: n/a`, one line why.
   - Chosen to leave for later: `status: deferred`, one line why and when it would matter (a size, a load, an event; never a date).
   - Not done, and it should be: `not-started` or `in-progress` with **Tasks**, the worst first: what is wrong, where, and who it hurts, not "review authorization". This is the point of the map: say it plainly. check shows it, and reports a not-started step of a phase the project has moved past as **behind**. Leave it that way until it is really started or decided.
   - Cannot tell from the code: collect it as a question, with the answers you think likely.

   ```markdown
   ---
   status: in-progress   # not-started | in-progress | done | deferred | n/a | blocked
   by: <your name>       # who decided it; the reviewer has to be someone else
   guidance: 1           # as nomiss working prints it
   stack: [React]        # optional: the tools this step chose, by name
   ---

   ## Decision

   What was decided, in one short sentence anyone can follow. Then a `- ` line per detail that matters. Leave this section out while the step only waits on the user's answer.

   ## Tasks

   - What is left, each item checkable, the worst first: check shows that one.

   ## Evidence

   - app/api/contact/route.ts
   - 39c158e: Turnstile verified server-side
   - Holds: <a Done when line>. Checked: app/api/contact/route.ts rejects a missing token.
   ```

   Point at files and commits: copy no code and no secret.

5. **Ask the collected questions**, at most ten on top of the scan's, those on key steps first, one at a time in your tool's question prompt: say "Question 2 of 7 (Discovery)", give two or three likely answers as options, the one you suggest first, then "You decide", and let the user type their own. Each asks one thing: who it is for and who it is not for are two questions. Write each answer into its step before asking the next; an answer that leaves part of its question open gets a follow-up question, not a silent task. "You decide" settles a choice: take the one you suggest and say in the Decision that the user left it to you. A fact only they know stays a task. Only without a question prompt, ask them all in one message, grouped by phase, each answerable in a line. A subagent cannot ask: it returns the questions to its parent, which asks. A question that is skipped, dismissed or comes back empty is not an answer, and neither is one past the tenth: open its step as `in-progress` with `- Ask the user: <the question>` under **Tasks** and no Decision. The map then shows it waiting on the user, not missed.

6. **Tidy up.** `key: true` only on a step the blueprint does not mark and that hurts users, their data or the money here when skipped: a release waits for it. What existing TODO or checklist files say goes into the steps it belongs to too; then tell the user which files the map now covers. Leave them as they are, another tool may use them, and delete one only when asked. Conventions any change could break (money in cents, one source of content) go under **Rules** in `map/MAP.md`, known traps under **Pitfalls**, each ending with its step and with the few words that carry it in `==like this==`.

7. **Finish.** `nomiss working --done --as <your name>; nomiss check`. What it still lists as MISSED, such as the steps an answer opened, you write first (`nomiss working all`). Then report the result, then where the map came from: the steps read from the code, the steps the user answered, the questions still open. Say in one line how many steps wait and what opens them (NOT YET). Never write a guess as a decision. Many steps done on a first fill is a sign of thin proof: re-read their Holds lines, then have them reviewed (SKILL.md, Review).

## A new idea with no code

Ask first, and alone, what it is and who it is for: a few rough sentences in the user's own words. They answer most of the scan's questions, and give `types` and `features`: ask only what they leave open. Then draft, do not interview: correcting a page is easier than filling an empty one. `nomiss working 01-idea 02-discovery 03-product-definition` prints what each step asks. Write all of them in one go, `in-progress`, the Decision as you would suggest it, and under **Tasks** `- Confirm with the user: <each thing you assumed>`. If you can search the web, look up existing-alternatives and market-research yourself, with links. What only people can tell (an interview, a price someone paid) is a task for the user, never a draft.

Then show the idea back in a few sentences and ask about the assumptions that change what gets built, as in 5, your draft as the first answer. Write each answer into its step and take its task out; a step is `done` once its Done when lines hold, market-research only when the user has used the main competitors. The rest waits on the map. Never narrow the idea to make an answer easier; a cut goes in scope-boundaries with who asked for it.
