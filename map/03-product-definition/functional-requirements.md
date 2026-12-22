---
status: in-progress
guidance: 1
---

## Decision

Commands: init, check, serve, view, data, working, name, path, self check, update. A static blueprint of steps with guidance, a catalog of options per step, a skill agents load, and a GitHub Action that runs the check.

## Tasks

- Every route and API endpoint traces to a requirement, and every built requirement traces to code: the Decision omits the `hook` command (src/cli/mod.rs:77, added in d54f9f1) and the live page's routes /events, /activity, /update and its writes (src/server/routes.rs:14-32).
- Every entity with a status field has its allowed transitions written down: FORMAT.md:117 lists the six step statuses and :216 `skipped` for a phase, but no allowed transitions between them.

## Evidence

- src/main.rs
- action.yml
- CONTRIBUTING.md
- Holds: Account deletion, password reset and admin capabilities are on the list or explicitly out of scope. Checked: map/03-product-definition/scope-boundaries.md puts "a hosted service or accounts" out of scope; README.md:31 says nomiss is not a service or an account; no account code in src/.
