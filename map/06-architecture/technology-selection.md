---
status: in-progress
key: true
stack: [Rust, React, Tailwind CSS, Vite, TypeScript]
guidance: 2
---

## Decision

Rust (edition 2024) with three crates for the CLI, and a React page with Tailwind built by Vite into one HTML file that the binary embeds. No async runtime or web framework: the live page is a small HTTP server on 127.0.0.1.

## Tasks

- The dependency manifests match the written stack, with no second framework doing the same job: the Rust side matches (Cargo.toml: edition 2024, three crates include_dir, regex, serde_json), but ui/package.json holds parts the stack does not name (@base-ui/react and shadcn for components, motion, rough-notation, diff, simple-icons), and two libraries do the same job of animating: motion (ui/src/app.tsx, settings.tsx, components/pinui/LiquidVoice.tsx) and tw-animate-css (ui/src/index.css:2, its animate-in and animate-out classes).

## Evidence

- Cargo.toml
- ui/package.json
- ui/dist/view.html
- Holds: Every non-functional requirement has a named part of the stack that meets it. Checked: against map/03-product-definition/non-functional-requirements: one static binary per platform is Rust, built for the five targets in release.yml (musl on Linux); 127.0.0.1 only is the std-only HTTP server the Decision names (src/server/mod.rs:30-33); no telemetry holds with no HTTP client crate in Cargo.toml; preserving encoding, line endings and unread files is the Rust code in src/model, tested in tests/init.rs (pointer_line_keeps_the_file_line_endings, a_file_it_cannot_read_is_left_alone).
