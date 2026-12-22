---
status: in-progress
guidance: 1
---

## Decision

Eight researchers took one angle each (books, agent workflows, public checklists, engineering software, blogs, other project types, standards, GitHub); star counts and incidents were checked against primary sources.

## Tasks

- At least the main competitors have been used hands-on, not only read about: docs/prior-art.md:81-97 gives install steps "from its README"; only Task Master (:91, commit c8a6d1d, ~/.zshrc edits) and Claude Code Game Studios (trust prompt note) show hands-on use; nothing shows Spec Kit, OpenSpec, BMAD or Superpowers were run.
- The standard features are listed and each is in scope or explicitly out: docs/prior-art.md:99-113 lists what others do better (gates, a stop decision, scoping by type, launch depth, waivers) but marks none in or out of scope; some later shipped (02-discovery/go-or-stop, `types:`, review in 8d6f45d/eb73189) without the list saying so.
- Confirm with the user: which competitors were used hands-on.

## Evidence

- docs/prior-art.md
- Holds: Recurring complaints are written down with what the product will do about them. Checked: docs/prior-art.md:151-162: incidents, stale specs and release-list complaints, with :161-162 saying each is a step nomiss names (backups, production access, authorization); stale records map to `check`'s changed report (docs/usage.md, What check reports).
