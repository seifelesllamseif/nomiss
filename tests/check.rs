mod common;

use common::{fm, run_check, sorted, tree};
use nomiss::check::release;
use nomiss::store::{Blueprint, Project};

#[test]
fn reports_missed_stale_gaps_and_unknown() {
    let blueprint = tree(&[
        ("10-deployment/_phase.md", &fm("title: x\nnodes: [rollback, dns]", "")),
        ("10-deployment/rollback.md", &fm("version: 1", "")),
        ("11-production-operations/logs.md", &fm("version: 2", "")),
        ("11-production-operations/alerting.md", &fm("version: 1", "")),
        ("11-production-operations/cost.md", &fm("version: 1", "")),
        ("11-production-operations/metrics.md", &fm("version: 1", "")),
        ("11-production-operations/uptime.md", &fm("version: 1", "")),
        ("11-production-operations/on-call.md", &fm("version: 1", "")),
        ("11-production-operations/tracing.md", &fm("version: 2", "")),
        ("11-production-operations/dashboards.md", &fm("version: 1", "")),
        ("12-analytics-feedback/events.md", &fm("version: 1", "")),
    ]);
    let project = tree(&[
        ("map/MAP.md", &fm("stage: 11", "")),
        ("map/11-production-operations/logs.md", &fm("status: done\nguidance: 1", "## Decision\nAxiom\n## Evidence\nhttps://x.dev/logs")),
        ("map/11-production-operations/alerting.md", &fm("status: in-progress\nguidance: 1", "")),
        // Waiting on an answer: the question under Tasks, no Decision yet. Not a gap.
        ("map/11-production-operations/on-call.md", &fm("status: in-progress\nguidance: 1", "## Tasks\n- Ask: who is paged at night?")),
        // Nothing decided yet, so no older guidance to catch up with; and proof is asked of done steps only.
        ("map/11-production-operations/tracing.md", &fm("status: not-started\nguidance: 1", "")),
        ("map/11-production-operations/dashboards.md", &fm("status: in-progress\nguidance: 1", "## Decision\nx\n## Evidence\nsrc/")),
        ("map/11-production-operations/cost.md", &fm("status: done\nguidance: 1", "## Decision\ncaps\n## Evidence\nlooks fine")),
        ("map/11-production-operations/metrics.md", &fm("status: done # comment\nguidance: 1", "## Decision\nvercel\n## Evidence\n<!-- todo -->")),
        ("map/11-production-operations/gone.md", &fm("status: done", "")),
        ("map/11-production-operations/uptime.md", &fm("status: done\nguidance: 1", "## Decision\nx\n## Evidence\ntsconfig.json")),
        ("map/10-deployment/dns.md", &fm("status: done", "## Decision\nCloudflare\n## Evidence\nhttps://dash.cloudflare.com")),
        ("tsconfig.json", "{}"),
    ]);
    let report = run_check(&project, &blueprint);
    assert_eq!(report.missed, ["10-deployment/rollback"]);
    assert_eq!(report.not_started, ["11-production-operations/tracing", "12-analytics-feedback/events"]);
    assert_eq!(report.stale, ["11-production-operations/logs (decided on v1, blueprint is v2)"]);
    assert_eq!(sorted(report.gaps), [
        "11-production-operations/alerting: in-progress with no Decision",
        "11-production-operations/cost: Evidence names no URL, commit, PR or existing file (a folder is not enough: name the file)",
        "11-production-operations/metrics: done with no Evidence",
    ]);
    assert_eq!(report.unknown, ["11-production-operations/gone"]);
}

#[test]
fn catches_what_the_production_trials_found() {
    let blueprint = tree(&[
        ("07-foundations/_phase.md", &fm("title: x\nnodes: [environments, migrations, logging, tooling]", "")),
        ("08-implementation/_phase.md", &fm("title: x\nnodes: [payments, webhooks]", "")),
        ("08-implementation/payments.md", &fm("version: 1", "")),
    ]);
    let project = tree(&[
        ("map/MAP.md", &fm("stage: \"8\"", "")),
        ("map/07-foundations/environments.md", &fm("status: not-started", "")),
        ("map/07-foundations/logging.md", &fm("status: Done", "## Decision\nx")),
        ("map/07-foundations/tooling.md", "---\r\nstatus: done\r\n---\r\n## Decision\r\nx\r\n## Evidence\r\n`app/page.tsx`\r\n"),
        ("map/08-implementation/payments.md", &fm("status: not-started", "")),
        ("map/08-implementation/webhooks.md", &fm("status: done", "## Decision\nx\n## Evidence\nand/or main/staging")),
        ("map/08-implementation/paymnets.md", &fm("status: done", "")),
        ("app/page.tsx", ""),
    ]);
    let report = run_check(&project, &blueprint);
    assert_eq!(report.missed, ["07-foundations/migrations"]);
    assert_eq!(report.behind, ["07-foundations/environments"]);
    assert_eq!(report.invalid, ["map/07-foundations/logging.md: status \"Done\" is not one of not-started, in-progress, done, deferred, n/a, blocked"]);
    assert_eq!(report.gaps, ["08-implementation/webhooks: Evidence names no URL, commit, PR or existing file (a folder is not enough: name the file)"]);
    assert_eq!(report.unknown, ["08-implementation/paymnets"]);
    assert_eq!(report.not_started, ["08-implementation/payments"]);
    assert!(report.failing());

    let bad_stage = tree(&[("map/MAP.md", &fm("stage: 12-analytics", ""))]);
    assert_eq!(run_check(&bad_stage, &blueprint).invalid, ["map/MAP.md: stage \"12-analytics\" is not a phase number (1 to 14)"]);
}

#[test]
fn respects_skipped_phases_and_the_projects_own_steps() {
    let blueprint = tree(&[
        ("04-planning/_phase.md", &fm("title: Planning\nnodes: [budget]", "")),
        ("04-planning/budget.md", &fm("version: 1", "")),
        ("08-implementation/_phase.md", &fm("title: Implementation\nnodes: [backend]", "")),
        ("08-implementation/backend.md", &fm("version: 1", "")),
    ]);
    let project = tree(&[
        ("map/MAP.md", &fm("stage: 9", "")),
        ("map/04-planning/_phase.md", &fm("status: skipped", "No client, no budget.")),
        ("map/08-implementation/backend.md", &fm("status: done", "## Decision\nx\n## Evidence\nhttps://x.dev")),
        ("map/08-implementation/sync-worker.md", &fm("title: Sync worker\nstatus: not-started", "")),
        ("map/08-implementation/typo.md", &fm("status: done", "")),
        ("map/data-migration/_phase.md", &fm("title: Data migration\nafter: 08-implementation", "Moving the old system's data.")),
        ("map/data-migration/import.md", &fm("title: Import\nstatus: in-progress", "## Decision\nnightly batches")),
        ("map/10-deployment/_phase.md", &fm("status: done", "")),
        ("map/nameless/_phase.md", &fm("after: 08", "")),
        // Nowhere in the order: its steps would never count, not even before a release.
        ("map/placeless/_phase.md", &fm("title: Placeless", "")),
        ("map/loose/stripe.md", &fm("title: Stripe\nstatus: in-progress\nkey: true", "## Decision\nx")),
        // A skipped phase's steps stop counting, the decided ones too.
        ("map/04-planning/budget.md", &fm("status: done", "")),
    ]);
    let report = run_check(&project, &blueprint);
    assert!(report.missed.is_empty());
    assert_eq!(report.behind, ["08-implementation/sync-worker"]);
    // The blueprint has no guidance for the project's own step to point at.
    let own = nomiss::check::Report { behind: report.behind.clone(), ..Default::default() };
    assert!(own.next(&Blueprint::load(&blueprint)).unwrap().action.starts_with("start map/08-implementation/sync-worker.md; defer it"));
    assert_eq!(report.unknown, ["08-implementation/typo"]);
    assert_eq!(sorted(report.invalid), [
        "map/10-deployment/_phase.md: status \"done\" can only be skipped",
        "map/loose/stripe.md: not in a phase; move it into the folder of the phase it belongs to, or give its folder a _phase.md with title: and after:",
        "map/nameless/_phase.md: a project phase needs a title",
        "map/placeless/_phase.md: a project phase needs after: and the phase it comes after, such as after: 08-implementation",
    ]);
    assert!(report.gaps.is_empty(), "{:?}", report.gaps);
}

#[test]
fn leaves_out_steps_for_other_project_types() {
    let blueprint = tree(&[
        ("_types.md", &fm("types: [web, mobile, library]", "")),
        ("10-deployment/_phase.md", &fm("title: x\nnodes: [rollback, app-store, package-publishing]", "")),
        ("10-deployment/rollback.md", &fm("version: 1", "")),
        ("10-deployment/app-store.md", &fm("version: 1\nfor: [mobile]", "")),
        ("10-deployment/package-publishing.md", &fm("version: 1\nfor: [library]", "")),
    ]);
    let check = |meta: &str| run_check(&tree(&[("map/MAP.md", &fm(meta, ""))]), &blueprint);
    assert_eq!(check("stage: 11\ntypes: [web]").missed, ["10-deployment/rollback"]);
    assert_eq!(check("stage: 11\ntypes: web").missed, ["10-deployment/rollback"]);
    assert_eq!(check("stage: 11\ntypes: [web, mobile]").missed, ["10-deployment/app-store", "10-deployment/rollback"]);
    assert_eq!(check("stage: 11").missed.len(), 3);
    assert_eq!(check("stage: 11\ntypes: [web, tv]").invalid, ["map/MAP.md: type \"tv\" is not one of web, mobile, library"]);
}

#[test]
fn next_names_the_most_urgent_step() {
    let blueprint = tree(&[
        ("10-deployment/_phase.md", &fm("title: x\nnodes: [rollback, dns]", "")),
        ("10-deployment/rollback.md", &fm("version: 1", "")),
        ("10-deployment/dns.md", &fm("version: 2", "")),
        ("12-analytics-feedback/events.md", &fm("version: 1", "")),
    ]);
    let stale = tree(&[
        ("map/MAP.md", &fm("stage: 10", "")),
        ("map/10-deployment/rollback.md", &fm("status: done\nguidance: 1", "## Decision\nx\n## Evidence\nhttps://x.dev")),
        ("map/10-deployment/dns.md", &fm("status: done\nguidance: 1", "## Decision\nx\n## Evidence\nlooks fine")),
    ]);
    let next = run_check(&stale, &blueprint).next(&Blueprint::load(&blueprint)).unwrap();
    assert_eq!(next.step, "10-deployment/dns");
    assert!(next.action.starts_with("run `nomiss working 10-deployment/dns`, weigh its Decision") && next.action.contains("map/10-deployment/dns.md"));

    let missed = tree(&[("map/MAP.md", &fm("stage: 11", ""))]);
    let next = run_check(&missed, &blueprint).next(&Blueprint::load(&blueprint)).unwrap();
    assert_eq!(next.step, "10-deployment/dns");
    assert!(next.action.contains("then write map/10-deployment/dns.md"));

    let invalid = tree(&[("map/MAP.md", &fm("stage: 10", "")), ("map/10-deployment/dns.md", &fm("status: maybe", ""))]);
    assert_eq!(run_check(&invalid, &blueprint).next(&Blueprint::load(&blueprint)).unwrap().step, "10-deployment/dns");
}

#[test]
fn next_decides_a_prerequisite_first() {
    let blueprint = tree(&[
        ("03-product-definition/_phase.md", &fm("title: x\nnodes: [user-stories, functional-requirements, mvp]", "")),
        ("03-product-definition/functional-requirements.md", &fm("version: 1\ndepends_on: [03-product-definition/mvp, 03-product-definition/user-stories]", "")),
        ("03-product-definition/user-stories.md", &fm("version: 1\ndepends_on: [03-product-definition/functional-requirements]", "")),
        ("03-product-definition/mvp.md", &fm("version: 1", "")),
    ]);
    let next = |files: &[(&str, &str)]| run_check(&tree(files), &blueprint).next(&Blueprint::load(&blueprint)).unwrap();
    let done = fm("status: done", "## Decision\nx\n## Evidence\nhttps://x.dev");

    let first = next(&[("map/MAP.md", &fm("stage: 3", "")), ("map/03-product-definition/mvp.md", &done)]);
    assert_eq!(first.step, "03-product-definition/user-stories");
    assert!(first.action.ends_with("(03-product-definition/functional-requirements depends on it)"));

    let then = next(&[("map/MAP.md", &fm("stage: 3", "")), ("map/03-product-definition/mvp.md", &done), ("map/03-product-definition/user-stories.md", &done)]);
    assert_eq!(then.step, "03-product-definition/functional-requirements");
    assert!(!then.action.contains("depends on it"));
}

#[test]
fn a_folder_or_a_map_file_is_not_evidence() {
    let blueprint = tree(&[("08-implementation/_phase.md", &fm("title: x\nnodes: [auth, api, jobs, mail, license]", ""))]);
    let done = |evidence: &str| fm("status: done", &format!("## Decision\nx\n## Evidence\n{evidence}"));
    let project = tree(&[
        ("map/MAP.md", &fm("stage: 8", "")),
        ("map/08-implementation/auth.md", &done("- src/")),
        ("map/08-implementation/api.md", &done("- `map/08-implementation/api.md`")),
        ("map/08-implementation/jobs.md", &done("- src/jobs/run.ts:12")),
        ("map/08-implementation/mail.md", &done("- [the sender](src/mail.ts \"how mail goes out\")")), // a markdown link names its target
        ("map/08-implementation/license.md", &done("- LICENSE")), // a root file with no extension
        ("src/jobs/run.ts", ""), ("src/mail.ts", ""), ("LICENSE", "MIT"),
    ]);
    assert_eq!(sorted(run_check(&project, &blueprint).gaps), [
        "08-implementation/api: Evidence names no URL, commit, PR or existing file (a folder is not enough: name the file)",
        "08-implementation/auth: Evidence names no URL, commit, PR or existing file (a folder is not enough: name the file)",
    ]);
}

#[test]
fn an_unfinished_map_head_is_a_gap() {
    let blueprint = tree(&[("_types.md", &fm("types: [web, library]", "")), ("01-idea/_phase.md", &fm("title: x\nnodes: []", ""))]);
    let fresh = tree(&[("map/MAP.md", &fm("stage: 1\ntypes: []", "\n# shop\n\nWhat this project is, in two or three sentences.\n"))]);
    let report = run_check(&fresh, &blueprint);
    assert_eq!(report.gaps, [
        "MAP: still says \"What this project is\"; write what it is, who uses it, whether it is live",
        "MAP: types is empty; list what it ships, any of: web, library; while nobody knows, list in unsure what it could be",
    ]);
    assert!(report.next(&Blueprint::load(&blueprint)).unwrap().action.starts_with("fix map/MAP.md: still says"));

    let filled = tree(&[("map/MAP.md", &fm("stage: 1\ntypes: [web]", "\n# shop\n\nA small online shop, not live yet.\n"))]);
    assert!(run_check(&filled, &blueprint).gaps.is_empty());

    // A head check cannot use never reads as a project with nothing to do.
    let check = |head: &str| run_check(&tree(&[("map/MAP.md", head)]), &blueprint);
    assert_eq!(check(&fm("types: [web]", "")).gaps, ["MAP: stage is not set; write the furthest phase the project has reached, 1 to 14"]);
    assert_eq!(check(&fm("stage: 99\ntypes: [web]", "")).invalid, ["map/MAP.md: stage \"99\" is not a phase number (1 to 14)"]);
    let unread = check("<<<<<<< HEAD\n---\nstage: 8\n---\n=======\n---\nstage: 9\n---\n>>>>>>> theirs\n");
    assert!(unread.gaps.is_empty() && unread.invalid[0].starts_with("map/MAP.md: an unresolved merge conflict"), "{unread:?}");
}

#[test]
fn rules_and_pitfalls_name_real_steps() {
    let blueprint = tree(&[("08-implementation/_phase.md", &fm("title: x\nnodes: [payments]", ""))]);
    let head = "\n# shop\n\nA shop.\n\n## Rules\n\n- Prices in cents. (08-implementation/payments)\n- Retry webhooks. (08-implementation/webhook)\n\n## Pitfalls\n\n- Drafts need the preview route. (06-architecture/integrations)\n";
    let project = tree(&[("map/MAP.md", &fm("stage: 8", head))]);
    assert_eq!(sorted(run_check(&project, &blueprint).gaps), [
        "MAP: Pitfalls names 06-architecture/integrations, which is not a step",
        "MAP: Rules names 08-implementation/webhook, which is not a step",
    ]);
}

#[test]
fn in_the_current_phase_only_what_cannot_wait_is_missed() {
    let blueprint = tree(&[
        ("10-deployment/_phase.md", &fm("title: x\nnodes: [backups, domains, rollback]", "")),
        ("10-deployment/backups.md", &fm("version: 1\nkey: true", "")),
        ("10-deployment/domains.md", &fm("version: 1\nchangeability: hard", "")),
        ("10-deployment/rollback.md", &fm("version: 1", "")),
        ("11-production-operations/_phase.md", &fm("title: x\nnodes: [alerting, cost]", "")),
        ("11-production-operations/alerting.md", &fm("version: 1\nrequired_from: 10", "")),
        ("11-production-operations/cost.md", &fm("version: 1", "")),
    ]);
    let at = |stage: i64| run_check(&tree(&[("map/MAP.md", &fm(&format!("stage: {stage}"), ""))]), &blueprint);
    assert!(at(9).missed.is_empty());
    let launch = at(10);
    assert_eq!(launch.missed, ["10-deployment/backups", "10-deployment/domains", "11-production-operations/alerting"]);
    assert_eq!(launch.not_started, ["10-deployment/rollback", "11-production-operations/cost"]);
    // The phase is over: the rest of it is due too.
    assert_eq!((at(11).missed.len(), at(11).not_started), (4, vec!["11-production-operations/cost".to_string()]));
}

#[test]
fn features_leave_out_steps_the_product_does_not_need() {
    let blueprint = tree(&[
        ("_types.md", &fm("types: [web, cli]\nfeatures: [payments, email]", "")),
        ("08-implementation/_phase.md", &fm("title: x\nnodes: [api, payments, email-delivery]", "")),
        ("08-implementation/payments.md", &fm("version: 1\nneeds: [payments]", "")),
        ("08-implementation/email-delivery.md", &fm("version: 1\nneeds: [email]", "")),
    ]);
    let check = |meta: &str| run_check(&tree(&[("map/MAP.md", &fm(meta, "\n# x\n\nA thing.\n"))]), &blueprint);
    assert_eq!(check("stage: 9\ntypes: [cli]\nfeatures: [email]").missed, ["08-implementation/api", "08-implementation/email-delivery"]);
    assert_eq!(check("stage: 9\ntypes: [cli]\nfeatures: []").missed, ["08-implementation/api"]);
    let unset = check("stage: 9\ntypes: [cli]");
    assert_eq!(unset.missed.len(), 3);
    assert_eq!(unset.gaps, ["MAP: features is not set; list what the product does, any of: payments, email, or features: [] for none"]);
    assert_eq!(check("stage: 9\ntypes: [cli]\nfeatures: [crypto]").invalid, ["map/MAP.md: feature \"crypto\" is not one of payments, email"]);
}

#[test]
fn a_commit_or_branch_file_counts_only_when_git_has_it() {
    let blueprint = tree(&[("08-implementation/_phase.md", &fm("title: x\nnodes: [auth, api, jobs, queue]", ""))]);
    let done = |evidence: &str| fm("status: done", &format!("## Decision\nx\n## Evidence\n{evidence}"));
    let project = tree(&[]);
    let git = |args: &[&str]| assert!(std::process::Command::new("git").arg("-C").arg(&project).args(["-c", "user.name=t", "-c", "user.email=t@t"]).args(args).output().unwrap().status.success());
    git(&["init", "-q", "-b", "main"]);
    git(&["checkout", "-q", "-b", "production"]);
    std::fs::write(project.join("deployed.ts"), "").unwrap();
    git(&["add", "."]);
    git(&["commit", "-q", "-m", "x"]);
    let real = String::from_utf8(std::process::Command::new("git").arg("-C").arg(&project).args(["rev-parse", "--short", "HEAD"]).output().unwrap().stdout).unwrap();
    git(&["checkout", "-q", "-b", "work"]);
    git(&["rm", "-q", "deployed.ts"]);
    std::fs::create_dir_all(project.join("map/08-implementation")).unwrap();
    for (step, evidence) in [("auth", format!("- {}: login", real.trim())), ("api", "- 1234abc: made up".into()), ("jobs", "- production:deployed.ts".into()), ("queue", "- staging:deployed.ts".into())] {
        std::fs::write(project.join(format!("map/08-implementation/{step}.md")), done(&evidence)).unwrap();
    }
    std::fs::write(project.join("map/MAP.md"), fm("stage: 8", "")).unwrap();
    assert_eq!(sorted(run_check(&project, &blueprint).gaps), [
        "08-implementation/api: Evidence names no URL, commit, PR or existing file (a folder is not enough: name the file)",
        "08-implementation/queue: Evidence names no URL, commit, PR or existing file (a folder is not enough: name the file)",
    ]);
}

#[test]
fn a_repo_that_is_part_of_a_product_leaves_product_phases_to_its_map() {
    let blueprint = tree(&[
        ("01-idea/_phase.md", &fm("title: x\nlevel: product\nnodes: [problem]", "")),
        ("08-implementation/_phase.md", &fm("title: x\nnodes: [api]", "")),
    ]);
    let front = tree(&[("map/MAP.md", &fm("stage: 9", ""))]);
    let name = front.file_name().unwrap().to_string_lossy().into_owned();
    let check = |product: &str| run_check(&tree(&[("map/MAP.md", &fm(&format!("stage: 9\nproduct: ../{product}"), ""))]), &blueprint);
    let linked = check(&name);
    assert_eq!(linked.missed, ["08-implementation/api"]);
    assert!(linked.gaps.is_empty());
    assert_eq!(check("gone").gaps, ["MAP: product is ../gone, which has no map/MAP.md"]);
    assert_eq!(run_check(&tree(&[("map/MAP.md", &fm("stage: 9", ""))]), &blueprint).missed, ["01-idea/problem", "08-implementation/api"]);
}

/// A done step whose code changes after it was decided is CHANGED until its file is committed again.
#[test]
fn a_done_step_comes_back_when_its_code_changes() {
    let blueprint = tree(&[("08-implementation/_phase.md", &fm("title: x\nnodes: [auth, api, jobs, admin, billing, mail, search]", ""))]);
    let done = |evidence: &str| fm("status: done", &format!("## Decision\nx\n## Evidence\n{evidence}"));
    let project = tree(&[
        ("map/MAP.md", &fm("stage: 8", "")),
        ("map/08-implementation/auth.md", &done("- app/api/contact/route.ts:12\n- `src/roles.ts`")),
        ("map/08-implementation/api.md", &fm("status: done\nwatch: [src/api/]", "## Decision\nx\n## Evidence\n- src/api/one.ts\n- https://x.dev/src/roles.ts")),
        ("map/08-implementation/idea.md", &fm("status: done\ntitle: own", "## Decision\nx\n## Evidence\n- the pages in `src/api`")),
        ("map/08-implementation/jobs.md", &done("- src/jobs.ts")),
        ("map/08-implementation/admin.md", &fm("status: done\nwatch: [src/admin]", "## Decision\nx\n## Evidence\n- package.json")),
        ("map/08-implementation/billing.md", &fm("status: in-progress", "## Decision\nx\n## Evidence\n- src/roles.ts")),
        ("map/08-implementation/mail.md", &done("- src/mail.ts")),
        ("map/08-implementation/search.md", &done("- src/search.ts")),
        ("app/api/contact/route.ts", "a"), ("src/roles.ts", "a"), ("src/api/one.ts", "a"), ("src/jobs.ts", "a"),
        ("src/admin/page.ts", "a"), ("package.json", "{}"), ("src/mail.ts", "a"), ("src/search.ts", "a"),
    ]);
    let check = || sorted(run_check(&project, &blueprint).changed);
    assert!(check().is_empty(), "not a git repository yet: nothing to compare with");
    let git = |args: &[&str]| assert!(std::process::Command::new("git").arg("-C").arg(&project).args(["-c", "user.name=t", "-c", "user.email=t@t"]).args(args).output().unwrap().status.success());
    let write = |file: &str, text: &str| std::fs::write(project.join(file), text).unwrap();
    let commit = |message: &str| { git(&["add", "-A"]); git(&["commit", "-q", "-m", message]); };
    git(&["init", "-q", "-b", "main"]);
    commit("decide everything");
    assert!(check().is_empty(), "decided and untouched since");

    write("src/roles.ts", "b"); // auth names it in backticks; billing is only in progress; api's mention is a link
    write("src/api/two.ts", "b"); // a new file in a folder api names
    write("package.json", "{\"b\":1}"); // admin watches src/admin, not its Evidence
    std::fs::remove_file(project.join("src/jobs.ts")).unwrap(); // deleting the code is a change too
    write("src/search.ts", "b");
    write("map/08-implementation/search.md", &done("- src/search.ts\n- still holds after the rename")); // changed together with its code
    commit("roles, a route, deps, drop jobs");
    write("src/roles.ts", "c");
    commit("more roles");
    write("src/mail.ts", "uncommitted");
    assert_eq!(check(), [
        "08-implementation/api: src/api changed in 1 commit since it was decided",
        "08-implementation/auth: src/roles.ts changed in 2 commits since it was decided",
        "08-implementation/jobs: src/jobs.ts changed in 1 commit since it was decided",
        "08-implementation/mail: src/mail.ts has uncommitted changes",
    ]);
    assert!(run_check(&project, &blueprint).failing());

    write("map/08-implementation/auth.md", &done("- src/roles.ts\n## Notes\nRe-read after the new roles: still holds.")); // rewriting the step clears it at once
    git(&["checkout", "-q", "src/mail.ts"]);
    assert_eq!(check().len(), 2, "api and jobs are left");
    commit("auth re-read");
    write("src/admin/page.ts", "b");
    commit("admin page");
    assert_eq!(check(), [
        "08-implementation/admin: src/admin changed in 1 commit since it was decided",
        "08-implementation/api: src/api changed in 1 commit since it was decided",
        "08-implementation/jobs: src/jobs.ts changed in 1 commit since it was decided",
    ]);

    // A path that leads out of the project is followed by nobody, and hides nothing of the others.
    write("map/08-implementation/search.md", &fm("status: done\nwatch: [src/../.., /src/search.ts]", "## Decision\nx"));
    commit("search looks outside");
    assert_eq!(check().len(), 3);
    assert!(run_check(&project, &blueprint).gaps.contains(&"08-implementation/search: watch names src/../.., which is not in the project".to_string()));
    write("src/search.ts", "c");
    commit("search again");
    assert!(check().contains(&"08-implementation/search: src/search.ts changed in 1 commit since it was decided".to_string()), "{:?}", check());
}

/// The step was decided on one branch while the code changed on another: merged, the step never saw that change.
#[test]
fn a_change_merged_from_another_branch_counts_and_a_map_in_a_subfolder_works() {
    let blueprint = tree(&[("08-implementation/_phase.md", &fm("title: x\nnodes: [auth]", ""))]);
    let repo = tree(&[
        ("web/map/MAP.md", &fm("stage: 8", "")),
        ("web/map/08-implementation/auth.md", &fm("status: done", "## Decision\nx\n## Evidence\n- src/روابط.ts")),
        ("web/src/روابط.ts", "a"),
        ("README.md", "x"),
    ]);
    let git = |args: &[&str]| assert!(std::process::Command::new("git").arg("-C").arg(&repo).args(["-c", "user.name=t", "-c", "user.email=t@t"]).args(args).output().unwrap().status.success());
    git(&["init", "-q", "-b", "main"]);
    git(&["add", "-A"]);
    git(&["commit", "-q", "-m", "start"]);
    git(&["checkout", "-q", "-b", "roles"]);
    std::fs::write(repo.join("web/src/روابط.ts"), "b").unwrap();
    git(&["commit", "-q", "-am", "new roles"]);
    git(&["checkout", "-q", "main"]);
    std::fs::write(repo.join("web/map/08-implementation/auth.md"), fm("status: done", "## Decision\ny\n## Evidence\n- src/روابط.ts")).unwrap();
    git(&["commit", "-q", "-am", "auth decided again"]);
    git(&["merge", "-q", "--no-edit", "roles"]);
    let web = repo.join("web");
    assert_eq!(run_check(&web, &blueprint).changed, ["08-implementation/auth: src/روابط.ts changed in 1 commit since it was decided"]);
}

#[test]
fn a_static_site_drops_the_backend_steps_and_accounts_keep_them() {
    let blueprint = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("blueprint");
    let open = |features: &str| {
        let project = tree(&[("map/MAP.md", &fm(&format!("stage: 14\ntypes: [web]\nfeatures: {features}"), "\n# x\n\nA thing.\n"))]);
        let report = run_check(&project, &blueprint);
        report.missed.into_iter().chain(report.behind).chain(report.not_started).collect::<Vec<_>>()
    };
    let gated = ["08-implementation/backend", "08-implementation/database", "10-deployment/backups", "11-production-operations/logs"];
    let static_site = open("[]");
    assert!(gated.iter().all(|s| !static_site.iter().any(|o| o == s)), "{static_site:?}");
    assert!(static_site.iter().any(|o| o == "11-production-operations/availability"));
    // A form's server function keeps no data, and an app that works offline has no server.
    for (features, kept) in [("[backend, database]", [true; 4]), ("[accounts]", [true; 4]), ("[user-content]", [true; 4]), ("[backend]", [true, false, false, true]), ("[database]", [false, true, true, false])] {
        let with = open(features);
        assert_eq!(gated.map(|s| with.iter().any(|o| o == s)), kept, "{features}");
    }
}

/// What the history-shape trial found: a renamed evidence file, a change made only inside a merge,
/// `watch: [.]`, a renamed step folder, and a shallow clone.
#[test]
fn renames_merges_the_whole_repo_and_shallow_clones() {
    let blueprint = tree(&[
        ("08-implementation/_phase.md", &fm("title: x\nnodes: [auth, all]", "")),
        ("09-quality/_phase.md", &fm("title: x\nnodes: [tests]", "")),
    ]);
    let done = |evidence: &str| fm("status: done", &format!("## Decision\nx\n## Evidence\n{evidence}"));
    let project = tree(&[
        ("map/MAP.md", &fm("stage: 9", "")),
        ("map/08-implementation/auth.md", &done("- src/roles.ts")),
        ("map/08-implementation/all.md", &fm("status: done\nwatch: [., src/*.ts]", "## Decision\nx\n## Evidence\n- 0000000")),
        ("map/09-quality/tests.md", &done("- src/test.ts")),
        ("src/roles.ts", "a"), ("src/test.ts", "a"), ("other", "a"),
    ]);
    let git = |args: &[&str]| assert!(std::process::Command::new("git").arg("-C").arg(&project).args(["-c", "user.name=t", "-c", "user.email=t@t"]).args(args).output().unwrap().status.success(), "{args:?}");
    let check = || sorted(run_check(&project, &blueprint).changed);
    git(&["init", "-q", "-b", "main"]);
    git(&["add", "-A"]);
    git(&["commit", "-q", "-m", "start"]);
    assert!(run_check(&project, &blueprint).gaps.contains(&"08-implementation/all: watch names src/*.ts, which is not in the project".to_string()));

    git(&["mv", "src/roles.ts", "src/access.ts"]); // the file auth follows is gone under its old name
    git(&["commit", "-q", "-m", "rename"]);
    std::fs::write(project.join("src/test.ts"), "b").unwrap();
    git(&["commit", "-q", "-am", "tests"]);
    git(&["mv", "map/09-quality/tests.md", "map/09-quality/moved.md"]); // moving a step is not deciding it again
    git(&["commit", "-q", "-m", "move the step"]);
    git(&["mv", "map/09-quality/moved.md", "map/09-quality/tests.md"]);
    git(&["commit", "-q", "-m", "and back"]);
    assert_eq!(check(), [
        "08-implementation/all: the project changed in 2 commits since it was decided",
        "08-implementation/auth: src/roles.ts changed in 1 commit since it was decided",
        "09-quality/tests: src/test.ts changed in 1 commit since it was decided",
    ]);

    // Decide again, then change the code only inside a merge commit.
    git(&["add", "-A"]);
    for step in ["08-implementation/auth", "08-implementation/all", "09-quality/tests"] {
        std::fs::write(project.join(format!("map/{step}.md")), done("- src/access.ts\n## Notes\nre-read")).unwrap();
    }
    git(&["commit", "-q", "-am", "decide again"]);
    git(&["checkout", "-q", "-b", "side"]);
    std::fs::write(project.join("other"), "b").unwrap();
    git(&["commit", "-q", "-am", "side"]);
    git(&["checkout", "-q", "main"]);
    std::fs::write(project.join("src/test.ts"), "c").unwrap();
    git(&["commit", "-q", "-am", "main"]);
    git(&["merge", "-q", "--no-edit", "side"]);
    std::fs::write(project.join("src/access.ts"), "evil").unwrap();
    git(&["commit", "-q", "-a", "--amend", "--no-edit"]);
    assert!(check().iter().any(|c| c.starts_with("08-implementation/auth: src/access.ts changed in 1 commit")), "{:?}", check());

    let shallow = tree(&[]).join("c");
    assert!(std::process::Command::new("git").args(["clone", "-q", "--depth", "1", &format!("file://{}", project.display())]).arg(&shallow).output().unwrap().status.success());
    let report = run_check(&shallow, &blueprint);
    assert!(report.changed.is_empty());
    assert!(report.gaps.iter().any(|g| g.contains("only part of the git history")), "{:?}", report.gaps);
    assert!(report.next(&Blueprint::load(&blueprint)).unwrap().action.starts_with("this clone has only part"));
}

/// A formatting commit the project lists in .git-blame-ignore-revs does not reopen anything.
#[test]
fn commits_listed_for_blame_to_ignore_are_not_changes() {
    let blueprint = tree(&[("08-implementation/_phase.md", &fm("title: x\nnodes: [auth]", ""))]);
    let project = tree(&[
        ("map/MAP.md", &fm("stage: 8", "")),
        ("map/08-implementation/auth.md", &fm("status: done", "## Decision\nx\n## Evidence\n- src/roles.ts")),
        ("src/roles.ts", "a"),
    ]);
    let git = |args: &[&str]| String::from_utf8(std::process::Command::new("git").arg("-C").arg(&project).args(["-c", "user.name=t", "-c", "user.email=t@t"]).args(args).output().unwrap().stdout).unwrap();
    git(&["init", "-q", "-b", "main"]);
    git(&["add", "-A"]);
    git(&["commit", "-q", "-m", "start"]);
    std::fs::write(project.join("src/roles.ts"), "a\n").unwrap();
    git(&["commit", "-q", "-am", "format everything"]);
    let format = git(&["rev-parse", "HEAD"]);
    std::fs::write(project.join(".git-blame-ignore-revs"), format!("# formatting\n{format}")).unwrap();
    git(&["add", "-A"]);
    git(&["commit", "-q", "-m", "ignore the formatting commit"]);
    assert!(run_check(&project, &blueprint).changed.is_empty());
    std::fs::write(project.join("src/roles.ts"), "b\n").unwrap();
    git(&["commit", "-q", "-am", "a real change"]);
    assert_eq!(run_check(&project, &blueprint).changed, ["08-implementation/auth: src/roles.ts changed in 1 commit since it was decided"]);
}

#[test]
fn with_review_all_a_decided_step_needs_a_fresh_review_by_someone_else() {
    let blueprint = tree(&[
        ("08-implementation/_phase.md", &fm("title: x\nnodes: [auth, api, admin, email, search, cache, scaling]", "")),
        ("08-implementation/auth.md", &fm("version: 1\nkey: true", "## Done when\n\n- Sessions expire.\n- Roles are checked on the server.")),
        ("08-implementation/scaling.md", &fm("version: 1", "## Done when\n\n- The decision and its reason are written.")),
    ]);
    let step = |by: &str, review: &str| fm(&format!("status: done{by}"), &format!("## Decision\nx\n## Evidence\nsrc/a.ts\n## Review\n{review}"));
    let good = "By reviewer, on abc123.\n\n- Holds: the Decision. Checked: no other session code in src/.\n- Holds: Sessions expire. Checked: src/a.ts.\n- Holds: Roles are checked on the server. Checked: npm test.";
    let project = tree(&[
        ("map/MAP.md", &fm("stage: 8\nreview: all", "")),
        ("map/08-implementation/auth.md", &step("\nby: worker", good)),
        ("map/08-implementation/api.md", &fm("status: done\nby: worker", "## Decision\nx\n## Evidence\nsrc/a.ts")),
        ("map/08-implementation/admin.md", &step("\nby: worker", "By Worker.\n- Holds: it works. Checked: src/a.ts.")),
        ("map/08-implementation/email.md", &step("", "By reviewer.\n- Holds: it works. Checked: src/a.ts.")),
        ("map/08-implementation/search.md", &step("\nby: worker", "By reviewer.\n- Holds: the Decision. Checked:\n- Fails: no index. Checked: src/a.ts.")),
        ("map/08-implementation/cache.md", &fm("status: n/a\nkey: true\nby: worker", "## Decision\nno cache\n## Review\nBy reviewer.\n- Fails: the reason holds. Checked: src/a.ts.")),
        // Leaving out a step nobody is hurt by waits for nobody.
        ("map/08-implementation/jobs.md", &fm("status: n/a", "## Decision\nno jobs")),
        // Quotes a Done when line that starts with "The decision": it says nothing about the Decision itself.
        ("map/08-implementation/scaling.md", &step("\nby: worker", "By reviewer.\n- Holds: The decision and its reason are written. Checked: src/a.ts.")),
        ("src/a.ts", ""),
    ]);
    // Not in git yet: the review is as new as the rest.
    assert_eq!(sorted(run_check(&project, &blueprint).unreviewed), [
        "08-implementation/admin: reviewed by its own author, worker",
        "08-implementation/api: done with no review",
        "08-implementation/cache: review fails: Fails: the reason holds. Checked: src/a.ts.",
        "08-implementation/email: names no author; add by: with who did the work",
        "08-implementation/scaling: review has no Holds or Fails line for \"the Decision\"",
        "08-implementation/search: review line says nothing was checked: - Holds: the Decision. Checked:",
    ]);
    for id in ["api", "admin", "email", "search", "cache", "scaling", "jobs"] {
        std::fs::remove_file(project.join(format!("map/08-implementation/{id}.md"))).unwrap();
    }
    let auth = project.join("map/08-implementation/auth.md");
    // The Decision and each Done when line need their own line; the same line twice is still one line checked.
    let decision = "- Fails: **the Decision**, src/b.ts has its own sessions. Checked: src/.";
    let sessions = "- Holds: Sessions expire. Checked: src/a.ts.";
    for (lines, problem) in [
        (format!("{sessions}\n- Holds: Roles are checked on the server. Checked: npm test."), "no Holds or Fails line for \"the Decision\""),
        (format!("{decision}\n{sessions}"), "no Holds or Fails line for \"Roles are checked on the server.\""),
        (format!("{sessions}\n{sessions}"), "no Holds or Fails line for \"the Decision\", \"Roles are checked on the server.\""),
        ("Looks fine.".into(), "no Holds or Fails line"),
    ] {
        std::fs::write(&auth, step("\nby: worker", &format!("By reviewer.\n{lines}"))).unwrap();
        assert_eq!(run_check(&project, &blueprint).unreviewed, [format!("08-implementation/auth: review has {problem}")]);
    }
    std::fs::write(&auth, step("\nby: worker", good)).unwrap();

    let git = |args: &[&str]| String::from_utf8(std::process::Command::new("git").arg("-C").arg(&project).args(["-c", "user.name=t", "-c", "user.email=t@t"]).args(args).output().unwrap().stdout).unwrap();
    git(&["init", "-q", "-b", "main"]);
    git(&["add", "-A"]);
    // Work and review in one commit: the review cannot be told from the work.
    git(&["commit", "-q", "-m", "auth with a review"]);
    assert_eq!(run_check(&project, &blueprint).unreviewed, ["08-implementation/auth: reviewed in the same change as the work; commit the work, then the review"]);
    std::fs::write(&auth, step("\nby: worker", &good.replace("abc123", "abc000"))).unwrap();
    git(&["commit", "-q", "-am", "review auth"]);
    assert!(run_check(&project, &blueprint).unreviewed.is_empty());
    // The worker changes the decision after the review: uncommitted, then committed, it no longer counts.
    let edited = std::fs::read_to_string(&auth).unwrap().replace("## Decision\nx", "## Decision\ny");
    std::fs::write(&auth, &edited).unwrap();
    assert_eq!(run_check(&project, &blueprint).unreviewed, ["08-implementation/auth: changed after its review"]);
    git(&["commit", "-q", "-am", "change the decision"]);
    assert_eq!(run_check(&project, &blueprint).unreviewed, ["08-implementation/auth: changed after its review"]);
    // Touching the review in the same commit as the work does not hide the work.
    let sneaky = edited.replace("## Decision\ny", "## Decision\nz").replace("on abc000", "on abc124");
    std::fs::write(&auth, &sneaky).unwrap();
    git(&["commit", "-q", "-am", "change it and the review"]);
    assert_eq!(run_check(&project, &blueprint).unreviewed, ["08-implementation/auth: reviewed in the same change as the work; commit the work, then the review"]);
    // A new review, committed on its own: it counts again.
    let reviewed = sneaky.replace("on abc124", "on def456");
    std::fs::write(&auth, &reviewed).unwrap();
    git(&["commit", "-q", "-am", "review again"]);
    assert!(run_check(&project, &blueprint).unreviewed.is_empty());
    // Whatever the reader's own git settings make a diff look like.
    for (key, value) in [("diff.noprefix", "true"), ("diff.mnemonicPrefix", "true"), ("color.ui", "always"), ("color.diff", "always"), ("diff.external", "true")] {
        git(&["config", key, value]);
        assert!(run_check(&project, &blueprint).unreviewed.is_empty(), "{key}: {:?}", run_check(&project, &blueprint).unreviewed);
        git(&["config", "--unset", key]);
    }
    // A review on a branch, merged with a change to the step the branch never saw: the review does not cover it.
    git(&["branch", "side"]);
    std::fs::write(&auth, reviewed.replace("## Decision\nz", "## Decision\nz2")).unwrap();
    git(&["commit", "-q", "-am", "work on main"]);
    git(&["checkout", "-q", "side"]);
    std::fs::write(&auth, reviewed.replace("on def456", "on side99")).unwrap();
    git(&["commit", "-q", "-am", "review on a branch"]);
    git(&["checkout", "-q", "main"]);
    git(&["merge", "-q", "--no-edit", "side"]);
    assert!(std::fs::read_to_string(&auth).unwrap().contains("z2") && std::fs::read_to_string(&auth).unwrap().contains("side99"));
    assert_eq!(run_check(&project, &blueprint).unreviewed, ["08-implementation/auth: changed after its review"]);
    std::fs::write(&auth, reviewed.replace("## Decision\nz", "## Decision\nz2").replace("on def456", "on merged")).unwrap();
    git(&["commit", "-q", "-am", "review after the merge"]);
    assert!(run_check(&project, &blueprint).unreviewed.is_empty());

    // key: only steps marked key or hard to change; and a value it does not know is a gap.
    std::fs::write(project.join("map/MAP.md"), fm("stage: 8\nreview: key", "")).unwrap();
    std::fs::write(project.join("map/08-implementation/api.md"), fm("status: done\nby: worker", "## Decision\nx\n## Evidence\nsrc/a.ts")).unwrap();
    std::fs::write(project.join("map/08-implementation/admin.md"), fm("status: done\nby: worker\nkey: true", "## Decision\nx\n## Evidence\nsrc/a.ts")).unwrap();
    assert_eq!(run_check(&project, &blueprint).unreviewed, ["08-implementation/admin: done with no review"]);
    std::fs::write(project.join("map/MAP.md"), fm("stage: 8\nreview: yes", "")).unwrap();
    let report = run_check(&project, &blueprint);
    assert!(report.unreviewed.is_empty());
    assert!(report.gaps.iter().any(|g| g.starts_with("MAP: review is \"yes\"")), "{:?}", report.gaps);
}

#[test]
fn a_done_step_shows_each_done_when_line_holding() {
    let blueprint = tree(&[
        ("08-implementation/_phase.md", &fm("title: x\nnodes: [auth, api, admin]", "")),
        ("08-implementation/auth.md", &fm("version: 1", "## Done when\n\n- Sessions expire.\n- Roles are checked on the server.")),
        ("08-implementation/api.md", &fm("version: 1", "## Done when\n\n- Errors say what to do.")),
        ("08-implementation/admin.md", &fm("version: 1", "## Done when\n\n- Only admins get in.")),
    ]);
    let done = |evidence: &str| fm("status: done\nguidance: 1", &format!("## Decision\nx\n## Evidence\n{evidence}"));
    let project = tree(&[
        ("map/MAP.md", &fm("stage: 8", "")),
        // A file that exists is not proof that the step holds.
        ("map/08-implementation/auth.md", &done("- src/a.ts\n- Holds: Sessions expire. Checked: src/a.ts.")),
        ("map/08-implementation/api.md", &done("- Holds: Errors say what to do. Checked: src/a.ts and npm test.")),
        ("map/08-implementation/admin.md", &done("- Holds: Only admins get in. Checked: src/a.ts.\n- Fails: admins are not checked on the server.")),
        ("src/a.ts", ""),
    ]);
    assert_eq!(sorted(run_check(&project, &blueprint).gaps), [
        "08-implementation/admin: done, but its Evidence says a Done when line fails (Fails: admins are not checked on the server.); fix it, or set it back to in-progress",
        "08-implementation/auth: done, but its Evidence shows 1 of its 2 Done when lines holding; quote each of these in its own line, - Holds: <line>. Checked: <file or command>: \"Roles are checked on the server.\"",
    ]);
}

#[test]
fn each_done_when_line_needs_its_own_holds_line_quoting_it() {
    let blueprint = tree(&[
        ("08-implementation/_phase.md", &fm("title: x\nnodes: [junk, quoted, missing, both, flipped]", "")),
        ("08-implementation/junk.md", &fm("version: 1", "## Done when\n\n- Sessions expire.\n- Roles are checked on the server.")),
        // Wrapped over two lines, with markdown, as the blueprint writes them.
        ("08-implementation/quoted.md", &fm("version: 1", "## Done when\n\n- Every role is ==checked on the server==, not only\n  in the `page`.\n- Sessions expire.")),
        ("08-implementation/missing.md", &fm("version: 1", "## Done when\n\n- Sessions expire.\n- A user who asks to delete their account has every record of theirs removed or made anonymous.")),
        ("08-implementation/both.md", &fm("version: 1", "## Done when\n\n- Sessions expire.\n- Roles are checked on the server.")),
        ("08-implementation/flipped.md", &fm("version: 1", "## Done when\n\n- Sessions expire.\n- Old builds keep working and do not break when the schema of the database changes.")),
    ]);
    let done = |evidence: &str| fm("status: done\nguidance: 1", &format!("## Decision\nx\n## Evidence\nsrc/a.ts\n{evidence}"));
    let project = tree(&[
        ("map/MAP.md", &fm("stage: 8", "")),
        ("map/08-implementation/junk.md", &done("- Holds: it works. Checked: src/a.ts.\n- Holds: it works. Checked: src/a.ts.")),
        ("map/08-implementation/quoted.md", &done("- Holds: sessions EXPIRE! Checked: src/a.ts.\n- Holds: every role is checked on the server not only in the page —\n  Checked: src/a.ts.")),
        ("map/08-implementation/missing.md", &done("- Holds: Sessions expire. Checked: src/a.ts.")),
        // One line quoting two covers only one.
        ("map/08-implementation/both.md", &done("- Holds: Sessions expire. Roles are checked on the server. Checked: src/a.ts.")),
        // A dropped "not" turns the line around, and a Checked: with nothing after it checks nothing.
        ("map/08-implementation/flipped.md", &done("- Holds: Sessions expire. Checked:\n- Holds: Old builds keep working and do break when the schema of the database changes. Checked: src/a.ts.")),
        ("src/a.ts", ""),
    ]);
    let gap = |id: &str, shown: usize, lines: &str| format!("08-implementation/{id}: done, but its Evidence shows {shown} of its 2 Done when lines holding; quote each of these in its own line, - Holds: <line>. Checked: <file or command>: {lines}");
    assert_eq!(sorted(run_check(&project, &blueprint).gaps), [
        gap("both", 1, "\"Roles are checked on the server.\""),
        gap("flipped", 0, "\"Sessions expire.\", \"Old builds keep working and do not break when the schema of...\""),
        gap("junk", 0, "\"Sessions expire.\", \"Roles are checked on the server.\""),
        gap("missing", 1, "\"A user who asks to delete their account has every record of...\""),
    ]);
}

#[test]
fn the_catalog_shows_the_tools_that_suit_the_project_and_next_points_at_them() {
    let root = tree(&[
        ("blueprint/09-quality/_phase.md", &fm("title: x\nnodes: [security-testing, unit-testing]", "")),
        ("blueprint/09-quality/security-testing.md", &fm("version: 1", "")),
        ("blueprint/09-quality/unit-testing.md", &fm("version: 1", "")),
        ("catalog/09-quality/security-testing.md", "# Security testing\n\n- **Any**: for all. Fits when: always. https://a.dev\n- **Web** (web, service): for sites. Fits when: a site. https://b.dev\n- **Phone** (mobile): for apps. Fits when: an app. https://c.dev\n"),
    ]);
    let blueprint = Blueprint::load(&root.join("blueprint"));
    let names = |types: &[&str]| blueprint.catalog("09-quality/security-testing", &types.iter().map(|t| t.to_string()).collect::<Vec<_>>()).len();
    assert_eq!((names(&["web"]), names(&["mobile", "web"]), names(&["cli"]), names(&[])), (2, 3, 1, 3));
    assert!(blueprint.catalog("09-quality/unit-testing", &[]).is_empty());

    let project = tree(&[("map/MAP.md", &fm("stage: 10", ""))]);
    let report = run_check(&project, &root.join("blueprint"));
    let next = report.next(&blueprint).unwrap();
    assert_eq!(next.step, "09-quality/security-testing");
    assert!(next.action.contains("offer the user the two or three tools that fit the project from `nomiss skill catalog/09-quality/security-testing`"), "{}", next.action);
    std::fs::create_dir_all(project.join("map/09-quality")).unwrap();
    std::fs::write(project.join("map/09-quality/security-testing.md"), fm("status: in-progress\nguidance: 1", "## Decision\nx")).unwrap();
    let next = run_check(&project, &root.join("blueprint")).next(&blueprint).unwrap();
    assert_eq!(next.step, "09-quality/unit-testing");
    assert!(!next.action.contains("catalog"), "{}", next.action);
}

#[test]
fn a_step_left_with_merge_conflict_markers_is_invalid() {
    let blueprint = tree(&[("01-idea/_phase.md", &fm("title: x\nnodes: [problem]", ""))]);
    let project = tree(&[
        ("map/MAP.md", &fm("stage: 1", "")),
        ("map/01-idea/problem.md", &fm("status: in-progress", "## Decision\n<<<<<<< HEAD\nSolo founders.\n=======\nSmall teams.\n>>>>>>> be61d3e\n")),
    ]);
    assert_eq!(run_check(&project, &blueprint).invalid, ["map/01-idea/problem.md: an unresolved merge conflict: keep the right text and delete the <<<<<<<, ======= and >>>>>>> lines"]);
}

#[test]
fn a_step_decided_on_newer_guidance_than_this_nomiss_has_warns_without_failing() {
    let blueprint = tree(&[
        ("01-idea/_phase.md", &fm("title: x\nnodes: [problem]", "")),
        ("01-idea/problem.md", &fm("title: Problem\nversion: 2", "## Done when\n- x")),
    ]);
    let project = tree(&[
        ("map/MAP.md", &fm("stage: 1", "")),
        ("map/01-idea/problem.md", &fm("status: in-progress\nguidance: 3", "## Decision\nx\n## Tasks\n- y")),
    ]);
    let report = run_check(&project, &blueprint);
    assert_eq!(report.older, ["01-idea/problem (decided on v3, this nomiss has v2)"]);
    assert!(report.stale.is_empty() && !report.failing() && !report.is_clean());
}

#[test]
fn a_release_also_waits_for_unsettled_steps_in_reached_phases() {
    let blueprint = tree(&[
        ("06-architecture/_phase.md", &fm("title: x\nnodes: [stack]", "")),
        ("06-architecture/stack.md", &fm("version: 1\nchangeability: hard", "")),
        ("10-deployment/_phase.md", &fm("title: x\nnodes: [backups, rollback, dns, tls, cdn]", "")),
        ("10-deployment/backups.md", &fm("version: 1\nkey: first", "")),
        ("11-production-operations/_phase.md", &fm("title: x\nnodes: [logs]", "")),
        ("11-production-operations/logs.md", &fm("version: 1", "")),
    ]);
    let step = |status: &str| fm(&format!("status: {status}\nguidance: 1"), "## Decision\nx\n## Tasks\n- [ ] Try a restore.\n- [x] Turn on backups.");
    let project = |backups: &str| tree(&[
        ("map/MAP.md", &fm("stage: 10", "")),
        ("map/06-architecture/stack.md", &step("in-progress")),
        ("map/10-deployment/backups.md", &step(backups)),
        ("map/10-deployment/cdn.md", &step("in-progress")),
        ("map/10-deployment/dns.md", &step("not-started")),
        ("map/10-deployment/rollback.md", &step("deferred")),
        ("map/10-deployment/tls.md", &step("n/a")),
        ("map/11-production-operations/logs.md", &step("in-progress")),
    ]);
    let run = |dir: &std::path::Path| release(&Blueprint::load(&blueprint), &Project::load(dir));

    let open = project("in-progress");
    let (loaded, report) = (Blueprint::load(&blueprint), run_check(&open, &blueprint));
    // Work under way fails nothing, and its tasks are shown, the ones that hurt most first.
    assert!(!report.failing() && !report.is_clean());
    let left = |id: &str| (id.to_string(), vec!["Try a restore.".to_string()]);
    assert_eq!(report.open, [left("10-deployment/backups"), left("06-architecture/stack"), left("10-deployment/cdn"), left("11-production-operations/logs")]);
    let next = report.next(&loaded).unwrap();
    assert_eq!((next.step.as_str(), next.action.as_str()), ("10-deployment/backups", "in map/10-deployment/backups.md, still to do: Try a restore."));
    let report = run(&open);
    assert!(report.failing());
    assert_eq!(report.unfinished, ["10-deployment/backups (in-progress, 1 open task)"]);
    assert_eq!(report.not_started, ["10-deployment/dns"]);
    let next = report.next(&loaded).unwrap();
    assert!(next.step == "10-deployment/backups" && next.action.contains("before the release, starting with \"Try a restore.\", until every Done when line"), "{}", next.action);

    for settled in ["done", "deferred", "n/a"] {
        assert!(!run(&project(settled)).unfinished.iter().any(|entry| entry.contains("backups")), "{settled}");
    }
}

#[test]
fn a_release_is_judged_at_deployment_whatever_the_stage_says() {
    let blueprint = tree(&[
        ("01-idea/_phase.md", &fm("title: x\nnodes: [problem]", "")),
        ("01-idea/problem.md", &fm("version: 1\nchangeability: hard", "")),
        ("06-architecture/_phase.md", &fm("title: x\nnodes: [stack]", "")),
        ("06-architecture/stack.md", &fm("version: 1\nchangeability: hard", "")),
        ("10-deployment/_phase.md", &fm("title: x\nnodes: [backups, cdn, dns, rollback]", "")),
        ("10-deployment/backups.md", &fm("version: 1\nkey: true", "")),
        ("10-deployment/dns.md", &fm("version: 1\nkey: true", "")),
        ("10-deployment/rollback.md", &fm("version: 1\nkey: true", "")),
        ("11-production-operations/_phase.md", &fm("title: x\nnodes: [alerting, cost]", "")),
        ("11-production-operations/alerting.md", &fm("version: 1\nkey: true\nrequired_from: 10", "")),
        ("11-production-operations/cost.md", &fm("version: 1\nkey: true", "")),
        ("12-analytics-feedback/_phase.md", &fm("title: x\nnodes: [events]", "")),
        ("13-growth/_phase.md", &fm("title: x\nnodes: [seo]", "")),
    ]);
    let project = tree(&[
        ("map/MAP.md", &fm("stage: 8", "")),
        ("map/06-architecture/stack.md", &fm("status: done", "## Decision\nx\n## Evidence\nhttps://x.dev")),
        ("map/10-deployment/rollback.md", &fm("status: deferred", "## Decision\nRedeploy the **last build** by hand. Write a runbook once there are two deploys a week.")),
        // Not readable as a status: invalid says so, once.
        ("map/10-deployment/dns.md", &fm("status: Done", "## Decision\nx")),
        ("map/12-analytics-feedback/_phase.md", "---\nstatus: skipped\n---\n"),
        ("map/13-growth/_phase.md", "---\nstatus: skipped\n---\n\nAn internal tool, nothing to grow.\n"),
    ]);
    assert_eq!(run_check(&project, &blueprint).missed, ["01-idea/problem"]);

    // Opened or not, every step up to deployment that hurts when skipped is in one list; the rest stay where they were.
    let blueprint = Blueprint::load(&blueprint);
    let mut report = release(&blueprint, &Project::load(&project));
    assert_eq!(report.unfinished, ["10-deployment/backups (not opened)", "11-production-operations/alerting (not opened)"]);
    assert!(report.missed == ["01-idea/problem"] && report.failing());
    assert_eq!(std::mem::take(&mut report.invalid).len(), 1);
    assert_eq!(report.not_started, ["10-deployment/cdn", "11-production-operations/cost"]);
    let next = report.next(&blueprint).unwrap();
    assert_eq!(next.step, "10-deployment/backups");
    assert!(next.action.starts_with("write map/10-deployment/backups.md before the release"), "{}", next.action);
    // What was decided away is shown, and fails nothing.
    assert_eq!(report.set_aside, [
        "10-deployment/rollback (deferred): Redeploy the last build by hand",
        "12-analytics-feedback (phase skipped): no reason written; write it in map/12-analytics-feedback/_phase.md from what the project is, without asking",
        "13-growth (phase skipped): An internal tool, nothing to grow",
        "MAP (no review): nobody but its author has checked any step",
    ]);
}

#[test]
fn what_does_the_most_damage_when_skipped_comes_first() {
    let blueprint = tree(&[
        ("02-discovery/_phase.md", &fm("title: x\nnodes: [risks]", "")),
        ("06-architecture/_phase.md", &fm("title: x\nnodes: [cache, stack]", "")),
        ("06-architecture/stack.md", &fm("version: 1\nchangeability: hard", "")),
        ("07-foundations/_phase.md", &fm("title: x\nnodes: [secrets, style]", "")),
        ("07-foundations/secrets.md", &fm("version: 1\nkey: true", "")),
        ("09-quality/_phase.md", &fm("title: x\nnodes: [access, load]", "")),
        ("09-quality/access.md", &fm("version: 1\nkey: first", "")),
    ]);
    let project = tree(&[
        ("map/MAP.md", &fm("stage: 8", "")),
        ("map/07-foundations/secrets.md", &fm("status: not-started", "## Tasks\n- Rotate the key.")),
    ]);
    let loaded = Blueprint::load(&blueprint);
    let next = || run_check(&project, &blueprint).next(&loaded).unwrap().step;
    let report = run_check(&project, &blueprint);
    assert_eq!(report.key, ["09-quality/access", "07-foundations/secrets"]);
    // Hard to change later comes next: it hurts nobody, but waiting makes it dearer.
    assert_eq!(report.missed, ["06-architecture/stack", "02-discovery/risks", "06-architecture/cache", "07-foundations/style"]);
    // Overdue is due: its tasks show too.
    assert_eq!(report.open, [("07-foundations/secrets".to_string(), vec!["Rotate the key.".to_string()])]);
    assert_eq!(next(), "07-foundations/secrets");
    // A hole already found in a step that lets someone in comes before what nobody opened, unless it waits on something else.
    let access = project.join("map/09-quality/access.md");
    std::fs::create_dir_all(access.parent().unwrap()).unwrap();
    for (status, first) in [("in-progress", "09-quality/access"), ("blocked", "07-foundations/secrets")] {
        std::fs::write(&access, fm(&format!("status: {status}"), "## Tasks\n- Anyone can read any order.")).unwrap();
        assert_eq!(next(), first, "{status}");
    }
    std::fs::remove_file(access).unwrap();
    std::fs::write(project.join("map/07-foundations/secrets.md"), fm("status: deferred", "## Decision\nx")).unwrap();
    assert_eq!(next(), "06-architecture/stack");
    // Nothing waiting: the earliest phase ahead, its key step first.
    std::fs::write(project.join("map/MAP.md"), fm("stage: 1", "")).unwrap();
    for id in ["02-discovery/risks", "06-architecture/stack", "06-architecture/cache", "07-foundations/style"] {
        let file = project.join(format!("map/{id}.md"));
        std::fs::create_dir_all(file.parent().unwrap()).unwrap();
        std::fs::write(file, fm("status: n/a", "## Decision\nx")).unwrap();
    }
    assert_eq!(next(), "09-quality/access");
}

const GROWS: [(&str, &str); 9] = [
    ("_types.md", "---\ntypes: [web, cli]\nfeatures: [payments, email]\nsituations: [users, public, team]\n---\n\n## Situation\n\n- **users**: others use it.\n- **team**: more than one builds it.\n"),
    ("07-foundations/_phase.md", "---\ntitle: x\nnodes: [secrets, branching, style, setup]\n---\n"),
    ("07-foundations/secrets.md", "---\nversion: 1\nkey: true\n---\n"),
    ("07-foundations/branching.md", "---\nversion: 1\nwhen: [team]\n---\n"),
    ("07-foundations/setup.md", "---\nversion: 1\nneeds: [payments]\n---\n"),
    ("08-implementation/_phase.md", "---\ntitle: x\nnodes: [api, help, review]\n---\n"),
    ("08-implementation/help.md", "---\nversion: 1\nkey: true\nwhen: [users, public]\n---\n"),
    ("08-implementation/review.md", "---\nversion: 1\nwhen: [team]\n---\n"),
    ("08-implementation/api.md", "---\nversion: 1\nfor: [web]\n---\n"),
];

#[test]
fn a_step_waits_until_the_project_grows_into_it() {
    let blueprint = tree(&GROWS);
    let check = |meta: &str, files: &[(&str, &str)]| {
        let head = fm(&format!("stage: 8\ntypes: [web]\nfeatures: []\n{meta}"), "\n# x\n\nA thing.\n");
        run_check(&tree(&[&[("map/MAP.md", head.as_str())], files].concat()), &blueprint)
    };
    let small = check("situation: []", &[]);
    assert_eq!((small.missed, small.not_started), (vec!["07-foundations/secrets".to_string(), "07-foundations/style".into()], vec!["08-implementation/api".to_string()]));
    assert_eq!(small.not_yet, ["07-foundations/branching (team)", "08-implementation/help (users, public)", "08-implementation/review (team)"]);
    assert!(small.gaps.is_empty() && small.invalid.is_empty(), "{:?} {:?}", small.gaps, small.invalid);
    // Strangers are users too, and what the project opened counts whatever is true.
    let grown = check("situation: [public]", &[("map/08-implementation/review.md", "---\nstatus: not-started\n---\n")]);
    assert_eq!((grown.not_started, grown.not_yet), (vec!["08-implementation/api".to_string(), "08-implementation/review".into()], vec!["07-foundations/branching (team)".to_string()]));
    assert!(grown.missed.contains(&"08-implementation/help".to_string()));
    // No line: every step counts. Not answered yet: nobody knows which do, so check asks for the answers alone.
    assert_eq!((check("", &[]).missed.len(), check("", &[]).not_yet.len()), (4, 0));
    let unanswered = check("situation: ask", &[]);
    assert!(unanswered.failing() && unanswered.missed.is_empty() && unanswered.gaps[0].starts_with("MAP: not answered yet; run nomiss scan"), "{unanswered:?}");
    assert_eq!(check("situation: [user]", &[]).invalid, ["map/MAP.md: situation \"user\" is not one of users, public, team"]);
    // What nobody could say yet counts as if it were so, a feature or a situation, and is asked about no more.
    let unsure = check("situation: []\nunsure: [team, payments]", &[]);
    assert_eq!((unsure.missed.len(), unsure.not_started, unsure.not_yet), (4, vec!["08-implementation/api".to_string(), "08-implementation/review".into()], vec!["08-implementation/help (users, public)".to_string()]));
    assert!(unsure.gaps.is_empty() && unsure.invalid.is_empty(), "{:?} {:?}", unsure.gaps, unsure.invalid);
    assert_eq!(check("situation: []\nunsure: [teem]", &[]).invalid, ["map/MAP.md: unsure \"teem\" is not one of web, cli, payments, email, users, public, team"]);
    // Nobody knows what it is: that is an answer too, and every step it could need stays.
    let any = check("situation: []\ntypes: []\nunsure: [web, cli]", &[]);
    assert!(any.gaps.is_empty() && any.invalid.is_empty() && any.not_started.contains(&"08-implementation/api".to_string()), "{any:?}");
    // Kept by the user: every step counts, and the lines that say what the project is leave none out.
    let all = check("situation: []\nsteps: all\nbegan: [8, web]", &[]);
    assert_eq!((all.missed.len(), all.not_yet.len(), all.gaps.len(), all.invalid.len()), (5, 0, 0, 0), "{all:?}");
    assert_eq!(check("situation: []\nsteps: fit", &[]).not_yet, small.not_yet);
    assert_eq!(check("situation: []\nsteps: some", &[]).gaps, ["MAP: steps is \"some\"; set it to all (every step counts) or fit (only those that fit the types, features and situation)"]);
    // A release says which key steps it goes out without.
    let project = tree(&[("map/MAP.md", &fm("stage: 8\ntypes: [web]\nfeatures: []\nsituation: []", "\n# x\n\nA thing.\n"))]);
    assert!(release(&Blueprint::load(&blueprint), &Project::load(&project)).set_aside.contains(&"08-implementation/help (not yet: users, public)".to_string()));
}

#[test]
fn a_map_begun_late_asks_the_earlier_phases_for_key_steps_and_for_what_is_new() {
    let blueprint = tree(&GROWS);
    let check = |features: &str, situation: &str, began: &str| run_check(&tree(&[("map/MAP.md", &fm(&format!("stage: 8\ntypes: [web]\nfeatures: [{features}]\nsituation: [{situation}]\nbegan: {began}"), "\n# x\n\nA thing.\n"))]), &blueprint);
    let begun = check("", "users", "[8, web, users]");
    assert_eq!(begun.missed, ["07-foundations/secrets", "08-implementation/help"]);
    assert_eq!(begun.not_yet, ["07-foundations/branching (team)", "07-foundations/style (look back)", "08-implementation/review (team)"]);
    // Grown since: its steps count from every phase, not only from the one the map began at.
    let grown = check("payments", "users, team", "[8, web, users]");
    assert_eq!(grown.not_yet, ["07-foundations/style (look back)"]);
    assert!(["07-foundations/branching", "07-foundations/setup"].iter().all(|id| grown.missed.contains(&id.to_string())), "{grown:?}");
    // Already so when the map began: settled long ago, like the rest of its phase.
    assert_eq!(check("", "team", "[8, web, team]").not_yet, ["07-foundations/branching (look back)", "07-foundations/style (look back)", "08-implementation/help (users, public)"]);
    for wrong in ["8", "[9, web]", "[web, users]", "soon"] {
        let report = check("", "users", wrong);
        assert!(report.invalid[0].ends_with("such as began: [8, web, users]") && report.not_yet.len() == 2, "{wrong}: {report:?}");
    }
    assert_eq!(check("", "users", "[8, web, user]").invalid, ["map/MAP.md: began \"user\" is not one of web, cli, payments, email, users, public, team"]);
}

#[test]
fn check_asks_about_what_the_code_shows_and_the_map_does_not_list() {
    let blueprint = tree(&GROWS);
    let head = |meta: &str| fm(&format!("stage: 8\n{meta}"), "\n# x\n\nA thing.\n");
    let project = tree(&[("package.json", r#"{"private": true, "dependencies": {"next": "1", "stripe": "1", "resend": "1"}}"#)]);
    assert!(std::process::Command::new("git").arg("-C").arg(&project).args(["init", "-q"]).status().unwrap().success());
    std::fs::create_dir_all(project.join("map")).unwrap();
    let gaps = |meta: &str| {
        std::fs::write(project.join("map/MAP.md"), head(meta)).unwrap();
        run_check(&project, &blueprint).gaps
    };
    // It sends email too, and no step here hangs on that.
    assert_eq!(gaps("types: [cli]\nfeatures: []"), [
        "MAP: the code shows web (package.json: next) and types does not list it; add it, so its steps count, or write without: [web] if it is not so",
        "MAP: the code shows payments (package.json: stripe) and features does not list it; add it, so its steps count, or write without: [payments] if it is not so",
    ]);
    assert!(gaps("types: [web]\nfeatures: [payments]").is_empty());
    assert!(gaps("types: [cli]\nfeatures: []\nwithout: [web, payments]").is_empty());
    // Where nobody knew what it is, the code says it as soon as it can.
    let open = gaps("types: []\nfeatures: [payments]\nunsure: [web, cli]");
    assert!(open.len() == 1 && open[0].starts_with("MAP: the code shows web (package.json: next) and types does not list it"), "{open:?}");
}

#[test]
fn a_backend_says_whether_it_keeps_data() {
    let blueprint = tree(&[
        ("_types.md", &fm("types: [web]\nfeatures: [backend, database, accounts]", "")),
        ("10-deployment/_phase.md", &fm("title: x\nnodes: [backups]", "")),
        ("10-deployment/backups.md", &fm("version: 1\nkey: first\nneeds: [database, accounts]", "")),
    ]);
    let project = tree(&[("map/MAP.md", "")]);
    assert!(std::process::Command::new("git").arg("-C").arg(&project).args(["init", "-q"]).status().unwrap().success());
    let gaps = |meta: &str| {
        std::fs::write(project.join("map/MAP.md"), fm(&format!("stage: 8\ntypes: [web]\n{meta}"), "\n# x\n\nA thing.\n")).unwrap();
        run_check(&project, &blueprint).gaps
    };
    let asked = gaps("features: [backend]");
    assert!(asked.len() == 1 && asked[0].contains("backend but not database") && asked[0].contains("without: [database]"), "{asked:?}");
    for said in ["features: [backend, database]", "features: [backend, accounts]", "features: [backend]\nwithout: [database]", "features: []"] {
        assert!(gaps(said).is_empty(), "{said}");
    }
}

/// One reviewer for many steps costs a fraction of one for each, so a step nobody is hurt by waits: for a key step, for
/// enough others to fill a review, or for a release. It is never forgotten.
#[test]
fn a_second_look_waits_for_a_key_step_for_company_or_for_a_release() {
    let blueprint = tree(&[("08-implementation/_phase.md", &fm("title: x", ""))]);
    let step = |more: &str| fm(&format!("title: S\nstatus: done\nby: worker{more}"), "## Decision\nx\n## Evidence\n- src/a.ts");
    let project = tree(&[("map/MAP.md", &fm("stage: 8\nreview: all", "")), ("map/08-implementation/s0.md", &step("")), ("src/a.ts", "")]);
    let write = |n: usize, more: &str| std::fs::write(project.join(format!("map/08-implementation/s{n}.md")), step(more)).unwrap();
    (1..7).for_each(|n| write(n, ""));
    let waiting = || { let report = run_check(&project, &blueprint); (report.unreviewed.len(), report.review_later.len(), report.failing()) };
    assert_eq!(waiting(), (0, 7, false));
    let before_release = release(&Blueprint::load(&blueprint), &Project::load(&project));
    assert_eq!((before_release.unreviewed.len(), before_release.review_later.len(), before_release.failing()), (7, 0, true));
    write(7, "");
    assert_eq!(waiting(), (8, 0, true));
    std::fs::remove_file(project.join("map/08-implementation/s7.md")).unwrap();
    write(0, "\nkey: true");
    assert_eq!(waiting(), (7, 0, true));
    // What a reviewer said fails does not wait for company: it fails now.
    write(0, "");
    assert_eq!(waiting(), (0, 7, false));
    std::fs::write(project.join("map/08-implementation/s1.md"), step("") + "\n## Review\nBy reviewer.\n- Fails: the Decision. Checked: src/a.ts.\n").unwrap();
    assert_eq!(waiting(), (1, 6, true));
}
