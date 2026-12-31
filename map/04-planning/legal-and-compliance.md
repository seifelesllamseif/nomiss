---
status: done
guidance: 2
---

## Decision

nomiss belongs to one person, its maintainer, under the MIT licence. It holds only work whose licence allows giving it away inside a program (MIT, ISC, BSD, Apache 2.0, zlib, CC0 and the SIL Open Font License), each with its notice in THIRD-PARTY.md and `ui/dist/licenses.md`, which every install carries. The logos on the map name the tools a project uses and claim nothing.

## Rationale

The least that lets anyone use it, at work too, and lets one person give it away.

Turned down, all weighed later:

- A copyleft licence: companies often refuse one for a tool, and nomiss gains nothing from the code of others being opened.
- A licence that forbids selling or competing: it would no longer be open source, and Homebrew's own list and many companies would leave it out.
- A company to own it: costs and filings with no income to protect.
- Parts under licences that ask more than a notice: each user would inherit what they ask.

What would reopen this: income, a second owner, or a contributor whose employer holds the rights.

## Evidence

- LICENSE
- Cargo.toml
- THIRD-PARTY.md
- ui/dist/licenses.md
- Holds: The legal party is chosen and matches the account and payment names. Checked: a person, not a company: LICENSE names seifelesllamseif, the GitHub account that owns the repository and the tap; npm's owner is the same person's account. Nothing is sold, so there is no payment name.
- Holds: Each contributor has signed terms that say who owns their work. Checked: vacuous: `gh api repos/seifelesllamseif/nomiss/contributors` lists the owner alone. A pull request from someone else would come in under the repository's own licence, by GitHub's terms.
- Holds: Every key dependency and asset has its licence checked. Checked: each crate in `cargo tree` and the Rust standard library by its Cargo.toml, each npm package in the page by the list Vite writes while building (`ui/dist/licenses.md`), and Inter, Tailwind, shadcn/ui, Pin UI and musl by hand, all in THIRD-PARTY.md.
- Holds: Signed documents are stored where a second person can reach them. Checked: vacuous: nothing has been signed.
- Holds: The name has been checked as a domain, as handles and in the app stores the product may use, and the founder has seen what is taken. Checked: with nomiss name on 2026-12-24, and the owner was told on 2026-12-25: nomiss.com, the name in the App Store and Google Play, and the handle on YouTube, TikTok, Instagram, Facebook and X are other people's. nomiss.dev, nomiss.sh and nomiss.build look free as domains; getnomiss, usenomiss and nomissmap look free everywhere.

## Notes

- Still holds for 0.3.4: only the version number changed in Cargo.toml, no crate came or went.
- Still holds: 0.3.5 adds no dependency; the System page is drawn by the page's own code.
