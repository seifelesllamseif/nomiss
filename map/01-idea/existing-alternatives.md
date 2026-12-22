---
status: in-progress
guidance: 2
---

## Decision

Researched on 2026-12-20: spec tools for agents, production-readiness checklists, formal standards and developer portals each cover a piece; none combines whole life, per-project evidence, a check and agents keeping it current.

## Tasks

- Each alternative has a strength the product must match or deliberately give up: docs/prior-art.md:99-113 lists strengths only for Keel, Kairo, SDLC Playbook, Spec Kit, Claude Code Game Studios, Google SRE and Mercari, and says nothing of whether nomiss matches or gives each up; OpenSpec, BMAD, Superpowers, Task Master, Shipyard and the OpenSSF badge have no strength named.
- It is decided whether the first version needs an import, and from what: no import decision anywhere (grep for "import" in README.md, docs/, FORMAT.md, map/ and skills/nomiss/SKILL.md finds nothing); e.g. whether an existing checklist, ADRs or spec-tool files are read when filling a map.

## Evidence

- docs/prior-art.md
- Holds: The list includes at least one non-product alternative. Checked: docs/prior-art.md:77 ("vs. nothing"), :164-170 (books) and :19-20 (formal standards ISO 12207, SWEBOK, NIST SSDF) are non-product alternatives.
- Holds: The closest products are named with links, and the idea is marked taken, crowded or open. Checked: docs/prior-art.md:23-36 names each competitor with its GitHub link; :12-22 gives the verdict that the idea exists only in pieces and nothing combines all five parts, i.e. open.
