use super::watch::{mark_own_write, mark_tick};
use crate::helpers::text::{collapse, slug, utf16_len};
use crate::model::Document;
use crate::model::document::set_in_list;
use crate::model::step_file::{add_note, set_task};
use serde_json::Value;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};

pub enum Action {
    Tick { id: String, index: i64, done: bool },
    Note { id: String, note: String },
    Skip { phase: String, reason: String },
    Unskip { phase: String },
    Phase { title: String, after: String, about: String },
    Step { title: String, phase: String },
    Situation { word: String, on: bool },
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
                index: body.get("index").and_then(Value::as_f64).filter(|n| n.fract() == 0.0).ok_or_else(bad_request)? as i64,
                done: body.get("done").and_then(Value::as_bool).ok_or_else(bad_request)?,
            }),
            "note" => Ok(Action::Note { id: step_id(text("id"))?, note: line(body.get("note"), 4000)? }),
            "skip" => {
                if !target.is_blueprint_phase(text("phase")) {
                    return Err(bad_request());
                }
                let phase = text("phase").unwrap_or_default().to_string();
                if body.get("reason") == Some(&Value::Null) {
                    return Ok(Action::Unskip { phase });
                }
                Ok(Action::Skip { phase, reason: line(body.get("reason"), 500)? })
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
                let phase = text("phase").filter(|p| re!(r"^[a-z0-9][a-z0-9-]*$").is_match(p)).ok_or_else(bad_request)?;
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
            _ => Err(bad_request()),
        }
    }

    pub fn apply(self, map: &Path) -> Result<(), String> {
        mark_own_write();
        match self {
            Action::Tick { id, index, done } => {
                let file = map.join(format!("{id}.md"));
                let text = fs::read_to_string(&file).map_err(io_error)?;
                mark_tick();
                fs::write(&file, set_task(&text, index, done)?).map_err(io_error)
            }
            Action::Note { id, note } => {
                let file = map.join(format!("{id}.md"));
                let text = fs::read_to_string(&file).map_err(io_error)?;
                fs::write(&file, add_note(&text, &note)).map_err(io_error)
            }
            Action::Situation { word, on } => {
                let file = map.join("MAP.md");
                let text = fs::read_to_string(&file).map_err(io_error)?;
                fs::write(&file, set_in_list(&text, "situation", &word, on).ok_or("map/MAP.md has no situation line")?).map_err(io_error)
            }
            Action::Skip { phase, reason } => {
                let file = map.join(&phase).join("_phase.md");
                only_a_skip(&file)?;
                fs::create_dir_all(map.join(&phase)).map_err(io_error)?;
                fs::write(file, format!("---\nstatus: skipped\n---\n\n{reason}\n")).map_err(io_error)
            }
            Action::Unskip { phase } => {
                let file = map.join(&phase).join("_phase.md");
                only_a_skip(&file)?;
                if file.exists() { fs::remove_file(file).map_err(io_error) } else { Ok(()) }
            }
            Action::Phase { title, after, about } => {
                create_new(&map.join(slug(&title)).join("_phase.md"), &format!("---\ntitle: {title}\nafter: {after}\n---\n\n{about}"))
            }
            Action::Step { title, phase } => {
                create_new(&map.join(&phase).join(format!("{}.md", slug(&title))), &format!("---\ntitle: {title}\nstatus: not-started\n---\n\n## Decision\n\n"))
            }
        }
    }
}

fn is_phase_name(name: &str) -> bool {
    re!(r"^[0-9]{2}-[a-z0-9-]+$").is_match(name)
}

fn step_id(id: Option<&str>) -> Result<String, String> {
    id.filter(|id| re!(r"^[a-z0-9][a-z0-9-]*/[a-z0-9][a-z0-9-]*$").is_match(id)).map(String::from).ok_or_else(bad_request)
}

fn line(value: Option<&Value>, max: usize) -> Result<String, String> {
    let text = value.and_then(Value::as_str).filter(|s| !s.trim().is_empty() && utf16_len(s) <= max).ok_or_else(bad_request)?;
    Ok(collapse(text))
}

/// The viewer owns a phase file only when it holds nothing but a skip and its reason.
fn only_a_skip(file: &Path) -> Result<(), String> {
    match fs::read(file) {
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(()),
        Err(error) => Err(error.to_string()),
        Ok(bytes) if std::str::from_utf8(&bytes).is_ok_and(|text| re!(r"^---\r?\nstatus: skipped\r?\n---\r?\n").is_match(text)) => Ok(()),
        Ok(_) => Err("this phase file holds more than a skip: edit it by hand".into()),
    }
}

fn create_new(file: &Path, text: &str) -> Result<(), String> {
    if file.exists() {
        return Err("already in the map".into());
    }
    fs::create_dir_all(file.parent().unwrap_or(file)).map_err(io_error)?;
    fs::write(file, text).map_err(io_error)
}

fn bad_request() -> String {
    "bad request".into()
}

fn io_error(error: io::Error) -> String {
    if error.kind() == io::ErrorKind::NotFound { "not in the map".into() } else { error.to_string() }
}
