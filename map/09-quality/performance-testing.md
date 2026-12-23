---
status: deferred
guidance: 1
---

## Decision

No speed measurements in CI. Add them when `check` or `serve` is noticeably slow on a real map. Size is measured there: the program has to stay under 2.1 MB.

## Notes

- On a made-up repository of 30,000 files `nomiss scan` and `nomiss check` take 3.0 s each, most of it git listing and searching the files.
- On this repository's own map `nomiss check` takes 0.35 s. In Codex's read-only mode on a Mac it took 43 s, because Apple's git needs about 2 s a call there; in Codex's usual mode a git call takes 0.05 s. If people work in that mode, have `check` call git fewer times.
