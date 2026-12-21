# The parts of a running system

Every running system is built from parts. Each part exists because something
breaks without it. The tools in a part are interchangeable; the problem is not.
Your agent picks the tool.

Use this at 06-architecture/technology-selection and
06-architecture/scalability. Take the expected size from
01-idea/target-audience and 03-product-definition/non-functional-requirements,
then mark every part below:

- **now**: the product needs it at launch. Name the tool, chosen to fit the
  stack already picked.
- **later**: not yet. Name the sign that would make it needed, as something
  you can measure.
- **n/a**: the product will not need it, with one line why.

Most small products need a handful of these at launch. Adding a part before
its sign appears adds cost and new ways to fail, for no user.

## Every product

**Application and framework.** Runs the product's rules. Pick what the team
knows. See 08-implementation/backend.

**Database.** Keeps data after a restart. Start with one managed relational
database. Steps: database-design, migrations, backups.

**Authentication.** Answers who is asking, before anything else runs. Use a
provider or the framework's own. Steps: 06-architecture/authentication,
08-implementation/auth.

**Hosting.** Somewhere the code runs. A managed platform first; your own
servers when its limits or bill stop fitting. Steps: infrastructure,
production-infrastructure.

**CI and deployment.** Every change is tested by a machine, and only what
passed goes live. From the first deploy. Steps: ci-foundations,
release-pipeline, rollback.

**Error tracking and uptime checks.** You hear something broke before users
do. From launch. Steps: error-tracking, alerting, availability.

## Usually from launch, when the product has the need

**Background jobs.** Work the user should not wait for. Sign: a request does
slow work or fans out. Start with what the host or database offers; a message
broker only for volume or many consumers. Steps:
08-implementation/background-jobs, 11-production-operations/background-jobs.

**Object storage.** Files kept out of the database. Sign: users upload
anything. Steps: 06-architecture/infrastructure.

**Rate limiting.** One client cannot crowd out others, guess passwords or run
up the bill. From launch on sign-in, sign-up, message sending and paid calls.
Steps: security-and-privacy, security-testing.

## Later, when a measured sign appears

**Cache.** A copy of an expensive, often-asked answer. Sign: one read
dominates database load, or a page stays slow after indexing. Every cached
answer needs a way to expire. Decide what happens when a hot entry expires
or the cache is down, so every request does not hit the database at once.
Never let a write live only in the cache. Steps: scalability,
performance-optimization.

**CDN.** Static files served close to users. Sign: distant users wait on
assets. Check whether the host already includes one. Steps:
performance-optimization.

**Load balancer and more servers.** Several copies of the app share traffic.
Sign: one server is the limit at peak, or its failure takes the product down.
Needs stateless servers. Steps: scalability, 13-growth/scaling.

**Read replicas.** Database copies that serve reads. Sign: reads saturate the
primary after indexes and caching. Read users' own just-saved data from the
primary, or accept the delay on purpose. Steps: scalability, 13-growth/scaling.

**Search engine.** A separate full-text index. Sign: the database's own
search is too slow or poor at real size or language. Steps:
13-growth/performance-optimization.

**Real-time connections.** The server pushes updates. Sign: users must see
others' changes within seconds. Steps: 06-architecture/system-design.

**Metrics, logs and traces.** Logs from launch; dashboards and traces when
there is more than one service or an unexplained slowdown. Steps: logging,
logs, metrics.

## Rarely, and only with evidence

**Containers.** The app packaged to run the same everywhere. Sign: the host
runs containers, or development needs production's services. Steps:
dev-environment, deployables.

**Orchestration.** Runs many containers across many servers. Sign: many
services, a team to run it, and managed platforms no longer fit. Steps:
architecture-evolution.

**Sharding.** Data split across databases. Sign: writes saturate one primary
after everything above. Very hard to undo. Steps: 13-growth/scaling,
architecture-evolution.

**Separate services.** The app split into networked programs. Sign: teams
block each other, or one part must scale or deploy alone. Steps:
architecture-pattern, architecture-evolution.
