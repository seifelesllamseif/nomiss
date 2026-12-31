---
status: done
guidance: 1
---

## Decision

src/ by area, tests/ one file per area, blueprint/ and catalog/ one folder per phase, skills/nomiss/ the skill, packaging/ the installers, ui/ the page.

## Evidence

- CONTRIBUTING.md
- Holds: Every top-level folder is either obvious from its name or described in the README, and none is dead. Checked: `git ls-files` top-level folders are .github, blueprint, catalog, docs, map, packaging, skills, src, tests, ui; README.md:19-24 describes the blueprint and project maps, README.md links catalog/README.md, and the rest are plain names, also described in CONTRIBUTING.md "Code". Each is used: build.rs packs blueprint, catalog, skills and ui/dist/view.html into the program, release.yml and action.yml run packaging/, ci.yml runs tests/, README.md links docs/.
- Holds: Importing a server-only module into client code fails the build. Checked: vacuous: the client is ui/ (TypeScript built by Vite) and the server is Rust in src/; ui/ has no server-only module, and the page cannot import Rust.

## Notes

- Still holds after 0.3.0: no top-level folder added or removed; the changes sit in src/check, src/cli, action.yml and docs. skills/nomiss/phases.md is now a folder, one file per phase, built in with the rest of skills/ (src/assets.rs). src/scan/ keeps its data, signs.txt, beside its code; it is compiled in, not unpacked. tests/server.rs is the live page's file; ui/check.mjs, beside the page's code, opens the page itself in Chrome.
- THIRD-PARTY.md, beside LICENSE, holds the notices of what the binary is built from; `ui/dist/licenses.md` holds the page's and is written by its build. No new folder.
- The daily look for a newer release sits in src/cli/update.rs, beside the command it points at. No new folder.
- `build.rs`, at the top where cargo looks for it, packs the files the program ships with, and the README says what they take once unpacked. No new folder.
- `nomiss working` and `nomiss review` have a file each in src/cli, the word search beside them in find.rs. The skill is a short SKILL.md with a file for each job, and `nomiss skill` prints them. No new folder.
- Starting an agent is two files in src/server (run.rs what the map does with one, programs.rs each program), and three in ui/src (ask.tsx the card, run.tsx, fit.tsx). No new folder.
- The fixes to starting an agent add no file or folder.
- The page was rebuilt; nothing moved.
- The page was rebuilt for the lines under step names; nothing moved.
- The page was rebuilt so that the view stays in place; nothing moved.
- The button to the current phase stays in ui/src/app.tsx; nothing moved.
- What comes, goes and moves smoothly is in ui/src/motion.ts.
- The redrawn sheet stays in ui/src/add-phase.tsx.
- The path on every dialog is `Path` in ui/src/dialogs.tsx.
- The look of every menu is in ui/src/components/ui/dropdown-menu.tsx, not where a menu is used; one out of many is picked with ui/src/one-of.tsx, in that same menu, which takes the place of what `data-lists` marks in its window, and a language with ui/src/languages.tsx.
- What a change to the map redraws is worked out in `derive` (ui/src/data.ts); the document and picture are in ui/src/export.tsx, their print look in ui/src/index.css.
- Which phases only wait is `idle` in ui/src/data.ts, hiding them `showIdle` in ui/src/canvas.tsx, the hover card ui/src/components/ui/preview-card.tsx.
- The highlight of a row of choices is ui/src/pill.tsx, for the toolbar and the settings.
- Words that take the place of others are `swaps` in ui/src/motion.ts, the frame of the step, phase and project dialogs `Side` in ui/src/dialogs.tsx; the look of the document in ui/src/index.css now serves print and the export window; two icons that swap are ui/src/swap.tsx. What the page can take back is src/server/undo.rs, what was done src/log.rs and ui/src/past.tsx.
- The README names 200 steps instead of 195; the layout did not change.
- Still holds: src/check/lost.rs and tests/lost.rs sit in the areas they belong to.
- Still holds: the README gives the size and the tokens a section of their own, and the size limit in CONTRIBUTING.md is 2.1 MB now.
- Still holds: the changes sit in the files of their areas; the hover list of waiting steps is gone (ui/src/components/ui/preview-card.tsx).
- Still holds: ui/src/icons.tsx sits beside the other parts of the page.
- Still holds: the page was only made smaller; no file moved.
- Still holds: only the drawings of the icons changed; no file moved.
- Still holds: the corners of the page became a setting; no file moved.
- Still holds: the signs of each agent moved from src/cli/hook.rs to its entry in src/server/programs.rs; no file moved.
- Still holds: only the drawings of the icons changed again; no file moved.
- src/skills.rs is new, and catalog/skills.md is the one catalog file that is not a step's.
- Still holds: no new folder; a fetched skill goes in ~/.nomiss, outside the project.
- Still holds: src/server/share.rs and ui/src/invite.tsx sit beside their kind.
- Still holds: the lookup of authors is src/server/faces.rs, the picture ui/src/avatar.tsx.
- Still holds: the program gained `forgot` and `prove`, the docs a section on each and on what nomiss catches.
- The dictation button moves by ui/src/components/pinui/animate.ts, beside it, in place of a library.
- Still holds: in Share the phases open inside the panel, below their row, and one switch lets in anyone with the link; what each may do is the same.
- Still holds: no folder was added; build.rs packs CHANGELOG.md too.
- Still holds: notes, Glass and dictation changed inside the files they had; no file was added.
- Still holds: the bend at the glass rim is one new file, ui/src/glass.ts, beside the others in ui/src.
- Still holds: Move and Hand became the Settings choice with icons; nothing else changed.
- Still holds: CONTRIBUTING.md gained how a push reaches main (07-foundations/branching).
- Still holds: no folder was added; signs.txt and forgotten.txt stay in src/scan and are packed from there.
- Still holds for 0.3.1: the new version number, the README opening with `npx nomiss forgot` and the measured answer, and a page test that waits better.
- Still holds: Auto is one line in map/MAP.md, so a terminal agent and the map follow the same one; the page packs only the last two releases of the changelog, for a small program (build.rs).
- Still holds: only the size limit in README.md or CONTRIBUTING.md changed.
- Still holds: a test in tests/hook.rs no longer depends on who runs it, and the view lands on the step it goes to; no file or part moved.
- Still holds: the page shows a decision as a sentence and points, and takes more than one thing that is wrong with a step.
- Still holds: read again when Auto became the default in new maps; it adds no key, no setting from outside, no service and nothing about a person.
- Still holds: ui/src gained sound.ts, ties.ts and bloom.tsx, src/server the page a guest comes to (join.html); no folder was added.
- Still holds: src/server gained words.rs and ui/src words.ts, for exports in other languages; no folder was added.
- Still holds: ui/src/lib gained text.ts, what a text is made of; no folder was added.
- Still holds: ui/dist/view.html is built from the same folders.
- Still holds: one file more in src/server and two in ui/src.
- Still holds: no file was added, for two fingers on the map neither.
- Still holds: the README gained a section that names noguess; no folder was added.
- Still holds: no file was added, for windows on a low screen neither.
- Still holds: no file was added; what `forgot` looks for stays in src/scan/forgotten.txt, with two new kinds of line, `tool` and `test`, a mark for where a word begins, and one for what may not follow it; what people call a thing and the steps do not is the table `MEANT` in src/cli/find.rs. The new page checks, and the slow panel in one of them, stand in ui/check.mjs with the others.
- Still holds: no file was added, for how a wire is drawn neither.
- Still holds: ui/src gained cn.ts and the blueprint one file, both in folders that were there.
- Still holds: no file was added, for the list of languages neither.
- Still holds: no file was added for the name of an added phase, the room it gets, the end it is cut at or the order in which Share sends and hears.
- Still holds: skills/nomiss/ gained stack.md, in a folder that was there.
- Still holds: no file was added for the question's window.
- Still holds: one more file of the page (ui/src/system.tsx) and two more of the skill (skills/nomiss/system.md, kept.md), in the folders they belong to.
- Still holds: no file was added for the switch of the cable ties.
