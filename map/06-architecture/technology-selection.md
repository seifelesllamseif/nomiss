---
status: done
key: true
stack: [Rust, React, Tailwind CSS, Vite, TypeScript]
guidance: 2
---

## Decision

Rust (edition 2024) with three crates for the CLI, and a React page with Tailwind built by Vite into one HTML file that the binary embeds. No async runtime or web framework: the live page is a small HTTP server on 127.0.0.1.

## Evidence

- Cargo.toml
- ui/package.json
- ui/dist/view.html
