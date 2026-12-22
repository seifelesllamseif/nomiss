# Contributing

The rules for changing this repo, for people and agents alike, are in [AGENTS.md](AGENTS.md) (part B). Before a pull request, `cargo test` and `cargo clippy --all-targets -- -D warnings` pass; after changing the page in `ui/`, run `npm run build` there and commit `ui/dist/view.html`, then `cargo build` and, in `ui/`, `npm run check`, which opens the page in Chrome: no accessibility failures, everything within reach of the keyboard, nothing someone writes lost.

Every step of every phase has guidance written. The `From experience`
sections fill from real projects: your agent records each incident or near
miss under `## From experience` in that project's step file, the viewer shows
it beside the guidance, and the ones worth sharing are promoted into the
blueprint. None has been promoted yet, so every blueprint step's From
experience is still empty.

## Code

```
src/
  cli/        the commands: init, scan, check, view, data, serve, working, name, path, self check, update
  model/      a markdown file: frontmatter values, sections, task and note edits
  store/      the blueprint and a project's map, loaded from disk
  scan/       what the code shows it ships and does, by the signs in signs.txt
  check/      what is missed, behind, stale or unproven, and what does not count yet
  page/       the data the page shows, and the page itself
  server/     the live page: HTTP, the writes it allows, file watching, updating from the page
  install/    how this copy was installed, how to update it, the latest release
  helpers/    files, git, paths, text
  activity.rs what agents say they are on, kept in the temp folder, never in git
  assets.rs   the files built into the binary, unpacked to ~/.nomiss with a record
tests/        one file per area; tests/agent/ runs a real agent on the skill
catalog/      tools and services to consider, one file per step
packaging/    the installers, npm launcher and Homebrew formula the release uses
ui/           the page (React), built into ui/dist/view.html
```
