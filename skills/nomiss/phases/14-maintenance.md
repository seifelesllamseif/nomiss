# 14-maintenance: Maintenance and evolution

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
