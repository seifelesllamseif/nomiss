use super::history::History;
use super::labels::titleize;
use super::markdown::{gist, to_html};
use crate::check::{Report, STATUSES, is_key, objects, step_of};
use crate::helpers::git;
use crate::model::Document;
use crate::model::step_file::{for_now, tasks};
use crate::skills::{self, Skill};
use crate::store::{Blueprint, Project};
use serde_json::Value;
use std::collections::{BTreeMap, BTreeSet};

const GUIDE_SECTIONS: [&str; 5] = ["Guidance", "Risks", "Deliverables", "Done when", "From experience"];
/// With the lines the System page draws: the parts and what each needs, what is kept and what belongs to what.
const MAP_SECTIONS: [&str; 10] = ["Decision", "Parts", "Needs", "Remembers", "Belongs", "Rationale", "Tasks", "Evidence", "Notes", "For the blueprint"];

pub struct Steps<'a> {
    blueprint: &'a Blueprint,
    project: Option<&'a Project>,
    history: History,
    missed: BTreeSet<String>,
    stale: BTreeMap<String, String>,
    changed: BTreeMap<String, String>,
    unreviewed: BTreeMap<String, String>,
    waits: BTreeMap<String, Vec<String>>,
    gaps: BTreeMap<String, Vec<String>>,
    github: Option<String>,
    /// What the Evidence sections name that git has, where it can be linked to.
    had: Vec<String>,
    linked: Vec<(String, Project)>,
    /// What is wrong with a file that does not read, or has a status nobody knows.
    broken: BTreeMap<String, String>,
    skills: Vec<Skill>,
}

impl<'a> Steps<'a> {
    pub fn new(blueprint: &'a Blueprint, project: Option<&'a Project>, report: Option<&Report>, history: History, linked: Vec<(String, Project)>, github: Option<String>) -> Self {
        let missed = report.iter().flat_map(|r| r.missed.iter().chain(&r.behind).cloned().chain(r.lost.iter().map(|entry| step_of(entry).to_string()))).collect();
        let stale = report.iter().flat_map(|r| &r.stale).map(|line| {
            let id = step_of(line);
            (id.to_string(), line[id.len()..].trim().to_string())
        }).collect();
        let after_id = |list: &[String]| -> BTreeMap<String, String> { list.iter().map(|line| {
            let id = step_of(line);
            (id.to_string(), line.get(id.len() + 2..).unwrap_or("").to_string())
        }).collect() };
        let changed = report.map(|r| after_id(&r.changed)).unwrap_or_default();
        let unreviewed = report.map(|r| after_id(&[&r.unreviewed[..], &r.review_later].concat())).unwrap_or_default();
        let waits = report.iter().flat_map(|r| &r.not_yet).filter_map(|line| line.split_once(" (")).map(|(id, why)| (id.to_string(), why.trim_end_matches(')').split(", ").map(String::from).collect())).collect();
        let mut gaps: BTreeMap<String, Vec<String>> = BTreeMap::new();
        for line in report.iter().flat_map(|r| &r.gaps) {
            let id = step_of(line);
            gaps.entry(id.to_string()).or_default().push(line.get(id.len() + 2..).unwrap_or("").to_string());
        }
        let broken = report.iter().flat_map(|r| &r.invalid).filter_map(|line| line.strip_prefix("map/")?.split_once(".md: ")).map(|(id, why)| (id.to_string(), why.to_string())).collect();
        let skills = project.map(|_| skills::all(blueprint)).unwrap_or_default();
        let mut had = vec![];
        if let Some(project) = project.filter(|_| github.is_some()) {
            for step in project.steps.values() {
                for word in words().find_iter(step.section("Evidence")) { had.extend(objects(core(word.as_str()))) }
            }
            git::keep(&project.dir, &mut had);
        }
        Steps { blueprint, project, history, missed, stale, changed, unreviewed, waits, gaps, github, had, linked, broken, skills }
    }

    pub fn own(&self, phase: &str, listed: &[String]) -> Vec<String> {
        let prefix = format!("{phase}/");
        self.project.map(|p| &p.steps).into_iter().flatten()
            .filter_map(|(id, step)| id.strip_prefix(&prefix).filter(|slug| is_own(step) && !listed.iter().any(|l| l == slug)))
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
            "mine": guide.is_none() && decided.is_some_and(is_own),
            "status": self.status(&id, guide, decided),
            "broken": self.broken.get(&id),
            "version": field("version"),
            "changeability": field("changeability"),
            "ongoing": guide.is_some_and(|g| g.is("ongoing", "true")),
            "concerns": field("concerns").unwrap_or(json!([])),
            "dependsOn": field("depends_on").unwrap_or(json!([])),
            "feeds": field("feeds").unwrap_or(json!([])),
            "story": section("What breaks"),
            "purpose": section("Purpose"),
            "guide": GUIDE_SECTIONS.iter().map(|name| json!([name, section(name)])).collect::<Vec<_>>(),
            "project": decided.map(|d| self.project_part(d)),
            "stack": decided.map(|d| d.list("stack")).unwrap_or_default(),
            "tasks": decided.map(|d| tasks(d.section("Tasks"))).unwrap_or_default().into_iter().map(|t| json!({ "text": t.text, "done": t.done })).collect::<Vec<_>>(),
            "forNow": decided.map(|d| for_now(d.section("For now"))).unwrap_or_default(),
            "history": self.history.get(&id).cloned().unwrap_or_default(),
            "stale": self.stale.get(&id),
            "changed": self.changed.get(&id),
            "unreviewed": self.unreviewed.get(&id),
            "waits": self.waits.get(&id),
            "gaps": self.gaps.get(&id).cloned().unwrap_or_default(),
            "tools": to_html(&self.blueprint.catalog(&id, &self.project.map(Project::types).unwrap_or_default()).join("\n")),
            "skills": self.skills.iter().filter(|skill| skill.fits(&id)).map(|skill| json!({ "on": skill.is_on(self.project.and_then(|p| p.head.as_ref())), "name": skill.name, "what": skill.what, "link": skill.link })).collect::<Vec<_>>(),
            "key": is_key(self.blueprint, &id, decided),
            "gist": gist(decision),
            "linked": self.linked.iter().filter_map(|(name, other)| {
                let step = other.steps.get(&id)?;
                let decision = step.section("Decision");
                (!decision.is_empty()).then(|| json!({
                    "name": name,
                    "status": step.text("status").filter(|status| STATUSES.contains(&status.as_str())).unwrap_or_else(|| "not-started".into()),
                    "decision": to_html(decision),
                }))
            }).collect::<Vec<_>>(),
        })
    }

    fn status(&self, id: &str, guide: Option<&Document>, decided: Option<&Document>) -> Value {
        if self.broken.contains_key(id) {
            return "broken".into();
        }
        if self.missed.contains(id) {
            return "missed".into();
        }
        match (decided, guide) {
            (Some(d), _) if d.is("status", "done") && !for_now(d.section("For now")).is_empty() => "for-now".into(),
            (Some(d), _) => d.json("status").unwrap_or_else(|| "not-started".into()),
            (None, Some(_)) => "not-started".into(),
            (None, None) => "unwritten".into(),
        }
    }
}

/// A step the project added: it has a title, or it cannot be read and is not left out for that.
fn is_own(step: &Document) -> bool {
    step.has("title") || step.problem.is_some()
}

impl Steps<'_> {
    fn project_part(&self, decided: &Document) -> Value {
        let sections: Vec<Value> = MAP_SECTIONS.iter().filter_map(|name| {
            let text = decided.section(name);
            let text = match &self.github {
                Some(github) if *name == "Evidence" => linked(text, &self.had, github),
                _ => text.to_string(),
            };
            let html = to_html(&text);
            (!html.is_empty()).then(|| json!([name, html]))
        }).collect();
        json!({
            "owner": decided.json("owner").unwrap_or_else(|| "".into()),
            "approval": decided.json("approval").unwrap_or_else(|| "none".into()),
            "guidance": decided.json("guidance"),
            "sections": sections,
        })
    }
}

fn words() -> &'static regex::Regex {
    re!(concat!("[^`()<>", space!(), "]+"))
}

/// A word without the punctuation after it.
fn core(word: &str) -> &str {
    word.trim_end_matches([':', '.', ',', ';'])
}

fn linked(text: &str, had: &[String], github: &str) -> String {
    words().replace_all(text, |c: &regex::Captures| {
        let (word, core) = (&c[0], core(&c[0]));
        let rest = &word[core.len()..];
        if !objects(core).iter().any(|object| had.contains(object)) {
            return word.to_string();
        }
        match core.split_once(':') {
            Some((branch, file)) => format!("{github}/blob/{}/{file}{rest}", branch.trim_start_matches("origin/")),
            None => format!("{github}/commit/{core}{rest}"),
        }
    }).into_owned()
}
