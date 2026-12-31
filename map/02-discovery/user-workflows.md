---
status: done
guidance: 1
---

## Decision

Install, `nomiss init`, which asks once whether the agent should be asked to update the map before it finishes (an agent that runs it asks its user), then fill the map: press Fill the map on the live page and choose an agent, or ask one yourself. It runs `nomiss scan`, asks the owner its broad questions, all the steps or only those that fit first among them, and writes the steps; "You decide" is always an answer. Before work that decides something the agent runs `nomiss working "<the task>"`, which prints how to record it and the steps it touches; it writes the map with the code, and `nomiss working --done` says what the map still lacks. A typo or copy needs none of it. A fresh agent then reviews several steps in one go (`nomiss review`), and `nomiss check` runs before a merge or release. When the project grows, the owner or the agent says so in `map/MAP.md` and the steps that waited count.

## Evidence

- README.md
- skills/nomiss/SKILL.md
- skills/nomiss/fill.md
- skills/nomiss/work.md
- src/cli/working.rs
- src/cli/review.rs
- src/cli/scan.rs
- Holds: The workflow runs from a real trigger to a real outcome. Checked: README.md (Quick start) and docs/usage.md (Using it in a project): install, `nomiss init`, the scan and its questions, the agent fills the map, `nomiss check` reports what is missed before a merge or release; tests/init.rs, tests/scan.rs and tests/check.rs run init, scan and check on real temp repos.
- Holds: Every handoff between people is marked and has a named state. Checked: two handoffs: agent to owner (the scan's questions first, then one the code cannot answer, which stays `in-progress` with a task when nobody answers, docs/usage.md, Using it in a project; skills/nomiss/fill.md) and author to reviewer (`review: all`, `by:`, `## Review`, reported as `unreviewed` once a key step or eight steps wait and as `review later` until then, docs/usage.md, What check reports).
- Holds: Every piece of information in it can be traced to a step that creates it. Checked: map/MAP.md is created by `nomiss init` (src/cli/init.rs), the step files by the agent's fill or task (skills/nomiss/fill.md, work.md), what the project ships and does from its code (src/scan/) and its situation from the owner's answers (src/cli/scan.rs), the blueprint ships in the binary (src/assets.rs), and check's report is computed from those (src/check/).
- Holds: At least one failure or correction case is written for the main job. Checked: docs/usage.md, An example: the run where check reports a MISSED authorization step and a BEHIND rollback, with NEXT saying what to do; docs/usage.md, What check reports: the no-map error with `fix: nomiss init`.

## Notes

- Still holds after 0.3.0: a small change (a typo, copy) now takes the light path in the skill, and the release half of the workflow is `nomiss check --release` (skills/nomiss/SKILL.md, docs/usage.md). The review now starts by trying to prove the Decision wrong; who does what, and when, is unchanged. `init` and the page now write only inside the project, and a folder with an apostrophe in its name can commit. Where git refuses to read the project, `scan` and `check` say so.
- Also in 0.3.0: during a phase `check` asks first for the steps that cannot wait and lists the rest as not started, so a filled map holds fewer files, and `nomiss working all` gives the agent each due step's Done when lines. The order of the workflow is the same.
- `check`, `scan` and `init` say when a newer nomiss is out, and the agent passes it on once and offers to update. The user decides, and the workflow is the same.
- The program is smaller and unpacks its files from a compressed stream (src/assets.rs), and the quick start says what they take on disk; the workflow is the same.
- The agent is asked for once on a computer, not once per project. The workflow is the same.
- An agent still starts no plan of its own beside the map, but writes a notes or todo file the user or another tool asks for. The workflow is the same.
- A phase is skipped on the page in one press, without a reason; before a release `nomiss check` has the agent write it. The rest of the workflow stands.
- Pointing at the steps a phase has waiting names them, and an eye hides the phases that only wait; the workflow is the same.
- A change made on the page can be taken back and done again; the workflow is the same.
- The overview lists everything done on the map; the workflow is the same.
- The README and the usage guide name 200 steps instead of 195; the workflows did not change.
- The stop hook asks once more about a decision a change may have made wrong; the workflows are the same.
- Still holds: setup is the same. Only where git has a map that was deleted does `init` stop and name the command that brings it back (src/check/lost.rs).
- Still holds: the README gives the size and the tokens a section of their own, and the size limit in CONTRIBUTING.md is 2.1 MB now.
- Still holds: on a branch from before the map, `init` and `check` name the branch that has it.
- Still holds: the usage guide says which agent the page suggests.
- Setup asks once more: which skills the agent may use. `nomiss working` hands them out and `nomiss use` opens one.
- Skills changed hands: the agent opens, judges and drops them by itself; the person has a switch and is asked nothing.
- Two people can split a map: `who` in map/MAP.md says whose a phase is, and check, working and the page leave it to them. A guest without the repository works from a link in the browser.
- Still holds: a person can be invited by GitHub username or email too.
- Still holds: the program gained `forgot` and `prove`, the docs a section on each and on what nomiss catches.
- Still holds: the search `forgot` does reads its table with either line end.
- Still holds: in Share the phases open inside the panel, below their row, and one switch lets in anyone with the link; what each may do is the same.
- Still holds: the flow is the same. `nomiss view` writes a page to send, without the map's past, and in a repository someone else wrote the docs give `npx` with npm's own registry.
- Still holds: a guest's note is marked with their name after its day; what guests get and what agents are told of it is otherwise the same.
- Still holds: the docs gained what a reviewer catches, measured.
- Still holds: the flows are the same. `check` no longer lets a review that fails wait, a watched path out of the project hide the others, or a map head that is a link pass for one; an update keeps files a person added beside nomiss's own.
- Still holds for 0.3.1: the new version number, the README opening with `npx nomiss forgot` and the measured answer, and a page test that waits better.
- The person may leave the deciding to the agent: Auto goes from step to step, lists what it decided under For now, and they go over it after. A done step can be opened again with what is wrong in it, and one can be closed on their word (docs/usage.md).
- Still holds: docs/usage.md now says that docs in a project are only a hint for the agent.
- Still holds: the README gained a link to how the parts fit together; the workflows are the same.
- Still holds: the page shows a decision as a sentence and points, and takes more than one thing that is wrong with a step.
- Auto is on in every new map, on the owner's word: `nomiss init` writes it, a map made before keeps what it has, and an agent still asks what the project is and what hangs on it before it decides anything (tests/init.rs).
- Sharing has one link for everyone: whoever opens it writes their own name, and the person gives phases to who came. Nobody is written down before (docs/usage.md, Sharing it).
- Still holds: an export can speak another language or two (docs/usage.md, Saving it as a PDF or a picture); the ways of working are the same.
- Still holds: only the address of the README's CI badge changed.
- Still holds: the first link of a shared map can take two minutes, and the ticket says so; the ways of working are the same.
- Still holds for 0.3.3: the new version number, in Cargo.toml and in the workflow example of docs/usage.md.
- Still holds: the page also shows the idea as a flower and can open it in noguess; the ways of working are the same.
- Still holds: the README names noguess for the time before there is a project; what it hands over is a map like any other.
- Still holds: on the page the last task closes its step, the parts of a step fold and a name opens what that person did; the ways of working are the same.
- Still holds: "I don't know" ends each of the broad questions, beside "You decide", and keeps its steps in, to what the project is too; which program and which model an agent is are picked at once. The ways of working are the same.
- Still holds: `nomiss working` also knows a step by its title, by short words such as CI and by what people say for it, such as log in, so a question in plain words leads to its step; the ways of working are the same.
- Still holds: the skill's head is valid YAML, so that `npx skills add` takes it too, and it says how to get nomiss where the program is missing; the ways of working are the same.
- Still holds: filling a map copies no secret into it, as it copied no code; the ways of working are the same.
- Still holds: a commit and the end of a piece of work name only the steps `nomiss check` would name; the ways of working are the same.
- Still holds: the README and the usage guide name 201 steps, and the idea has one more to think over; the ways of working are the same.
- Still holds: where nothing is built and no stack is written, the page offers Suggest a stack and `nomiss working` on that step prints how (skills/nomiss/stack.md): the agent takes what the map answers, asks what still narrows it and writes one whole stack into the step. It is one more thing to start an agent on; the ways of working are the same.
- Still holds: what an agent started on the page asks has the whole window, one question at a time, and "You decide" still ends each; put away, it waits in one line above the toolbar. The ways of working are the same.
- Still holds: the usage page gained the System page and Draw the system; how someone installs, fills and reads a map is the same.
