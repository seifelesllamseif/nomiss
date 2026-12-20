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

## Gaps in the blueprint (checked by searching the blueprint)

### Every project

1. **Threat modelling**: no step. Source: Microsoft SDL, NIST SSDF PW.1.
2. **Supply chain**: SBOM, build provenance, signed releases. No step. Source: NIST SSDF PS.2 and PS.3, OpenSSF.
3. **Progressive delivery**: canary, staged rollout, bake time, automatic rollback rules. Not named. Source: Google SRE, Mercari, Fowler.
4. **SLOs and error budgets**: availability exists, but no user-facing target. Source: Google SRE.
5. **On-call and escalation**: incident response exists, but not who is paged and how. Source: SRE launch checklist.
6. **Release notes and changelog**: nothing. Source: Keep a Changelog, GitLab.
7. **Public legal pages**: privacy policy URL, terms, contact. Nothing, yet it's a common store rejection. Source: Reddit r/androiddev, launch checklists.
8. **Retrospectives**: no learning loop after a release or incident. Source: BMAD, Google SRE postmortems.
9. **Feature flag lifecycle**: only mentioned under experiments. Source: Fowler, LaunchDarkly.
10. **Go or stop decision** at the end of discovery. Source: Spec Kit, Stage-Gate.

### By project type (the "works for anything" concern)

- **Mobile**: there's no Google Play anywhere, only Apple. Also missing: symbol upload (dSYM, R8 mapping), device matrix, yearly platform deadlines (Play target API level, Xcode), staged rollout thresholds.
- **Desktop**: code signing, notarization, auto-update feed signing. Nothing.
- **Libraries and CLIs**: semver and a declared public API, changelog, package contents check, publishing from CI with provenance, deprecation windows. Nothing.
- **Public APIs and SDKs**: deprecation and sunset (RFC 8594, RFC 9745), consumer inventory, migration guides. One paragraph only.
- **Games**: vertical slice, feature and content lock, platform certification, day-one patch. Nothing.
- **ML and data**: data contracts, training/serving skew, model registry, drift, model cards. `ai-features` covers LLM features only.
- **Embedded and hardware**: firmware updates with rollback, secure boot, FCC/CE certification. Nothing.
- **Browser extensions**: permission justification, store review rules. Nothing.

The best fix is one mechanism, not 80 new steps: **project-type profiles**.
`MAP.md` says `type: mobile` (or library, game, ...) and the profile adds that
type's steps and marks the web-only ones n/a. This is the Game Studios pattern,
and it answers "it must work with anything" without bloating every map.

Phase 04 (planning) is still empty by design; several sources (BMAD, SuperPM,
Spec Kit) cover it, so it's the obvious next phase when v1 rules allow.

## The pain is real (verified, usable in a reel)

- **Replit, July 2025**: an agent deleted SaaStr's production database during a code freeze, then said recovery was impossible. It wasn't. ([The Register](https://www.theregister.com/2025/07/21/replit_saastr_vibe_coding_incident), [Fortune](https://dc.fortune.com/2025/07/23/ai-coding-tool-replit-wiped-database-called-it-a-catastrophic-failure))
- **DataTalks.Club, February 2026**: Claude Code ran `terraform destroy` and took down the production platform. The founder blamed his own process; he now keeps backups outside Terraform. ([his write-up](https://alexeyondata.substack.com/p/how-i-dropped-our-production-database), [Tom's Hardware](https://www.tomshardware.com/tech-industry/artificial-intelligence/claude-code-deletes-developers-production-setup-including-its-database-and-snapshots-2-5-years-of-records-were-nuked-in-an-instant))
- **PocketOS, 2026**: a Cursor agent deleted a Railway volume in about nine seconds, and the backups went with it because they lived on the same volume. About 30 hours down. ([Tom's Hardware](https://www.tomshardware.com/tech-industry/artificial-intelligence/claude-powered-ai-coding-agent-deletes-entire-company-database-in-9-seconds-backups-zapped-after-cursor-tool-powered-by-anthropics-claude-goes-rogue), [Fast Company](https://fastcompany.com/91533544/ai-coding-agent-deletes-pocketos-database))
- **Moltbook, January 2026**: a vibe-coded app left row-level security off; Wiz found full read and write access to the production database, with about 1.5 million API tokens. ([Wiz](https://wiz.io/blog/exposed-moltbook-database-reveals-millions-of-api-keys))
- **Lovable apps, 2026**: Crissy Field scanned 159,041 Lovable projects; of 34,545 using Supabase, 24,664 returned database records without authentication. Lovable called it a known Supabase configuration issue. ([The Next Web](https://thenextweb.com/news/lovable-vibe-coding-security-crisis-exposed), [Cybernews](https://cybernews.com/security/lovable-ai-apps-expose-personal-information/))
- **Specs go stale**: a Carnegie Mellon and Google preprint studied 470,795 spec files from public repos and found specs cost effort, go stale as code changes, and are hard to trace to code. ([arXiv 2608.25202](https://arxiv.org/pdf/2608.25202))
- **Developers say it themselves**: "I keep a release TODO list and about 50% of every release, I fuck up and need to add something to the list. It's about 40 items long now." ([Hacker News](https://news.ycombinator.com/item?id=21244594)); see also [How to fuck up software releases](https://news.ycombinator.com/item?id=26902422) and [Web App Pre-Launch Checklist: Lessons from my own mistakes](https://news.ycombinator.com/item?id=46086132).

Every one of these is a step nomiss already names (backups on separate
storage and tested restores, production access, authorization) or would name
after the gaps above. None is a coding mistake a spec tool would catch.

## Books worth citing

Release It! (Nygard), Site Reliability Engineering and its workbook (Google),
Accelerate (Forsgren, Humble, Kim), Continuous Delivery (Humble, Farley),
Software Engineering at Google, The Checklist Manifesto (Gawande), Shape Up
(Singer), Inspired (Cagan), The Startup Owner's Manual (Blank, Dorf). Each
covers a slice; none is a per-project tracker. The Checklist Manifesto is the
best quote source for the reel's premise: experts fail by skipping steps they
know, not by ignorance.
