mod evidence;
mod next;
mod report;
mod scope;

pub use evidence::{has_evidence, on_branch};
pub use next::Next;
pub use report::Report;

use crate::model::{Document, Value};
use crate::store::blueprint::applies;
use crate::helpers::fs::read;
use crate::store::{Blueprint, DESCRIBE_ME, Project};
use scope::Scope;
use std::collections::BTreeSet;
use std::path::Path;

pub const STATUSES: [&str; 6] = ["not-started", "in-progress", "done", "deferred", "n/a", "blocked"];

pub fn check(blueprint: &Blueprint, project: &Project) -> Report {
    let mut report = Report::default();
    let scope = Scope::new(blueprint, project, &mut report);
    check_head(blueprint, project, &mut report);
    check_phase_files(blueprint, project, &mut report);
    check_unopened(&scope, &mut report);
    check_step_files(&scope, &mut report);
    report
}

fn check_head(blueprint: &Blueprint, project: &Project, report: &mut Report) {
    if read(&project.map_dir().join("MAP.md")).contains(DESCRIBE_ME) {
        report.gaps.push("MAP: still says \"What this project is\"; write what it is, who uses it, whether it is live".into());
    }
    if let Some(known) = &blueprint.known_types
        && project.head.is_some()
        && project.types().is_empty()
    {
        report.gaps.push(format!("MAP: types is empty; list what it ships, any of: {}", known.join(", ")));
    }
    if let Some(known) = &blueprint.known_features
        && project.head.is_some()
        && project.features().is_none()
    {
        report.gaps.push(format!("MAP: features is not set; list what the product does, any of: {}, or features: [] for none", known.join(", ")));
    }
    let product = project.product();
    for linked in project.linked() {
        if !Project::has_map(&project.dir.join(&linked)) {
            let key = if product.as_ref() == Some(&linked) { "product is" } else { "parts lists" };
            report.gaps.push(format!("MAP: {key} {linked}, which has no map/MAP.md"));
        }
    }
    let Some(head) = &project.head else { return };
    for list in ["Rules", "Pitfalls"] {
        for named in re!(r"\(([0-9]{2}-[\w-]+/[\w-]+)\)").captures_iter(head.section(list)) {
            if !blueprint.knows(&named[1]) && !project.steps.contains_key(&named[1]) {
                report.gaps.push(format!("MAP: {list} names {}, which is not a step", &named[1]));
            }
        }
    }
}

fn check_phase_files(blueprint: &Blueprint, project: &Project, report: &mut Report) {
    for (name, phase) in &project.phases {
        if let Some(problem) = &phase.problem {
            report.invalid.push(format!("map/{name}/_phase.md: {problem}"));
        } else if blueprint.has_phase(name) {
            if phase.has("status") && !phase.is("status", "skipped") {
                report.invalid.push(format!("map/{name}/_phase.md: status \"{}\" can only be skipped", phase.text("status").unwrap_or_default()));
            }
        } else if !phase.has("title") {
            report.invalid.push(format!("map/{name}/_phase.md: a project phase needs a title"));
        }
    }
}

fn check_unopened(scope: &Scope, report: &mut Report) {
    let (blueprint, project) = (scope.blueprint, scope.project);
    let ids: BTreeSet<&String> = blueprint.planned.iter().chain(blueprint.steps.keys()).collect();
    for id in ids {
        let opened = project.steps.get(id);
        if scope.is_out(id) || (opened.is_none() && !applies(blueprint.step_meta(id), &scope.types, scope.features.as_deref())) {
            continue;
        }
        match opened {
            None if scope.reached(id) => report.missed.push(id.clone()),
            None => report.not_started.push(id.clone()),
            Some(step) if step.get("status").is_none_or(|s| s.is("not-started")) => {
                if scope.passed(id) { report.behind.push(id.clone()) } else { report.not_started.push(id.clone()) }
            }
            Some(_) => {}
        }
    }
}

fn check_step_files(scope: &Scope, report: &mut Report) {
    let (blueprint, project) = (scope.blueprint, scope.project);
    for (id, step) in &project.steps {
        if let Some(problem) = &step.problem {
            report.invalid.push(format!("map/{id}.md: {problem}"));
            continue;
        }
        let guidance = blueprint.steps.get(id);
        let own = !blueprint.knows(id);
        if own && !step.has("title") {
            report.unknown.push(id.clone());
            continue;
        }
        let status = step.get("status").cloned().unwrap_or(Value::Text("not-started".into()));
        if !STATUSES.iter().any(|known| status.is(known)) {
            report.invalid.push(format!("map/{id}.md: status \"{}\" is not one of {}", status.text(), STATUSES.join(", ")));
            continue;
        }
        let status = status.text();
        if own && status == "not-started" && !scope.is_out(id) && scope.passed(id) {
            report.behind.push(id.clone());
        }
        if let Some(guidance) = guidance {
            let want = guidance.get("version").cloned().unwrap_or(Value::Number(1.0));
            let have = step.get("guidance").cloned().unwrap_or(Value::Number(1.0));
            if have.number() < want.number() {
                report.stale.push(format!("{id} (decided on v{}, blueprint is v{})", have.text(), want.text()));
            }
        }
        check_sections(id, &status, step, &scope.project.dir, report);
    }
}

fn check_sections(id: &str, status: &str, step: &Document, project_dir: &Path, report: &mut Report) {
    if status != "not-started" && step.section("Decision").is_empty() {
        report.gaps.push(format!("{id}: {status} with no Decision"));
    }
    let evidence = step.section("Evidence");
    if status == "done" && evidence.is_empty() {
        report.gaps.push(format!("{id}: done with no Evidence"));
    } else if !evidence.is_empty() && !has_evidence(evidence, project_dir) {
        report.gaps.push(format!("{id}: Evidence names no URL, commit, PR or existing file"));
    }
    if status == "blocked" {
        report.blocked.push(id.to_string());
    }
    if !step.section("For the blueprint").is_empty() {
        report.for_blueprint.push(id.to_string());
    }
}
