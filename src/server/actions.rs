use super::watch::mark_own_write;
use crate::check::fitting;
use crate::helpers::fs::{whole, write_in};
use crate::helpers::text::{collapse, is_unseen, slug, utf16_len};
use crate::model::Document;
use crate::model::document::{set_in_list, set_line, title_line};
use crate::model::step_file::{add_note, close, reopen, set_task, settle, tick};
use crate::skills;
use crate::store::{ASK, Blueprint, Project, project::{is_person, me}};
use serde_json::Value;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};

pub enum Action {
    Tick { id: String, index: usize, task: String, done: bool },
    Note { id: String, note: String },
    /// What was decided for now, by its line: kept, or with `to` changed to something else.
    Settle { id: String, line: String, note: String, to: Option<String> },
    /// A step is done because the person says so.
    Close { id: String, note: String },
    /// Something in a settled step is wrong, in the person's words.
    Reopen { id: String, wrong: String },
    /// Agents decide themselves in place of asking.
    Auto { on: bool },
    Skip { phase: String, reason: String },
    Unskip { phase: String },
    Phase { title: String, after: String, about: String },
    Step { title: String, phase: String },
    Situation { word: String, on: bool },
    Skill { name: String, on: bool },
    Scope { answers: Answers, all: bool },
    /// Each phase with the one who works on it, or an empty name for nobody.
    Who { who: Vec<(String, String)> },
}

/// What the project is, as the page's questions have it, and what the user does not know of it. No stage while they have not said how far it is.
pub struct Answers {
    stage: Option<i64>,
    types: Vec<String>,
    features: Vec<String>,
    situation: Vec<String>,
    unsure: Vec<String>,
}

impl Answers {
    /// Words the blueprint knows, and any the map at `map` already has: those are the person's own.
    pub fn parse(body: &Value, blueprint: &Blueprint, map: &Path) -> Result<Answers, String> {
        let head = Document::load(&map.join("MAP.md"));
        let [types, features] = [&blueprint.known_types, &blueprint.known_features].map(|words| words.as_deref().unwrap_or_default());
        let situations: Vec<String> = blueprint.situations.iter().map(|(word, _)| word.clone()).collect();
        let words = |key: &str, known: &[&[String]]| -> Result<Vec<String>, String> {
            let own = head.list(key);
            let given: Vec<String> = body.get(key).and_then(Value::as_array).ok_or_else(bad_request)?.iter().filter_map(Value::as_str).map(String::from).collect();
            if given.iter().all(|word| known.iter().any(|words| words.contains(word)) || own.contains(word) && word != ASK) { Ok(given) } else { Err(bad_request()) }
        };
        Ok(Answers {
            stage: body.get("stage").and_then(Value::as_i64).filter(|stage| (1..=14).contains(stage)),
            types: words("types", &[types])?,
            features: words("features", &[features])?,
            situation: words("situation", &[&situations])?,
            unsure: words("unsure", &[types, features, &situations])?,
        })
    }

    /// MAP.md with these answers in its head. Where a project already under way stood is written once, when its map is
    /// first answered: earlier phases then ask only for their key steps.
    pub fn written(&self, head: &str, all: bool) -> Option<String> {
        let list = |words: &[String]| format!("[{}]", words.join(", "));
        let before = Document::parse(head);
        let first = before.is("situation", ASK) && !before.has("began");
        let mut text = set_line(head, "steps", if all { "all" } else { "fit" })?;
        for (key, words) in [("types", &self.types), ("features", &self.features), ("situation", &self.situation)] {
            text = set_line(&text, key, &list(words))?;
        }
        if !self.unsure.is_empty() || before.get("unsure").is_some() { text = set_line(&text, "unsure", &list(&self.unsure))? }
        let Some(stage) = self.stage else { return Some(text) };
        text = set_line(&text, "stage", &stage.to_string())?;
        let stood = [vec![stage.to_string()], self.types.clone(), self.features.clone(), self.situation.clone(), self.unsure.clone()].concat();
        if first && stage > 1 { set_line(&text, "began", &list(&stood)) } else { Some(text) }
    }

    /// The steps that would count with these answers.
    pub fn fitting<'a>(&self, blueprint: &'a Blueprint, dir: &Path) -> Option<Vec<&'a String>> {
        let head = self.written(&whole(&dir.join("map/MAP.md")).ok()?, false)?;
        Some(fitting(blueprint, &Project { head: Some(Document::parse(&head)), ..Project::load(dir) }))
    }
}

pub struct Target {
    pub map: PathBuf,
    pub blueprint: PathBuf,
}

impl Target {
    fn is_blueprint_phase(&self, name: Option<&str>) -> bool {
        name.is_some_and(|n| is_phase_name(n) && self.blueprint.join(n).join("_phase.md").exists())
    }
}

impl Action {
    pub fn parse(kind: &str, body: &Value, target: &Target) -> Result<Action, String> {
        let text = |key: &str| body.get(key).and_then(Value::as_str);
        match kind {
            "task" => Ok(Action::Tick {
                id: step_id(text("id"))?,
                index: body.get("index").and_then(Value::as_u64).ok_or_else(bad_request)? as usize,
                task: text("text").ok_or_else(bad_request)?.into(),
                done: body.get("done").and_then(Value::as_bool).ok_or_else(bad_request)?,
            }),
            "note" => {
                let id = step_id(text("id"))?;
                let known = [&target.map, &target.blueprint].iter().any(|dir| dir.join(format!("{id}.md")).exists());
                if known { Ok(Action::Note { id, note: line(body.get("note"), 4000)? }) } else { Err("not in the map".into()) }
            }
            "settle" => Ok(Action::Settle {
                id: step_id(text("id"))?,
                line: text("text").ok_or_else(bad_request)?.into(),
                note: line(body.get("note"), 4000)?,
                to: body.get("to").filter(|to| !to.is_null()).map(|to| line(Some(to), 2000)).transpose()?,
            }),
            "close" => Ok(Action::Close { id: step_id(text("id"))?, note: line(body.get("note"), 4000)? }),
            "reopen" => Ok(Action::Reopen { id: step_id(text("id"))?, wrong: line(body.get("wrong"), 4000)? }),
            "auto" => Ok(Action::Auto { on: body.get("on").and_then(Value::as_bool).ok_or_else(bad_request)? }),
            "skip" => {
                if !target.is_blueprint_phase(text("phase")) {
                    return Err(bad_request());
                }
                let phase = text("phase").unwrap_or_default().to_string();
                if body.get("reason") == Some(&Value::Null) {
                    return Ok(Action::Unskip { phase });
                }
                // The person says only that it is skipped: `check` has the agent write why.
                let reason = if body.get("reason").is_none() { String::new() } else { line(body.get("reason"), 500)? };
                Ok(Action::Skip { phase, reason })
            }
            "phase" => {
                let title = line(body.get("title"), 80)?;
                if !target.is_blueprint_phase(text("after")) || is_phase_name(&slug(&title)) {
                    return Err(bad_request());
                }
                let about = match text("about") {
                    Some(about) if !about.trim().is_empty() => line(body.get("about"), 2000)? + "\n",
                    _ => String::new(),
                };
                Ok(Action::Phase { title, after: text("after").unwrap_or_default().to_string(), about })
            }
            "step" => {
                let title = line(body.get("title"), 80)?;
                let phase = text("phase").filter(|p| is_name(p)).ok_or_else(bad_request)?;
                if !(target.is_blueprint_phase(Some(phase)) || target.map.join(phase).join("_phase.md").exists()) {
                    return Err(bad_request());
                }
                Ok(Action::Step { title, phase: phase.to_string() })
            }
            "situation" => {
                let known = Document::load(&target.blueprint.join("_types.md")).list("situations");
                let word = known.into_iter().find(|word| text("word") == Some(word)).ok_or_else(bad_request)?;
                Ok(Action::Situation { word, on: body.get("on").and_then(Value::as_bool).ok_or_else(bad_request)? })
            }
            "skill" => {
                let name = skills::all(&Blueprint::load(&target.blueprint)).into_iter().map(|skill| skill.name).find(|name| text("name") == Some(name)).ok_or_else(bad_request)?;
                Ok(Action::Skill { name, on: body.get("on").and_then(Value::as_bool).ok_or_else(bad_request)? })
            }
            "scope" => Ok(Action::Scope {
                answers: Answers::parse(body, &Blueprint::load(&target.blueprint), &target.map)?,
                all: body.get("all").and_then(Value::as_bool).ok_or_else(bad_request)?,
            }),
            "who" => {
                let there = |phase: &str| target.is_blueprint_phase(Some(phase)) || is_name(phase) && target.map.join(phase).join("_phase.md").exists();
                let who = body["who"].as_object().ok_or_else(bad_request)?.iter().map(|(phase, name)| {
                    let name = name.as_str().ok_or_else(bad_request)?.trim();
                    if there(phase) && (name.is_empty() || is_person(name)) { Ok((phase.clone(), name.into())) } else { Err(bad_request()) }
                }).collect::<Result<_, _>>()?;
                Ok(Action::Who { who })
            }
            _ => Err(bad_request()),
        }
    }

    /// What it is called, and the step or phase it is about.
    pub fn name(&self) -> (&'static str, String) {
        match self {
            Action::Tick { id, done, .. } => (if *done { "tick" } else { "untick" }, id.clone()),
            Action::Note { id, .. } => ("note", id.clone()),
            Action::Settle { id, to, .. } => (if to.is_some() { "change" } else { "keep" }, id.clone()),
            Action::Close { id, .. } => ("close", id.clone()),
            Action::Reopen { id, .. } => ("reopen", id.clone()),
            Action::Auto { on } => (if *on { "auto" } else { "ask" }, String::new()),
            Action::Skip { phase, .. } => ("skip", phase.clone()),
            Action::Unskip { phase } => ("unskip", phase.clone()),
            Action::Phase { title, .. } | Action::Step { title, .. } => ("add", title.clone()),
            Action::Situation { word, on } => (if *on { "on" } else { "off" }, word.clone()),
            Action::Skill { name, on } => (if *on { "use" } else { "leave" }, name.clone()),
            Action::Scope { .. } => ("scope", String::new()),
            Action::Who { who } => ("who", if let [(phase, _)] = &who[..] { phase.clone() } else { String::new() }),
        }
    }

    /// The one file it changes.
    pub fn file(&self, map: &Path) -> PathBuf {
        match self {
            Action::Tick { id, .. } | Action::Note { id, .. } | Action::Settle { id, .. } | Action::Close { id, .. } | Action::Reopen { id, .. } => map.join(format!("{id}.md")),
            Action::Skip { phase, .. } | Action::Unskip { phase } => map.join(phase).join("_phase.md"),
            Action::Phase { title, .. } => map.join(slug(title)).join("_phase.md"),
            Action::Step { title, phase } => map.join(phase).join(format!("{}.md", slug(title))),
            Action::Situation { .. } | Action::Skill { .. } | Action::Scope { .. } | Action::Who { .. } | Action::Auto { .. } => map.join("MAP.md"),
        }
    }

    /// `by` is a guest, or None for the person who serves the map.
    pub fn apply(self, map: &Path, by: Option<&str>) -> Result<(), String> {
        let file = self.file(map);
        mark_own_write();
        match self {
            Action::Tick { index, task, done, .. } => {
                let text = whole(&file).map_err(io_error)?;
                let ticked = if by.is_some() { set_task } else { tick };
                write_in(map, &file, &ticked(&text, index, &task, done)?).map_err(io_error)
            }
            Action::Note { note, .. } => {
                // A step nobody opened yet gets its file with the note.
                let text = if file.exists() { whole(&file).map_err(io_error)? } else { "---\nstatus: not-started\n---\n".into() };
                write_in(map, &file, add_note(&text, &note)).map_err(io_error)
            }
            Action::Settle { line, note, to, .. } => {
                let text = whole(&file).map_err(io_error)?;
                write_in(map, &file, &settle(&text, &line, &note, to.as_deref())?).map_err(io_error)
            }
            Action::Close { note, .. } => {
                write_in(map, &file, &close(&whole(&file).map_err(io_error)?, &note)?).map_err(io_error)
            }
            Action::Reopen { wrong, .. } => {
                let who = map.parent().and_then(me).unwrap_or("The user".into());
                write_in(map, &file, &reopen(&whole(&file).map_err(io_error)?, &format!("{who} says this is wrong: {wrong}"))?).map_err(io_error)
            }
            Action::Auto { on } => {
                let text = whole(&file).map_err(io_error)?;
                write_in(map, &file, &set_line(&text, "auto", &on.to_string()).ok_or("map/MAP.md has no head")?).map_err(io_error)
            }
            Action::Situation { word, on } => {
                let text = whole(&file).map_err(io_error)?;
                let text = set_in_list(&text, "unsure", &word, false).unwrap_or(text);
                write_in(map, &file, &set_in_list(&text, "situation", &word, on).ok_or("map/MAP.md has no situation line")?).map_err(io_error)
            }
            Action::Skill { name, on } => {
                let text = skills::turned(&whole(&file).map_err(io_error)?, &name, on)?;
                write_in(map, &file, &text).map_err(io_error)
            }
            Action::Scope { answers, all } => {
                let text = whole(&file).map_err(io_error)?;
                write_in(map, &file, &answers.written(&text, all).ok_or_else(bad_request)?).map_err(io_error)
            }
            Action::Who { who } => {
                let text = whole(&file).map_err(io_error)?;
                // An entry nobody can read stays: someone wrote it.
                let mut list = Document::parse(&text).list("who");
                list.retain(|entry| !who.iter().any(|(phase, _)| entry.split(' ').next() == Some(phase)));
                list.extend(who.iter().filter(|(_, name)| !name.is_empty()).map(|(phase, name)| format!("{phase} {name}")));
                list.sort();
                write_in(map, &file, &set_line(&text, "who", &format!("[{}]", list.join(", "))).ok_or("map/MAP.md has no head")?).map_err(io_error)
            }
            Action::Skip { reason, .. } => {
                only_a_skip(&file)?;
                let text = if reason.is_empty() { String::new() } else { format!("\n{reason}\n") };
                write_in(map, &file, format!("---\nstatus: skipped\n---\n{text}")).map_err(io_error)
            }
            Action::Unskip { .. } => {
                only_a_skip(&file)?;
                // One a link leads out of the map to is not ours to delete.
                if crate::helpers::fs::stays_in(map, &file) { fs::remove_file(file).map_err(io_error) } else { Ok(()) }
            }
            Action::Phase { title, after, about } => {
                create_new(map, &file, &format!("---\n{}\nafter: {after}\n---\n\n{about}", title_line(&title)))
            }
            Action::Step { title, .. } => {
                create_new(map, &file, &format!("---\n{}\nstatus: not-started\n---\n\n## Decision\n\n", title_line(&title)))
            }
        }
    }
}

fn is_phase_name(name: &str) -> bool {
    re!(r"^[0-9]{2}-[a-z0-9-]+$").is_match(name)
}

fn step_id(id: Option<&str>) -> Result<String, String> {
    id.filter(|id| id.split_once('/').is_some_and(|(phase, step)| is_name(phase) && is_name(step))).map(String::from).ok_or_else(bad_request)
}

/// A folder or file a person may have named, that stays inside the map.
fn is_name(name: &str) -> bool {
    re!(r"^[A-Za-z0-9][A-Za-z0-9._-]*$").is_match(name)
}

fn line(value: Option<&Value>, max: usize) -> Result<String, String> {
    // What does not show is left out: an agent reads the file, and would read it.
    let text = value.and_then(Value::as_str).map(|s| s.replace(|c: char| !c.is_whitespace() && is_unseen(c), "")).filter(|s| !s.trim().is_empty() && utf16_len(s) <= max).ok_or_else(bad_request)?;
    // And what opens a comment hides the rest from the page.
    if text.contains("<!--") { return Err("Leave out <!--, which hides what comes after it.".into()) }
    Ok(collapse(&text))
}

/// The viewer owns a phase file only when it holds nothing but a skip and its reason.
fn only_a_skip(file: &Path) -> Result<(), String> {
    match whole(file) {
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(()),
        Err(error) => Err(error.to_string()),
        Ok(text) if re!(r"^---\r?\nstatus: skipped\r?\n---\r?\n").is_match(&text) => Ok(()),
        Ok(_) => Err("this phase file holds more than a skip: edit it by hand".into()),
    }
}

fn create_new(map: &Path, file: &Path, text: &str) -> Result<(), String> {
    if file.exists() {
        return Err("already in the map".into());
    }
    write_in(map, file, text).map_err(io_error)
}

fn bad_request() -> String {
    "bad request".into()
}

fn io_error(error: io::Error) -> String {
    if error.kind() == io::ErrorKind::NotFound { "not in the map".into() } else { error.to_string() }
}
