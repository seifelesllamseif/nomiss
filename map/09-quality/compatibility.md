---
status: in-progress
guidance: 2
---

## Decision

Five targets: macOS on ARM and Intel, Linux on x86_64 and ARM (musl, static), Windows x64. CI runs on Linux, macOS and Windows, and the installers are tested under PowerShell 5.1 and 7. The page needs a current browser.

## Tasks

- The main flows have been checked on the oldest supported OS, on each platform's forced browser engine, on a low-end device, and on a tablet if tablets are supported: no oldest supported OS version is named for any target, and no record exists of the CLI or the page being checked on one, on WebKit on iOS, on a low-end device or on a tablet (or that tablets are unsupported). CI runs only on the runners' latest images (ci.yml: ubuntu-latest, macos-latest, windows-latest), and opens the page in Chrome only. By hand on macOS on 2026-12-22, all of ui/check.mjs passed in Firefox 162; in Playwright's WebKit 27.2, writing in the page and a stopped server hold, and Tab passes over buttons, as in Safari until its user turns that on.
- Every newer CSS and script feature in use is supported by the oldest browser of each engine you support, or has a fallback: the support is "a current browser", with no oldest version per engine; ui/vite.config.ts sets no build target and no browserslist, and no check of the page's CSS (Tailwind 4) and script features against an oldest Safari, Chrome and Firefox is recorded.
- Animations and scrolling stay smooth on each engine, on a real device: no record of the page's canvas, animations and scrolling being checked on Chromium, WebKit and Gecko on a real device.

## Evidence

- .github/workflows/ci.yml
- .github/workflows/release.yml
- Holds: The support matrix exists and the build config matches it. Checked: the Decision's five targets match .github/workflows/release.yml:16-20 (aarch64/x86_64-apple-darwin, x86_64/aarch64-unknown-linux-musl, x86_64-pc-windows-msvc), packaging/npm/publish.sh:12-16, packaging/homebrew/formula.sh:18-34 and packaging/install.sh:13-18; ci.yml tests on Linux, macOS and Windows and installs under PowerShell 7 and 5.1 (lines 21-34).
- Holds: Right-to-left layouts have been checked on each platform, if any locale needs them. Checked: the page itself is in English (map/08-implementation/localization.md); an export can be read right to left, alone or beside one read left to right. `speaking` in ui/check.mjs looks at both in Chrome on every push; by hand on macOS on 2026-12-24 it passed in Firefox 162 and Playwright's WebKit 27.2 as well, a document in English and Arabic was laid out for print alike in all three, and the one Chrome printed was read on A4 and Letter.

## For the blueprint

- Where something is dragged or zoomed by hand, try two fingers at once, and a touch the phone cuts short: a narrow window shows neither.

## From experience

- On a phone nobody could zoom my map, and two fingers threw it aside, up to 0.3.2. Every check I had at phone width put one finger down, and the menu that zooms is left out there for want of room. `pinching` in ui/check.mjs puts down two now, one of them on a title, and takes one away.
