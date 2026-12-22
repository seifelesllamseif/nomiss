---
status: in-progress
guidance: 2
---

## Decision

nomiss belongs to one person, its maintainer, under the MIT licence. It holds only work whose licence allows giving it away inside a program (MIT, ISC, BSD, Apache 2.0, zlib, CC0 and the SIL Open Font License), each with its notice in THIRD-PARTY.md and `ui/dist/licenses.md`, which every install carries. The logos on the map name the tools a project uses and claim nothing.

## Tasks

- [ ] Show the owner what is taken: `nomiss` is another product's name in the App Store and Google Play, a handle on YouTube, TikTok, Instagram, Facebook and X, and nomiss.com. nomiss.dev, nomiss.sh and nomiss.build look free as domains; getnomiss, usenomiss and nomissmap look free everywhere.

## Evidence

- LICENSE
- Cargo.toml
- THIRD-PARTY.md
- ui/dist/licenses.md
- Holds: The legal party is chosen and matches the account and payment names. Checked: a person, not a company: LICENSE names seifelesllamseif, the GitHub account that owns the repository and the tap; npm's owner is the same person's account. Nothing is sold, so there is no payment name.
- Holds: Each contributor has signed terms that say who owns their work. Checked: vacuous: `gh api repos/seifelesllamseif/nomiss/contributors` lists the owner alone. A pull request from someone else would come in under the repository's own licence, by GitHub's terms.
- Holds: Every key dependency and asset has its licence checked. Checked: each crate in `cargo tree` and the Rust standard library by its Cargo.toml, each npm package in the page by the list Vite writes while building (`ui/dist/licenses.md`), and Inter, Tailwind, shadcn/ui, Pin UI and musl by hand, all in THIRD-PARTY.md.
- Holds: Signed documents are stored where a second person can reach them. Checked: vacuous: nothing has been signed.
