# 07-foundations: Development environment and foundations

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
