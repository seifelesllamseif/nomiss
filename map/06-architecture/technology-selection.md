---
status: done
stack: [Rust, React, Tailwind CSS, Vite, TypeScript]
guidance: 2
---

## Decision

Rust (edition 2024) with three crates for the CLI, and a React page with Tailwind built by Vite into one HTML file that the binary embeds. No async runtime or web framework: the live page is a small HTTP server on 127.0.0.1. It is kept small on purpose: the pattern engine is `regex-lite`, which knows only ASCII letters and blanks, so what people write is read with plain string code (src/helpers/text.rs); the blueprint, catalog, skill and page are packed by build.rs with `lzma-rust2`; and the program people download is built for size together with Rust's own library (packaging/build.sh). In the page, Base UI gives the behaviour of dialogs, menus and tooltips and shadcn their look; the browser's own animation moves things, ui/src/components/pinui/animate.ts the dictation button (its springs were the only use of an 80 KB library), and `tw-animate-css` only names the classes with which the components open and close.

## Evidence

- Cargo.toml
- ui/package.json
- ui/dist/view.html
- packaging/build.sh
- Holds: Every non-functional requirement has a named part of the stack that meets it. Checked: against map/03-product-definition/non-functional-requirements: one static binary per platform is Rust, built for the five targets in release.yml (musl on Linux); 127.0.0.1 only is the std-only HTTP server the Decision names (src/server/mod.rs:30-33); no telemetry holds with no HTTP client crate in Cargo.toml; preserving encoding, line endings and unread files is the Rust code in src/model, tested in tests/init.rs (pointer_line_keeps_the_file_line_endings, a_file_it_cannot_read_is_left_alone).
- Holds: The dependency manifests match the written stack, with no second framework doing the same job. Checked: Cargo.toml has the three crates lzma-rust2, regex-lite and serde_json; ui/package.json has React, Tailwind, Vite and TypeScript, Base UI with shadcn on top, and small parts for one job each (rough-notation for the highlighter, diff for changes, simple-icons and lucide-react for pictures, svgpath to round their outlines while building, playwright-core and axe-core for ui/check.mjs). One UI framework, one bundler, one component library. The two that animate do different things: `motion` is imported in one file (ui/src/components/pinui/LiquidVoice.tsx), `tw-animate-css` holds only the open and close classes the components name.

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
- Still holds: only where the map stops when an agent starts, and its page check, changed.
