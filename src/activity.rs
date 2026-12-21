//! What agents say they are working on, kept outside the project so nothing lands in git.
use crate::helpers::clock::now_ms;
use serde_json::{Map, Value, json};
use std::fs::{self, OpenOptions};
use std::io::{self, Write};
use std::path::{Path, PathBuf};

const FOLD_PAST_BYTES: u64 = 64 * 1024;

/// One file per project, named after its full path so two checkouts never share one.
pub fn file(project: &Path) -> PathBuf {
    let path = project.canonicalize().unwrap_or_else(|_| project.to_path_buf());
    let name: String = path.to_string_lossy().chars().map(|c| if c.is_ascii_alphanumeric() { c } else { '-' }).collect();
    std::env::temp_dir().join("nomiss-activity").join(format!("{}.jsonl", name.trim_matches('-')))
}

/// Appends one line; appends from agents running at once do not overwrite each other.
pub fn report(project: &Path, agent: &str, step: Option<&str>) -> io::Result<()> {
    let path = file(project);
    fs::create_dir_all(path.parent().unwrap())?;
    if fs::metadata(&path).is_ok_and(|m| m.len() > FOLD_PAST_BYTES) {
        let folded: String = current(project).iter().map(|r| format!("{r}\n")).collect();
        fs::write(&path, folded)?;
    }
    let record = json!({ "agent": agent, "step": step, "state": if step.is_some() { "working" } else { "done" }, "at": now_ms() });
    OpenOptions::new().create(true).append(true).open(&path)?.write_all(format!("{record}\n").as_bytes())
}

/// The last line each agent wrote. A done line keeps the step the agent was on.
pub fn current(project: &Path) -> Vec<Value> {
    let text = fs::read_to_string(file(project)).unwrap_or_default();
    let mut agents: Map<String, Value> = Map::new();
    for mut record in text.lines().filter_map(|l| serde_json::from_str::<Value>(l).ok()) {
        let Some(name) = record["agent"].as_str().map(String::from) else { continue };
        if record["step"].is_null() && let Some(before) = agents.get(&name) {
            record["step"] = before["step"].clone();
        }
        agents.insert(name, record);
    }
    agents.into_iter().map(|(_, r)| r).collect()
}
