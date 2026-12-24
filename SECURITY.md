# Security

## Report a vulnerability

Please do not open a public issue. Report it privately on GitHub: the
**Security** tab of this repository, then **Report a vulnerability**
(<https://github.com/seifelesllamseif/nomiss/security/advisories/new>). Only the
maintainer sees it.

Say what is affected, how to reproduce it, and what someone could do with it.

## Supported versions

Fixes go into the latest release. `nomiss update` moves you to it, and
`nomiss self check` says which version you have.

## In scope

- the `nomiss` binary and its commands
- the install scripts (`packaging/install.sh`, `packaging/install.ps1`), the npm
  packages and the Homebrew formula
- the page `nomiss serve` serves (it listens on 127.0.0.1 only), and the door it opens
  for people you invite
- the GitHub Action (`action.yml`)
- the skill in `skills/nomiss/`, where its instructions could lead an agent to do
  something unsafe

## Known limits

- The live page has no login. Another account on the same computer can open it
  while it runs, and change the steps of the map from it. Starting an agent,
  answering or stopping one, stopping the server, letting someone in or removing
  them, saying whose a phase is, opening the idea in noguess, taking a change back and
  updating nomiss take the key at the end of the link
  `nomiss serve` prints, which is new each time it runs and kept in a file only
  your account can read.
- An agent started from the page works as you: it can run commands without asking,
  as far as its own permission mode allows (docs/usage.md lists them), and it
  follows what it reads in the project. It can read your files, and most can reach the
  internet, so text in a project could have it send out what it read. nomiss cannot stop
  that: start one only in a project you trust.
  With Auto on, as in every new map, it goes on from step to step without you; it is told
  to leave to you what cannot be undone and what reaches other people.
- Sharing opens a way in from the internet, for as long as `nomiss serve` runs or
  until the last guest is removed. Guests come in by a listener of their own, which says
  nothing of the map without the link and has no way to an agent, a setting or a file outside the
  map; their phases are checked at every write. They are sent the map as it is now and which
  step each agent is on: not what the map said before, where your code is, or what an agent
  was asked to do. What a guest writes in a step starts with their name, and agents are told
  to take it as theirs, never as yours. A task they tick or a step they add carries no name
  in the file: History on the page says who did it. Give phases only to people you would let
  write in the repository. Whoever has the link can sign as anyone but you and those who are
  here: a name is what they wrote, and nobody checked it. They only look until you give them
  phases. It holds a limited number
  of people, and one visitor can take every place under different names: remove one for a new
  link. The company whose tunnel carries it (Cloudflare or Pinggy) can read what
  passes, and the address of a link can show your internet address to whoever has it.
- `checksums.txt` is part of the release it describes. It catches a damaged
  download, not a release someone replaced. The programs are not signed.
- A folder copied together with its `.git` can name a program (a clean filter)
  that git runs on its files. nomiss runs git there, as your editor or shell may.
  Its `.git` can also hold links that lead elsewhere, and `nomiss init` writes its
  hook where they lead. A clone brings no such settings or links.
- A skill that only the project has, in its own agent folders, is no skill nomiss
  looked through. `nomiss use` gives it to your agent as the project's own, to read
  as any other file there.

## What nomiss contacts

It sends no telemetry. It goes online only for these:

- `nomiss name`: domain registries (RDAP), the App Store, Google Play, and the
  social sites it checks a handle on.
- `nomiss update`, `nomiss self check` and the update check on the live page:
  GitHub, for the latest release tag and the changelog.
- `nomiss check`, `nomiss scan` and `nomiss init`: GitHub, for the release tags,
  to say when a newer nomiss is out. Once a day at most, in the background, with
  nothing about you or the project; never in CI or with `NO_UPDATE_NOTIFIER` set.
- The map page of a project on GitHub: GitHub, for the pictures of the people in its
  commits. `nomiss serve` asks once, as it starts, whose account each commit of the map is
  by: with the repository's name alone, or through your own `gh` when the repository is
  private. The page then loads each picture by username. No email is sent, or reaches the page.
- Sharing the map: Cloudflare, through your own `cloudflared`, or Pinggy, through
  `ssh`, from the moment you ask for a link. nomiss gives them no name of yours, account or key.
  It asks Cloudflare's own name server when the new address is there.
- Someone who signs as `@name` or with an email address: GitHub or Gravatar, for their picture,
  from the pages that show it. Gravatar gets a fingerprint of the address (SHA-256). The address
  itself goes nowhere: what stands before the `@` is their name.
- An export in another language: Claude Code or Codex, the one you picked, gets the lines that go
  out and sends them to the company behind its model, as it does with all its work. It runs in
  an empty folder, with no tools and none of your settings, once you picked a language.
- A skill an agent opens that this computer does not have: its repository on GitHub,
  with git, at the one commit `catalog/skills.md` names. The files at that commit were
  looked through first, and a later change to the repository does not reach you. It
  goes in `~/.nomiss/fetched`; nomiss runs nothing in it. It is text your agent
  follows: turn one off on the map, or name it in `skills_off` in `map/MAP.md`.
- The install scripts: GitHub, for the release files and their checksums.

The skill also has your agent read the newest list of tools for a step from this
repository on GitHub, when a step needs one picked.
