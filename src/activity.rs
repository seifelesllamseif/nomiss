//! What agents say they are working on, kept outside the project so nothing lands in git.
use crate::helpers::clock::now_ms;
use crate::helpers::fs::own_temp;
use crate::helpers::text::cut;
use crate::log;
use serde_json::{Map, Value, json};
use std::fs::{self, OpenOptions};
use std::io::{self, Write};
use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

const FOLD_PAST_BYTES: u64 = 64 * 1024;

/// One file per project: the end of its path to read, and a number of the whole path, so that no two share one,
/// whatever letters their folders are named in.
pub fn file(project: &Path) -> io::Result<PathBuf> {
    let path = project.canonicalize().unwrap_or_else(|_| project.to_path_buf());
    let path = path.to_string_lossy();
    let name: String = path.chars().skip(path.chars().count().saturating_sub(40)).map(|c| if c.is_ascii_alphanumeric() { c } else { '-' }).collect();
    Ok(own_temp("nomiss-activity")?.join(format!("{}-{:016x}.jsonl", name.trim_matches('-'), crate::assets::hash_of(path.as_bytes()))))
}

pub enum Did<'a> {
    Opened,
    /// It says that it follows it already.
    Said,
    /// What it did for the work, and whether the agent turned it off for that.
    Judged { helped: bool, why: &'a str, off: bool },
}

pub enum State<'a> {
    /// The step, the task in the agent's words, if it gave any, and the skills it was given for it.
    On(&'a str, &'a str, &'a [String]),
    /// What it did with this skill.
    Used(&'a str, Did<'a>),
    /// With the tokens it used since it said so last, or 0 where nobody counts them.
    Done(u64),
    /// Ended by the person at the map, or by an error: nothing is done.
    Stopped(u64),
}

/// Appends one line; appends from agents running at once do not overwrite each other.
pub fn report(project: &Path, agent: &str, state: State) -> io::Result<()> {
    let path = file(project)?;
    if fs::metadata(&path).is_ok_and(|m| m.len() > FOLD_PAST_BYTES) {
        let folded: String = current(project).iter().map(|r| format!("{r}\n")).collect();
        fs::write(&path, folded)?;
    }
    let on = current(project).into_iter().find(|r| r["agent"] == agent).and_then(|r| r["step"].as_str().map(String::from));
    let (word, step, task) = match state { State::On(step, task, _) => ("working", Some(step), task), State::Used(..) => ("working", on.as_deref(), ""), State::Done(_) => ("done", None, ""), State::Stopped(_) => ("stopped", None, "") };
    let mut record = json!({ "agent": agent, "step": step, "state": word, "at": now_ms() });
    match state {
        State::On(_, _, skills) if !skills.is_empty() => record["skills"] = json!(skills),
        State::Used(skill, did) => {
            record["used"] = skill.into();
            match did {
                Did::Opened => {}
                Did::Said => record["said"] = true.into(),
                Did::Judged { helped, why, off } => {
                    record["helped"] = helped.into();
                    record["why"] = cut(why.trim(), 200).into();
                    if off { record["off"] = true.into() }
                }
            }
        }
        State::Done(used) | State::Stopped(used) if used > 0 => record["tokens"] = used.into(),
        _ => {}
    }
    if !task.is_empty() {
        record["task"] = cut(task, 200).into();
    }
    // An agent may be kept from writing there; the server takes it over from here then.
    let _ = log::add(project, &[record.to_string()]);
    OpenOptions::new().create(true).append(true).open(&path)?.write_all(format!("{record}\n").as_bytes())
}

/// The last line each agent wrote. A done line keeps the step the agent was on.
pub fn current(project: &Path) -> Vec<Value> {
    let text = file(project).and_then(fs::read_to_string).unwrap_or_default();
    let mut agents: Map<String, Value> = Map::new();
    for mut record in text.lines().filter_map(|l| serde_json::from_str::<Value>(l).ok()) {
        let Some(name) = record["agent"].as_str().map(String::from) else { continue };
        if record["step"].is_null() && let Some(before) = agents.get(&name) {
            record["step"] = before["step"].clone();
        }
        // A skill it opened says nothing new about where it is.
        if record["used"].is_null() || !agents.contains_key(&name) { agents.insert(name, record); }
    }
    agents.into_iter().map(|(_, r)| r).collect()
}

/// When the agent's latest piece of work began: the first step it named after its last one ended.
pub fn began(project: &Path, agent: &str) -> Option<SystemTime> {
    work(project, agent).last().map(at)
}

/// What the agent reported in its latest piece of work, the last first.
pub fn work(project: &Path, agent: &str) -> Vec<Value> {
    let text = file(project).and_then(fs::read_to_string).unwrap_or_default();
    let own: Vec<Value> = text.lines().filter_map(|l| serde_json::from_str(l).ok()).filter(|r: &Value| r["agent"] == agent).collect();
    own.into_iter().rev().skip_while(|r| r["state"] != "working").take_while(|r| r["state"] == "working").collect()
}

pub fn at(record: &Value) -> SystemTime {
    UNIX_EPOCH + Duration::from_millis(record["at"].as_u64().unwrap_or(0))
}
