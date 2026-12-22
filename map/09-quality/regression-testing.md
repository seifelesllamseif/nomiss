---
status: in-progress
guidance: 1
---

## Decision

Bug fixes land with a test: the `--done` handling, the unfinished-map gap and the CRLF frontmatter fixes each have one.

## Tasks

- Recent bug fixes each include a test that fails without the fix: a4118e2 fixes about ten bugs (CRLF description, exported titles with no space, Add step on touch screens, Undo all confirm and more) but adds only tests/frontmatter.rs (the CRLF case); the UI fixes have none. The Rules/Pitfalls parentheses fix and `nomiss working` printing have no test either. Since 0.2.26 each fix in the program came with a test seen failing first (tests/server.rs, and the link, git settings and temp folder tests); the page's own fixes are held by ui/check.mjs, which fails on the page from before them for words lost to a reload and for a server that stopped unnoticed; its older fixes still have none.
- Main cannot be merged into with a failing suite: every commit lands on main directly (`git log --merges` finds none), and ci.yml runs on push to main, after the fact; branch protection could not be checked from the local repository.
- The release checks name the areas changed in this release: the release's checks are the same every time (.github/workflows/release.yml verify job, `--version` only) and name no area changed in the release.

## Evidence

- a4118e2
- 668e978
- tests/check.rs
- ui/check.mjs
- tests/server.rs
