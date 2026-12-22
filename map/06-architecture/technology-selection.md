---
status: done
stack: [Rust, React, Tailwind CSS, Vite, TypeScript]
guidance: 2
---

## Decision

Rust (edition 2024) with three crates for the CLI, and a React page with Tailwind built by Vite into one HTML file that the binary embeds. No async runtime or web framework: the live page is a small HTTP server on 127.0.0.1. It is kept small on purpose: the pattern engine is `regex-lite`, which knows only ASCII letters and blanks, so what people write is read with plain string code (src/helpers/text.rs); the blueprint, catalog, skill and page are packed by build.rs with `miniz_oxide`; and the release build optimizes for size. In the page, Base UI gives the behaviour of dialogs, menus and tooltips and shadcn their look; `motion` animates what React moves (the dictation button, a reorder), `tw-animate-css` only names the classes with which the components open and close.

## Evidence

- Cargo.toml
- ui/package.json
- ui/dist/view.html
- Holds: Every non-functional requirement has a named part of the stack that meets it. Checked: against map/03-product-definition/non-functional-requirements: one static binary per platform is Rust, built for the five targets in release.yml (musl on Linux); 127.0.0.1 only is the std-only HTTP server the Decision names (src/server/mod.rs:30-33); no telemetry holds with no HTTP client crate in Cargo.toml; preserving encoding, line endings and unread files is the Rust code in src/model, tested in tests/init.rs (pointer_line_keeps_the_file_line_endings, a_file_it_cannot_read_is_left_alone).
- Holds: The dependency manifests match the written stack, with no second framework doing the same job. Checked: Cargo.toml has the three crates miniz_oxide, regex-lite and serde_json; ui/package.json has React, Tailwind, Vite and TypeScript, Base UI with shadcn on top, and small parts for one job each (rough-notation for the highlighter, diff for changes, simple-icons and lucide-react for pictures, playwright-core and axe-core for ui/check.mjs). One UI framework, one bundler, one component library. The two that animate do different things: `motion` is imported in three files, `tw-animate-css` holds only the open and close classes the components name.

## Notes

- `regex-lite` in place of `regex` saved 780 KB of a 4.5 MB program, and packing the files 1.5 MB. Not taken: `panic = "abort"` (170 KB, but one panic would end the live page) and a stronger compressor (50 KB). The small engine reads letter by letter, so a scan looks for a pattern's plain text first (src/scan/mod.rs), which keeps it as fast as before on 30,000 files.
- Still holds after 0.2.26: git, which nomiss runs already, also looks for a newer release once a day; nothing new is built in.
