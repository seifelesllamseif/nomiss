//! Everything done on the map, by the person on the page and by agents. Kept in the clone's own git folder: it lasts as
//! long as the clone does, and is never committed. Without git, it is beside the agents' reports.
use crate::activity;
use crate::helpers::fs::{append_in, read};
use crate::helpers::git;
use serde_json::Value;
use std::collections::BTreeSet;
use std::io;
use std::path::{Path, PathBuf};

/// As many as the page is sent.
const LAST: usize = 1000;

/// The folder it may write in, and the file. Two maps in one repository have their own.
pub fn file(project: &Path) -> io::Result<(PathBuf, PathBuf)> {
    if let Some(said) = git::output(project, &["rev-parse", "--git-common-dir", "--show-prefix"]) {
        let mut lines = said.lines();
        let root = project.join(lines.next().unwrap_or(".git"));
        let name = lines.next().unwrap_or("").trim_matches('/').replace('/', "-");
        return Ok((root.clone(), root.join("nomiss").join(format!("{}.jsonl", if name.is_empty() { "log" } else { &name }))));
    }
    let reports = activity::file(project)?;
    Ok((reports.parent().unwrap_or(project).to_path_buf(), reports.with_extension("log.jsonl")))
}

pub fn add(project: &Path, records: &[String]) -> io::Result<()> {
    let (root, file) = file(project)?;
    append_in(&root, &file, &records.iter().map(|r| format!("{r}\n")).collect::<String>())
}

/// The last of it, newest first. An agent kept from writing in the git folder has only its report in the temp folder,
/// which is emptied now and then: what is there and not here yet is taken over.
// ponytail: never shortened, and read whole; a line is about 100 bytes, so years of work are a few MB.
pub fn all(project: &Path) -> Vec<Value> {
    let mut lines: Vec<String> = file(project).map(|(_, file)| read(&file)).unwrap_or_default().lines().map(String::from).collect();
    let have: BTreeSet<String> = lines.iter().cloned().collect();
    let new: Vec<String> = activity::file(project).map(|file| read(&file)).unwrap_or_default().lines().filter(|line| !have.contains(*line)).map(String::from).collect();
    if !new.is_empty() {
        let _ = add(project, &new);
        lines.extend(new);
    }
    let mut seen = BTreeSet::new();
    let mut records: Vec<Value> = lines.into_iter().filter(|line| seen.insert(line.clone())).filter_map(|line| serde_json::from_str(&line).ok()).filter(|r: &Value| r["at"].is_u64()).collect();
    records.sort_by_key(|record| std::cmp::Reverse(record["at"].as_u64()));
    records.truncate(LAST);
    records
}
