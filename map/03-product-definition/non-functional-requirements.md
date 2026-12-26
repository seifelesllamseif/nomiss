---
status: in-progress
guidance: 1
---

## Decision

One static binary per platform (macOS, Linux, Windows; Intel and ARM where the OS has both); no telemetry; the live page listens on 127.0.0.1 only; a file nomiss edits keeps its encoding, line endings and every line it does not own, and one it cannot read is left alone. ==The program stays under 2.37 MB== on every platform, map page included, and needs only git; CI fails above that. ==What an agent reads of it stays small==: about 300 tokens in every session, nothing more for a typo, one answer of two to three thousand before work that decides something, and never at the price of a map kept less well. The program, its page and its guidance are in English; an export speaks the language the person picks (08-implementation/localization).

## Rationale

It has to be let into any repository without a second thought, and an agent pays for each line it reads.

Turned down:

- A program that needs a runtime: the first version was Node scripts (`cli.mjs`, 68299a7), replaced by one binary in 53635c8.
- Letting the program grow: it was 4.5 MB on a Mac until d1d0f6d. The limit is still raised by hand when a feature is worth it (2, 2.1, 2.3, 2.35, now 2.37 MB), never silently.
- Telemetry, even anonymous: it would tell what people use, and cost the promise that nothing leaves the computer (weighed later).
- A live page other computers can open: it has no login. Guests come in by a second listener that knows nothing of agents or settings (src/server/share.rs).
- Making the map shorter to save tokens: a map left wrong costs more than it saves.
- Guidance in more languages: it would have to be kept true in each (weighed later).

What would reopen this: a feature that does not fit the size, or users who cannot work in English.

## Tasks

- What a piece of work costs an agent (docs/usage.md, What it costs your agent) was measured by hand, with Claude models, on one small app: agents on GPT and Gemini models are not measured, and nothing measures it again before a release, so it can creep up unseen.
- Languages, accessibility level, performance, availability, supported devices, privacy obligations and scale each have a written target or "not required": languages (English, and any for an export), devices (five targets, .github/workflows/release.yml:16-20) and privacy (SECURITY.md:29) are written; accessibility level for the page, performance has a target for size only (2.37 MB, .github/workflows/ci.yml) and availability none, and scale only a deferral (map/06-architecture/scalability.md).
- Every performance and availability target names how it is measured: size is measured in ci.yml on three systems; no speed or availability target is written.
- Each target is linked to the architecture decision or test that checks it: platforms link to .github/workflows/ci.yml and release.yml and file preservation to tests/init.rs:13 and :35, but 127.0.0.1-only and no telemetry are linked to no test or decision record.

## Evidence

- SECURITY.md
- .github/workflows/ci.yml
- tests/skill.rs
- tests/working.rs
- docs/usage.md

## Notes

- The size limit went from 2.1 to 2.3 MB: the skills an agent picks and judges by itself took the Windows program to 2.16, and inviting people comes next.
- The size limit went from 2.3 to 2.35 MB: Auto, alerts and the choice of a model took the Windows program to 2.32.
- The size limit went from 2.35 to 2.37 MB: Nod and the folder of the Idea page are 11.5 KB packed, where 1.5 were left. Dropping what merges class names would give 9 back and a style that is overridden could come out wrong; a stronger minifier gives 1.
- Nod can be a dot with a face as well as a cat, 8.3 KB packed: the Mac build grew by 25.5 KB since 0.3.3, whose Windows program had 28.6 left. Without the two things only that dot does (`paint`, `water` in ui/src/dots.ts) it would be 1 KB less.
- The makers' signs on the map are drawn on a grid of 120 instead of 240 steps (`GRID` in ui/vite.config.ts), 3.8 KB less packed: they are off by 1% of their width on average, before 0.6%, which nobody sees at 16 pixels. Without it 0.3.4 would have had some 400 bytes left on Windows.
- The page's own list to choose from (`OneOf` in ui/src/one-of.tsx, the menu the bars have, opened inside its window) took the place of a library's, which was 7.3 KB packed for three places. With the list of languages and the new start card the page is 6.3 KB smaller than before them, and 0.3.4 had 3.5 KB left on Windows (2,366,464 bytes).
- One function starts all patterns (`ready` in src/helpers/pattern.rs), where each had a copy of its own. With what `forgot` and the two searches gained, the program is 6.1 KB smaller on Windows than before them: 0.3.4 had 9.7 KB left there (2,360,320 bytes).
