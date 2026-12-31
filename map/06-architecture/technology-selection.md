---
status: done
by: claude
stack: [Rust, React, Tailwind CSS, Vite, TypeScript]
guidance: 2
---

## Decision

Rust for the program and a React page built into it, shipped as one file with nothing to install beside it but git. Rust is edition 2024 with three crates; the page is React with TypeScript and Tailwind, built by Vite into one HTML file that the binary embeds. No async runtime or web framework: the live page is a small HTTP server on 127.0.0.1. What nomiss needs from the internet it asks of git, curl or gh, programs of the person's own, so no HTTP client is built in. No hosted service holds what a user has; those the project leans on are under Rationale, with what leaving each would take.

## For now

- The project follows the newest stable Rust and lets Dependabot propose the rest every week, with no version held back. Could be: pin one Rust version and move it by hand; name the oldest Rust it builds with

## Rationale

One line for each part:

- Rust: one static file per system that needs no runtime, small enough for the size limit. A script would need its language installed on each computer.
- `regex-lite`, not `regex`: 780 KB less. It knows only ASCII letters and blanks, so what people write is read with plain string code (src/helpers/text.rs).
- `lzma-rust2`, not deflate: 80 KB less for the blueprint, catalog, skill and page that build.rs packs. PPMd would save 50 KB more, but opens the page a tenth of a second later, by a crate of unsafe code.
- `serde_json`: the page's data, the agents' settings and their events are JSON, and the order of a user's file is kept.
- Built for size with Rust's own library (packaging/build.sh). `panic = "abort"` would save 200 KB more, but one panic would end the live page.
- React, TypeScript, Tailwind and Vite: the page has many states to redraw, and Vite makes one file of it, which works offline.
- Base UI gives dialogs, menus and tooltips their behaviour, keyboard and screen readers included; shadcn their look.
- The browser's own animation moves things, and ui/src/components/pinui/animate.ts the dictation button, in place of `motion`, an 80 KB library. `tw-animate-css` only names the classes with which components open and close.

What outside services lock us into, all free at this size:

- GitHub holds the code, the CI, the releases and the Action, and its address is built into the program for updates (src/install/release.rs, src/install/channel.rs). Leaving means a last release there that points to the new address; copies older than that would not find it.
- npm and the Homebrew tap only hand out the release: leaving is a last version that says where to go.
- Cloudflare or Pinggy carries an invitation, with no account, only while someone shares. They are two entries in `ways` (src/server/share.rs), either can be replaced there, and nothing is stored with them. Everything else works without them.

Support, looked up on 2026-12-23:

- Rust supports only its newest stable, so CI builds with that. packaging/build.sh uses two flags Cargo calls unstable; CI builds with them on each push, so a Rust that drops them shows there before a release. The way back is a plain `cargo build --release`, a fifth larger, which would then break the size limit on Windows.
- Node only builds and tests the page and publishes to npm; of the people who use nomiss, those who install it through npm have it already. Node 24, named in release.yml, ends on 2028-04-30: move to the next long-supported one before then.
- React 19 has no end date. The other parts move by Dependabot (.github/dependabot.yml: cargo, actions and npm, weekly).

What would reopen this: the Windows program passing its size limit (2,324,992 of 2,350,000 bytes on 2026-12-24), or a feature that needs a server of ours.

## Evidence

- Cargo.toml
- ui/package.json
- ui/dist/view.html
- packaging/build.sh
- .github/dependabot.yml
- src/server/share.rs
- Holds: Every non-functional requirement has a named part of the stack that meets it. Checked: each line of map/03-product-definition/non-functional-requirements.md. One static binary per platform: Rust, five targets in .github/workflows/release.yml (musl on Linux, the C runtime built in on Windows). Under 2.3 MB: packaging/build.sh with regex-lite and lzma-rust2; CI run 51420863843 measured 1,586,112 bytes on macOS, 2,085,640 on Linux, 2,328,576 on Windows. Needs only git: `cargo tree -e normal` shows three crates and what serde_json brings, no system library. 127.0.0.1 only: the standard library's listener, in src/server/mod.rs and for guests in src/server/share.rs, each bound to that address. No telemetry: every web address in src/ was read, and each is a release, name, picture or sharing lookup, none a report of use. Files kept as they were: Rust code tested by `cargo test --locked --test init`. What an agent reads stays small: `cargo test --locked --test skill`. English only: no translation library.
- Holds: The dependency manifests match the written stack, with no second framework doing the same job. Checked: Cargo.toml has lzma-rust2, regex-lite and serde_json, nothing else. Every package in ui/package.json was looked for in ui/src, ui/vite.config.ts and ui/check.mjs: React, Tailwind, Vite, TypeScript, Base UI and shadcn (with its `cn` and class-variance-authority for class names), then small parts for one job each: simple-icons and lucide-react for pictures, svgpath to round their outlines, vite-plugin-singlefile for the one file, playwright-core and axe-core for ui/check.mjs. One UI framework, one bundler, one component library, and no animation library: `motion` is in neither ui/package.json nor ui/package-lock.json.

## Notes

- What made a 4.5 MB program 1.3 MB on a Mac: packing the files (1.5 MB), `regex-lite` in place of `regex` (780 KB), optimizing for size, Rust's own library built along with it (280 KB; most of it names functions in a crash report, which a stripped program cannot do), LZMA in place of deflate (80 KB), and a page without motion's React half, with rounded icons and only the font weights in use (70 KB). Not taken: `panic = "abort"` (200 KB, but one panic would end the live page) and PPMd packing (50 KB, but the page would open a tenth of a second later, by a crate of unsafe code). The small engine reads letter by letter, so a scan looks for a pattern's plain text first (src/scan/mod.rs), which keeps it as fast as before on 30,000 files.
- Still holds after 0.3.0: git, which nomiss runs already, also looks for a newer release once a day; nothing new is built in.
- `nomiss working` finds the steps for a task with a word search of its own, in one small file (src/cli/find.rs): no search library.
- Starting agents added no library: child processes and pipes of Rust's own, and a shell (or cmd) that ends the agent once nomiss is gone.
- The fixes to starting an agent add no library, and changing a line of MAP.md no longer builds a pattern for it.
- The page was rebuilt with the same tools for a click it now ignores.
- The same tools build the page that says what each step is for.
- The page was rebuilt with the same tools, so that the view stays in place.
- The same tools build the button that shows when you are at the current phase.
- The motion uses the browser's own animations and the parts already here: no library added.
- The redrawn sheet for a new phase uses the parts already here.
- The path on every dialog uses the menu already here.
- The menus were redrawn with the parts already here.
- The PDF is the browser's own print with its page margins, the picture plain SVG, and the end of a theme change a view transition: no library added.
- The list of steps that wait is the hover card of the component library already here.
- The highlight that slides is ours (ui/src/pill.tsx), measured by the browser: no library added.
- Moving from page to page in the dialog, and the first page in the export window, use the browser's own animation and scaling: no library added.
- Words that rise into place use the browser's own animation, started from ui/src/motion.ts instead of the stylesheet: no library added.
- Undo and the filter menu use the parts already here: no library added.
- The history is a file of JSON lines, like the agents' reports: no library added.
- The page's checks were made steadier on slow machines with the tools already here.
- Still holds: a lost map is found with git, which nomiss runs already; nothing new is built in.
- The notice over the page is the browser's own `<dialog>`, which keeps keys, clicks and screen readers out of what is under it; more brand icons come from the set already here. No library added.
- The page's icons are drawn in ui/src/icons.tsx and moved by the browser's own animation; Lucide stays for the small signs and the marks of a step. No library added.
- The page's build leaves out what the brand icons carry and the page never reads (ui/vite.config.ts), which brings the Windows program back under its size limit. No library added.
- The icons are redrawn sharp and square in the same file, and Lucide's small signs get square ends from the stylesheet. No library added.
- Round or sharp is one set of drawings and one stylesheet rule. No library added.
- Still holds: the card for an agent changed. No library added.
- The round icons are the same drawings with their corners bent in the page (`soft` in ui/src/icons.tsx). No library added.
- Still holds: no library added. A skill is fetched with git, so nothing has to be installed first and nothing of it is run.
- Still holds: the page only shows what each skill did, from the log it already reads.
- Still holds: no library was added for sharing; the tunnel is a program the person has.
- Still holds: pictures of people need no library.
- Still holds: the program gained `forgot` and `prove`, the docs a section on each and on what nomiss catches.
- Still holds: in Share the phases open inside the panel, below their row, and one switch lets in anyone with the link; what each may do is the same.
- Still holds: no crate or library was added; the changelog joined what build.rs packs.
- Still holds: dictation draws in greys now and Glass is plain CSS; no library was added.
- Still holds: the bend at the glass rim is an SVG filter the browser draws (ui/src/glass.ts), Chromium only; no library was added.
- Still holds: Move and Hand became the Settings choice with icons; nothing else changed.
- Still holds: no crate or library was added; build.rs packs the two lists of src/scan too.
- Still holds for 0.3.1: the new version number, the README opening with `npx nomiss forgot` and the measured answer, and a page test that waits better.
- Still holds: a page test in ui/check.mjs waits better; nothing else changed.
- Still holds: alerts are made with the browser's own sound and notifications, so no new package.
- Still holds: the page check no longer needs a sound card, which CI does not have, and says at which of its lines it failed.
- Still holds: what the hand does is heard now too, made in ui/src/sound.ts with the browser's own Web Audio, after the instruments of an open source collection named in THIRD-PARTY.md. No library added, and no sound file.
- Until 2026-12-23 the proof here still said the page imports `motion`, which had left with the 80 KB; the hook's test now also passes for an agent the map started.
- Still holds: only where the map stops when an agent starts, and its page check, changed.
- Still holds: read again when Auto became the default in new maps; it adds no key, no setting from outside, no service and nothing about a person.
- The highlighter over a phrase is an SVG of our own (`highlight` in ui/src/dialogs.tsx) in place of rough-notation, and two versions are compared by a function of our own (`compare` in ui/src/lib/utils.ts) in place of diff, which knew only Latin letters as words: 6 KB less in the program, which made room for exports in other languages. On 355 pairs of versions of this map it marks what diff marked, give or take 0.3%.
- The languages of an export added no library: the agent program the person has says them, and the browser names languages and days.
- Still holds: a file of our own takes the text of an export apart (ui/src/lib/text.ts), without a library, and a number in a map is a whole one, so the program leaves out Rust's reader and printer of decimals and is 28 KB smaller.
- Still holds: the guests' door tells the browser to come back by https only (`SAFE` in src/server/share.rs); nothing was added for it.
- Still holds: the two tunnels are the same. The name server is asked with a plain question over UDP, as before, without a library.
- Still holds for 0.3.3: the new version number, in Cargo.toml and in the workflow example of docs/usage.md.
- Still holds: the flower and its dot are drawn and moved with what the browser has; no crate or library was added, and the page grew by 8 KB as it is sent.
- Still holds: nothing was added to what the program or the page is built from; two fingers are followed with the browser's own pointer events, no gesture library.
- Still holds: when a page check closes its pages and how it tells sounds apart changed, nothing it is made with.
- Still holds: two page checks listen before the click; nothing they are made with changed.
- Still holds: nothing was added to what the program or the page is built from.
- Still holds: the page is built from the same libraries, with one part less of theirs in it (03-product-definition/non-functional-requirements); the lists of a window open inside it with the menu there was, and come in sight by what the browser has. The checks of the page run on what they ran on.
- Still holds: what a manifest lists is read with the patterns and the JSON reader there were; no library was added.
- Still holds: some page checks wait until what they look for is there, one makes a panel grow as slowly as a slow computer does, one is new, and one style rule says the same another way; nothing it is made with changed.
- Still holds: the page checks wait as long as the browser tool does by itself; nothing it is made with changed.
- Still holds: `json!` is written here and Linux is linked by the linker Rust itself brings (03-product-definition/non-functional-requirements); no library was added.
- Still holds: a wire is drawn for as long as the browser says that cards move, with no clock of its own; no library was added.
- Still holds: the seventh paper of the Idea page is laid out with the grid there was; no library was added. `cn` is taken from one place (ui/src/cn.ts), where noguess has its own.
- Still holds: the focus after the list of languages is put back with what the browser has; no library was added.
- Still holds: the mark of an added phase is one of the icons the page had, and a long name is cut by a class it had, one in Arabic too; no library was added, for the order in which Share sends and hears neither.
- Still holds: the catalog of this step lists far more to build with, and a project with nothing built can have a stack suggested from it; what nomiss itself is built with did not change, and no library was added.
- Still holds: the question's window, its answers and its sizes are made with what the page had; no library was added.
- Still holds: the drawing of a system is the page's own SVG and CSS (ui/src/system.tsx, ui/src/index.css); no library came in.
- Still holds: the switch for the cable ties and a tool's link in a new tab are made with what the page had; no library was added.
