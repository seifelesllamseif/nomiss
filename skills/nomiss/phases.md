# Every phase and step: where the evidence is, what to ask

One line per step. **Look** is where the answer usually sits in a codebase or
its tools. **Ask** is the question for the developer when the code cannot
answer. **Missed when** is the sign that the step was skipped, not just
unwritten. The blueprint step, when written, has the full guidance: read it
before marking anything done.

Step ids are `<phase folder>/<step>`, e.g. `06-architecture/system-design`.
A step marked (games), (ml), (devices) and so on has `for:` in the blueprint:
it only applies when `map/MAP.md` lists that type.

## 01-idea: Idea and opportunity

Mostly lives in heads, not code. Look in the README, a pitch or brief doc, the
landing page copy. For an existing product, write what the code makes obvious
and ask the rest.

- **problem**: Ask: what goes wrong for whom today, without this? Missed when nobody can say it in one sentence.
- **target-audience**: Look: landing copy, onboarding. Ask: who exactly, and who is it not for?
- **value-proposition**: Look: hero text. Ask: why would they switch from what they do now?
- **initial-concept**: Ask: the shape of the solution in two sentences.
- **existing-alternatives**: Ask: what do people use instead, including spreadsheets and doing nothing? Does anything already sell this exact thing?
- **assumptions**: Ask: what must be true for this to work, and which is least proven?
- **initial-feasibility**: Ask: is there anything you are not sure can be built, or built by you?
- **opportunity-assessment**: Ask: why this, why now. For a client project: who asked and why.

## 02-discovery: Discovery and validation

- **user-interviews**: Ask: how many real users or clients did you talk to, and what surprised you? Missed when the answer is none and phase 08 is under way, or only the buyer was asked, never the people who use it.
- **market-research**: Ask: who else does this, and what did you learn from them?
- **user-needs**: Ask: the three needs the first version must meet.
- **user-workflows**: Look: route structure, main screens. Ask: the step-by-step of the main job a user does.
- **validation-experiments**: Look: a waitlist form, a landing page, analytics on it. Ask: what did you test before building?
- **technical-feasibility**: Look: spikes, prototype branches. Ask: what was the riskiest technical part and was it tried first?
- **business-feasibility**: Ask: what does one active user cost to run, and where do free tiers and plan limits end? Store commissions and licences that allow commercial use. The business plan itself is phase 04.
- **risks**: Ask: what could kill it? Write each with what would show it early.
- **unknowns**: Ask: what is still open? Each unknown becomes a Task somewhere.
- **go-or-stop**: Ask: did you decide to build, change course or stop, and why? What finding would change it? Missed when phase 08 is under way and nobody can name the reason it went ahead.

## 03-product-definition: Product definition

- **vision**: Look: README intro. Ask: what it becomes if it works, and what it will never be.
- **personas**: Ask: who are the two or three kinds of user, including people with no account (email recipients, shared-link viewers)? Check them against the roles in the auth or database schema; one persona can hold several roles.
- **functional-requirements**: Look: routes, pages, API endpoints, feature flags. Write what exists; ask what is planned.
- **non-functional-requirements**: Ask: languages and RTL, accessibility level, speed, uptime, privacy obligations, supported devices. Missed when nothing is written and the app has users.
- **user-stories**: Look: issues, PR titles. Rarely worth its own file for a small project: link the tracker.
- **prioritization**: Ask: what comes first and what was cut?
- **mvp**: Look: what is actually built. Ask: what is the smallest version worth launching? Usually `key: true`.
- **scope-boundaries**: Ask: what is explicitly not in v1? Missed when scope keeps growing with no list.
- **acceptance-criteria**: Look: e2e tests, QA docs. Ask: how will you know a feature is finished?

## 04-planning: Planning and business

Most of it is not in the code: ask. For a side project, one line each is
enough; a step with no money or no client is `n/a`, with why.

- **business-model**: Look: plans, paywalls, ads, a checkout. Ask: who pays, for what, and how does it cover running costs?
- **budget**: Look: paid plans and invoices in the accounts list. Ask: what can it spend each month, and what happens at the limit? Missed when nobody knows what the bills add up to.
- **pricing**: Look: a pricing page, plan limits in code or config. Ask: what are the plans, and where do prices live? Missed when prices are hard-coded in several places.
- **milestones**: Look: releases, project board, tags. Ask: what is the next thing someone can try, and the one after?
- **team**: Look: commit authors, code owners. Ask: who does what, and which gaps (design, security, support) nobody covers?
- **resources**: Look: accounts, devices, test data, content sources. Ask: what does the work need that someone must provide?
- **estimates**: Ask: how big is the next milestone, as a range, and what is it based on?
- **dependencies**: Look: third-party sign-ups, store accounts, content or approvals from others. Ask: what are you waiting on, and who? Missed when a slow outside approval starts late.
- **legal-and-compliance**: Look: a licence file, terms, company details on the site. Ask: who owns the code and content, and are the licences of what it uses compatible? Which laws apply is 06-architecture/regulations.
- **client-expectations**: Ask: is this for a client? What do they assume is included? `n/a` for your own product.
- **delivery-agreement**: Look: a contract, statement of work, change log. Ask: what is delivered, how is it accepted, how are changes agreed, and what support follows? `n/a` for your own product.

## 05-design: UX and product design

- **information-architecture**: Look: navigation component, sitemap, route tree.
- **user-flows**: Look: multi-step forms, onboarding, checkout. Ask: any flow drawn before it was built?
- **wireframes**: Ask: link to Figma or sketches, or say there were none.
- **prototypes**: Ask: link, or none.
- **vertical-slice**: (games) Ask: is there a first playable, and a slice at final quality? How long did its content take, and does the full game fit at that rate? Missed when full production started on an untested core loop.
- **ui-design**: Look: links to the design files in the README or map, and whether they sit in a team workspace or one person's account, the token values (colour, type, spacing) in the Tailwind theme or a tokens file, and designed states (empty, loading, error).
- **design-system**: Look: shared components in `components/ui` or a package, shadcn config, Storybook or another catalog. Tokens alone are ui-design, not a design system.
- **responsive-behavior**: Look: breakpoints in CSS or Tailwind classes, mobile nav. Missed when pages only work wide.
- **accessibility**: Look: semantic HTML, alt text, focus styles, `lang` and `dir`, contrast. Ask: target level (usually WCAG 2.2 AA).
- **usability-testing**: Ask: did anyone outside the team try it? What broke?
- **design-approval**: Ask: who signs off on design, and did they?

## 06-architecture: Technical planning and architecture

- **technology-selection**: Look: package.json (or the language's manifest), framework config, hosting config. One sentence of the stack, then why. `key: true`. List the main tools in `stack:` (framework, language, styling, database, hosting), named as on simpleicons.org; the viewer shows their logos. Hosting and services can go in `stack:` on infrastructure and integrations instead.
- **architecture-pattern**: Look: folder structure, number of deployables. Monolith, modular monolith, services, serverless; how code is arranged inside each; direct calls or events. `key: true` when it shapes the rest.
- **system-design**: Look: how the parts talk (API routes, queues, webhooks, CMS, third parties). Look: diagram files in the repo (Mermaid, PlantUML, C4, .drawio) and whether recent changes updated them; ask for a link if the diagram lives elsewhere. Look for writes paired with an email, charge or event, and what happens when only one succeeds.
- **database-design**: Look: migrations, schema files, ORM models, Supabase `supabase/migrations`; compare with the tables, functions and policies in production. Missed when there is a database and no one can name the main tables, or production has objects that exist in no migration.
- **data-relationships**: Look: foreign keys, joins, cascades. Note what happens on delete.
- **training-data**: (ml) Look: dataset folders, data versioning config, notebooks building splits, a datasheet. Ask: where did the data come from, may you train on it, and which version trained the live model? Missed when no one can rebuild the current model from a named dataset version.
- **api-contracts**: Look: route handlers, OpenAPI files, zod schemas on inputs, GraphQL schema.
- **public-interface**: (libraries, CLIs) Look: exports, `__all__` or public modules, CLI help and flags, an API report or snapshot in CI. Ask: what is public, and what counts as breaking? Missed when internals are importable and nothing fails the build on an accidental break.
- **authentication**: Look: auth library, session config, middleware. Ask: who can sign in, how, and how sessions end.
- **authorization**: Look: RLS policies, role checks inside each API route, server action and function, not only in middleware or a proxy. Ask: who sees whose data, and does every route check it itself? Missed when there are users and no rule says who sees whose data, or a route relies on middleware alone to block access.
- **regulations**: Look: legal pages, consent banners, age gates, data-location settings, tax or payment rules in code. Ask: where are the users, what sector is it in, and which laws apply to the data and the money? Missed when nobody has said which laws apply.
- **integrations**: Look: SDKs in dependencies, env var names (STRIPE_, RESEND_, MAILCHIMP_). One line each: what it does, what breaks if it is down.
- **infrastructure**: Look: vercel.json, Dockerfile, Caddyfile or nginx config, fly.toml, terraform, deploy workflows, release docs, the hosting dashboard. Ask: where does each part run in production, today? Missed when the deploy workflow, the docs and the server config name different hosts.
- **security-and-privacy**: Look: input validation, rate limiting, CAPTCHA, secrets handling, security headers, public endpoints with no auth. Personal data, consent, deletion and retention belong to personal-data: open that step too. Missed when a public write endpoint has no auth or rate limit.
- **threat-model**: Look: a threat model or security doc, decision records about attackers. Ask: what is worth attacking here, by whom, and what is the plan for the top threats? Missed when nobody can name the most valuable thing an attacker could take.
- **device-security**: (devices) Look: secure boot config, provisioning scripts, how keys are stored. Ask: does the device boot only signed firmware, are debug ports locked, and is any secret shared across devices? Missed when every device holds the same key.
- **extension-permissions**: (extensions) Look: the manifest's permissions and host access, remote script loading. Ask: why does it need each permission? Missed when it asks for access to every site, or loads code from a server.
- **personal-data**: Look: tables with emails, names, phones, birth dates; the account deletion code path and whether its function exists in production; consent banner and whether analytics, tag manager, replay scripts load before consent (network tab after "reject"); privacy page's processor list. Ask: where do users live (EU, Turkey), can children use it, how long is each kind of data kept, which processors have a signed DPA? Missed when there is no in-app account deletion, or tracking loads whatever the banner says.
- **scalability**: Ask: the size you expect, in users, data and requests. Usually `deferred` with the threshold that would change it. Then go through `blueprint/_system-parts.md` part by part and suggest, for this project's size: now (a tool that fits the stack), later (the measured sign), or n/a (why). Write the list under **Decision**. Look: what the code already runs (a queue, a cache, a Dockerfile) counts as now; say whether it earns its place.
- **decision-records**: Look: `docs/adr`, decision notes. The map's Decisions can serve as these; say so.

## 07-foundations: Development environment and foundations

- **repository**: Look: the git remote and its host (hosted or self-hosted, where it keeps data), README setup section, license. Ask: why this host, and must the code stay in a region or on your own servers?
- **branching**: Look: branch names, protected branches, PR history. Ask: how does work reach main?
- **conventions**: Look: eslint, prettier or biome config, tsconfig `strict`, commit message style.
- **project-structure**: Look: top-level folders. One line each for the non-obvious ones.
- **dev-environment**: Look: README setup, `.nvmrc`, `engines`, devcontainer. Missed when a new machine cannot run it from the README.
- **environments**: Look: env files and host settings per environment; which database URL and project id each points at; e2e, load test and tester configs; docs that name where production runs; hardcoded URLs. Ask: list each environment and its database; do any share one? Missed when staging, preview or local point at the production database, or tests write to production.
- **env-and-secrets**: Look: one `.env.example` per app (in a monorepo, each app's own), env var reads in code, Turborepo `globalEnv`/`env` in `turbo.json`, `.gitignore` for `.env*`, secrets kept in Supabase function secrets or Vault, variables nothing reads. Ask: where is each secret set, per environment? Missed when code reads a variable no `.env.example` lists, or a secret falls back to another secret (`A ?? B`).
- **local-services**: Look: docker-compose, `supabase start`, seed scripts.
- **ci-foundations**: Look: `.github/workflows`, other CI config, and the scripts they call: a lint or typecheck script that is `echo ... || exit 0` or always passes counts as nothing. Ask: what runs on every PR, and can it fail? Missed when nothing runs, or every check is a no-op.
- **first-deploy**: Look: an early deploy in the history, a CI deploy job, a real domain with TLS. Ask: did something reach the real host early, through CI? Missed when the first real deploy is the launch.
- **migrations**: Look: the migrations folder (only one per database?), version prefixes (unique, full timestamps), `supabase/config.toml` or the tool's config, a CI job that builds a fresh database from every migration. Ask: can a fresh database be built from the repo alone, and was anything created in production by hand? Missed when production has tables, functions or jobs no migration creates, or CI replays only some migrations.
- **logging**: Look: a logger library or console use, structured or not, agreed field names, redaction of secrets and personal data inside the logger, and a lint rule against stray `console.log`.
- **tooling**: Look: scripts in package.json, Makefile, git hooks.

## 08-implementation: Implementation

Usually the phase the project is in. Each step is a part of the system; record
what is built, what is left as Tasks, and link the code.

- **frontend**: Look: pages and components, the host's fallback rules, the status a made-up address returns. Tasks: unfinished pages, placeholders, hardcoded content, an unknown address that answers with the app's page and success.
- **localization**: Look: i18n library and locale files, `lang` and `dir` on the document, logical CSS properties or RTL styles, `Intl` or date library formatting, hardcoded strings in components, where translated content lives (CMS, database). Ask: which locales, any right to left, and were screens checked in each? Missed when the app has more than one locale and strings or layouts were only checked in the default.
- **deep-links**: Look: `apple-app-site-association` and `assetlinks.json` (served from `/.well-known`, no redirect), `associatedDomains` and intent filters with `autoVerify`, the linking config, handling of unknown links and of links into signed-in screens. `n/a` without a mobile app. Missed when links in emails or pushes open the browser or the home screen.
- **installable-web-app**: (web) Look: the web app manifest (or the code that generates it) with `id`, `start_url`, `scope` and `display`, icon sizes and a maskable icon, `apple-touch-icon` and other platform tags, the service worker and its cache versioning, the offline page. `n/a` when it is not meant to be installed. Ask: on which platforms should it install, and what must work offline? Missed when an installed copy never picks up a release.
- **backend**: Look: server code, route handlers, server actions.
- **database**: Look: queries, migrations applied, seed data, access rules (RLS) on every table a client can reach, and whether production matches the migrations. Look for transactions, locks or version checks where two requests can change one row.
- **api**: Look: endpoints and their input validation.
- **auth**: Look: sign-in, sign-up, reset, sign-out flows actually wired, and that sign-out and password change end the session on the server, and cookie flags and cross-site request checks where sessions are cookies.
- **integrations**: Look: each third-party call and what happens when it fails or times out.
- **payments**: Look: payment SDK, webhook handler, where access is granted (webhook or success redirect), event id deduplication, refund and dispute handlers, side effects run inline in the handler, which signing secret each environment uses, failures only in `console.error`. Ask: how do refunds and disputes change access, and is there a reconciliation with the provider, and are balances kept as entries? `n/a` with no payments. Missed when access is granted from the redirect, or refunds leave access in place.
- **webhooks**: Look: every incoming webhook route; signature check on the raw body for each (Stripe, Meta, GitHub); event id storage; how fast it returns; signing secrets per environment. Ask: what happens when the sender retries, or gives up? Missed when any webhook accepts unsigned requests, or a duplicate event runs twice.
- **ai-features**: Look: LLM SDKs, prompt code, RAG ingest and delete endpoints and their auth, per-user rate limits, what prompts and answers are logged, an eval set, a fallback on provider errors. Ask: who can write to the knowledge base, what caps a user's spend, how do users reach a human, and which actions wait for confirmation if the model can act? `n/a` with no AI feature. Missed when an ingest endpoint has no auth, or there is no per-user limit.
- **background-jobs**: Look: cron config, queue workers, scheduled functions, and jobs scheduled inside SQL migrations (`cron.schedule` with pg_cron) or the database dashboard, including ones that read a Vault secret and silently skip when it is missing. `n/a` if none. Missed when a job exists in the database that no one listed, or a schedule can skip without an error.
- **notifications**: Look: email templates, push setup, in-app inbox, preference settings, push token storage and cleanup (Expo receipts, FCM HTTP v1), database triggers that send via `pg_net`, a sends table with status. Ask: which events notify whom, and can users turn each off? Missed when sends are fire-and-forget with no record of failure, or invalid tokens are never removed.
- **email-delivery**: Look: email provider SDK, the sending domain, SPF, DKIM and DMARC DNS records, bounce and complaint webhooks, a suppression list, separate transactional and marketing streams, sandbox in non-production. Ask: what are the provider's limits, and what happens when they are hit? Missed when mail is sent from a domain without DKIM and DMARC, or bounces are ignored.
- **admin**: Look: admin routes, a CMS, dashboard access. Ask: how does content or data get fixed by hand?
- **abuse-prevention**: Look: rate limits, sign-up checks, CAPTCHA, report or block actions, a moderation queue. Ask: what stops spam, fake accounts and someone running up the bill? Missed when users can post, sign up or call paid features with no limit.
- **feature-flags**: Look: a flags service or config, `if (flag)` checks, kill switches. Ask: who owns each flag and when does it go? Missed when flags nobody remembers outlive the feature, or unfinished work sits on long branches instead.
- **error-handling**: Look: error boundaries, try/catch around I/O, error pages, user-facing messages. Missed when a failed fetch shows a blank page.
- **documentation**: Look: README, docs folder, comments on the non-obvious, links from the README to where specs, designs and contracts live.
- **code-review**: Look: PR reviews, required reviewers. Ask: who reviews, or is it solo?

## 09-quality: Quality assurance

- **unit-testing**: Look: test files, test script, coverage config.
- **integration-testing**: Look: tests that hit a real database or API.
- **e2e-testing**: Look: Playwright, Cypress, Detox or Maestro config and specs, and the database and base URL they run against. Ask: which environment do the tests write to? Missed when the main flow has none and the project is near release, or the tests write to production.
- **functional-testing**: Ask: is there a manual test pass before release? Where is it written?
- **regression-testing**: Look: tests added with bug fixes.
- **accessibility-testing**: Look: axe or Lighthouse runs, jsx-a11y lint. Ask: tested with a keyboard and a screen reader?
- **compatibility**: Look: browserslist, minimum iOS and Android versions in the app config, `supportsTablet` and iPad layouts, Android architectures (32-bit devices). Ask: which browsers, OS versions and devices, and were they tried? RTL if the project has Arabic. Missed when nobody knows the minimum supported OS or browser.
- **performance-testing**: Look: Lighthouse scores, bundle analysis, load tests.
- **model-evaluation**: (ml) Look: eval scripts and sets, metrics per slice, a model card. Ask: what is the bar to ship, and how does the model do on the worst slice? Missed when the only number is overall accuracy on data the model saw.
- **access-control-testing**: Look: tests that sign in as two users or tenants and cross between them, `crosscheck.yaml` and its scan in CI, a saved scan report. Ask: can one user reach another's data through search, export, file links or the AI assistant, and does access end after sign-out or removal from a team? Missed when the only tests use one account, or they never run in CI.
- **security-testing**: Look: secret scanning, an access-control test with two accounts (crosscheck or similar), dependency audit in CI, a pentest report.
- **acceptance-testing**: Ask: who accepts the release (you, a client), and against what?
- **bug-triage**: Look: the issue tracker and its labels. Ask: where do bugs go?

## 10-deployment: Deployment and release

Every step is required before the first real user. When `stage` is 10 or more,
each unopened step here is missed. So are the steps elsewhere marked `required_from: 10`:
error-tracking, alerting, availability, logs, backups-and-restore and
event-tracking. Production needs them from the first user, not after.

- **production-infrastructure**: Look: hosting project, regions, database plan. Ask: which account owns it?
- **dns**: Ask: where the domain is registered and who has access. Missed when only one person can log in.
- **accounts-and-access**: Look: CODEOWNERS, workflow `if: github.actor` or environment protection rules, pinned `account_id` or project ids in config. Ask: who owns the registrar, DNS, host, database, payments, email, store and analytics accounts, who else can log in, is two-factor on, where are the recovery codes? Missed when any critical account, deploy or migration depends on one person.
- **tls**: Usually handled by the host; say so and link it.
- **environment-config**: Look: env vars per environment in the host, `eas.json` or build profiles, URLs and project ids written into build config or code. Ask: do testers, previews and production use separate databases and keys? Missed when production uses a dev key or a fallback in code, testers share the production database, or a URL is hardcoded in build config.
- **release-pipeline**: Look: deploy workflows, host auto-deploy settings, preview deployments, CI gates, per deployable. Ask: how does each deployable reach production? Missed when a deployable has no pipeline and ships from a laptop, or auto-deploy is off with no reason recorded.
- **release-integrity**: Look: release builds in CI, lockfile installs, signing and checksum steps, a dependency list (SBOM) per release. Ask: can you prove a release came from a reviewed commit through CI? Missed when anything ships from a laptop.
- **migrations**: Look: the migrations folder, how and when they run against production, RPCs or endpoints the mobile app calls. Ask: how a schema change reaches production without breaking the running version, or app versions still installed in the field? Missed when a migration renames or drops something an older app build still calls.
- **production-secrets**: Look: code fallbacks for missing secrets, keys committed by mistake. List every secret and where it is set.
- **backups**: Look: database plan's backup setting, storage copies. Phase 11's backups-and-restore proves they restore.
- **staged-rollout**: Look: canary or percentage rollout settings, store staged release, flags around new paths. Ask: who halts a release, on what signal? Missed when every release goes to all users at once.
- **early-access**: Look: invite lists, beta flags, a pilot group, a feedback channel for it. Ask: who uses it before everyone, and what tells you it is ready to go wide?
- **vulnerability-reports**: Look: a security contact, a `security.txt`, a security policy file. Ask: where does someone send a security problem, and who answers? Missed at launch when there is nowhere to report one.
- **rollback**: Look: host rollback or promotion, migration down files, store staged rollout, over-the-air rollback. Ask: how do you undo a bad deploy of each deployable, and has it been tried? Missed when a migration that breaks the previous code version (a drop or rename) lands before the code, or nobody has said that a store binary cannot be rolled back and old binaries keep calling old APIs.
- **release-notes**: Look: CHANGELOG, release pages, in-app "what's new". Ask: where do users learn what changed and what breaks? Missed when breaking changes ship with only commit messages.
- **release-checklist**: The map itself can be the checklist: run `nomiss check` before release.
- **package-publishing**: (libraries, CLIs) Look: publish workflow in CI, provenance, `files` or manifest include list, a fresh-install test. Ask: who can publish, from where? Missed when releases are published from a laptop token, or a package once shipped a secret or test fixtures.
- **app-versioning**: Look: `app.json` or `app.config` version, `versionCode` and `buildNumber`, `eas.json` `appVersionSource` and `autoIncrement`, git tags on builds, a minimum-version check on the server. `n/a` without an installed app. Ask: what bumps the build number, and can the server force an update? Missed when the number in config is stale because the build service keeps it remotely, builds are not tagged, or an in-app updater offers an APK to Play users.
- **signing-keys**: Look: `credentials.json`, `.easignore`, CI secrets for the Play service account and App Store Connect `.p8` key, Play App Signing status. `n/a` without a store app. Ask: where do the upload key and store credentials live, who has them, how are they rotated? Missed when a key exists only on one laptop or in one build service with no backup, or key files sit in the folder sent to remote builders.
- **app-store**: Look: App Store Connect and Play Console listings, Google's data safety answers and Apple's privacy details, `PrivacyInfo.xcprivacy` in the app and its SDKs, in-app account deletion and Google's web deletion page, iOS permission strings, target SDK and Xcode versions, review notes. Ask: has a new Play personal account run its closed test (currently 12 testers for 14 days), is there a demo account for review, what was rejected before? Missed when sign-up exists with no in-app account deletion, the declarations do not match the SDKs, or the build targets an API level or SDK the store no longer accepts.
- **ota-updates**: Look: `expo-updates` config, `runtimeVersion` policy, channels in `eas.json`, update publishing in CI. `n/a` without over-the-air updates. Ask: how is a bad update rolled back, and what stops an update reaching a binary without its native module? Missed when the runtime version is a hand-set string nobody bumps, or updates are published from a laptop.
- **auto-update**: (desktop) Look: updater config, update feed, signing of updates. Ask: was updating from the oldest supported version tried? Missed when updates are not signature-checked, or no one can stop a bad one.
- **firmware-updates**: (devices) Look: bootloader with A/B slots, update signing, rollback and version counter, cohort rollout. Ask: what happens when power is lost mid-update? Missed when a failed update can brick a device.
- **platform-certification**: (games) Ask: which platforms certify the game, who owns each requirement, and is there room for a resubmission? Missed when the requirement list is first read at submission.
- **hardware-certification**: (devices) Ask: which approvals does each market need, and is testing booked? Missed when the hardware is final and nobody has checked radio, safety or security approvals.
- **legal-pages**: Look: privacy policy, terms, contact and license files or pages, links from sign-up and store listings. Ask: does the privacy policy match what the product collects today? Missed when a store or review form needs a privacy policy URL and there is none.
- **launch-approval**: Ask: who says go?
- **release-retrospective**: Look: retrospective notes per release, checklist items, pipeline checks or tests added after a release went wrong. Ask: what did the last rough release change? Missed when the same manual fix or surprise repeats release after release.
- **deployables**: Look: apps and packages in the workspace, host projects (Vercel, Fly, Cloudflare `wrangler.toml`), `supabase/functions`, cron config, mobile and desktop build config, deploy workflows. Ask: for each, where it runs, how it ships, who can ship it and how to roll it back. Missed when someone cannot say which host serves production, or a function or worker is deployed by hand with no written command.

## 11-production-operations: Production operations and observability

Fully written in the blueprint. Read each step's file. Most are `ongoing`:
done means set up and proven, not finished.

- **availability**: Look: uptime monitor, health endpoint; for an app, crash-free rate and store vitals (Play Console, App Store Connect). Missed when nothing checks from outside, or an app's crash-free rate is unknown.
- **service-levels**: Look: SLO docs or dashboards, error budget policy, uptime promises in terms. Ask: what targets matter to users, and what happens when one is missed? Missed when availability is measured but nobody has said what is good enough.
- **logs**: Look: host log retention, log drain, structured logs.
- **metrics**: Look: host analytics, APM, database metrics.
- **error-tracking**: Look: Sentry or similar init in every deployable (web, server, edge functions, workers, cron jobs, mobile app), source map and native symbol upload, release and build tags. Missed when a deployable, especially a payment or webhook path, reports to nothing, or mobile crashes lack version, build and update id.
- **model-monitoring**: (ml) Look: drift and data quality monitors, prediction logs with model version, outcome joins. Ask: how would you know the model got worse, and when do you retrain? Missed when the model is never compared with real outcomes.
- **background-jobs**: Look: job monitoring and failure alerts, every place a schedule is registered (host cron, pg_cron in migrations, provider dashboards), side effects inside webhook handlers and database triggers. `n/a` if there are no jobs. Missed when a schedule skips silently on a missing secret, hardcodes the production URL, or pushes are sent fire-and-forget from a trigger.
- **alerting**: Ask: what wakes you, and where does it go?
- **on-call**: Look: paging schedule, escalation policy, alert routes. Ask: who gets woken, who is next, and can they roll back alone? Missed when alerts go to a channel nobody watches at night.
- **incident-response**: Ask: when it breaks, what do you do first? Is it written down?
- **security-incidents**: Ask: if data leaks, who leads, what is preserved, and who must be told by when? Missed when the only plan is the outage plan.
- **secret-rotation**: Look: the secrets list, provider key pages for legacy keys still active, fallbacks between secrets in code. Ask: how is each secret rotated, by whom, and when was each last rotated? Missed when a server-only key ever reached a browser or repo and nobody can say it was rotated and the old one revoked.
- **backups-and-restore**: Ask: when did you last restore a backup, and how long did it take? Never done without a tried restore.
- **cost**: Look: plans in use. Ask: what is the monthly bill and what spikes it?

## 12-analytics-feedback: Analytics and feedback

- **event-tracking**: Look: analytics SDK, track calls, and consent that actually gates the SDK (check the network after rejecting), not just a banner.
- **activation**: Ask: the moment a new user gets value. Is it measured?
- **funnels**: Look: dashboards. Ask: where do people drop off?
- **engagement**: Ask: what does an active user do, and how often?
- **retention**: Ask: do they come back? Measured how?
- **feature-adoption**: Ask: which features are used, and which are not?
- **business-metrics**: Ask: the one number that says it is working.
- **user-feedback**: Look: feedback widget, contact form, surveys.
- **bug-reports**: Ask: how a user reports a bug, and where it lands.
- **feature-requests**: Ask: where requests are collected.
- **support**: Ask: who answers users, and where?
- **feedback-triage**: Ask: how often feedback is read and turned into work.

## 13-growth: Growth and optimization

- **iteration**: Ask: how a learning becomes a change (the loop from 12 to 08).
- **onboarding**: Look: first-run screens, empty states, welcome email.
- **acquisition**: Look: SEO metadata in the server response, canonical URLs, sitemap, robots, `og:*` and `twitter:*` tags, OG image routes or files (absolute HTTPS, no redirect), a meta-tag check in CI, referral code. Ask: where do users come from, and which pages get shared?
- **answer-engines**: Look: per-bot groups in `robots.txt` (search, live answers, training), `llms.txt` and Markdown page versions, JSON-LD with `@id` and `sameAs`, dated public figures, the repo's description, topics, homepage link and README. Ask: what do assistants say about the product now? Should AI training be allowed?
- **agent-readiness**: (web, service) Look: `Link` headers to machine-readable resources, Markdown responses to `Accept: text/markdown`, Content Signals in `robots.txt`, Web Bot Auth verification, `/.well-known/api-catalog`, OAuth authorization-server and protected-resource metadata, `auth.md`, an MCP server card, A2A agent card, Agent Skills or WebMCP tools, agent payment or checkout support (x402, MPP, UCP, ACP, AP2), unknown and well-known paths that return 404 rather than the app's page, a run through an agent-readiness checker. Ask: what may agents do here: read, act for a user, or buy? Missed when agents can only scrape pages or sign in with the user's password.
- **conversion**: Ask: the step from visitor to user, and its rate.
- **performance-optimization**: Look: Core Web Vitals, image optimization, caching, the slow-query log and N+1 queries, mobile startup time and list rendering.
- **cost-optimization**: Ask: the biggest line on the bill, and is it worth it?
- **scaling**: Ask: what breaks first at ten times the users?
- **experimentation**: Look: feature flags, A/B tooling.
- **roadmap**: Ask: the next three things, and why those.

## 14-maintenance: Maintenance and evolution

- **dependency-updates**: Look: Dependabot or Renovate config, lockfile age, versions of the same framework across a monorepo's apps. Missed when nothing updates dependencies, or apps in one repo run several major versions of the same framework with no plan to align them.
- **security-patches**: Look: audit in CI, security advisories enabled.
- **technical-debt**: Look: `TODO`, `FIXME`, `ponytail:` comments. Move them here as Tasks with where they are.
- **database-maintenance**: Ask: indexes reviewed, old data cleaned, vacuum or plan limits.
- **recovery-checks**: Ask: what triggers a restore rehearsal, and when did the last one pass (see 11 backups-and-restore).
- **documentation**: Ask: is the README still true? Try the setup steps.
- **bug-fixes**: Ask: how long bugs wait, and what is open.
- **architecture-evolution**: Ask: what would you build differently now?
- **refactoring**: Ask: the part everyone avoids touching.
- **compatibility**: (end of life, not 09's device testing) Look: framework, runtime and database versions against their end-of-life dates.
- **deprecation**: (libraries, CLIs, services) Look: deprecation warnings, `Deprecation` or `Sunset` headers, a deprecations list. Ask: who still uses what you want to remove? Missed when something is removed without a warning release first.
- **migration-planning**: Ask: anything that must move (a deprecated service, a major version)?
- **retirement**: Ask: if this shut down, what happens to the data and the users?
