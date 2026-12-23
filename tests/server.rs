mod common;

use common::{fm, tree};
use serde_json::{Value, json};
use std::fs;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::TcpStream;
use std::path::Path;
use std::process::{Child, Command, Stdio};
use std::thread::sleep;
use std::time::{Duration, Instant};

struct Server {
    program: Child,
    address: String,
    key: String,
}

impl Drop for Server {
    fn drop(&mut self) {
        let _ = self.program.kill();
        let _ = self.program.wait();
    }
}

impl Server {
    /// `nomiss serve` on this folder, with these programs first on its PATH.
    fn start(dir: &Path, programs: &Path) -> Server {
        let path = std::env::join_paths([programs.to_path_buf()].into_iter().chain(std::env::split_paths(&std::env::var_os("PATH").unwrap()))).unwrap();
        // Whichever agent runs these tests is not the one that serves the map.
        let mut serve = Command::new(env!("CARGO_BIN_EXE_nomiss"));
        ["CLAUDECODE", "CODEX_THREAD_ID", "GEMINI_CLI", "OPENCODE"].iter().for_each(|sign| { serve.env_remove(sign); });
        let mut program = serve.args(["serve", "--port", "0"]).arg(dir).env("PATH", path).stdout(Stdio::piped()).spawn().unwrap();
        let mut line = String::new();
        BufReader::new(program.stdout.as_mut().unwrap()).read_line(&mut line).unwrap();
        let link = line.split("http://").nth(1).and_then(|rest| rest.split_whitespace().next()).unwrap_or_else(|| panic!("{line}"));
        let (address, key) = link.split_once("/#k=").unwrap_or_else(|| panic!("{line}"));
        Server { program, address: address.into(), key: key.into() }
    }

    fn reply(&self, first: &str, headers: &[&str], body: &str) -> String {
        let mut stream = TcpStream::connect(&self.address).unwrap();
        let head = [&[first], headers].concat().join("\r\n");
        stream.write_all(format!("{head}\r\nContent-Length: {}\r\n\r\n{body}", body.len()).as_bytes()).unwrap();
        let mut reply = String::new();
        stream.read_to_string(&mut reply).unwrap();
        reply
    }

    fn get(&self, path: &str) -> Value {
        let reply = self.reply(&format!("GET {path} HTTP/1.1"), &[&format!("Host: {}", self.address)], "");
        serde_json::from_str(reply.split_once("\r\n\r\n").unwrap().1).unwrap_or_else(|_| panic!("{reply}"))
    }

    /// What the page sends, and what comes back: the code and the text.
    fn post(&self, what: &str, body: Value) -> (u16, String) {
        let reply = self.reply(&format!("POST /api/{what} HTTP/1.1"), &[&format!("Host: {}", self.address), "Content-Type: application/json"], &body.to_string());
        (reply.split(' ').nth(1).unwrap().parse().unwrap(), reply.split_once("\r\n\r\n").unwrap().1.into())
    }

    /// The agent the page started, once it is in this state.
    fn run_that(&self, state: &str) -> Value {
        let since = Instant::now();
        loop {
            let run = self.get("/activity")["run"].take();
            if run["state"] == state { return run }
            assert!(since.elapsed() < Duration::from_secs(20), "not {state}: {run}");
            sleep(Duration::from_millis(50));
        }
    }
}

#[test]
fn only_a_page_opened_on_this_computer_reads_or_changes_the_map() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8\nsituation: [users]", "\n# shop\n"))]);
    let server = Server::start(&dir, &dir);
    let ours = &server.address;
    let reply = |first: &str, headers: &[&str], body: &str| server.reply(first, headers, body);
    let ask = |first: &str, headers: &[&str], body: &str| reply(first, headers, body).split(' ').nth(1).and_then(|code| code.parse().ok()).unwrap_or(0);
    let host = format!("Host: {ours}");
    let origin = format!("Origin: http://{ours}");
    let json = "Content-Type: application/json";

    for path in ["/", "/project", "/activity", "/events", "/update", "/scan", "/data", "/history"] {
        // A website that points its own name at 127.0.0.1 sends that name.
        assert_eq!(ask(&format!("GET {path} HTTP/1.1"), &["Host: site.test:6420"], ""), 403, "{path}");
    }
    for path in ["/", "/project", "/activity", "/data", "/history"] {
        assert_eq!(ask(&format!("GET {path} HTTP/1.1"), &[&host], ""), 200, "{path}");
    }

    let lost = reply("GET /nowhere HTTP/1.1", &[&host], "");
    assert!(lost.starts_with("HTTP/1.1 404 ") && lost.contains(r#"<a href="/">"#), "{lost}");

    // A website that shows the map in a frame could lay its own button over one of the map's.
    assert!(reply("GET / HTTP/1.1", &[&host], "").split("\r\n\r\n").next().unwrap().contains("Content-Security-Policy: frame-ancestors 'self' "));

    let grow = |headers: &[&str]| ask("POST /api/situation HTTP/1.1", headers, r#"{"word": "team", "on": true}"#);
    let head = || std::fs::read_to_string(dir.join("map/MAP.md")).unwrap();
    for wrong in [&["Host: site.test", json][..], &[&host, "Origin: http://site.test", json], &[&host, &origin, "Content-Type: text/plain"]] {
        assert_eq!(grow(wrong), 403, "{wrong:?}");
    }
    assert!(head().contains("situation: [users]\n"));
    assert_eq!(grow(&[&host, &origin, json]), 204);
    assert!(head().contains("situation: [users, team]\n"));
}

#[test]
fn what_the_page_changed_can_be_taken_back_until_someone_else_changes_it() {
    let head = fm("stage: 8\nsituation: [users]", "\n# shop\n");
    let dir = tree(&[("map/MAP.md", &head)]);
    let server = Server::start(&dir, &dir);
    let (skip, map) = (dir.join("map/03-product-definition/_phase.md"), dir.join("map/MAP.md"));
    let next = || { let data = server.get("/data"); [data["undo"].clone(), data["redo"].clone()] };
    let ask = |what: &str| server.post(what, json!({}));
    assert_eq!(next(), [Value::Null, Value::Null]);
    assert_eq!(ask("undo").0, 400);

    let skipped = json!(["skip", "03-product-definition"]);
    assert_eq!(server.post("skip", json!({ "phase": "03-product-definition" })).0, 204);
    assert!(skip.exists());
    assert_eq!(next(), [skipped.clone(), Value::Null]);
    assert_eq!(ask("undo").0, 204);
    assert!(!skip.exists());
    assert_eq!(next(), [Value::Null, skipped]);
    assert_eq!(ask("redo").0, 204);
    assert!(skip.exists());

    // The one before it, too; a new change ends what could be done again.
    assert_eq!(server.post("situation", json!({ "word": "team", "on": true })).0, 204);
    assert_eq!((ask("undo").0, ask("undo").0), (204, 204));
    assert!(!skip.exists() && fs::read_to_string(&map).unwrap() == head);
    assert_eq!(server.post("situation", json!({ "word": "money", "on": true })).0, 204);
    assert_eq!(ask("redo").0, 400);

    let theirs = fs::read_to_string(&map).unwrap() + "An agent wrote this.\n";
    fs::write(&map, &theirs).unwrap();
    let (code, why) = ask("undo");
    assert!(code == 400 && why.contains("map/MAP.md was changed after that"), "{why}");
    assert_eq!(fs::read_to_string(&map).unwrap(), theirs);
}

#[test]
fn the_page_can_leave_out_the_steps_that_do_not_fit_and_take_them_back() {
    let new = "---\r\nstage: 1   # raise it\r\nsteps: all\r\ntypes: []   # what it ships\r\nsituation: ask   # who uses it\r\nreview: all\r\n---\r\n\r\n# shop\r\n";
    let dir = tree(&[("map/MAP.md", new), ("package.json", r#"{"private": true, "dependencies": {"next": "1"}}"#)]);
    assert!(Command::new("git").arg("-C").arg(&dir).args(["init", "-q"]).output().unwrap().status.success());
    let server = Server::start(&dir, &dir);

    let shown = server.get("/scan");
    let web = shown["types"].as_array().unwrap().iter().find(|t| t["word"] == "web").unwrap();
    assert!(web["shown"].as_str().unwrap().starts_with("package.json") && web["means"].as_str().unwrap().len() > 10, "{web}");
    assert_eq!((shown["questions"].as_array().unwrap().len(), &shown["said"]["situation"]), (5, &Value::Null));

    let answers = json!({ "stage": 8, "types": ["web"], "features": ["backend"], "situation": ["users"] });
    let (code, fit) = server.post("fit", answers.clone());
    let fit: Vec<String> = serde_json::from_str(&fit).unwrap();
    assert!(code == 200 && (20..150).contains(&fit.len()) && fit.iter().any(|id| id == "08-implementation/frontend"), "{fit:?}");
    assert_eq!(fs::read_to_string(dir.join("map/MAP.md")).unwrap(), new, "asking which fit writes nothing");
    let scope = |all: bool| { let mut body = answers.clone(); body["all"] = all.into(); server.post("scope", body).0 };
    assert_eq!(scope(false), 204);
    let head = || fs::read_to_string(dir.join("map/MAP.md")).unwrap();
    // The notes and the line endings are the person's own.
    assert_eq!(head(), "---\r\nstage: 8   # raise it\r\nsteps: fit\r\ntypes: [web]   # what it ships\r\nsituation: [users]   # who uses it\r\nreview: all\r\nfeatures: [backend]\r\nbegan: [8, web, backend, users]\r\n---\r\n\r\n# shop\r\n");
    let fitted = head();
    assert_eq!(scope(true), 204);
    assert_eq!(head(), fitted.replace("steps: fit", "steps: all"));
    // A word the map has from its owner stays, and where the project stood is written once.
    let own = "---\ntypes: \"kiosk\"  # ours\nsituation: ask\nbegan: [4]\n---\n";
    fs::write(dir.join("map/MAP.md"), own).unwrap();
    let body = json!({ "stage": 8, "types": ["kiosk", "web"], "features": [], "situation": ["users"], "all": true });
    assert_eq!((server.post("fit", body.clone()).0, server.post("scope", body).0), (200, 204));
    assert_eq!(head(), "---\ntypes: [kiosk, web]  # ours\nsituation: [users]\nbegan: [4]\nsteps: all\nfeatures: []\nstage: 8\n---\n");
    for wrong in [Value::Null, json!(["nope"])] {
        let mut body = answers.clone();
        (body["situation"], body["all"]) = (wrong, true.into());
        assert_eq!(server.post("scope", body).0, 400);
    }
}

/// An agent program that answers `opencode run --format json [--session …]` with the lines in a file: first.jsonl, or
/// second.jsonl once it goes on with a session. What it was told goes in heard.txt.
fn agent(first: &str, second: &str, then: &str) -> std::path::PathBuf {
    let dir = tree(&[("first.jsonl", first), ("second.jsonl", second)]);
    if cfg!(windows) {
        fs::write(dir.join("opencode.cmd"), format!("@echo off\r\nmore > \"%~dp0heard.txt\"\r\nif \"%7\"==\"--session\" (type \"%~dp0second.jsonl\") else (type \"%~dp0first.jsonl\")\r\n{then}\r\n")).unwrap();
    } else {
        fs::write(dir.join("opencode"), format!("#!/bin/sh\nhere=$(dirname \"$0\")\ncat > \"$here/heard.txt\"\nif [ \"$7\" = --session ]; then cat \"$here/second.jsonl\"; else cat \"$here/first.jsonl\"; fi\n{then}\n")).unwrap();
        #[cfg(unix)]
        fs::set_permissions(dir.join("opencode"), std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap();
    }
    dir
}

fn says(text: &str) -> String {
    json!({ "type": "text", "sessionID": "ses_1", "part": { "text": text } }).to_string() + "\n"
}

const MAP: &str = "---\nstage: 3\nsteps: all\nsituation: ask\n---\n\n# shop\n";

#[test]
fn an_agent_started_on_the_map_asks_there_and_goes_on_to_the_next_step() {
    let program = agent(&says("ASK: Who is it for?\n- Shops\n- Buyers"), &says("The [audience](/shop/map/a.md) is written down."), if cfg!(windows) { "" } else { "(trap '' TERM; while sleep 0.1; do echo still here; done) &" });
    let settled = fm("status: n/a", "\n## Decision\n\nNo.\n");
    let dir = tree(&[("map/MAP.md", MAP), ("map/01-idea/revenue-model.md", &settled)]);
    let server = Server::start(&dir, &program);
    assert!(server.get("/activity")["programs"].as_array().unwrap().iter().any(|p| p["id"] == "opencode" && p["name"] == "OpenCode"));

    let steps = json!(["01-idea/target-audience", "01-idea/revenue-model", "01-idea/problem"]);
    let start = |key: &str| server.post("run", json!({ "key": key, "agent": "opencode", "steps": steps }));
    // The page asks this before it asks the person which agent.
    assert_eq!((server.post("key", json!({ "key": "0" })).0, server.post("key", json!({ "key": server.key })).0), (400, 204));
    // Another account of this computer reaches the server too, but not the link it printed.
    let refused = start("");
    assert!(refused.0 == 400 && refused.1.contains("nomiss serve"), "{refused:?}");
    assert_eq!(server.get("/activity")["run"], Value::Null);
    assert_eq!(start(&server.key).0, 204);

    let run = server.run_that("asks");
    assert_eq!((&run["step"], &run["at"], &run["of"]), (&json!("01-idea/target-audience"), &json!(1), &json!(3)));
    assert_eq!(run["asks"], json!([{ "ask": "Who is it for?", "many": false, "answers": ["Shops", "Buyers"] }]));
    let heard = || fs::read_to_string(program.join("heard.txt")).unwrap();
    assert!(heard().contains("01-idea/target-audience") && heard().contains("ASK:") && heard().contains("--as opencode") && heard().contains("folder you are in"), "{}", heard());
    assert_eq!(server.get("/activity")["agents"][0]["step"], "01-idea/target-audience", "the map shows it on its step");

    assert_eq!(server.post("reply", json!({ "key": "", "text": "Shops" })).0, 400);
    assert_eq!(server.post("reply", json!({ "key": server.key, "text": "Who is it for? Shops" })).0, 204);
    // Answered, it ends that step; the settled one is passed over, and a fresh agent asks on the last.
    let run = server.run_that("asks");
    assert_eq!((&run["step"], &run["at"]), (&json!("01-idea/problem"), &json!(3)));
    assert_eq!(run["before"], json!([["01-idea/target-audience", "<p>The audience is written down.</p>"]]));
    assert_eq!(server.post("reply", json!({ "key": server.key, "text": "It is slow" })).0, 204);
    assert_eq!(server.run_that("done")["said"], "<p>The audience is written down.</p>");
    assert_eq!(heard().trim(), "It is slow");
    assert_eq!(server.post("halt", json!({})).0, 204);
    assert_eq!(server.get("/activity")["run"], Value::Null);
}

#[test]
fn the_agent_a_project_is_likely_worked_on_with_is_offered_first() {
    let program = agent(&says("Done."), "", "");
    let named = |name: &str| program.join(if cfg!(windows) { format!("{name}.cmd") } else { name.into() });
    fs::copy(named("opencode"), named("claude")).unwrap();
    let dir = tree(&[("map/MAP.md", MAP), ("AGENTS.md", "")]);
    let server = Server::start(&dir, &program);
    let offered = || server.get("/activity")["recommended"].take();
    assert_eq!(offered(), Value::Null, "several agents read AGENTS.md");
    fs::write(dir.join("opencode.json"), "{}").unwrap();
    assert_eq!(offered(), "opencode");
    fs::write(dir.join("CLAUDE.md"), "").unwrap();
    assert_eq!(offered(), Value::Null, "files for two agents name neither");
    assert_eq!(server.post("run", json!({ "key": server.key, "agent": "opencode", "steps": ["01-idea/problem"] })).0, 204);
    server.run_that("done");
    assert_eq!(offered(), "opencode", "the last at work on the map");
}

#[test]
fn an_agent_that_fails_says_why() {
    let program = agent(r#"{"type":"error","sessionID":"ses_1","error":{"data":{"message":"Your credit is used up"}}}"#, "", if cfg!(windows) { "exit /b 1" } else { "exit 1" });
    let dir = tree(&[("map/MAP.md", MAP)]);
    let server = Server::start(&dir, &program);
    let start = |step: &str| server.post("run", json!({ "key": server.key, "agent": "opencode", "steps": [step] })).0;
    assert_eq!((start("01-idea/nope"), start("01-idea/problem")), (400, 204));
    assert_eq!(server.run_that("failed")["said"], "<p>Your credit is used up</p>");
}

/// An agent that would write a file a few seconds from now, whatever it is told, at work on a new map.
fn at_work() -> (std::path::PathBuf, Server) {
    let later = if cfg!(windows) { "ping -n 4 127.0.0.1 > nul\r\necho x > \"%~dp0went-on.txt\"" } else { "trap '' TERM\nsleep 5\ntouch \"$here/went-on.txt\"" };
    let program = agent(&says("Working on it."), "", later);
    let server = Server::start(&tree(&[("map/MAP.md", MAP)]), &program);
    let start = || server.post("run", json!({ "key": server.key, "agent": "opencode", "job": "map" }));
    assert_eq!(start().0, 204);
    let since = Instant::now();
    while server.get("/activity")["run"]["now"] != "Working on it." { assert!(since.elapsed() < Duration::from_secs(20)); sleep(Duration::from_millis(50)); }
    assert!(start().1.contains("at work already"));
    let heard = fs::read_to_string(program.join("heard.txt")).unwrap();
    assert!(heard.contains("# Filling the map") && heard.contains("ASK THE USER now") && heard.contains("\"You decide\" settles a choice"), "{heard}");
    (program.join("went-on.txt"), server)
}

#[test]
fn a_stopped_agent_does_not_go_on() {
    let (went_on, server) = at_work();
    assert_eq!(server.post("halt", json!({})).0, 204);
    assert_eq!(server.get("/activity")["agents"][0]["state"], "stopped");
    sleep(Duration::from_millis(5500));
    assert!(!went_on.exists());
}

/// Whatever ends nomiss, a crash too, ends the agent it started.
#[test]
fn an_agent_does_not_outlive_the_map_it_was_started_from() {
    let (went_on, server) = at_work();
    drop(server);
    sleep(Duration::from_millis(5500));
    assert!(!went_on.exists());
}

/// Another account can hold the port once a server is gone, and read there what a page kept of its key.
#[test]
fn a_key_is_of_one_server_and_a_second_serve_prints_it() {
    let dir = tree(&[("map/MAP.md", MAP)]);
    let (first, other) = (Server::start(&dir, &dir), Server::start(&dir, &dir));
    assert_ne!(first.key, other.key);
    let port = first.address.rsplit(':').next().unwrap();
    let again = Command::new(env!("CARGO_BIN_EXE_nomiss")).args(["serve", "--port", port]).arg(&dir).output().unwrap();
    let said = String::from_utf8(again.stdout).unwrap();
    assert!(said.contains(&format!("already served: http://{}/#k={} ", first.address, first.key)), "{said}");
}

#[test]
fn the_history_has_what_the_page_and_the_agents_did_and_outlives_the_temp_folder() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8\ntypes: [web]\nfeatures: []\nsituation: [users]", "\n# shop\n"))]);
    let git = |args: &[&str]| String::from_utf8(Command::new("git").arg("-C").arg(&dir).args(args).output().unwrap().stdout).unwrap();
    let works = |step: &str| assert!(Command::new(env!("CARGO_BIN_EXE_nomiss")).args(["working", step, "--as", "main"]).arg(&dir).stdout(Stdio::null()).status().unwrap().success());
    let reports = nomiss::activity::file(&dir).unwrap();
    // Before git, and later one kept from writing in its folder, there is only the report in the temp folder.
    works("01-idea/problem");
    git(&["init", "-q"]);
    works("take a refund back");
    let server = Server::start(&dir, &dir);
    for what in ["skip", "undo"] {
        assert_eq!(server.post(what, json!({ "phase": "03-product-definition" })).0, 204);
    }
    let history = || server.get("/history").as_array().unwrap().iter().map(|r| ["agent", "task", "what", "taken"].map(|key| r[key].as_str().unwrap_or("").to_string()).join("|")).collect::<Vec<_>>();
    let all = ["||skip|back", "||skip|", "main|take a refund back||", "main|||"];
    assert_eq!(history(), all);
    fs::remove_file(reports).unwrap();
    assert_eq!(history(), all, "taken over from the temp folder, each once");
    assert!(!git(&["status", "--porcelain", "-uall"]).contains("log.jsonl"));

    #[cfg(unix)]
    {
        // A copied folder brings its own .git, which could lead a write to a file of yours.
        let yours = tree(&[("notes.jsonl", "mine\n")]).join("notes.jsonl");
        let kept = dir.join(".git/nomiss/log.jsonl");
        fs::remove_file(&kept).unwrap();
        std::os::unix::fs::symlink(&yours, &kept).unwrap();
        assert_eq!(server.post("skip", json!({ "phase": "03-product-definition" })).0, 204);
        assert_eq!(fs::read_to_string(yours).unwrap(), "mine\n");
    }
}
