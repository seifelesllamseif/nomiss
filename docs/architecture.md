# How nomiss fits together

Every part, what each sends to the others, and what happens when one of them is slow,
down or stops halfway. A change to how the parts connect changes this file in the same
pull request; `tests/architecture.rs` fails when the code names a host, or
`release.yml` a job, that is not here. The folders of the code are in
[CONTRIBUTING.md](../CONTRIBUTING.md#code), and what nomiss sends to whom in
[SECURITY.md](../SECURITY.md#what-nomiss-contacts).

Both drawings use the same shapes and lines:

| Drawn as | Means |
|---|---|
| Rounded box | a person |
| Box | a program that runs |
| Cylinder | files that keep something |
| Hexagon | a service someone else runs |
| Solid line | someone waits for the answer |
| Dotted line | in the background, nobody waits |

## While it is used

nomiss has no server of its own. One program runs on the user's computer.

```mermaid
---
config:
  look: classic
---
flowchart LR
  user([The person])
  guest([A guest])

  subgraph computer [The user's computer]
    agent[Coding agent<br/>Claude Code, Codex, Gemini CLI, OpenCode, Cursor]
    cli[nomiss, a command]
    serve[nomiss serve<br/>on 127.0.0.1]
    door[Its second listener,<br/>for guests only]
    page[The map page,<br/>in the browser]
    tunnel[cloudflared, or ssh]
    noguess[noguess, where an idea<br/>is thought over]
    map[(map/ and the project,<br/>in its git repository)]
    log[(History, in .git/nomiss)]
    home[(~/.nomiss: blueprint,<br/>catalog, skill, fetched skills)]
    temp[(Temp folder: agents' reports,<br/>the key of the page)]
  end

  subgraph ci [The user's CI]
    action[The GitHub Action:<br/>nomiss check]
  end

  github{{GitHub}}
  way{{Cloudflare or Pinggy}}
  faces{{GitHub pictures, Gravatar}}
  names{{Registries, stores, social sites}}
  packs{{Homebrew, npm, GitHub}}
  maker{{The agent's own model service}}

  user -- commands --> cli
  user -- clicks, words --> page
  user -- a task --> agent
  agent -- "nomiss working, check, use" --> cli
  agent -- edits files --> map
  agent -. "the newest catalog, when a tool is picked" .-> github
  agent -- prompts, over HTTPS --> maker
  cli -- "reads, writes; runs git" --> map
  cli -- reads, unpacks once per version --> home
  serve -- reads --> home
  cli -- a line per report --> temp
  cli -- a line per report --> log
  page -- "HTTP: the map, changes" --> serve
  serve -. "event stream: something changed" .-> page
  serve -- one file replaced per change --> map
  serve -. looks for changes .-> map
  serve -. reads reports .-> temp
  serve -- a line per change --> log
  serve -. "starts it: task on stdin, events on stdout" .-> agent
  serve -- "lines to translate" --> agent
  serve -- "starts it, asks its address" --> noguess
  page -- opens it in a tab --> noguess
  noguess -- "reads; adds tasks" --> map
  serve --- door
  serve -- starts it --> tunnel
  tunnel -- HTTP --> door
  tunnel -- its own connection out --> way
  guest -- HTTPS --> way
  cli -- "update, self check: tags, by git" --> github
  cli -- "update: brew, npm, cargo or the install script" --> packs
  cli -. "once a day: tags, by git" .-> github
  cli -- a skill, by git --> github
  serve -- "the page's update check: tags, changelog" --> github
  serve -. "once, at start: whose commits" .-> github
  page -. pictures .-> faces
  cli -- "nomiss name: one name, by curl" --> names
  action -- install script, release files --> github
```

The hosts behind the hexagons: GitHub is `github.com`, `raw.githubusercontent.com`
and `api.github.com`; pictures are `avatars.githubusercontent.com` and `gravatar.com`.
The way in is `trycloudflare.com`, whose name server `kevin.ns.cloudflare.com` is asked
when a new address is known, or `a.pinggy.io`, whose addresses end in `pinggy.net`.
`nomiss name` asks `data.iana.org` for the registry of an ending and then that registry
(or `rdap.org`), `itunes.apple.com`, `play.google.com`, `www.youtube.com`,
`www.tiktok.com`, `www.instagram.com`, `www.facebook.com` and, for `x.com`,
`publish.twitter.com`.

Paths that are easy to miss:

- git runs `nomiss check --staged` before each commit, where `nomiss init` added the
  hook. It only reminds.
- An agent runs `nomiss hook stop` when it ends a turn, where the person said yes to it.
- `check`, `scan`, `init` and `forgot` look for a newer release once a day.
- Before `nomiss serve` starts an agent it fetches the skills of the step that are not
  on this computer.
- `nomiss serve` looks at the map's files several times a second while a page is open.
- npm, pnpm, bun and Yarn put a small Node launcher in front of the program. It hands its
  place over to the program, except on Windows and in a Node too old for that, where it waits.

### When the other end is slow, down or answers twice

| Connection | Waits | Slow or down | Twice |
|---|---|---|---|
| Page to `nomiss serve` | the person | A change that is not saved says why, and the words stay in the field. A page without its server says so, asks again, and takes in the map once the same project answers. | A task ticked twice is ticked once, and a phase or step added twice is refused. A note sent twice is there twice: Undo takes one back. |
| `nomiss serve` to the page | nobody | A page that takes nothing for a second is dropped, and connects again. | The page loads the map again and draws nothing new. |
| `nomiss serve` to an agent | nobody | It has no time limit: the bar shows what it does and Stop ends it. One that fails shows its own words. When nomiss ends, the agent ends too. | A second one is refused while the first works. |
| The same, for an export in another language | the person | The window shows how far it is, and Stop or closing it ends the agent. One that fails shows its own words. Where a line did not come back it says so and makes no file. | What came is kept, so another try asks only for the lines that are missing. |
| `nomiss serve` to noguess | the person | It has ten seconds to say its address, or it is ended, its tab closes and the page says why. Where it is not installed, the tab leads to where it is from. It goes on when nomiss ends: its own page stops it. | One that is open already gives its address again. |
| Guest to the second listener | the guest | Their page says that the map does not answer and goes on by itself. A map that is lost on its way is asked for again a few seconds later, and guests who ask at once wait for the same one. A request has ten seconds, and with every place taken the one who only holds the door gives way. | As for the page. |
| `nomiss serve` to a tunnel | the person | 20 seconds for `cloudflared`, and until its new name is known: three minutes at most, one where nobody can be asked. If the name never comes or `cloudflared` fails, `ssh` is tried, then the page names what to install. The page says that it can take two minutes, and goes on with it when its panel is closed. A tunnel that ends later gets a new address with the next link, and the old one stops: whoever was in comes in anew, under the name they had. | One tunnel, however many guests. |
| `git` to GitHub, for tags | the person, in `update` and `self check` | A transfer that stalls ends after ten seconds; a network that is not there takes as long as the system's own limit, a minute or more. `update` ends with an error, `self check` says that it does not know. | Reads only. |
| `nomiss update`, to what nomiss was installed with | the person | brew, npm, Cargo and the like have limits of their own and nomiss adds none, so the page waits as long as they do. The install script is fetched in a minute at most. | The newest version is there already, and it says so. |
| The same look for tags, once a day | nobody | Nothing is said, and it looks again a day later. | Reads only. |
| The page's update check | the page, not the person | curl gives up after 8 seconds and git is not tried. The page says so and lists the changes this version came with. | An answer is kept for an hour, or a minute when asked to look again. |
| Whose commits, `api.github.com` | nobody | 10 seconds, then the person's own `gh`. Without an answer, names show initials. | Reads only. |
| Pictures | nobody | Initials. | Reads only. |
| A skill, by git | the agent | A transfer that stalls ends after 20 seconds. The agent is told, and works without it. | The copy already there is used. |
| `nomiss name` | the person | 10 seconds for each request, all places at once, so a slow one holds up no other. That place reads "unknown". | Reads only. |
| Install script to GitHub | the person, or CI | 15 seconds to connect, 30 without data, then an error. The nomiss that was there stays. The Action fails its job. The Windows script has no limit of its own. | The same program is put there again. |

Each service is asked from a process or thread of its own, so a slow one keeps none of
the others waiting.

### The main workflow, step by step

| Step | What happens | When it fails |
|---|---|---|
| 1. Install | A script, npm, Homebrew, Cargo or Nix puts the program there. The script compares its checksum first. | Nothing is installed, or the old one stays. |
| 2. First run | The blueprint, catalog and skill are unpacked to `~/.nomiss`, under a lock. | An unpacking that stopped halfway has no stamp, so a later run does it again. The lock it left is taken away after half a minute; until then, and where the home folder cannot be written, nomiss works from the temp folder. |
| 3. `nomiss init` | Writes `map/MAP.md`, the line in the agents' files, the git hook and the link to the skill, each only where it is missing. | It says which it left as it was and exits 1. Running it again adds what is missing. |
| 4. An agent works | `nomiss working` prints what to record. The agent edits the code and `map/`. | A report that cannot be written changes nothing in the map. Work the map did not catch up with shows in `nomiss check`. |
| 5. `nomiss serve` | Shows the map and sends each change to the page. | A taken port: it takes the next. A map that is gone or cannot be read: the page says what brings it back. |
| 6. A change from the page | One file is read whole, changed and replaced, then a line goes in the history. | The file stays as it was and the page says why. When only the history fails, the change stands. |
| 7. Commit | The map goes in the same commit as the code. | The hook reminds and never blocks. |
| 8. `nomiss check` in CI | The Action installs nomiss and runs the check. | The job fails, on a map that is behind as well as on an install that did not work. Run it again. |

## A release

A `v*` tag starts `release.yml`, which drives all of it. Each job starts when the ones
before it are done.

```mermaid
---
config:
  look: classic
---
flowchart LR
  owner([The maintainer])

  subgraph gh [GitHub Actions]
    next[next.yml:<br/>checks, then moves main]
    test[test]
    build[build,<br/>five targets]
    release[release]
    npmjob[npm]
    homebrew[homebrew]
    bottle[bottle,<br/>two Macs]
    formula[bottle-formula]
    verify[verify,<br/>five machines]
  end

  repo[(The repository:<br/>main, next, tags)]
  releases{{GitHub releases}}
  npm{{npm}}
  tap{{Homebrew tap, on GitHub}}
  market{{GitHub Marketplace}}
  packages{{Package registries: crates.io, npm}}

  owner -- pushes next, or a tag --> repo
  repo -. a push to next .-> next
  next -- "main, forward only" --> repo
  repo -. a tag .-> test
  test --> build --> release
  build -- dependencies, by lock file --> packages
  release -- programs, checksums, notes --> releases
  release --> npmjob -- "six packages, the launcher last" --> npm
  release --> homebrew -- the formula, by ssh --> tap
  homebrew --> bottle -- bottles --> releases
  bottle --> formula -- their checksums, by ssh --> tap
  npmjob --> verify
  formula --> verify
  verify -- installs it --> releases & npm & tap
  owner -- one tick by hand --> market
```

The jobs are `test`, `build`, `release`, `npm`, `homebrew`, `bottle`, `bottle-formula`
and `verify`. npm is `registry.npmjs.org`, its site `npmjs.com`. Dependabot asks the
registries for newer dependencies every week and opens pull requests. The plugin and
the Nix flake are read from `main`, so they ship when `main` moves.

## What finishes or undoes a run that stopped halfway

| Run | Driven by | Stopped halfway | Finish or undo |
|---|---|---|---|
| A push | `next.yml` | `main` stays where it was. A job that hangs ends after 20 minutes. | Push the fix, or run the failed job again. |
| A release, before `release` | `release.yml` | Nothing is published, but the tag is there, so `nomiss update` names a version it cannot get yet. It says so, and the old one stays. Only Cargo and Nix build from the repository, so they can have it already. | Run the failed jobs again, or fix it and move the tag to the fixed commit. |
| A release, from `release` on | `release.yml` | Some places have the new version and others the one before. Each place works by itself. | **Re-run failed jobs**, never all jobs: `release` makes a release only once. `npm` skips the packages that are there, the launcher goes last, so nobody gets one without its program; `bottle` replaces its file; the tap gets a commit only for what changed. |
| A release that is bad | the maintainer | | [A bad release](../CONTRIBUTING.md#a-bad-release). |
| `nomiss update` | the command | The package manager's own rules hold. The install script puts the new program beside the old one and swaps them at the end, so one of the two is there. On Windows the script moves it in place at once. | Run it again. |
| Update, from the page | `nomiss serve` | Before the swap, the old one goes on. After it, the old one still runs until it starts again as the new one. | Press Update again: it finds the new one there and starts it. If none comes back, the page says to run `nomiss serve`. |
| A step an agent works on | `nomiss serve` | The step stays open, and what the agent changed is in the project, not committed. | Start it again on that step, or take the files back with git. |
| An export in another language | the page | No file is made, and what was said so far is kept. | Press the file again: it goes on with the lines that are missing. |
| Sharing the map | `nomiss serve` | The way in is opened first and the link is made after, so a tunnel that fails leaves neither. Phases are given to someone who is in: when they cannot be written, that guest still only looks. | Copy the link again. When nomiss ends, it does too; `map/MAP.md` keeps whose phases are whose. |

## Where each kind of data lives

| Data | The one that counts | Copies, and how old they may be |
|---|---|---|
| What the project decided | `map/`, in the project's git repository | The page: under a second behind while it is open, and at once after the reader's own change. A guest's page: a few seconds. An exported page: as old as the export. |
| Guidance, catalog and skill | This repository | In the program, and from there in `~/.nomiss`: as old as the installed version. What someone edits there is kept in `~/.nomiss/edits` on an update. |
| What was done on the map | `.git/nomiss`, on this computer only; without git, the temp folder | The temp folder has agents' latest reports, and the history takes over what it lacks. |
| How a line of the map is said in another language | Beside that history | None. A line that changed is said anew. |
| What can be undone, who is a guest | `nomiss serve`, in memory | None: it ends with the server. |
| How the page looks for this reader | The browser | None. |
| Which version is the newest | The `v*` tags | `~/.nomiss/.latest`: a day. The page's check: an hour. GitHub releases, npm and the tap: until the release has run. |

An agent and the page can write the same file. The page reads it, changes it and
replaces it at once, so the later one wins; Undo leaves a file alone that someone
changed since, and git has the rest.
