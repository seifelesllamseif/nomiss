//! Agent stop hooks. When an agent ends a turn with work the map has not caught up with, the hook asks it to
//! go on, once. One command serves every host's stop event; only where it is configured and the shape of the
//! answer differ. Opt-in (`nomiss init --agents`): the git pre-commit hook and CI cover every agent without it.
use crate::activity;
use crate::check::{MAY_BE_WRONG, behind_on, check, uncommitted};
use crate::helpers::fs::write_in;
use crate::helpers::path::user_home;
use crate::server::FROM_THE_MAP;
use crate::store::{Blueprint, Project};
use serde_json::{Value, json};
use std::io::{self, Read};
use std::path::{Path, PathBuf};
use std::fs;

pub const HOSTS: [&str; 4] = ["claude", "codex", "cursor", "gemini"];

/// `nomiss hook stop <host>`: reads the host's stop event on stdin, prints its answer. Always exits 0.
pub fn stop(host: &str) -> i32 {
    let mut raw = String::new();
    let _ = io::stdin().read_to_string(&mut raw);
    let answer = match (reason(&serde_json::from_str(&raw).unwrap_or(Value::Null)), host) {
        (None, _) => json!({}),
        (Some(reason), "cursor") => json!({ "followup_message": reason }),
        (Some(reason), _) => json!({ "decision": "block", "reason": reason }),
    };
    println!("{answer}");
    0
}

fn reason(event: &Value) -> Option<String> {
    // One nudge per stop: a turn a stop hook already continued, or one Cursor already followed up, may end. An agent the
    // map started may end its turn to ask.
    if std::env::var_os(FROM_THE_MAP).is_some() || event["stop_hook_active"] == true || event["loop_count"].as_u64().unwrap_or(0) > 0 || event["status"].as_str().is_some_and(|s| s != "completed") {
        return None;
    }
    let cwd = event["cwd"].as_str().or_else(|| event["workspace_roots"][0].as_str()).map_or_else(|| PathBuf::from("."), PathBuf::from);
    let dir = cwd.ancestors().find(|dir| Project::has_map(dir))?.to_path_buf();
    // The transcript is made when the session starts: commits after it are this session's work.
    let since = event["transcript_path"].as_str().and_then(|path| fs::metadata(path).ok()?.created().ok());
    // An agent that ended its work with `nomiss working --done` has been told; what is left waits for its commit, except a
    // decision its change made wrong: Codex was seen to read that and stop.
    let told = activity::current(&dir).iter().any(|r| r["state"] == "done" && since.is_none_or(|start| activity::at(r) >= start));
    let (blueprint, project) = (Blueprint::installed(), Project::load(&dir));
    let mut lines = behind_on(&project, &check(&blueprint, &project), since);
    if told && !uncommitted(&dir).is_empty() { lines.retain(|line| line.starts_with(MAY_BE_WRONG)) }
    (!lines.is_empty()).then(|| format!("nomiss: before you finish, the map has not caught up with this session's work:\n{}", lines.join("\n")))
}

/// For `init --agents`: the stop hook in each host's project config, for the hosts this project or this
/// machine uses. A config that already runs it is left as it is; one that is not plain JSON is left alone.
pub fn install(dir: &Path) -> io::Result<()> {
    for host in HOSTS {
        let folder = format!(".{host}");
        if !dir.join(&folder).is_dir() && !user_home().join(&folder).is_dir() {
            continue;
        }
        let command = format!("command -v nomiss >/dev/null 2>&1 && nomiss hook stop {host} || echo '{{}}'");
        let (file, event, entry) = match host {
            "claude" => ("settings.json", "Stop", json!({ "hooks": [{ "type": "command", "command": command }] })),
            "codex" => ("hooks.json", "Stop", json!({ "hooks": [{ "type": "command", "command": command }] })),
            "cursor" => ("hooks.json", "stop", json!({ "command": command, "loop_limit": 1 })),
            _ => ("settings.json", "AfterAgent", json!({ "matcher": "*", "hooks": [{ "name": "nomiss", "type": "command", "command": command, "timeout": 30000 }] })),
        };
        let path = dir.join(&folder).join(file);
        let text = match fs::read_to_string(&path) {
            Err(error) if error.kind() == io::ErrorKind::NotFound => String::from("{}"),
            read => read?,
        };
        let shown = format!("{folder}/{file}");
        if text.contains("nomiss hook stop") {
            println!("{shown} already runs the nomiss stop hook");
            continue;
        }
        let Ok(Value::Object(mut config)) = serde_json::from_str::<Value>(&text) else {
            eprintln!("{shown} left as it was: not plain JSON; add a {event} hook running: nomiss hook stop {host}");
            continue;
        };
        if host == "cursor" {
            config.entry("version").or_insert(json!(1));
        }
        let hooks = config.entry("hooks").or_insert(json!({}));
        let Some(list) = hooks.as_object_mut().map(|h| h.entry(event).or_insert(json!([]))).and_then(Value::as_array_mut) else {
            eprintln!("{shown} left as it was: its hooks are not in the expected shape; add a {event} hook running: nomiss hook stop {host}");
            continue;
        };
        list.push(entry);
        let eol = if text.contains("\r\n") { "\r\n" } else { "\n" };
        let out = serde_json::to_string_pretty(&Value::Object(config)).unwrap_or_default().replace('\n', eol) + eol;
        write_in(dir, &path, &out)?;
        println!("{shown} now runs the nomiss stop hook");
    }
    Ok(())
}
