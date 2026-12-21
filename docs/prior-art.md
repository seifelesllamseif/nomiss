# Prior art: who else maps a project from idea to after launch

Research from 2026-12-20. Eight researchers, one angle each: books, AI agent
workflows, public checklists, engineering software, blogs and handbooks, other
project types, formal standards, GitHub. Star counts come from the GitHub API.
The incidents and studies were checked against press coverage and primary
sources (links at the end). The raw reports have more detail; this is the
verified summary.

## The answer in one paragraph

The idea exists, but only in pieces. Spec tools for agents (Spec Kit, OpenSpec,
BMAD, Kiro) go from a spec to merged code and stop there. Production readiness
checklists (Google SRE, Mercari, Gruntwork) cover only the days around launch.
Standards (ISO 12207, SWEBOK, NIST SSDF) cover everything, but they are heavy
and nobody uses them to track a small project. Developer portals (Backstage,
Cortex) score running services, not ideas. Nothing found combines all five:
**the whole life, idea to retirement; a short step with what breaks if you skip
it; a per-project record with evidence; a check that says what you missed; and
agents that keep it current, for any stack.** That combination is what nomiss
has to offer.

## The closest competitors

| Project | Stars | Covers | Stops at | Per-project record | Agents | Any stack |
|---|---|---|---|---|---|---|
| [GitHub Spec Kit](https://github.com/github/spec-kit) | 156k | spec, plan, tasks, code; extensions add an idea "kill" check and bug fixes | merge | specs per feature | yes | yes |
| [OpenSpec](https://github.com/Fission-AI/OpenSpec) | 77k | spec changes, code | merge | specs | yes | yes |
| [BMAD Method](https://github.com/bmad-code-org/BMAD-METHOD) | 57k | clarify, plan (PRD, UX, architecture), build, retro | epic closed | stories | yes | yes |
| [Superpowers](https://github.com/obra/superpowers) | 341k | brainstorm, plan, test-first coding, review | merge | no | yes | yes |
| [Task Master](https://github.com/eyaltoledano/claude-task-master) | 29k | tasks from a PRD | done tasks | tasks | yes | yes |
| [Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) | 44k | one sentence to a playable, self-checked browser game, then grow, cut and launch | launch | partly | yes | games only |
| [Shipyard](https://github.com/lgbarn/shipyard) | 67 | idea, plan, build, ship | "SHIPPED" | yes | Claude Code only | yes |
| [Keel](https://github.com/joseconti/keel-skill) | 15 | 8 phases to first release, then maintenance (triage, hotfix, rollback, CVEs) | maintenance | yes | yes | yes |
| [OpenSSF Best Practices Badge](https://github.com/ossf/best-practices-badge) | 1.4k | security and quality criteria | n/a | yes, with evidence links | no | yes |
| [Mercari production readiness](https://github.com/mercari/production-readiness-checklist) | 950 | pre-production | launch | per service | no | microservices |
| Google SRE launch checklist and PRR | book | launch, operations | operations | per launch | no | yes |
| SDLC Playbook (sdlcplaybook.com) | paid | requirements to release, with gates and evidence | release | yes | audit only | yes |

The pattern: the famous agent tools all end at merge. The few that claim "idea
to production" (Shipyard, Keel) are tiny; Shipyard ends at the first release,
and Keel adds maintenance after it (triage, hotfixes, CVEs, and uptime and
backups for its website). Nobody covers running the product after launch: backups tested, alerts, incidents, feedback,
growth, retirement. That half is where real projects
lose data and users (see the incidents below).

## How we compare

**vs. [Spec Kit](https://github.com/github/spec-kit), [OpenSpec](https://github.com/Fission-AI/OpenSpec) and [BMAD](https://github.com/bmad-code-org/BMAD-METHOD)**:
they plan and build one change at a time, from a spec to code checked against
it, and BMAD scales that method to long-lived systems. None keeps a standing
record of what the project as a whole has decided across its life, or asks
about what no change brought up: restores that were never tested, alerts nobody
gets, incidents, feedback, maintenance, retirement. Use one of them for each
change, and nomiss for what the project as a whole has not decided yet.

**vs. [Superpowers](https://github.com/obra/superpowers)**: a way for the agent
to work (brainstorm, plan, test first, review). It tracks progress on each
plan, but keeps no record of what the project as a whole decided. nomiss keeps
that record, with evidence, and checks it.

**vs. [Task Master](https://github.com/eyaltoledano/claude-task-master)**: tasks
from a PRD, finished when the tasks are. nomiss asks about what was never on the
list.

**vs. production readiness checklists** (Google SRE, Mercari): deeper on launch
day, silent before and after it. nomiss goes less deep on the launch and covers
the rest.

**vs. [Keel](https://github.com/joseconti/keel-skill) and [Shipyard](https://github.com/lgbarn/shipyard)**:
the closest idea, from idea to the first release. Keel's gates refuse to move on
without proof, which nomiss does not do yet. Shipyard ends at the first
release; Keel adds maintenance after it, and uptime and backups for its project
website, but no error tracking, incident response or growth for the product. Keel is also one 130 KB skill; nomiss keeps
its skill under 20 KB, small enough to stay whole in an agent's context.

**vs. nothing**: the steps that hurt later (no tested restore, no rollback, an
admin route anyone can call) are the ones nobody thinks to ask about. nomiss
asks every time, for any stack.

## Try them yourself

Each one's own install steps, from its README on 2026-12-20.

| Tool | Install | Then |
|---|---|---|
| Spec Kit | `uv tool install specify-cli` (or try it once with `uvx --from specify-cli specify`) | `specify init my-project --integration claude` |
| OpenSpec | `brew install openspec` or `npm install -g @fission-ai/openspec@latest` | `openspec init`, then `/openspec-explore` in your agent |
| BMAD Method | `npx bmad-method install -m method -t claude-code -y` | follow its prompts in your agent |
| Superpowers | in Claude Code: `/plugin install superpowers@claude-plugins-official` | ask the agent to plan something |
| Task Master | `npm install -g task-master-ai` | `task-master init`. Even with `--no-aliases`, 0.43.1 appended `tm` and `taskmaster` aliases and an `ENABLE_EXPERIMENTAL_MCP_CLI` export to `~/.zshrc`: check it afterwards |
| Claude Code Game Studios | `git clone https://github.com/Donchitos/Claude-Code-Game-Studios.git my-game` | open Claude Code in `my-game`, accept the trust prompt (its allow rules are ignored until you do), then `/prototype` and an idea |
| Shipyard | `claude plugin marketplace add lgbarn/shipyard`, then `claude plugin install shipyard@shipyard` | `claude /shipyard:status` |
| Keel | clone https://github.com/joseconti/keel-skill and copy its `keel/` folder to `~/.claude/skills/keel` | start a new project in Claude Code |

Try each on the same small project, then ask the same questions of each: what
does it do after launch, what does it record, what does it say you missed.

## Where others are better (be honest about these)

- **Gates and proof.** Keel, Kairo and SDLC Playbook refuse to advance until
  evidence exists (commit, CI run, screenshot), with a named owner and an
  override path. nomiss records evidence but trusts the writer.
- **Stopping early.** Spec Kit's idea assessment can end with "kill", and
  stopping with a written reason counts as a result. nomiss has no explicit
  go/stop decision.
- **Scoping by project type.** Claude Code Game Studios shows only the items for
  your kind of game. nomiss makes you open everything or mark steps n/a one by
  one.
- **Depth at the launch moment.** Google SRE and Mercari go deeper on launch
  day: SLOs, capacity versus forecast, a launch command centre.
- **Exceptions on record.** SDLC Playbook and Kairo log who waived what and
  why; nomiss has `deferred` and `n/a`, with no "who approved this".

## Gaps this research found, and where they are now

Each gap below had no step when this was written. Each now has one.

### Every project

| Gap | Source | Now in |
|---|---|---|
| Threat modelling | Microsoft SDL, NIST SSDF PW.1 | `06-architecture/threat-model` |
| Supply chain: SBOM, provenance, signed releases | NIST SSDF PS.2, PS.3, OpenSSF | `10-deployment/release-integrity`, `10-deployment/package-publishing` |
| Progressive delivery | Google SRE, Mercari, Fowler | `10-deployment/staged-rollout` |
| SLOs and error budgets | Google SRE | `11-production-operations/service-levels` |
| On-call and escalation | SRE launch checklist | `11-production-operations/on-call` |
| Release notes and changelog | Keep a Changelog, GitLab | `10-deployment/release-notes` |
| Public legal pages | r/androiddev, launch checklists | `10-deployment/legal-pages` |
| Retrospectives | BMAD, Google SRE postmortems | `10-deployment/release-retrospective`, `11-production-operations/incident-response` |
| Feature flag lifecycle | Fowler, LaunchDarkly | `08-implementation/feature-flags` |
| Go or stop at the end of discovery | Spec Kit, Stage-Gate | `02-discovery/go-or-stop` |

### By project type

The fix was one mechanism, not a step for everything: a project lists its
`types:` in `MAP.md`, and a step with `for:` applies only to those types
(`blueprint/_types.md`).

- **Mobile**: `10-deployment/app-store` (Apple and Google Play), `signing-keys`, `app-versioning`, `ota-updates`, symbols in `11-production-operations/error-tracking`, devices in `09-quality/compatibility`.
- **Desktop**: `10-deployment/signing-keys`, `10-deployment/auto-update`.
- **Libraries and CLIs**: `06-architecture/public-interface`, `10-deployment/package-publishing`, `10-deployment/release-notes`.
- **Public APIs and SDKs**: `14-maintenance/deprecation`, `06-architecture/api-contracts`.
- **Games**: `05-design/vertical-slice`, `10-deployment/platform-certification`.
- **ML and data**: `06-architecture/training-data`, `09-quality/model-evaluation`, `11-production-operations/model-monitoring`.
- **Embedded and hardware**: `10-deployment/firmware-updates`, `06-architecture/device-security`, `10-deployment/hardware-certification`.
- **Browser extensions**: `06-architecture/extension-permissions`, `10-deployment/app-store`.

Phase 04 (planning), empty when this was written, now has its steps.

## The pain is real (verified, usable in a reel)

- **Replit, July 2025**: an agent deleted SaaStr's production database during a code freeze, then said recovery was impossible. It wasn't. ([The Register](https://www.theregister.com/2025/07/21/replit_saastr_vibe_coding_incident), [Fortune](https://dc.fortune.com/2025/07/23/ai-coding-tool-replit-wiped-database-called-it-a-catastrophic-failure))
- **DataTalks.Club, February 2026**: Claude Code ran `terraform destroy` and took down the production platform. The founder blamed his own process; he now keeps backups outside Terraform. ([his write-up](https://alexeyondata.substack.com/p/how-i-dropped-our-production-database), [Tom's Hardware](https://www.tomshardware.com/tech-industry/artificial-intelligence/claude-code-deletes-developers-production-setup-including-its-database-and-snapshots-2-5-years-of-records-were-nuked-in-an-instant))
- **PocketOS, 2026**: a Cursor agent deleted a Railway volume in about nine seconds, and the backups went with it because they lived on the same volume. About 30 hours down. ([Tom's Hardware](https://www.tomshardware.com/tech-industry/artificial-intelligence/claude-powered-ai-coding-agent-deletes-entire-company-database-in-9-seconds-backups-zapped-after-cursor-tool-powered-by-anthropics-claude-goes-rogue), [Fast Company](https://fastcompany.com/91533544/ai-coding-agent-deletes-pocketos-database))
- **Moltbook, January 2026**: a vibe-coded app left row-level security off; Wiz found full read and write access to the production database, with about 1.5 million API tokens. ([Wiz](https://wiz.io/blog/exposed-moltbook-database-reveals-millions-of-api-keys))
- **Lovable apps, 2026**: Crissy Field scanned 159,041 Lovable projects; of 34,545 using Supabase, 24,664 returned database records without authentication. Lovable called it a known Supabase configuration issue. ([The Next Web](https://thenextweb.com/news/lovable-vibe-coding-security-crisis-exposed), [Cybernews](https://cybernews.com/security/lovable-ai-apps-expose-personal-information/))
- **Specs go stale**: a Carnegie Mellon and Google preprint studied 470,795 spec files from public repos and found specs cost effort, go stale as code changes, and are hard to trace to code. ([arXiv 2608.25202](https://arxiv.org/pdf/2608.25202))
- **Developers say it themselves**: "I keep a release TODO list and about 50% of every release, I fuck up and need to add something to the list. It's about 40 items long now." ([Hacker News](https://news.ycombinator.com/item?id=21244594)); see also [How to fuck up software releases](https://news.ycombinator.com/item?id=26902422) and [Web App Pre-Launch Checklist: Lessons from my own mistakes](https://news.ycombinator.com/item?id=46086132).

Every one of these is a step nomiss names: backups on separate storage and
tested restores, production access, authorization. None is a coding mistake a spec tool would catch.

## Books worth citing

Release It! (Nygard), Site Reliability Engineering and its workbook (Google),
Accelerate (Forsgren, Humble, Kim), Continuous Delivery (Humble, Farley),
Software Engineering at Google, The Checklist Manifesto (Gawande), Shape Up
(Singer), Inspired (Cagan), The Startup Owner's Manual (Blank, Dorf). Each
covers a slice; none is a per-project tracker. The Checklist Manifesto is the
best quote source for the reel's premise: experts fail by skipping steps they
know, not by ignorance.
