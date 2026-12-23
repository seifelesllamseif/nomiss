use super::history::history;
use super::labels::titleize;
use super::markdown::to_html;
use super::step::Steps;
use crate::check::{Report, check, fitting};
use crate::helpers::fs::read;
use crate::helpers::path::basename;
use crate::model::document::body;
use crate::model::value::{leading_int, number_json};
use crate::store::blueprint::applies;
use crate::store::{Blueprint, Project};
use serde_json::{Map, Value, json};

pub fn build(blueprint: &Blueprint, project: Option<&Project>) -> Value {
    let report = project.map(|p| check(blueprint, p));
    let linked = project.map(|p| p.linked().iter().map(|rel| p.dir.join(rel)).filter(|dir| Project::has_map(dir)).map(|dir| {
        let other = Project::load(&dir);
        (name(&other), other)
    }).collect()).unwrap_or_default();
    let steps = Steps::new(blueprint, project, report.as_ref(), project.map(history).unwrap_or_default(), linked);
    let mut data = Map::new();
    data.insert("project".into(), project.and_then(about).unwrap_or(Value::Null));
    data.insert("summary".into(), report.as_ref().map_or(Value::Null, summary));
    data.insert("phases".into(), phases(blueprint, project, &steps).into());
    data.insert("situations".into(), json!(blueprint.situations));
    data.insert("scope".into(), project.map_or(Value::Null, |p| scope(blueprint, p)));
    data.insert("next".into(), json!(report.as_ref().and_then(|report| report.next(blueprint)).map(|next| next.step)));
    data.insert("version".into(), env!("CARGO_PKG_VERSION").into());
    Value::Object(data)
}

fn about(project: &Project) -> Option<Value> {
    let head = project.head.as_ref()?;
    let text = body(&read(&project.map_dir().join("MAP.md")));
    let name = name_in(&text, project);
    let stage = head.get("stage").map_or(0.0, |s| s.number());
    Some(json!({
        "name": name,
        "stage": number_json(if stage.is_nan() { 0.0 } else { stage }),
        "about": to_html(&re!(r"(?m)^# .*$").replace(&text, "")),
        "github": crate::helpers::git::github(&project.dir),
        "situation": project.situation(),
    }))
}

/// Whether every step counts, whether the user was asked, and how many would count with only those that fit: null until the
/// project says what it is.
fn scope(blueprint: &Blueprint, project: &Project) -> Value {
    json!({ "all": project.holds_all() || project.is_unanswered(), "asked": !project.is_unanswered(), "total": blueprint.ids().count(), "fit": project.situation().map(|_| fitting(blueprint, project).len()) })
}

fn name(project: &Project) -> String {
    name_in(&body(&read(&project.map_dir().join("MAP.md"))), project)
}

fn name_in(text: &str, project: &Project) -> String {
    re!(r"(?m)^# (.+)$").captures(text).map(|c| c[1].trim().to_string()).unwrap_or_else(|| basename(&project.dir))
}

fn summary(report: &Report) -> Value {
    json!({ "missed": report.lost.len() + report.missed.len() + report.behind.len(), "stale": report.stale.len(), "changed": report.changed.len(), "unreviewed": report.unreviewed.len() + report.review_later.len(), "gaps": report.gaps.len(), "blocked": report.blocked.len(), "older": report.older.len() })
}

fn phases(blueprint: &Blueprint, project: Option<&Project>, steps: &Steps) -> Vec<Value> {
    let numbered = blueprint.numbered_phases();
    let mut out: Vec<Value> = numbered.iter().map(|name| blueprint_phase(blueprint, project, steps, name)).collect();
    let Some(project) = project else { return out };
    for (name, phase) in &project.phases {
        if numbered.contains(&name) || !phase.has("title") && phase.problem.is_none() {
            continue;
        }
        let after = phase.text("after").and_then(|a| leading_int(&a)).filter(|&n| n != 0).unwrap_or(numbered.len() as i64);
        let at = out.iter().rposition(|p| p["num"].as_f64().is_some_and(|n| n.floor() <= after as f64)).map_or(0, |i| i + 1);
        let items: Vec<Value> = steps.own(name, &[]).iter().map(|slug| steps.json(name, slug)).collect();
        let text = phase.problem.as_ref().map(|why| format!("map/{name}/_phase.md cannot be read: {why}")).unwrap_or_else(|| body(&read(&project.map_dir().join(name).join("_phase.md"))));
        out.insert(at, json!({
            "id": name, "num": after as f64 + 0.5, "title": phase.text("title").unwrap_or_else(|| titleize(name)), "mine": true,
            "who": who(Some(project), name), "skipped": null, "body": to_html(text.trim()), "items": items,
        }));
    }
    out
}

/// Who works on a phase, where the map says.
fn who(project: Option<&Project>, phase: &str) -> Option<String> {
    project?.who().into_iter().find(|(id, _)| id == phase).map(|(_, name)| name)
}

fn blueprint_phase(blueprint: &Blueprint, project: Option<&Project>, steps: &Steps, name: &str) -> Value {
    let phase = &blueprint.phases[name];
    let listed = phase.list("nodes");
    let prefix = format!("{name}/");
    let written = blueprint.steps.keys().filter_map(|id| id.strip_prefix(&prefix)).filter(|slug| !listed.iter().any(|l| l == slug)).map(String::from);
    let order: Vec<String> = listed.iter().cloned().chain(written).collect();
    let (types, features) = project.map(Project::limits).unwrap_or_default();
    let (waiting, items): (Vec<Value>, Vec<Value>) = order.iter().cloned().chain(steps.own(name, &order))
        .filter(|slug| {
            let id = format!("{name}/{slug}");
            steps.opened(&id).is_some() || applies(blueprint.step_meta(&id), &types, features.as_deref())
        })
        .map(|slug| steps.json(name, &slug))
        .partition(|step| !step["waits"].is_null());
    let kept_elsewhere = project.and_then(Project::product).filter(|_| phase.is("level", "product")).map(|product| format!("Kept in the product's map, {product}."));
    let skipped = project.filter(|p| p.is_skipped(name)).map(|p| body(&read(&p.map_dir().join(name).join("_phase.md"))).trim().to_string()).or(kept_elsewhere);
    json!({
        "id": name,
        "num": leading_int(name),
        "title": phase.json("title").unwrap_or_else(|| titleize(name.get(3..).unwrap_or("")).into()),
        "skipped": skipped,
        "body": to_html(&body(&read(&blueprint.dir.join(name).join("_phase.md")))),
        "who": who(project, name),
        "items": items,
        "waiting": waiting,
    })
}
