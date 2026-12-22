---
status: deferred
guidance: 1
---

## Decision

No measurements. Add them when `check` or `serve` is noticeably slow on a real map.

## Notes

- On this repository's own map `nomiss check` takes 0.35 s. In Codex's read-only mode on a Mac it took 43 s, because Apple's git needs about 2 s a call there; in Codex's usual mode a git call takes 0.05 s. If people work in that mode, have `check` call git fewer times.
