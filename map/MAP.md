---
stage: 10   # the furthest phase reached; raise it as the project moves
types: [cli]   # what it ships, any of: web, mobile, desktop, service, library, cli, game, ml, embedded, extension
features: []
situation: [users, public]   # anyone can install it; one person builds it, and it earns nothing
steps: fit
auto: true
---

# nomiss

nomiss is a command-line tool, a blueprint of lifecycle steps and an agent skill that keep a record, in a project's repo, of everything the project decided, from idea to retirement. Developers working with coding agents run it; ==it is released== (GitHub releases, npm, a Homebrew tap and the GitHub Action on the Marketplace), a solo project under the MIT licence. The landing page is a separate repository, nomiss-site, whose map points here for phases 01 to 04.

## Rules

- ==The blueprint is reminders, not tutorials==; named tools and services go in `catalog/`, never in a step. (03-product-definition/scope-boundaries)
- ==No hooks or harness settings== in the skill. (03-product-definition/scope-boundaries)
- What an agent reads stays small, but ==never save tokens by saying less than the job needs==; `tests/skill.rs` holds the sizes. (03-product-definition/non-functional-requirements)
- ==Never lose what a user wrote==: a file nomiss edits keeps its encoding, line endings and every line it does not own. (08-implementation/error-handling)
- After changing `ui/`, ==run `npm run build` there and commit `ui/dist/view.html`==, then `cargo build` and `npm run check`. (07-foundations/tooling)
- A change a user would notice gets a line in CHANGELOG.md under the next version. (10-deployment/release-notes)
- After changing the skill's wording, ==run `tests/agent/run.sh`==. (09-quality/e2e-testing)
- On the map page, ==nothing opens over a panel or a dialog==: a choice opens inside it, below its row, and pushes the rest down; two choices are a switch. Menus are for the bars on the map. (05-design/information-architecture)
- Every new feature and code change is ==tried to be broken== by someone who did not write it before it merges, an agent on another model if agents review. (09-quality/security-testing)

## Pitfalls

- `cargo test` fails when ==the version in Cargo.toml has no CHANGELOG section==. (10-deployment/release-notes)
- The release build stops when ==the tag differs from the Cargo.toml version==. (10-deployment/release-pipeline)
- The npm publish stops when ==a relative link is left in the README==. (10-deployment/package-publishing)
- CI stops when ==the Windows program passes 2.37 MB==, and 0.3.4 has 9.7 KB left, a build with it takes 2,360,320 bytes there: only CI measures that, and what one reckons from the Mac build is often wrong. Collecting text into a sorted set cost it 10.7 KB, a plain list for the same job 2 KB. (03-product-definition/non-functional-requirements)
