# Install, update, uninstall

Back to the [README](../README.md).

## Install with your AI

Paste this into Claude Code, Codex or any agent that can run commands:

```text
Install nomiss (https://github.com/seifelesllamseif/nomiss): on macOS run
`brew install seifelesllamseif/tap/nomiss`, anywhere else `npm install -g nomiss`.
Then run `nomiss init` in this repository, read the skill it points AGENTS.md
(or CLAUDE.md) at, and fill in the map from the code and git history. Ask me
only what the code cannot answer, one question at a time. Finish with `nomiss check`.
```

## Install

On macOS or Linux:

```bash
curl -fsSL https://raw.githubusercontent.com/seifelesllamseif/nomiss/main/packaging/install.sh | sh
```

On Windows, in PowerShell:

```powershell
irm https://raw.githubusercontent.com/seifelesllamseif/nomiss/main/packaging/install.ps1 | iex
```

Or with a package manager:

| | |
|---|---|
| Homebrew | `brew tap seifelesllamseif/tap`, then `brew install nomiss` |
| npm | `npm install -g nomiss` |
| pnpm | `pnpm add -g nomiss` |
| bun | `bun add -g nomiss` |
| Yarn 1.x | `yarn global add nomiss` |
| Nix | `nix profile install github:seifelesllamseif/nomiss` |
| Cargo | `cargo install --git https://github.com/seifelesllamseif/nomiss` |

Every one of them installs the same single binary. The npm, pnpm, bun and Yarn
packages start it through a small Node launcher, so those four need Node. To try
it without installing: `npx nomiss check`, `bunx nomiss check`, or
`nix run github:seifelesllamseif/nomiss -- check`. pnpm passes over a release
that is less than a day old; `nomiss update` (from v0.2.26) takes it.

Then, in your project: `nomiss init`. On first run nomiss unpacks the blueprint
and the skill to `~/.nomiss` (`nomiss path` prints it). Built in a clone with
`cargo build --release`, it reads the clone instead, so blueprint edits show at
once.

`nomiss check`, `nomiss scan` and `nomiss init` say when a newer nomiss is out,
and your agent passes it on. They look once a day, in the background, and not in
CI; set `NO_UPDATE_NOTIFIER` to turn that off.

To update, run `nomiss update`: it looks up the latest release and updates the
way nomiss was installed (`brew upgrade`, `npm install -g nomiss@latest`, the
install script, and so on). Where it cannot replace itself (Windows, Nix, a
clone) it prints the command to run instead. `nomiss self check` says whether
this install is current and whole: the version, other copies on `PATH`, files
in `~/.nomiss` edited by hand, and the skill links. An update never drops
those edits: it copies them to `~/.nomiss/edits/` first.

## Uninstall

nomiss writes only to the places below, so removing them removes it.

In each project:

- Remove the pointer line from every `AGENTS.md` and `CLAUDE.md`: the one that
  starts `This project keeps a nomiss map`. `git grep -l "keeps a nomiss map"`
  lists them.
- Delete `map/` only if you no longer want the record. It is plain markdown
  and yours; it does no harm left in place.

On the machine, in this order:

1. Remove the skill links. They are links, so this removes only the links:

   ```bash
   rm -f ~/.agents/skills/nomiss ~/.claude/skills/nomiss
   ```

   On Windows: `cmd /c rmdir "%USERPROFILE%\.agents\skills\nomiss"` and the same for
   `.claude`; `rmdir` removes the link without following it.
2. Remove `~/.nomiss` (`nomiss path` prints it). Copy out anything you edited
   there, and `~/.nomiss/edits/`, first.
3. Remove the binary the way you installed it:

   | | |
   |---|---|
   | Homebrew | `brew uninstall nomiss`, then `brew untap seifelesllamseif/tap` |
   | npm | `npm uninstall -g nomiss` |
   | pnpm | `pnpm remove -g nomiss` |
   | bun | `bun remove -g nomiss` |
   | Yarn 1.x | `yarn global remove nomiss` |
   | Nix | `nix profile remove nomiss` |
   | Cargo | `cargo uninstall nomiss` |
   | Install script | `rm ~/.local/bin/nomiss` (or the `NOMISS_INSTALL_DIR` you set) |
   | Windows script | delete `%LOCALAPPDATA%\nomiss` and remove its `bin` from your user `PATH` |
