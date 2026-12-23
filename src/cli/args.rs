use crate::helpers::git;
use crate::helpers::path::absolute;
use crate::store::Project;
use std::env;
use std::path::{Path, PathBuf};

const DEFAULT_PORT: u16 = 6420;

pub struct Args {
    pub command: Option<String>,
    pub dir: PathBuf,
    pub port: u16,
    pub json: bool,
    /// For check: only the steps the staged files touch, for the commit hook.
    pub staged: bool,
    /// For check: also fail until every key step up to deployment is settled.
    pub release: bool,
    /// For init: also add the stop hook, for the agent hosts named (`--agents=claude,codex`) or, with none named, those in use.
    pub agents: Option<Vec<String>>,
    /// For init: an empty map, though git still has the one that was here.
    pub new: bool,
    /// For prove: run the commands instead of showing them.
    pub run: bool,
    pub help: bool,
    pub version: bool,
    /// For working and review: the steps or phases named, or the task in words. For working: the agent's name and whether it is done.
    pub steps: Vec<String>,
    pub agent: Option<String>,
    pub done: bool,
    /// For use: what the agent makes of the skill.
    pub helped: Option<String>,
    pub useless: Option<String>,
    pub turn: Option<bool>,
    /// For name: the names or domains to look up.
    pub names: Vec<String>,
    /// The first option nomiss does not know, to report instead of reading it as a folder.
    pub unknown_option: Option<String>,
}

impl Args {
    pub fn parse(mut raw: Vec<String>) -> Args {
        let port = take_flag(&mut raw, "--port").or_else(|| env::var("NOMISS_PORT").ok()).and_then(|p| p.parse().ok()).unwrap_or(DEFAULT_PORT);
        let json = take_switch(&mut raw, "--json");
        let staged = take_switch(&mut raw, "--staged");
        let release = take_switch(&mut raw, "--release");
        let named = raw.iter().position(|a| a.starts_with("--agents=")).map(|at| raw.remove(at));
        let named = named.map(|a| a["--agents=".len()..].split(',').map(|host| host.trim().to_lowercase()).filter(|host| !host.is_empty()).collect());
        let agents = if take_switch(&mut raw, "--agents") { named.or(Some(vec![])) } else { named };
        let new = take_switch(&mut raw, "--new");
        let run = take_switch(&mut raw, "--run");
        let help = take_switch(&mut raw, "--help");
        let help = take_switch(&mut raw, "-h") || help;
        let version = take_switch(&mut raw, "--version");
        let version = take_switch(&mut raw, "-V") || version;
        let agent = take_flag(&mut raw, "--as");
        let done = take_switch(&mut raw, "--done");
        let (helped, useless) = (take_flag(&mut raw, "--helped"), take_flag(&mut raw, "--useless"));
        let turn = take_switch(&mut raw, "--on").then_some(true).or(take_switch(&mut raw, "--off").then_some(false));
        let unknown_option = raw.iter().find(|a| a.starts_with('-')).cloned();
        if raw.len() > 1 && raw[0] == "self" {
            let joined = format!("self {}", raw[1]);
            raw.splice(0..2, [joined]);
        }
        let command = raw.first().map(|c| match c.as_str() {
            "i" => "init".into(),
            "c" => "check".into(),
            "s" => "serve".into(),
            _ => c.clone(),
        });
        // `working 'add a webhook' ../shop`: a folder is the project; the rest are steps, or the task in words.
        let steps = if matches!(command.as_deref(), Some("working" | "review")) {
            let (folders, steps): (Vec<String>, Vec<String>) = raw.drain(1..).partition(|a| Project::has_map(Path::new(a)) || !a.contains(' ') && (a.starts_with("./") || a.starts_with("..") || a == "." || Path::new(a).is_absolute() && Path::new(a).is_dir()));
            raw.extend(folders);
            steps
        } else {
            vec![]
        };
        let names = if matches!(command.as_deref(), Some("name" | "hook" | "skill" | "use")) { raw.drain(1..).collect() } else { vec![] };
        let dir = project_dir(raw.get(1).map(String::as_str), command.as_deref() == Some("init"));
        Args { command, dir, port, json, staged, release, agents, new, run, help, version, steps, agent, done, helped, useless, turn, names, unknown_option }
    }
}

fn take_switch(raw: &mut Vec<String>, name: &str) -> bool {
    let before = raw.len();
    raw.retain(|a| a != name);
    raw.len() != before
}

/// The flag's value, or an empty one when the flag is last or followed by another option.
fn take_flag(raw: &mut Vec<String>, name: &str) -> Option<String> {
    let at = raw.iter().position(|a| a == name)?;
    let value = raw.get(at + 1).filter(|v| !v.starts_with('-')).cloned();
    raw.drain(at..at + 1 + usize::from(value.is_some()));
    Some(value.unwrap_or_default())
}

fn project_dir(given: Option<&str>, init: bool) -> PathBuf {
    let start = absolute(Path::new(given.unwrap_or(".")));
    if given.is_some() {
        return start;
    }
    let nearest = start.ancestors().find(|dir| Project::has_map(dir) || dir.join(".git").exists());
    if let Some(root) = nearest.filter(|dir| Project::has_map(dir)) {
        return root.to_path_buf();
    }
    let repo_root = || git::output(&start, &["rev-parse", "--show-toplevel"]).map(|s| PathBuf::from(s.trim())).filter(|p| !p.as_os_str().is_empty());
    if init && let Some(root) = repo_root() {
        return root;
    }
    start
}
