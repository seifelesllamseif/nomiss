# Contributing

The rules for changing this repo, for people and agents alike, are in [AGENTS.md](AGENTS.md) (part B). Before a pull request, `cargo test` and `cargo clippy --all-targets -- -D warnings` pass; after changing the page in `ui/`, run `npm run build` there and commit `ui/dist/view.html`, then `cargo build` and, in `ui/`, `npm run check`, which opens the page in Chrome: no accessibility failures, everything within reach of the keyboard, nothing someone writes lost.

Every step of every phase has guidance written. The `From experience`
sections fill from real projects: your agent records each incident or near
miss under `## From experience` in that project's step file, the viewer shows
it beside the guidance, and the ones worth sharing are promoted into the
blueprint. None has been promoted yet, so every blueprint step's From
experience is still empty.

## Code

How the parts connect, and what happens when one is slow, down or stops halfway, is
drawn in [docs/architecture.md](docs/architecture.md). A change to how they connect
changes that drawing in the same pull request.

```
src/
  cli/        the commands: init, scan, check, view, data, serve, working, review, skill, name, path, self check, update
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
tests/        one file per area; tests/agent/ runs a real agent on the skill, tests/holes/ counts what one finds with and without nomiss, and what a reviewer catches
catalog/      tools and services to consider, one file per step
packaging/    what a release uses: build.sh for the program people download, the installers, npm launcher and Homebrew formula
ui/           the page (React), built into ui/dist/view.html
```

nomiss is kept small: CI builds the program as a release does and fails when it
passes 2.35 MB. The page's font is Inter's Latin file with only what the page uses,
so a new weight or number style needs it made again:
`fonttools varLib.instancer <Inter's Latin woff2> wght=400:700 -o inter.ttf`, then
`pyftsubset inter.ttf --unicodes='*' --layout-features=calt,ccmp,locl,kern,mark,mkmk,tnum --flavor=woff2`.

## Why it is as it is

`map/` is nomiss's own map and the one place its decisions are kept: each step says what
was decided and, under **Rationale**, why and what was turned down. Read the step before
you propose to change what it settles. A decision that is reversed is rewritten there in
the same pull request, and the old one goes under what was turned down, with why; git and
the map's **History** keep the words it had.

## What stays stable

Agents, scripts and CI build on these: the commands and their options, the exit
codes, the names in the `--json` output, the map's file format (`FORMAT.md`), the
environment variables in [docs/usage.md](docs/usage.md#environment-variables) and the
GitHub Action's inputs.

Breaking is when one of them goes, gets another name or means something else, a
default changes, something optional becomes required, a map that read before no longer
does, or a system nomiss ran on is dropped. Adding is not breaking: a new command,
option or name in the JSON, so a script skips the names it does not know.

A release that breaks one raises the second number of the version while nomiss is at
0.x (0.3.4 to 0.4.0), the first one after that, and says so first in its changelog
section, with what to do instead. Where both can work, the old way keeps working for at
least one release before it goes, and says what replaces it. Fixes go into the latest
release only ([SECURITY.md](SECURITY.md#supported-versions)).

`tests/cli.rs` holds the names of the commands, options, inputs and environment
variables and those in the `--json` output, so losing one by accident fails the build. A
default or a meaning that changes is for whoever reviews the change to see.

Everything else may change in any release: the text commands print, the page,
`nomiss data`, which is what the page reads, an environment variable docs/usage.md does
not list, and the Rust code, which is not a library.

## Pushing

Nothing is pushed to `main`. A push goes to `next`, CI runs there, and `main`
moves to it by itself once every check is green. Once in each clone:

```sh
git config remote.origin.push refs/heads/main:refs/heads/next
```

`git push` then does it. When CI fails, push the fix the same way.

## Release

1. Set the version in `Cargo.toml`, in the workflow example in `docs/usage.md`
   and as a dated heading in `CHANGELOG.md`; commit, push, and wait until
   `main` is there.
2. `git tag v<version> && git push origin v<version>`. The release workflow runs
   CI again, builds, publishes to GitHub, npm and Homebrew, and installs the
   result on every platform.
3. By hand, since GitHub has no command for it: on the release's page, **Edit**,
   tick **Publish this Action to the GitHub Marketplace**, **Update release**, so
   the listing offers this version too.

A release that stopped halfway: **Re-run failed jobs** on its run, never all jobs. When
the code has to change first and the `release` job has not run, move the tag to the
fixed commit; after it has, release the next version.
[What each stop leaves behind](docs/architecture.md#what-finishes-or-undoes-a-run-that-stopped-halfway).

## A bad release

New installs get the last good version back first, then everyone gets a fix.

```sh
bad=0.0.2 good=0.0.1   # the real versions
gh release edit "v$good" --latest              # the install scripts take the release marked latest
npm login && npm dist-tag add "nomiss@$good" latest
npm deprecate "nomiss@$bad" "broken: use $good"
git clone git@github.com:seifelesllamseif/homebrew-tap.git && cd homebrew-tap
git log --oneline -3                           # the bad version is the last two commits: the formula, then its bottles
git revert --no-edit HEAD~2..HEAD && git push
```

Then revert the cause on `main` and release a new version: `nomiss update` goes
by the newest tag, so that is what reaches the people who already have the bad
one. Leave the bad tag, since workflows may be pinned to it, and say at the top
of its release notes what was wrong.
