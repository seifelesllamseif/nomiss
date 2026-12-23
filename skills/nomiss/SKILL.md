---
name: nomiss
description: Keep a project's nomiss map (map/MAP.md and the map/ folder next to the code) current, so nothing in its lifecycle gets missed. Use in a project that has map/MAP.md: when asked where the project stands or what is missing, when asked to show or open the map, plan, graph or progress, before a merge, release or deploy, and before a change that decides or adds something. In a project without map/MAP.md, use it only when the user names nomiss, for example to set it up, fill a map for an existing project or walk a new idea through its phases.
---

# nomiss

A project's map, `map/` next to the code, records what it decided at each step of its lifecycle, with evidence. The guidance for the steps, the blueprint, ships with nomiss: `nomiss working <phase>/<step>` prints a step's.

No `map/MAP.md` in the project and the user did not ask for nomiss: stop, do the request without this skill, and do not mention nomiss or run `nomiss init`.

Work that is left goes under **Tasks** in the step it belongs to. The map is the project's plan: start no TODO.md, PLAN.md or NOTES.md of your own beside it. One the user or another tool asks for is theirs: use it as they say.

## Pick the job

**Work**: you are about to change something.

- Light: typos, copy, formatting, comments, renames inside one file, dependency bumps with no API change, tests that only add coverage. Do it and leave the map alone; the **Rules** in `map/MAP.md` still hold.
- Full: anything that makes or changes a decision, adds a feature, touches security, data, money or release, or changes how a done step's files behave. Unsure: full. Run `nomiss working "<the task in a few words>" --as <your name>` beside your first look at the code, and follow what it prints: what was decided, what each step asks, how to record the work. A subagent uses its own name.

**Status**: the user asks where things stand. Run `nomiss check` as it is (`--json` is for scripts, and much longer), then answer in three lines: the phase; what is missed, behind, stale or changed (`[key]` steps by name, the rest as a count) with the worst open tasks; and its NEXT. Say what is wrong, not which step it is in. Steps under NOT YET are not missing: they wait until the project grows. What waits on the user: `grep -rnE '(Ask|Confirm with) the user' map/`.

**Release**: before a deploy or a launch, and before a merge to a branch that deploys by itself, run `nomiss check --release`. Whatever `stage` says, it asks for every step that hurts users, their data or the money when skipped, up to deployment and the later ones a launch needs. Write what you find wrong straight into its step: a line under `## Tasks` (what is wrong, where, who it hurts), and a done step it proves false back to `status: in-progress`, the false Holds line out. A step with no file yet: `nomiss working <phase>/<step>` prints its form. Then answer: refuse to call it ready while the check exits 1, and give the open tasks, the worst first, and what it lists as set aside. The user decides. Any other merge: `nomiss check`.

**What did we miss**, and before a first launch: before you answer, read the code too, with the map closed. Where does it take the wrong amount, show or keep the wrong thing, let the wrong person in, or fail without a word? Write each find into its step the same way.

**Show**: the user asks to see the map, the plan, the graph or the progress, in any words. Start `nomiss serve` yourself, never the user, in the background (it never exits), and give the link it prints: its port changes when another map holds the default.

**Fill**: the user asked for a map and the project has none, or a thin one. Run `nomiss skill fill` and follow what it prints, with `nomiss init` (when there is no map) and `nomiss scan` in the same go.

**Review**: a step waits for one. Start a fresh subagent that did not do the work, told only to run `nomiss review` in this folder and do what it prints. Never review your own work.

**Skills**: the user wants one nomiss hands out used or not: `nomiss use <name> --on` or `--off`.

**Now and then**: an incident or a near miss, a tool or service to pick, a name to check, work no step covers, a phase that does not apply: `nomiss skill more`.

When a nomiss command says a newer nomiss is out, pass it on once, in your answer, with the link to what is new, and offer to run `nomiss update`; before filling a map, offer it first, so the map starts on the newest guidance. Run it only on a yes.
