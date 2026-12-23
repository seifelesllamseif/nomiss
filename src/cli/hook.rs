//! Agent stop hooks. When an agent ends a turn with work the map has not caught up with, the hook asks it to
//! go on, once. One command serves every host's stop event; only where it is configured and the shape of the
//! answer differ. Opt-in (a question when the map is made, or `nomiss init --agents`): the git pre-commit hook and CI cover every agent without it.
use crate::activity::{self, Did, State};
use crate::check::{MAY_BE_WRONG, behind_on, check, uncommitted};
use crate::helpers::fs::write_in;
use crate::helpers::path::user_home;
use crate::server::{FROM_THE_MAP, run_by_an_agent};
use crate::skills;
use crate::store::{Blueprint, Project};
use serde_json::{Value, json};
use std::collections::BTreeSet;
use std::io::{self, BufRead, BufReader, IsTerminal, Read, Write};
use std::path::{Path, PathBuf};
use std::fs;

pub const HOSTS: [&str; 4] = ["claude", "codex", "cursor", "gemini"];
/// Those seen to do what the hook asks, on a real project. The rest are offered, not suggested.
const TRIED: [&str; 2] = ["claude", "codex"];

/// `nomiss hook stop <host>`: reads the host's stop event on stdin, prints its answer. Always exits 0.
pub fn stop(host: &str) -> i32 {
    let mut raw = String::new();
    let _ = io::stdin().read_to_string(&mut raw);
    let answer = match (reason(&serde_json::from_str(&raw).unwrap_or(Value::Null), host), host) {
        (None, _) => json!({}),
        (Some(reason), "cursor") => json!({ "followup_message": reason }),
        (Some(reason), _) => json!({ "decision": "block", "reason": reason }),
    };
    println!("{answer}");
    0
}

fn reason(event: &Value, host: &str) -> Option<String> {
    // One nudge per stop: a turn a stop hook already continued, or one Cursor already followed up, may end. An agent the
    // map started may end its turn to ask.
    if std::env::var_os(FROM_THE_MAP).is_some() || event["stop_hook_active"] == true || event["loop_count"].as_u64().unwrap_or(0) > 0 || event["status"].as_str().is_some_and(|s| s != "completed") {
        return None;
    }
    let cwd = event["cwd"].as_str().or_else(|| event["workspace_roots"][0].as_str()).map_or_else(|| PathBuf::from("."), PathBuf::from);
    let dir = cwd.ancestors().find(|dir| Project::has_map(dir))?.to_path_buf();
    // The transcript is made when the session starts: commits after it are this session's work.
    let since = event["transcript_path"].as_str().and_then(|path| fs::metadata(path).ok()?.created().ok());
    if let Some(path) = event["transcript_path"].as_str() { note_skills(&dir, Path::new(path), host) }
    // An agent that ended its work with `nomiss working --done` has been told; what is left waits for its commit, except a
    // decision its change made wrong: Codex was seen to read that and stop.
    let told = activity::current(&dir).iter().any(|r| r["state"] == "done" && since.is_none_or(|start| activity::at(r) >= start));
    let (blueprint, project) = (Blueprint::installed(), Project::load(&dir));
    let mut lines = behind_on(&project, &check(&blueprint, &project), since);
    if told && !uncommitted(&dir).is_empty() { lines.retain(|line| line.starts_with(MAY_BE_WRONG)) }
    (!lines.is_empty()).then(|| format!("nomiss: before you finish, the map has not caught up with this session's work:\n{}", lines.join("\n")))
}

/// The skills the session opened by its own means, which no command of nomiss saw: they are in its transcript, an event a
/// line. A host that writes it another way shows none.
fn note_skills(dir: &Path, transcript: &Path, host: &str) {
    let work = activity::work(dir, host);
    let Some(file) = fs::File::open(transcript).ok().filter(|_| !work.is_empty()) else { return };
    let calls = BufReader::new(file).lines().map_while(Result::ok).filter(|line| line.contains("\"tool_use\"")).filter_map(|line| serde_json::from_str::<Value>(&line).ok());
    let opened: BTreeSet<String> = calls.flat_map(|event| event["message"]["content"].as_array().cloned().unwrap_or_default()).filter_map(|part| skills::opened(part["name"].as_str()?, &part["input"])).collect();
    for name in opened.iter().filter(|name| !work.iter().any(|r| r["used"] == name.as_str())) {
        let _ = activity::report(dir, host, State::Used(name, Did::Opened));
    }
}

/// The hosts this project or this machine uses.
pub fn in_use(dir: &Path) -> Vec<String> {
    HOSTS.iter().filter(|host| [dir.to_path_buf(), user_home()].iter().any(|at| at.join(format!(".{host}")).is_dir())).map(|host| host.to_string()).collect()
}

/// Asks the person at the terminal which hosts get the hook. An agent that runs `init` is told to ask its user instead.
pub fn ask(found: &[String]) -> Vec<String> {
    let suggested: Vec<String> = found.iter().filter(|host| TRIED.contains(&host.as_str())).cloned().collect();
    if suggested.is_empty() {
        return vec![];
    }
    let (list, untried) = (suggested.join(", "), found.iter().filter(|host| !suggested.contains(host)).cloned().collect::<Vec<_>>().join(", "));
    let also = if untried.is_empty() { String::new() } else { format!(" Also here, not tried yet: {untried}.") };
    if !io::stdin().is_terminal() || !io::stdout().is_terminal() || run_by_an_agent() {
        println!("ask the user once, with your other questions: should their agent be asked to update the map before it finishes? Suggest yes. It adds a small config file to the project for each agent they pick: {list}.{also} On a yes: nomiss init --agents={} (with the ones they pick). On a no, or with nobody to ask, leave it", suggested.join(","));
        return vec![];
    }
    println!("\nShould your agent be asked to update the map before it finishes?\nThis adds a small config file to the project for each agent you pick.{also}");
    loop {
        print!("Press Enter for {}. Or type the ones you want, or no: ", suggested.join(" and "));
        let mut answer = String::new();
        if io::stdout().flush().is_err() || io::stdin().read_line(&mut answer).unwrap_or(0) == 0 {
            println!();
            return vec![];
        }
        if let Some(hosts) = picked(&answer, &suggested) {
            return hosts;
        }
    }
}

/// The hosts an answer names; None when it is not an answer.
fn picked(answer: &str, suggested: &[String]) -> Option<Vec<String>> {
    let words: Vec<String> = answer.to_lowercase().split([',', ' ', '\t', '\r', '\n']).filter(|word| !word.is_empty()).map(String::from).collect();
    match words.iter().map(String::as_str).collect::<Vec<_>>()[..] {
        [] | ["y" | "yes"] => Some(suggested.to_vec()),
        ["n" | "no"] => Some(vec![]),
        _ => words.iter().all(|word| HOSTS.contains(&word.as_str())).then_some(words),
    }
}

/// The stop hook in the project config of each host. A config that already runs it is left as it is; one that is not
/// plain JSON is left alone.
pub fn install(dir: &Path, hosts: &[String]) -> io::Result<()> {
    for host in hosts.iter().map(String::as_str) {
        let folder = format!(".{host}");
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
        println!("{shown} now runs the nomiss stop hook{}", if matches!(host, "codex" | "gemini") { "; it starts once you trust this project there" } else { "" });
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    #[test]
    fn an_answer_picks_the_suggested_ones_none_or_those_it_names() {
        let suggested = ["claude".to_string(), "codex".to_string()];
        let picked = |answer: &str| super::picked(answer, &suggested).map(|hosts| hosts.join(" "));
        assert_eq!(["\n", "Yes\r\n", "no\n", "codex\n", "Claude, cursor\n"].map(picked), ["claude codex", "claude codex", "", "codex", "claude cursor"].map(|s| Some(s.to_string())));
        assert_eq!(["maybe\n", "claude and codex\n", "no codex\n"].map(picked), [None, None, None]);
    }
}
