---
status: deferred
guidance: 1
---

## Decision

No speed measurements in CI. Add them when `check` or `serve` is noticeably slow on a real map. Size is measured there: the program has to stay under 2.37 MB.

## Notes

- On a made-up repository of 30,000 files `nomiss scan` and `nomiss check` take 3.0 s each, most of it git listing and searching the files.
- On this repository's own map `nomiss check` takes 0.35 s. In Codex's read-only mode on a Mac it took 43 s, because Apple's git needs about 2 s a call there; in Codex's usual mode a git call takes 0.05 s. If people work in that mode, have `check` call git fewer times.
- The size limit went from 2.1 to 2.3 MB: the skills an agent picks and judges by itself took the Windows program to 2.16, and inviting people comes next.
- The size limit went from 2.3 to 2.35 MB: Auto, alerts and the choice of a model took the Windows program to 2.32.
- The size limit went from 2.35 to 2.37 MB: Nod and the folder of the Idea page are 11.5 KB packed, where 1.5 were left. Dropping what merges class names would give 9 back and a style that is overridden could come out wrong; a stronger minifier gives 1.
- The map a guest gets takes 0.4 s to build on this repository's own map. It is built once for each change, and whoever asks meanwhile waits for that one: with 20 guests at once the last had it after 0.6 s (`data` in src/server/share.rs).
- Opening the map of this repository took 1.8 s, and so did showing each change on it: the page started git for every commit and every `<branch>:<file>` that Evidence names, 127 times in all. It asks for all of them in one go now (`keep` in src/helpers/git.rs), which makes 32 times and 0.7 s for the same bytes. The more a map names, the more it saves: with 300 such names in one step it was 11.5 s and is 0.4 s. `nomiss check` looks for a file before it asks git, and starts it 15 times instead of 33 on an ordinary map.
- The page stood still for 3 s, on a slow computer for 14, as Which steps fit opened in a window under 1280 pixels, a phone too; no release had it. A style rule asked the whole page what it holds (`:root:has(…) #minimap`), and with a second one, new, the browser styled all of it anew for each of the 460 parts that came or went. The small map itself is asked now: the same press takes 0.03 s of styling instead of 2.96, and `corner` in ui/check.mjs names any rule of that kind.
