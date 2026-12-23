mod common;

use common::tree;
use nomiss::check::done_when;
use nomiss::store::Blueprint;
use std::fs;
use std::io::Write;
use std::process::{Command, Stdio};

fn nomiss(dir: &std::path::Path, home: &std::path::Path, args: &[&str], stdin: &str) -> String {
    let mut child = Command::new(env!("CARGO_BIN_EXE_nomiss")).args(args).current_dir(dir).env("HOME", home)
        .env_remove("NOMISS_FROM_THE_MAP") // set for an agent the map started, which may run these tests: the hook is silent there
        .stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped()).spawn().unwrap();
    child.stdin.take().unwrap().write_all(stdin.as_bytes()).unwrap();
    let out = child.wait_with_output().unwrap();
    assert!(out.status.success(), "{}", String::from_utf8_lossy(&out.stderr));
    String::from_utf8(out.stdout).unwrap()
}

#[test]
fn init_adds_the_stop_hook_for_the_hosts_in_use_and_keeps_their_config() {
    let home = tree(&[(".claude/x", ""), (".cursor/x", "")]);
    let dir = tree(&[
        (".claude/settings.json", "{\n  \"permissions\": { \"allow\": [\"Bash(ls)\"] },\n  \"hooks\": { \"PreToolUse\": [] }\n}\n"),
        (".gemini/settings.json", "{ // comments: not plain JSON\n}\n"),
    ]);
    nomiss(&dir, &home, &["init", "--agents"], "");
    let claude = fs::read_to_string(dir.join(".claude/settings.json")).unwrap();
    assert!(claude.find("permissions").unwrap() < claude.find("PreToolUse").unwrap() && claude.find("PreToolUse").unwrap() < claude.find("\"Stop\"").unwrap(), "{claude}");
    assert!(claude.contains("nomiss hook stop claude"));
    let cursor: serde_json::Value = serde_json::from_str(&fs::read_to_string(dir.join(".cursor/hooks.json")).unwrap()).unwrap();
    assert_eq!(cursor["version"], 1);
    assert_eq!(cursor["hooks"]["stop"][0]["loop_limit"], 1);
    assert!(!dir.join(".codex").exists(), "codex is not used here");
    assert_eq!(fs::read_to_string(dir.join(".gemini/settings.json")).unwrap(), "{ // comments: not plain JSON\n}\n");
    nomiss(&dir, &home, &["init", "--agents"], "");
    assert_eq!(fs::read_to_string(dir.join(".claude/settings.json")).unwrap(), claude, "twice changes nothing");
}

/// Output that is not a terminal is an agent's or a script's: it is told to ask, once, and nothing is added.
#[test]
fn a_new_map_has_the_agent_ask_about_the_hook_and_an_old_one_does_not() {
    let home = tree(&[(".claude/x", ""), (".gemini/x", "")]);
    let dir = tree(&[]);
    let said = nomiss(&dir, &home, &["init"], "");
    assert!(said.contains("ask the user once") && said.contains("nomiss init --agents=claude (with") && said.contains("not tried yet: gemini"), "{said}");
    assert!(!dir.join(".claude").exists() && !dir.join(".gemini").exists());
    assert!(!nomiss(&dir, &home, &["init"], "").contains("ask the user once"));
    let said = nomiss(&dir, &home, &["init", "--agents=codex"], "");
    assert!(dir.join(".codex/hooks.json").exists() && !dir.join(".claude").exists() && said.contains("once you trust this project"), "only the one named: {said}");
    assert!(!nomiss(&tree(&[]), &tree(&[]), &["init"], "").contains("ask the user once"), "no agent here, nothing to ask");
    let nowhere = tree(&[]);
    let refused = Command::new(env!("CARGO_BIN_EXE_nomiss")).args(["init", "--agents=clippy"]).arg(&nowhere).env("HOME", &home).output().unwrap();
    assert!(!refused.status.success() && !nowhere.join("map").exists(), "a name it does not know changes nothing");
}

#[test]
fn the_stop_hook_asks_once_for_what_this_session_left_behind() {
    let home = tree(&[]);
    let dir = tree(&[
        ("map/MAP.md", "---\nstage: 7\nreview: all\n---\n"),
        ("map/07-foundations/tooling.md", "---\nstatus: done\nby: a\n---\n## Decision\nx\n## Evidence\n- package.json\n"),
        ("map/07-foundations/repository.md", "---\nstatus: done\n---\n## Decision\nold backlog\n## Evidence\n- README.md\n"),
        ("package.json", "{}"),
        ("README.md", "x"),
    ]);
    let git = |args: &[&str]| assert!(Command::new("git").arg("-C").arg(&dir).args(["-c", "user.name=t", "-c", "user.email=t@t"]).args(args).status().unwrap().success());
    git(&["init", "-q", "-b", "main"]);
    git(&["add", "-A"]);
    git(&["commit", "-q", "-m", "before the session"]);
    std::thread::sleep(std::time::Duration::from_millis(1100)); // git dates are whole seconds
    let transcript = dir.join(".git/transcript.jsonl");
    fs::write(&transcript, "").unwrap();
    let event = |extra: &str| format!("{{\"cwd\":{:?},\"transcript_path\":{:?}{extra}}}", dir.display().to_string(), transcript.display().to_string());
    let stop = |host: &str, extra: &str| serde_json::from_str::<serde_json::Value>(&nomiss(&dir, &home, &["hook", "stop", host], &event(extra))).unwrap();

    assert_eq!(stop("claude", ""), serde_json::json!({}), "nothing done this session, the old backlog is check's");
    fs::write(dir.join("package.json"), "{\"scripts\":{}}").unwrap();
    // Told by `working --done`, the agent is asked again only about a decision its change may have made wrong.
    fs::write(dir.join("map/07-foundations/branching.md"), "---\nstatus: done\nkey: true\nby: a\n---\n## Decision\nz\n").unwrap();
    nomiss(&dir, &home, &["working", "--done", "--as", "a"], "");
    let reason = stop("codex", "")["reason"].as_str().unwrap().to_string();
    assert!(reason.contains("07-foundations/tooling: x") && !reason.contains("second look") && !reason.contains("branching"), "{reason}");
    fs::remove_file(dir.join("map/07-foundations/branching.md")).unwrap();
    git(&["commit", "-q", "-am", "a script"]);
    let claude = stop("claude", "");
    assert_eq!(claude["decision"], "block");
    let reason = claude["reason"].as_str().unwrap();
    assert!(reason.contains("Update the Decision of any it makes wrong") && reason.contains("07-foundations/tooling: x") && !reason.contains("repository"), "{reason}");
    assert_eq!(stop("codex", "")["decision"], "block");
    assert_eq!(stop("gemini", "")["decision"], "block");
    assert!(stop("cursor", ",\"status\":\"completed\",\"loop_count\":0")["followup_message"].as_str().unwrap().contains("tooling"));
    // Asked once: a continued turn, a Cursor follow-up or an aborted run may end.
    assert_eq!(stop("claude", ",\"stop_hook_active\":true"), serde_json::json!({}));
    assert_eq!(stop("cursor", ",\"status\":\"completed\",\"loop_count\":1"), serde_json::json!({}));
    assert_eq!(stop("cursor", ",\"status\":\"aborted\",\"loop_count\":0"), serde_json::json!({}));

    // The step updated and committed: its second look can wait for others, unless skipping the step hurts somebody.
    let holds: String = done_when(&Blueprint::installed().steps["07-foundations/tooling"]).iter().map(|line| format!("- Holds: {} Checked: package.json\n", &line[2..])).collect();
    let step = format!("---\nstatus: done\nby: a\n---\n## Decision\ny\n## Evidence\n- package.json\n{holds}");
    fs::write(dir.join("map/07-foundations/tooling.md"), &step).unwrap();
    git(&["commit", "-q", "-am", "the step"]);
    assert_eq!(stop("claude", ""), serde_json::json!({}));
    fs::write(dir.join("map/07-foundations/tooling.md"), step.replace("by: a", "by: a\nkey: true")).unwrap();
    git(&["commit", "-q", "-am", "a key step"]);
    let reason = stop("claude", "")["reason"].as_str().unwrap().to_string();
    assert!(reason.contains("wait for a second look") && reason.contains("run `nomiss review`") && !reason.contains("commit?") && !reason.contains("Update the Decision"), "{reason}");
}
