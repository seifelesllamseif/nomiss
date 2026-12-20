use super::history::History;
use super::labels::{gist, titleize};
use super::markdown::to_html;
use crate::check::Report;
use crate::model::Document;
use crate::model::step_file::tasks;
use crate::store::{Blueprint, Project};
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet};

const GUIDE_SECTIONS: [&str; 5] = ["Guidance", "Risks", "Deliverables", "Done when", "From experience"];
const MAP_SECTIONS: [&str; 6] = ["Decision", "Rationale", "Tasks", "Evidence", "Notes", "For the blueprint"];

pub struct Steps<'a> {
    blueprint: &'a Blueprint,
    project: Option<&'a Project>,
    history: History,
    missed: BTreeSet<String>,
    stale: BTreeMap<String, String>,
    gaps: BTreeMap<String, Vec<String>>,
}

impl<'a> Steps<'a> {
    pub fn new(blueprint: &'a Blueprint, project: Option<&'a Project>, report: Option<&Report>, history: History) -> Self {
        let missed = report.iter().flat_map(|r| r.missed.iter().chain(&r.behind)).cloned().collect();
        let stale = report.iter().flat_map(|r| &r.stale).map(|line| {
            let id = id_of(line);
            (id.to_string(), line[id.len()..].trim().to_string())
        }).collect();
        let mut gaps: BTreeMap<String, Vec<String>> = BTreeMap::new();
        for line in report.iter().flat_map(|r| &r.gaps) {
            let id = id_of(line);
            gaps.entry(id.to_string()).or_default().push(line.get(id.len() + 2..).unwrap_or("").to_string());
        }
        Steps { blueprint, project, history, missed, stale, gaps }
    }

    pub fn own(&self, phase: &str, listed: &[String]) -> Vec<String> {
        let prefix = format!("{phase}/");
        self.project.map(|p| &p.steps).into_iter().flatten()
            .filter_map(|(id, step)| id.strip_prefix(&prefix).filter(|slug| step.has("title") && !listed.iter().any(|l| l == slug)))
            .map(String::from).collect()
    }

    pub fn opened(&self, id: &str) -> Option<&'a Document> {
        self.project.and_then(|p| p.steps.get(id))
    }

    pub fn json(&self, phase: &str, slug: &str) -> Value {
        let id = format!("{phase}/{slug}");
        let guide = self.blueprint.steps.get(&id);
        let decided = self.opened(&id);
        let decision = decided.map_or("", |d| d.section("Decision"));
        let section = |name: &str| {
            let own = if name == "From experience" { decided.map_or("", |d| d.section(name)) } else { "" };
            let parts: Vec<&str> = [guide.map_or("", |g| g.section(name)), own].into_iter().filter(|part| !part.is_empty()).collect();
            to_html(&parts.join("\n\n"))
        };
        let field = |key: &str| guide.and_then(|g| g.json(key));
        json!({
            "id": id,
            "title": field("title").or_else(|| decided.and_then(|d| d.json("title"))).unwrap_or_else(|| titleize(slug).into()),
            "written": guide.is_some(),
            "mine": guide.is_none() && decided.is_some_and(|d| d.has("title")),
            "status": self.status(&id, guide, decided),
            "version": field("version"),
            "changeability": field("changeability"),
            "ongoing": guide.is_some_and(|g| g.is("ongoing", "true")),
            "concerns": field("concerns").unwrap_or(json!([])),
            "dependsOn": field("depends_on").unwrap_or(json!([])),
            "feeds": field("feeds").unwrap_or(json!([])),
            "story": section("What breaks"),
            "purpose": section("Purpose"),
            "guide": GUIDE_SECTIONS.iter().map(|name| json!([name, section(name)])).collect::<Vec<_>>(),
            "project": decided.map(project_part),
            "stack": decided.map(|d| d.list("stack")).unwrap_or_default(),
            "tasks": decided.map(|d| tasks(d.section("Tasks"))).unwrap_or_default().into_iter().map(|t| json!({ "text": t.text, "done": t.done })).collect::<Vec<_>>(),
            "history": self.history.get(&id).cloned().unwrap_or_default(),
            "stale": self.stale.get(&id),
            "gaps": self.gaps.get(&id).cloned().unwrap_or_default(),
            "key": !decision.is_empty() && (decided.is_some_and(|d| d.is("key", "true")) || guide.is_some_and(|g| g.is("changeability", "hard"))),
            "gist": gist(decision),
        })
    }

    fn status(&self, id: &str, guide: Option<&Document>, decided: Option<&Document>) -> Value {
        if self.missed.contains(id) {
            return "missed".into();
        }
        match (decided, guide) {
            (Some(d), _) => d.json("status").unwrap_or_else(|| "not-started".into()),
            (None, Some(_)) => "not-started".into(),
            (None, None) => "unwritten".into(),
        }
    }
}

fn project_part(decided: &Document) -> Value {
    let sections: Vec<Value> = MAP_SECTIONS.iter().filter_map(|name| {
        let html = to_html(decided.section(name));
        (!html.is_empty()).then(|| json!([name, html]))
    }).collect();
    json!({
        "owner": decided.json("owner").unwrap_or_else(|| "".into()),
        "approval": decided.json("approval").unwrap_or_else(|| "none".into()),
        "guidance": decided.json("guidance"),
        "sections": sections,
    })
}

fn id_of(line: &str) -> &str {
    line.split([' ', ':']).next().unwrap_or("")
}
