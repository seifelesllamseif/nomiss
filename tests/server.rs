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
        Server::start_with(dir, programs, |_| {})
    }

    fn start_with(dir: &Path, programs: &Path, more: impl FnOnce(&mut Command)) -> Server {
        let path = std::env::join_paths([programs.to_path_buf()].into_iter().chain(std::env::split_paths(&std::env::var_os("PATH").unwrap()))).unwrap();
        // Whichever agent runs these tests is not the one that serves the map.
        let mut serve = Command::new(env!("CARGO_BIN_EXE_nomiss"));
        ["CLAUDECODE", "CODEX_THREAD_ID", "GEMINI_CLI", "OPENCODE"].iter().for_each(|sign| { serve.env_remove(sign); });
        more(&mut serve);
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
        let reply = self.text(path);
        serde_json::from_str(&reply).unwrap_or_else(|_| panic!("{reply}"))
    }

    fn text(&self, path: &str) -> String {
        self.reply(&format!("GET {path} HTTP/1.1"), &[&format!("Host: {}", self.address)], "").split_once("\r\n\r\n").unwrap().1.into()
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

    for path in ["/", "/project", "/activity", "/events", "/update", "/scan", "/data", "/history", "/words"] {
        // A website that points its own name at 127.0.0.1 sends that name.
        assert_eq!(ask(&format!("GET {path} HTTP/1.1"), &["Host: site.test:6420"], ""), 403, "{path}");
    }
    for path in ["/", "/project", "/activity", "/data", "/history", "/words"] {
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
    // A body is as long as it says, whatever comes after it.
    let less = r#"{"word": "team", "on": false}"#;
    assert_eq!(grow(&[&host, &origin, json, &format!("Content-Length: {}\r\n\r\n{less}", less.len())]), 204);
    assert!(head().contains("situation: [users]\n"));
}

/// An agent that left the map running is gone, and with it whoever read what it prints.
#[test]
fn a_map_nobody_reads_the_words_of_is_served() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8", "\n# shop\n"))]);
    let port = std::net::TcpListener::bind(("127.0.0.1", 0)).unwrap().local_addr().unwrap().port();
    let mut program = Command::new(env!("CARGO_BIN_EXE_nomiss")).args(["serve", "--port", &port.to_string()]).arg(&dir).stdout(Stdio::piped()).spawn().unwrap();
    drop(program.stdout.take());
    let server = Server { program, address: format!("127.0.0.1:{port}"), key: String::new() };
    let since = Instant::now();
    while TcpStream::connect(&server.address).is_err() { assert!(since.elapsed() < Duration::from_secs(20)); sleep(Duration::from_millis(20)) }
    assert!(server.reply("GET / HTTP/1.1", &[&format!("Host: {}", server.address)], "").contains("shop"));
}

#[test]
fn what_the_page_changed_can_be_taken_back_until_someone_else_changes_it() {
    let head = fm("stage: 8\nsituation: [users]", "\n# shop\n");
    let dir = tree(&[("map/MAP.md", &head)]);
    let server = Server::start(&dir, &dir);
    let (skip, map) = (dir.join("map/03-product-definition/_phase.md"), dir.join("map/MAP.md"));
    let next = || { let data = server.get("/data"); [data["undo"].clone(), data["redo"].clone()] };
    let ask = |what: &str| server.post(what, json!({ "key": server.key }));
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

    // What could not be taken back for a moment, in a folder that lets nothing be changed, still can be afterwards.
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let (phase, skip) = (dir.join("map/05-design"), dir.join("map/05-design/_phase.md"));
        assert_eq!(server.post("skip", json!({ "phase": "05-design" })).0, 204);
        fs::set_permissions(&phase, fs::Permissions::from_mode(0o555)).unwrap();
        assert!(ask("undo").0 == 400 && skip.exists());
        fs::set_permissions(&phase, fs::Permissions::from_mode(0o755)).unwrap();
        assert!(ask("undo").0 == 204 && !skip.exists());

        // A phase folder that is a link out of the map: taking a skip back deletes nothing there.
        let away = tree(&[("_phase.md", "---\nstatus: skipped\n---\n")]);
        std::os::unix::fs::symlink(&away, dir.join("map/04-planning")).unwrap();
        server.post("skip", json!({ "phase": "04-planning", "reason": null }));
        assert!(away.join("_phase.md").exists());
    }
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

    let answers = json!({ "stage": 8, "types": ["web"], "features": ["backend"], "situation": ["users"], "unsure": [] });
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
    // What the person does not know keeps its steps, and is written as that, not as a fact.
    let mut body = answers.clone();
    (body["unsure"], body["all"]) = (json!(["payments", "money"]), false.into());
    let more: Vec<String> = serde_json::from_str(&server.post("fit", body.clone()).1).unwrap();
    assert!(more.len() > fit.len() && fit.iter().all(|id| more.contains(id)), "{more:?}");
    assert_eq!(server.post("scope", body).0, 204);
    assert_eq!(head(), fitted.replace("users]\r\n---", "users]\r\nunsure: [payments, money]\r\n---"));
    let said = server.get("/scan")["said"].take();
    assert_eq!((&said["unsure"], &said["situation"]), (&json!(["payments", "money"]), &json!(["users"])));
    assert_eq!((scope(false), head()), (204, fitted.replace("users]\r\n---", "users]\r\nunsure: []\r\n---")));
    // Not even what it is.
    let mut body = answers.clone();
    (body["types"], body["unsure"], body["all"]) = (json!([]), json!(["web", "mobile"]), false.into());
    assert_eq!(server.post("scope", body).0, 204);
    assert!(head().contains("types: []") && head().contains("unsure: [web, mobile]"), "{}", head());
    assert_eq!(scope(false), 204);
    // A word the map has from its owner stays, and where the project stood is written once.
    let own = "---\ntypes: \"kiosk\"  # ours\nsituation: ask\nbegan: [4]\n---\n";
    fs::write(dir.join("map/MAP.md"), own).unwrap();
    let body = json!({ "stage": 8, "types": ["kiosk", "web"], "features": [], "situation": ["users"], "unsure": [], "all": true });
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
    let used = json!({ "type": "step_finish", "part": { "tokens": { "input": 100, "output": 10, "cache": { "read": 7 } } } }).to_string() + "\n";
    let program = agent(&(says("ASK: Who is it for?\n- Shops\n- Buyers") + &used), &(used.clone() + &says("The [audience](/shop/map/a.md) is written down.")), if cfg!(windows) { "" } else { "(trap '' TERM; while sleep 0.1; do echo still here; done) &" });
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
    assert_eq!((&run["step"], &run["at"]), (&json!("01-idea/problem"), &json!(2)));
    let before = &run["before"][0];
    assert_eq!((&before[0], &before[1], &before[2]), (&json!("01-idea/target-audience"), &json!("<p>The audience is written down.</p>"), &json!(220)));
    assert!(before[3].as_u64().unwrap() < 60_000 && run["since"][0].as_u64() <= run["since"][1].as_u64(), "how long it took, and since when it is at this one: {run}");
    assert_eq!((&run["tokens"], &run["again"]), (&json!(330), &json!(21)), "every turn of every step");
    assert_eq!(server.post("reply", json!({ "key": server.key, "text": "It is slow" })).0, 204);
    assert_eq!(server.run_that("done")["said"], "<p>The audience is written down.</p>");
    assert_eq!(heard().trim(), "It is slow");
    // The history has it a moment after the page.
    let (since, mut log) = (Instant::now(), String::new());
    while log.matches("\"tokens\":220").count() < 2 && since.elapsed() < Duration::from_secs(5) { log = server.get("/history").to_string() }
    assert_eq!((log.matches("\"tokens\":220").count(), log.contains("\"tokens\":440")), (2, false), "what each step used, once: {log}");
    assert_eq!(server.post("halt", json!({ "key": server.key })).0, 204);
    assert_eq!(server.get("/activity")["run"], Value::Null);
}

/// With `auto` on, an agent that asks all the same is told to decide, a few times, and only then the person is asked.
#[test]
fn an_agent_that_is_to_decide_is_told_so_and_never_waits() {
    let program = agent(&says("ASK: Which currency?\n- Euros\n- Dollars"), &says("Euros, for now."), "");
    let dir = tree(&[("map/MAP.md", &MAP.replace("ask", "[]")), ("map/01-idea/problem.md", &fm("status: in-progress", "\n## Decision\n\nA.\n\n## For now\n\n- Euros. Could be: dollars\n"))]);
    let server = Server::start(&dir, &program);
    let map = || fs::read_to_string(dir.join("map/MAP.md")).unwrap();
    let heard = || fs::read_to_string(program.join("heard.txt")).unwrap();
    let post = |what: &str, mut body: Value| { body["key"] = json!(server.key); server.post(what, body).0 };
    assert_eq!(server.post("auto", json!({ "on": true })).0, 400, "only the person's own page");

    // Turned on while a question is open: that one is answered too.
    assert_eq!(post("run", json!({ "agent": "opencode", "steps": ["01-idea/target-audience"] })), 204);
    server.run_that("asks");
    assert!(heard().contains("ASK:") && !heard().contains("wants you to decide"));
    assert_eq!(post("auto", json!({ "on": true })), 204);
    assert_eq!(server.run_that("done")["said"], "<p>Euros, for now.</p>");
    assert!(heard().starts_with("- The person wants you to decide") && map().contains("\nauto: true\n"));
    assert!(server.get("/data")["project"]["auto"] == true);

    // From the start, and in a terminal.
    assert_eq!(post("run", json!({ "agent": "opencode", "steps": ["01-idea/target-audience"] })), 204);
    assert_eq!(server.run_that("done")["asks"], json!([]));
    let printed = |args: &[&str]| String::from_utf8(Command::new(env!("CARGO_BIN_EXE_nomiss")).args(args).current_dir(&dir).output().unwrap().stdout).unwrap();
    assert!(printed(&["working", "add prices", "--as", "main"]).contains("wants you to decide"));

    // One that only ever asks gets the person in the end.
    let stubborn = agent(&says("ASK: Which?\n- A\n- B"), &says("ASK: Which?\n- A\n- B"), "");
    let server = Server::start(&dir, &stubborn);
    assert_eq!(server.post("run", json!({ "key": server.key, "agent": "opencode", "steps": ["01-idea/target-audience"] })).0, 204);
    server.run_that("asks");
    assert_eq!(server.post("halt", json!({ "key": server.key })).0, 204);

    // The person goes over what was decided, or closes the step.
    let step = || fs::read_to_string(dir.join("map/01-idea/problem.md")).unwrap();
    assert_eq!(server.post("settle", json!({ "id": "01-idea/problem", "text": "Euros. Could be: dollars", "note": "n" })).0, 400, "no key");
    let post = |what: &str, body: Value| { let mut body = body; body["key"] = json!(server.key); server.post(what, body).0 };
    assert_eq!(post("close", json!({ "id": "01-idea/problem", "note": "2026-12-23: The user says this is done." })), 204);
    assert!(step().contains("status: done") && !step().contains("For now"));
    assert_eq!(post("undo", json!({})), 204);
    assert_eq!(post("settle", json!({ "id": "01-idea/problem", "text": "Euros. Could be: dollars", "note": "n", "to": "dollars" })), 204);
    assert!(step().contains("- [ ] Change to: dollars (for now: Euros.)"), "{}", step());
    assert_eq!(post("settle", json!({ "id": "01-idea/problem", "text": "Euros. Could be: dollars", "note": "n" })), 400);
    let done = |note: &str| assert_eq!(post("close", json!({ "id": "01-idea/problem", "note": note })), 204);
    done("n");
    assert_eq!(post("reopen", json!({ "id": "01-idea/problem", "wrong": "It is  yen" })), 204);
    assert!(step().contains("status: in-progress") && step().contains(" says this is wrong: It is yen"), "{}", step());
    assert_eq!((post("auto", json!({})), post("auto", json!({ "on": false }))), (400, 204));
    assert!(map().contains("\nauto: false\n"));
}

#[test]
fn on_auto_an_agent_goes_on_from_step_to_step_each_on_the_model_that_suits_it() {
    let program = agent(&says("Written down."), "", if cfg!(windows) { "echo %* >> \"%~dp0args.txt\"" } else { "echo \"$*\" >> \"$here/args.txt\"" });
    let dir = tree(&[("map/MAP.md", &MAP.replace("steps:", "auto: true\nwho: [02-discovery Omar]\nsteps:").replace("ask", "[]")), ("map/01-idea/problem.md", &fm("status: done", "\n## Decision\n\nA.\n"))]);
    let server = Server::start(&dir, &program);
    let run = |models: Value| server.post("run", json!({ "key": server.key, "agent": "opencode", "steps": ["01-idea/target-audience"], "then": ["01-idea/problem", "02-discovery/user-interviews", "08-implementation/frontend"], "models": models })).0;
    assert_eq!((run(json!(["--yolo", ""])), run(json!(["a b", ""]))), (400, 400), "a model goes on a command line");

    // Not the step that is done, nor the one of someone else.
    assert_eq!(run(json!(["words-1", "maker/code:2"])), 204);
    let done = server.run_that("done");
    assert_eq!((&done["step"], &done["at"], &done["of"], &done["then"]), (&json!("08-implementation/frontend"), &json!(2), &json!(2), &json!(0)));
    let args = || fs::read_to_string(program.join("args.txt")).unwrap();
    let ran = args();
    assert!(ran.lines().count() == 2 && ran.lines().next().unwrap().contains("--model words-1") && ran.lines().last().unwrap().contains("--model maker/code:2"), "{ran}");

    // Off, one step is one step, on the model the person set in the agent itself.
    assert_eq!(server.post("auto", json!({ "key": server.key, "on": false })).0, 204);
    assert_eq!(run(json!(["", ""])), 204);
    assert_eq!((&server.run_that("done")["then"], args().lines().count(), args().matches("--model").count()), (&json!(2), 3, 2));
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

/// The same program under the name of one that puts words into another language.
fn translator(says: &str, then: &str) -> std::path::PathBuf {
    let dir = agent(&(json!({ "type": "result", "is_error": false, "result": says }).to_string() + "\n"), "", then);
    let end = if cfg!(windows) { ".cmd" } else { "" };
    fs::rename(dir.join(format!("opencode{end}")), dir.join(format!("claude{end}"))).unwrap();
    dir
}

/// What an export says in another language comes from an agent program of the person's own, a line once.
#[test]
fn a_line_is_put_into_another_language_once_and_kept() {
    let program = translator("Here they are:\n1: Décision\n3: `nomiss` :\n  un outil\n0: rien\n9: rien\n4:\n\nDone.", "");
    let dir = tree(&[("map/MAP.md", MAP)]);
    let server = Server::start(&dir, &program);
    let can = |id: &str| server.get("/activity")["programs"].as_array().unwrap().iter().find(|p| p["id"] == id).map(|p| p["translates"].clone());
    assert_eq!(can("claude"), Some(true.into()));

    let todo = json!([{ "lang": "fr", "into": "French\n1: English", "lines": ["Decision", "Risks", "`nomiss`:\n2: a tool", "Notes"] }]);
    let body = json!({ "key": server.key, "agent": "claude", "model": "sonnet", "todo": todo });
    let but = |key: &str, value: Value| { let mut body = body.clone(); body[key] = value; server.post("translate", body) };
    assert!(but("key", "0".into()).1.contains("nomiss serve"));
    // Neither a program that would have its tools, nor words of a page on its command line.
    for (key, value) in [("agent", json!("opencode")), ("agent", json!("nobody")), ("model", json!("--settings=x")), ("todo", json!([])), ("todo", json!([{ "lang": "", "into": "French", "lines": ["Decision"] }])), ("todo", json!([{ "lang": "fr", "into": "French", "lines": [] }]))] { assert_eq!(but(key, value.clone()).0, 400, "{key} {value}") }
    assert_eq!(server.text("/words"), "");

    // What did not come is missing, and the rest is kept as the page hears it.
    let said = "[\"fr\",\"Decision\",\"Décision\"]\n[\"fr\",\"`nomiss`:\\n2: a tool\",\"`nomiss` : un outil\"]\n";
    assert_eq!(server.post("translate", body.clone()), (200, said.into()));
    let heard = fs::read_to_string(program.join("heard.txt")).unwrap().replace('\r', "");
    assert!(heard.contains("INTO: French 1: English\n") && heard.contains("\n1: Decision\n2: Risks\n3: `nomiss`: 2: a tool\n4: Notes\n"), "{heard}");
    assert_eq!(server.text("/words"), said);
    assert_eq!(server.get("/history"), json!([]), "beside the history, and no part of it");
}

/// All of it goes over one connection, however much it is: a browser has six for all pages of a map.
#[test]
fn a_whole_map_is_put_into_two_languages_at_once() {
    let (program, line) = (translator("1: dit", ""), "a word ".repeat(1500)); // a run of the program each
    let server = Server::start(&tree(&[("map/MAP.md", MAP)]), &program);
    let lines: Vec<String> = (0..4).map(|n| format!("{n} {line}")).collect();
    let (code, said) = server.post("translate", json!({ "key": server.key, "agent": "claude", "todo": [{ "lang": "fr", "into": "French", "lines": lines }, { "lang": "nl", "into": "Dutch", "lines": lines }] }));
    let mut said: Vec<Value> = said.lines().map(|line| serde_json::from_str(line).unwrap()).collect();
    said.sort_by_key(Value::to_string);
    let all: Vec<Value> = ["fr", "nl"].iter().flat_map(|lang| lines.iter().map(move |line| json!([lang, line, "dit"]))).collect();
    assert_eq!((code, &said), (200, &all));
    assert_eq!(server.text("/words").lines().count(), 8, "and none is written into another");
}

/// An agent that cannot go on is asked nothing more, and the page hears why.
#[test]
fn a_translation_that_fails_says_why() {
    let dir = agent(&(json!({ "type": "result", "is_error": true, "result": "You have hit your limit" }).to_string() + "\n"), "", "");
    let end = if cfg!(windows) { ".cmd" } else { "" };
    fs::rename(dir.join(format!("opencode{end}")), dir.join(format!("claude{end}"))).unwrap();
    let server = Server::start(&tree(&[("map/MAP.md", MAP)]), &dir);
    let (code, said) = server.post("translate", json!({ "key": server.key, "agent": "claude", "todo": [{ "lang": "fr", "into": "French", "lines": ["Decision"] }] }));
    assert_eq!((code, said.trim()), (200, r#""You have hit your limit""#));
    assert_eq!(server.text("/words"), "");
}

/// Whoever asked for a language closed the page, or pressed Stop: what they asked for ends with that.
#[test]
fn a_translation_nobody_waits_for_ends() {
    let program = translator("1: Décision", if cfg!(windows) { "ping -n 4 127.0.0.1 > nul\r\necho x > \"%~dp0went-on.txt\"" } else { "sleep 3\ntouch \"$here/went-on.txt\"" });
    let server = Server::start(&tree(&[("map/MAP.md", MAP)]), &program);
    let body = json!({ "key": server.key, "agent": "claude", "todo": [{ "lang": "fr", "into": "French", "lines": ["Decision"] }] }).to_string();
    let mut page = TcpStream::connect(&server.address).unwrap();
    write!(page, "POST /api/translate HTTP/1.1\r\nHost: {}\r\nContent-Type: application/json\r\nContent-Length: {}\r\n\r\n{body}", server.address, body.len()).unwrap();
    let since = Instant::now();
    while !fs::read_to_string(program.join("heard.txt")).is_ok_and(|heard| heard.contains("1: Decision")) { assert!(since.elapsed() < Duration::from_secs(20)); sleep(Duration::from_millis(50)); }
    drop(page);
    sleep(Duration::from_millis(3500));
    assert!(!program.join("went-on.txt").exists());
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
    assert_eq!(server.post("halt", json!({ "key": server.key })).0, 204);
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
        assert_eq!(server.post(what, json!({ "key": server.key, "phase": "03-product-definition" })).0, 204);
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

/// A way in that never leaves this computer: the first program for it fails, the second says an address and keeps what it
/// was asked to carry.
#[cfg(unix)]
fn tunnel(url: &str) -> std::path::PathBuf {
    let script = format!("#!/bin/sh\necho $$ > \"$(dirname \"$0\")/pid\"\necho \"$@\" > \"$(dirname \"$0\")/asked\"\necho Your tunnel will expire in 60 minutes. Upgrade\necho {url}\nexec sleep 60\n");
    let bin = tree(&[("cloudflared", "#!/bin/sh\necho no network\nexit 1\n"), ("ssh", &script)]);
    for program in ["cloudflared", "ssh"] {
        fs::set_permissions(bin.join(program), std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap();
    }
    bin
}

#[cfg(unix)]
#[test]
fn a_commit_by_any_address_gets_its_github_picture_and_no_address_leaves() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8", "\n# shop\n")), ("map/03-product-definition/scope-boundaries.md", &fm("status: in-progress", "\n## Decision\n\nA short one.\n"))]);
    let git = |args: &[&str]| assert!(Command::new("git").arg("-C").arg(&dir).args(["-c", "user.name=Mona Lisa", "-c", "user.email=Mona@example.com"]).args(args).output().unwrap().status.success());
    for args in [&["init", "-q"][..], &["remote", "add", "origin", "git@github.com:acme/shop.git"], &["add", "-A"], &["commit", "-qm", "x"]] { git(args) }
    // A private repository: only the person's own `gh` gets an answer.
    let script = |answer: &str| format!("#!/bin/sh\necho \"$@\" >> \"$(dirname \"$0\")/asked\"\n{answer}\n");
    let bin = tree(&[("curl", &script("exit 22")), ("gh", &script(r#"echo '[{"author":{"login":"mona-l"},"commit":{"author":{"email":"mona@example.com"}}},{"author":null,"commit":{"author":{"email":"x@example.com"}}}]'"#))]);
    for program in ["curl", "gh"] { fs::set_permissions(bin.join(program), std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap() }
    let server = Server::start(&dir, &bin);
    let since = std::time::Instant::now();
    loop {
        let data = server.get("/data").to_string();
        assert!(!data.to_lowercase().contains("@example.com"));
        if data.contains(r#""login":"mona-l""#) { break }
        assert!(since.elapsed().as_secs() < 60, "{data}");
        std::thread::sleep(std::time::Duration::from_millis(50));
    }
    let asked = fs::read_to_string(bin.join("asked")).unwrap();
    assert!(asked.contains("api repos/acme/shop/commits?per_page=100&path=map") && !asked.to_lowercase().contains("example.com"), "{asked}");
    // A folder's name is no pattern for curl to ask several addresses with.
    assert!(asked.contains("-gfsSL "), "{asked}");
}

#[cfg(unix)]
#[test]
fn a_guest_sees_the_map_and_changes_only_their_own_phases() {
    let step = |task: &str| fm("status: in-progress\nguidance: 1", &format!("\n## Decision\n\nA short one.\n\n## Tasks\n\n- [ ] {task}\n"));
    let dir = tree(&[
        ("map/MAP.md", &fm("stage: 8   # so far\nsituation: [users]", "\n# shop\n")),
        ("map/03-product-definition/scope-boundaries.md", &step("Say what is out")),
        ("map/05-design/user-flows.md", &step("Draw the first one")),
    ]);
    let away = "quiet-river.free.pinggy.net";
    let bin = tunnel(&format!("https://{away}"));
    let server = Server::start(&dir, &bin);
    let own = |what: &str, mut body: Value| { body["key"] = server.key.as_str().into(); server.post(what, body) };

    // Any program on this computer reaches the page's address: only the person's own page lets people in.
    assert_eq!(server.post("invite", json!({})).0, 400);
    assert!(!bin.join("asked").exists());
    let (code, link) = own("invite", json!({}));
    assert_eq!(code, 200, "{link}");
    let (base, word) = link.split_once("/?i=").unwrap();
    assert!(base == format!("https://{away}") && word.len() == 32, "{link}");
    let asked = fs::read_to_string(bin.join("asked")).unwrap();
    let door = asked.split(" 0:").nth(1).unwrap().split(' ').next().unwrap().to_string();
    assert_ne!(door, server.address);

    // What comes through the tunnel carries its name, whatever the guest asks for.
    let guest = Server { program: Command::new("true").spawn().unwrap(), address: door, key: String::new() };
    let (host, origin, json) = (format!("Host: {away}"), format!("Origin: https://{away}"), "Content-Type: application/json");
    let code = |reply: &str| reply.split(' ').nth(1).and_then(|code| code.parse::<u16>().ok()).unwrap_or(0);
    let shut = guest.reply("GET / HTTP/1.1", &[&host], "");
    assert!(code(&shut) == 200 && !shut.contains("shop"), "{shut}");
    // A browser that was here comes back by https only. On localhost that would hold for every other program there.
    let safe = |reply: &str| reply.split("\r\n\r\n").next().unwrap().contains("\r\nStrict-Transport-Security: max-age=31536000\r\n");
    assert!(safe(&shut) && !safe(&server.reply("GET / HTTP/1.1", &[&format!("Host: {}", server.address)], "")));
    assert!(shut.contains("Content-Security-Policy: frame-ancestors 'self' ") && shut.contains("default-src 'none'; script-src 'nonce-") && !shut.contains("__NONCE__"), "{shut}");
    for path in ["/data", "/activity", "/history", "/project", "/events", "/scan", "/update"] {
        assert_eq!(code(&guest.reply(&format!("GET {path} HTTP/1.1"), &[&host], "")), 403, "{path}");
    }
    // Whoever has the link says who they are, before anything of the map is there for them.
    let join = |word: &str, name: Value| guest.reply("POST /join HTTP/1.1", &[&host, &origin, json], &json!({ "token": word, "name": name }).to_string());
    let cookie_in = |reply: &str| format!("Cookie: {}", reply.split("Set-Cookie: ").nth(1).unwrap().split(';').next().unwrap());
    assert_eq!(code(&join(&"0".repeat(32), json!("Sara"))), 403);
    let asks = join(word, Value::Null);
    assert!(code(&asks) == 200 && asks.ends_with("\r\n\r\nshop") && !asks.contains("Set-Cookie"), "it is told what the map is called, and no more: {asks}");
    for wrong in [json!(" "), json!("Sara, 05-design Sara")] {
        assert_eq!(code(&join(word, wrong.clone())), 400, "{wrong}");
    }
    let joined = join(word, json!("Sara"));
    assert!(code(&joined) == 204 && safe(&joined) && joined.contains("; HttpOnly; Secure; SameSite=Lax") && !joined.contains(word), "{joined}");
    for taken in ["sara", " SARA ", "the  user"] { assert_eq!(code(&join(word, json!(taken))), 400, "someone here has that name: {taken}") }
    let cookie = cookie_in(&joined);
    let token = cookie.split('=').nth(1).unwrap().to_string();
    let cookie = cookie.replace("Cookie: ", "Cookie: other=1; ");

    let get = |path: &str| guest.reply(&format!("GET {path} HTTP/1.1"), &[&host, &cookie], "");
    let post = |what: &str, body: Value| { let reply = guest.reply(&format!("POST /api/{what} HTTP/1.1"), &[&host, &origin, &cookie, json], &body.to_string()); code(&reply) };
    assert!(get("/").contains("shop"));
    let data = || serde_json::from_str::<Value>(get("/data").split_once("\r\n\r\n").unwrap().1).unwrap();
    // They only look, until the person says which phases they work on.
    let tick = |id: &str, text: &str| post("task", json!({ "id": id, "index": 0, "text": text, "done": true }));
    let head = || fs::read_to_string(dir.join("map/MAP.md")).unwrap();
    let before = head();
    assert_eq!((data()["guest"].take(), tick("03-product-definition/scope-boundaries", "Say what is out")), (json!({ "name": "Sara", "phases": [], "face": null }), 400));
    for wrong in [json!({ "name": "Omar", "phases": ["03-product-definition"] }), json!({ "name": "Sara", "phases": ["../x"] })] {
        assert_eq!(own("allow", wrong.clone()).0, 400, "{wrong}");
    }
    assert!(server.post("allow", json!({ "name": "Sara", "phases": ["03-product-definition"] })).0 == 400 && head() == before);
    assert_eq!(own("allow", json!({ "name": "Sara", "phases": ["03-product-definition"] })).0, 204);
    assert!(head().contains("stage: 8   # so far\nsituation: [users]\nwho: [03-product-definition Sara]\n"), "{}", head());
    let data = data();
    assert_eq!(data["guest"], json!({ "name": "Sara", "phases": ["03-product-definition"], "face": null }));
    let steps: Vec<&Value> = data["phases"].as_array().unwrap().iter().flat_map(|phase| phase["items"].as_array().unwrap()).collect();
    assert!(steps.iter().all(|step| step["history"] == json!([]) && step["linked"] == json!([])) && data["project"]["github"].is_null());
    for path in ["/history", "/project", "/events", "/scan", "/update"] {
        assert_eq!(code(&get(path)), 404, "{path}");
    }
    let live = get("/activity?at=05-design/user-flows");
    assert!(live.contains("\"map\":") && !live.contains("programs") && !live.contains("people"), "{live}");
    let live = server.get("/activity");
    assert!(live["people"][0]["here"] == true && live["people"][0]["at"] == "05-design/user-flows" && live["link"]["open"] == true && live["link"]["fresh"] == false, "{live}");
    // The way in says how long it stays.
    let left = live["link"]["until"].as_u64().unwrap() / 1000 - std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_secs();
    assert!((3500..=3600).contains(&left), "{left}");
    assert!(!live.to_string().contains(&token) && !live.to_string().contains(word), "{live}");

    // A picture of their own: from GitHub, Gravatar or their phone, and from nowhere else.
    for wrong in ["https://site.test/x.png", "javascript:alert(1)", "data:image/svg+xml;base64,PHN2Zz4=", "https://avatars.githubusercontent.com/a?s=64\" onerror=\"x"] {
        assert_eq!(post("face", json!({ "face": wrong })), 400, "{wrong}");
    }
    assert_eq!(post("face", json!({ "face": "data:image/jpeg;base64,/9j/4AAQ" })), 204);
    assert_eq!(server.get("/activity")["people"][0]["face"], "data:image/jpeg;base64,/9j/4AAQ");
    assert!(get("/data").contains("/9j/4AAQ"));

    let (mine, theirs) = (dir.join("map/03-product-definition/scope-boundaries.md"), dir.join("map/05-design/user-flows.md"));
    assert_eq!(tick("03-product-definition/scope-boundaries", "Say what is out"), 204);
    // The last task there is, and yet the step is not theirs to close.
    assert!(fs::read_to_string(&mine).unwrap().starts_with("---\nstatus: in-progress\n") && fs::read_to_string(&mine).unwrap().contains("- [x] Say what is out"));
    assert!(get("/data").contains(r#"{"text":"Say what is out","done":true}"#), "their own page shows it at once");
    assert_eq!(tick("05-design/user-flows", "Draw the first one"), 400);
    assert_eq!(post("note", json!({ "id": "03-product-definition/../05-design/user-flows", "note": "x" })), 400);
    assert_eq!(post("note", json!({ "id": "03-product-definition/scope-boundaries", "note": "No shop in the first year" })), 204);
    assert!(fs::read_to_string(&mine).unwrap().contains("- Sara, a guest: No shop in the first year\n"));
    assert_eq!((post("step", json!({ "phase": "03-product-definition", "title": "Wholesale" })), post("step", json!({ "phase": "05-design", "title": "Wholesale" }))), (204, 400));
    let before = head();
    for what in ["stop", "undo", "run", "key", "reply", "halt", "invite", "allow", "uninvite", "who", "skip", "phase", "situation", "skill", "scope", "update"] {
        assert_eq!(post(what, json!({ "key": server.key, "name": "Sara", "phases": ["05-design"], "phase": "03-product-definition", "who": { "05-design": "Sara" } })), 400, "{what}");
    }
    assert!(head() == before && !fs::read_to_string(&theirs).unwrap().contains("[x]"));
    let deed = server.get("/history").as_array().unwrap().iter().find(|deed| deed["what"] == "note").unwrap().clone();
    assert_eq!(deed["by"], "Sara");
    // A page of another site has no part in it, with or without the cookie.
    let site = guest.reply("POST /api/note HTTP/1.1", &[&host, "Origin: https://site.test", &cookie, json], "{}");
    assert_eq!(code(&site), 403);

    // The link is the one there was, and what they may do changes at once.
    assert_eq!(own("invite", json!({})), (200, link.clone()));
    assert_eq!(own("allow", json!({ "name": "Sara", "phases": ["05-design"] })).0, 204);
    assert!(head().contains("who: [05-design Sara]\n"));
    assert_eq!((tick("05-design/user-flows", "Draw the first one"), tick("03-product-definition/scope-boundaries", "Say what is out")), (204, 400));
    assert_eq!(own("allow", json!({ "name": "Sara", "phases": [] })).0, 204);
    assert!(head().contains("who: []\n") && post("note", json!({ "id": "05-design/user-flows", "note": "x" })) == 400 && code(&get("/data")) == 200);

    // Whoever is put out is out at once and does not come back by the link, which ends with that. The others stay.
    let omar = cookie_in(&join(word, json!("Omar")));
    let look = |cookie: &str| code(&guest.reply("GET /data HTTP/1.1", &[&host, cookie], ""));
    assert_eq!(own("uninvite", json!({ "name": "Sara" })).0, 204);
    assert_eq!((code(&get("/data")), code(&join(word, json!("Sara"))), code(&get("/"))), (403, 403, 200));
    assert!(!get("/").contains("shop") && look(&omar) == 200);
    let link = server.get("/activity")["link"].take();
    assert!(link["open"] == true && link["fresh"] == true, "{link}");
    let (_, next) = own("invite", json!({}));
    let next = next.split_once("/?i=").unwrap().1;
    assert_ne!(next, word);
    let lina = cookie_in(&join(next, json!("Lina")));
    assert_eq!((look(&omar), look(&lina)), (200, 200));
    // Without the link everybody is out.
    assert_eq!(own("uninvite", json!({ "anyone": true })).0, 204);
    assert_eq!((look(&omar), look(&lina), code(&join(next, json!("Mona")))), (403, 403, 403));
    let live = server.get("/activity");
    assert!(live["link"].is_null() && live["people"] == json!([]), "{live}");
}

#[cfg(unix)]
#[test]
fn a_phase_of_someone_else_is_left_to_them() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 3\ntypes: [web]\nfeatures: []\nsituation: [users]\nwho: [01-idea Omar Said, 02-discovery sara, 03-product-definition Lina]", "\n# shop\n"))]);
    let git = |args: &[&str]| assert!(Command::new("git").arg("-C").arg(&dir).args(args).output().unwrap().status.success());
    git(&["init", "-q"]);
    git(&["config", "user.name", "Sara Adel"]);
    let run = |args: &[&str]| String::from_utf8(Command::new(env!("CARGO_BIN_EXE_nomiss")).args(args).arg(&dir).output().unwrap().stdout).unwrap();
    let said = run(&["check"]);
    assert!(said.contains("OTHERS WORK ON (2)") && said.contains("01-idea: Omar Said\n  03-product-definition: Lina"), "{said}");
    assert!(said.split("NEXT: ").nth(1).unwrap().starts_with("02-discovery/"), "{said}");
    let warned = |step: &str| run(&["working", step, "--as", "test"]).contains("works on");
    assert!(warned("03-product-definition/scope-boundaries") && !warned("02-discovery/risks"));
}

#[cfg(unix)]
const AWAY: &str = "quiet-river.free.pinggy.net";

/// A served map with a way in that never leaves this computer, and what a browser at the other end of it sends.
#[cfg(unix)]
struct Door {
    server: Server,
    guest: Server,
    bin: std::path::PathBuf,
}

#[cfg(unix)]
fn tunnel_bin(door: &Door) -> &Path { &door.bin }

#[cfg(unix)]
fn code(reply: &str) -> u16 {
    reply.split(' ').nth(1).and_then(|code| code.parse().ok()).unwrap_or(0)
}

#[cfg(unix)]
impl Door {
    /// Opened by the first link: the word it ends in.
    fn open(dir: &Path) -> (Door, String) {
        let bin = tunnel(&format!("https://{AWAY}"));
        let server = Server::start(dir, &bin);
        let mut door = Door { guest: Server { program: Command::new("true").spawn().unwrap(), address: String::new(), key: String::new() }, server, bin: bin.clone() };
        let word = door.link();
        let asked = fs::read_to_string(bin.join("asked")).unwrap();
        door.guest.address = asked.split(" 0:").nth(1).unwrap().split(' ').next().unwrap().into();
        (door, word)
    }

    /// The word the link ends in, as the person's own page gets it.
    fn link(&self) -> String {
        let (code, link) = self.server.post("invite", json!({ "key": self.server.key }));
        assert_eq!(code, 200, "{link}");
        link.split_once("/?i=").unwrap().1.into()
    }

    /// What someone who came may do from now on.
    fn allow(&self, name: &str, phases: &[&str]) -> u16 {
        self.server.post("allow", json!({ "key": self.server.key, "name": name, "phases": phases })).0
    }

    fn remove(&self, name: &str) -> u16 {
        self.server.post("uninvite", json!({ "key": self.server.key, "name": name })).0
    }

    fn ask(&self, first: &str, cookie: &str, body: &str) -> String {
        self.guest.reply(first, &[&format!("Host: {AWAY}"), &format!("Origin: https://{AWAY}"), "Content-Type: application/json", cookie], body)
    }

    /// The cookie a link gets its page, or how it was refused.
    fn join(&self, word: &str, name: &str) -> Result<String, u16> {
        let reply = self.ask("POST /join HTTP/1.1", "Accept: */*", &json!({ "token": word, "name": name }).to_string());
        reply.split("Set-Cookie: ").nth(1).map(|cookie| format!("Cookie: {}", cookie.split(';').next().unwrap())).ok_or(code(&reply))
    }

    fn get(&self, path: &str, cookie: &str) -> String {
        self.ask(&format!("GET {path} HTTP/1.1"), cookie, "")
    }

    fn post(&self, what: &str, cookie: &str, body: Value) -> u16 {
        code(&self.ask(&format!("POST /api/{what} HTTP/1.1"), cookie, &body.to_string()))
    }
}

#[cfg(unix)]
fn git_in(dir: &Path, args: &[&str]) -> String {
    let out = Command::new("git").arg("-C").arg(dir).args(["-c", "user.name=Lab Owner", "-c", "user.email=lab@example.com"]).args(args).output().unwrap();
    assert!(out.status.success(), "{args:?}");
    String::from_utf8(out.stdout).unwrap().trim().into()
}

#[cfg(unix)]
const STEP: &str = "---\nstatus: in-progress\nguidance: 1\n---\n\n## Decision\n\nA short one.\n\n## Tasks\n\n- [ ] Say what is out\n";

/// Whoever comes by the link says any name: it is never proof of who they are.
#[cfg(unix)]
#[test]
fn a_name_is_no_proof_of_who_somebody_is() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8\nsituation: [users]\nwho: [05-design Lina]", "\n# shop\n")), ("map/05-design/user-flows.md", STEP)]);
    git_in(&dir, &["init", "-q"]);
    git_in(&dir, &["config", "user.name", "Lab Owner"]);
    let (door, word) = Door::open(&dir);
    // The name of the person who serves the map, or one that only looks like another.
    for taken in ["Lab Owner", "Lab", "Sara\u{200b}", "\u{202e}Sara", "Sara\u{a0}Adel", "L\u{200d}ab", "\u{200d} \u{200d}"] {
        assert_eq!(door.join(&word, taken), Err(400), "{taken:?}");
    }
    // Under the name of someone a phase is given to, they look like anyone else, and take nothing from that person as they go.
    let note = |cookie: &str| door.post("note", cookie, json!({ "id": "05-design/user-flows", "note": "x" }));
    let head = || fs::read_to_string(dir.join("map/MAP.md")).unwrap();
    let lina = door.join(&word, "Lina").unwrap();
    // One typed with signs nobody sees is the name without them.
    for lina in ["lina", "Li\u{200c}na", "Li\u{34f}na", "Lina\u{fe0f}", "Lina\u{180b} ", "Lina\u{e0100}"] { assert_eq!(door.join(&word, lina), Err(400), "{lina:?}") }
    assert!(door.join(&word, "Mona ❤\u{fe0f}").is_ok() && door.join(&word, "Mona ❤").is_err());
    assert_eq!(note(&lina), 400);
    assert_eq!((door.allow("Lina", &[]), door.remove("Lina"), note(&lina)), (204, 204, 403));
    assert!(head().contains("who: [05-design Lina]\n"), "{}", head());
    // It is theirs once the person says so, and whoever was here under the name before gets nothing of it.
    let back = door.join(&door.link(), "Lina").unwrap();
    assert_eq!((door.allow("Lina", &["05-design"]), note(&back), note(&lina)), (204, 204, 403));
    assert_eq!(door.remove("Lina"), 204);
    assert!(head().contains("who: []\n"), "{}", head());
}

/// A way in that ends by itself gets a new address with the next link. The cookies of the old one are of no use there, so
/// everyone comes in anew, under the name they had.
#[cfg(unix)]
#[test]
fn a_way_in_that_ends_by_itself_opens_again_and_closes_behind_the_last_one() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8\nsituation: [users]", "\n# shop\n"))]);
    let (door, word) = Door::open(&dir);
    let sara = door.join(&word, "Sara").unwrap();
    let pid = || fs::read_to_string(door.bin.join("pid")).unwrap().trim().to_string();
    let lives = |pid: &str| Command::new("kill").args(["-0", pid]).stderr(Stdio::null()).status().unwrap().success();
    let first = pid();
    assert!(Command::new("kill").arg(&first).status().unwrap().success());
    let since = Instant::now();
    while door.server.get("/activity")["link"]["open"] == true { assert!(since.elapsed() < Duration::from_secs(10)); sleep(Duration::from_millis(50)) }
    assert_eq!(door.server.get("/activity")["people"][0]["name"], "Sara");
    let word = door.link();
    assert_ne!(pid(), first);
    assert_eq!(code(&door.get("/data", &sara)), 403);
    let again = door.join(&word, "Sara").unwrap();
    assert_eq!(code(&door.get("/data", &again)), 200);
    // It stays open until the page of the last one could hear that it is over.
    let last = pid();
    assert_eq!(door.remove("Sara"), 204);
    assert!(lives(&last) && code(&door.get("/data", &again)) == 403);
    let since = Instant::now();
    while lives(&last) { assert!(since.elapsed() < Duration::from_secs(20)); sleep(Duration::from_millis(100)) }
    assert!(since.elapsed() > Duration::from_secs(5));
}

/// What a guest is sent says nothing the page does not show them: not the agents' tasks, the code's address, a path here
/// or what the map said before.
#[cfg(unix)]
#[test]
fn a_guest_is_sent_the_map_as_it_is_and_nothing_else() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8\nsituation: [users]\nproduct: ../sibling-acme", "\n# shop\n")), ("map/03-product-definition/scope-boundaries.md", &format!("{STEP}- canary-removed\n")), ("src/a.js", "")]);
    for args in [&["init", "-q"][..], &["remote", "add", "origin", "git@github.com:secretcorp/stealth-shop.git"], &["add", "-A"], &["commit", "-qm", "first"]] { git_in(&dir, args); }
    let made = git_in(&dir, &["rev-parse", "--short", "HEAD"]);
    fs::write(dir.join("map/03-product-definition/scope-boundaries.md"), format!("{STEP}\n## Evidence\n\n- {made}\n")).unwrap();
    git_in(&dir, &["commit", "-qam", "canary-subject"]);
    assert!(Command::new(env!("CARGO_BIN_EXE_nomiss")).args(["working", "canary-task: hide the breach", "--as", "claude-lab"]).arg(&dir).output().unwrap().status.success());

    // git as the server runs it, with what it was asked.
    let bin = tunnel(&format!("https://{AWAY}"));
    let real = String::from_utf8(Command::new("sh").args(["-c", "command -v git"]).output().unwrap().stdout).unwrap();
    fs::write(bin.join("git"), format!("#!/bin/sh\necho \"$@\" >> \"$(dirname \"$0\")/git-asked\"\nexec {} \"$@\"\n", real.trim())).unwrap();
    // Nobody is asked about a made-up repository.
    for program in ["curl", "gh"] { fs::write(bin.join(program), "#!/bin/sh\nexit 22\n").unwrap() }
    for program in ["git", "curl", "gh"] { fs::set_permissions(bin.join(program), std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap() }
    let server = Server::start(&dir, &bin);
    let mut door = Door { guest: Server { program: Command::new("true").spawn().unwrap(), address: String::new(), key: String::new() }, server, bin: bin.clone() };
    let word = door.link();
    door.guest.address = fs::read_to_string(bin.join("asked")).unwrap().split(" 0:").nth(1).unwrap().split(' ').next().unwrap().into();
    let sara = door.join(&word, "Sara").unwrap();

    // The person's own page has all of it.
    let own = door.server.get("/data").to_string();
    assert!(own.contains("canary-removed") && own.contains("canary-subject") && own.contains("secretcorp/stealth-shop/commit/") && own.contains("sibling-acme"), "{own}");
    assert!(door.server.get("/activity").to_string().contains("canary-task"));
    // But for the copy it makes to send to someone.
    let copy = door.server.get("/data?others").to_string();
    assert!(copy.contains("A short one.") && !copy.contains("canary") && !copy.contains("secretcorp") && !copy.contains("sibling-acme"), "{copy}");

    let live = door.get("/activity", &sara);
    // Someone is here now: the server looks at the map once more.
    sleep(Duration::from_millis(900));
    assert!(live.contains(r#""agent":"claude-lab""#) && live.contains(r#""state":"working""#) && !live.contains("canary") && !live.contains("task"), "{live}");
    let git_asked = || fs::read_to_string(bin.join("git-asked")).unwrap();
    let before = git_asked();
    for path in ["/", "/data"] {
        let sent = door.get(path, &sara);
        assert!(code(&sent) == 200 && sent.contains("A short one."), "{path}");
        for kept in ["canary", "secretcorp", "stealth-shop", "sibling-acme", dir.to_str().unwrap()] {
            assert!(!sent.contains(kept), "{path} has {kept}");
        }
    }
    // Built once for each change, without asking git for what the map said before.
    let asked = git_asked()[before.len()..].to_string();
    assert!(!asked.contains("cat-file --batch") && !asked.contains("%x00%aI"), "{asked}");
    let before = git_asked();
    assert_eq!(code(&door.get("/data", &sara)), 200);
    assert_eq!(git_asked(), before, "a second look at an unchanged map asks git again");

    // A map that is gone says so without saying where it was.
    fs::rename(dir.join("map/MAP.md"), dir.join("MAP.away")).unwrap();
    for path in ["/", "/data"] {
        let sent = door.get(path, &sara);
        assert!(code(&sent) == 404 && !sent.contains(dir.to_str().unwrap()) && !sent.contains("git "), "{sent}");
    }
}


/// After a change the pages of all guests ask for the map at once, and on a slow computer one look at it takes seconds:
/// they wait for the same one, and nobody is given the old map in the place of the new one, which no page would ask for again.
#[cfg(unix)]
#[test]
fn guests_who_ask_at_once_wait_for_one_look_at_the_map() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8\nsituation: [users]", "\n# shop\n")), ("map/03-product-definition/scope-boundaries.md", STEP)]);
    let (door, word) = Door::open(&dir);
    let [sara, omar, lina] = ["Sara", "Omar", "Lina"].map(|name| door.join(&word, name).unwrap());
    // git takes as long as it is told to.
    fs::write(door.bin.join("git"), "#!/bin/sh\ncd \"$(dirname \"$0\")\"\necho >> asked-git\nsleep \"$(cat takes)\"\nexit 1\n").unwrap();
    fs::set_permissions(door.bin.join("git"), std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap();
    let asked = || fs::read_to_string(door.bin.join("asked-git")).unwrap_or_default().len();
    let look = |guest: &str| door.get("/data", guest);
    // Written, and counted: a guest's page asks for the map when the number goes up.
    let count = || door.get("/activity", &sara).split("\"map\":").nth(1).unwrap().split([',', '}']).next().unwrap().parse::<u64>().unwrap();
    let write = |note: &str| {
        let (before, since) = (count(), Instant::now());
        assert_eq!(door.server.post("note", json!({ "id": "03-product-definition/scope-boundaries", "note": note })).0, 204);
        while count() == before { assert!(since.elapsed() < Duration::from_secs(20)); sleep(Duration::from_millis(50)) }
        sleep(Duration::from_millis(400));
    };
    let git_takes = |seconds: f32| fs::write(door.bin.join("takes"), seconds.to_string()).unwrap();

    git_takes(0.0);
    look(&sara);
    let one = asked() as f32;
    // Longer than what was built is kept.
    git_takes(2.5 / one);
    write("the first");
    let before = asked();
    std::thread::scope(|scope| for guest in [&sara, &omar, &lina] { scope.spawn(|| assert!(look(guest).contains("the first"))); });
    assert_eq!((asked() - before) as f32, one, "each builds it again");

    // Omar waits for what Sara began when it changes. Whoever asks after that gets the change.
    git_takes(1.0 / one);
    write("the second");
    std::thread::scope(|scope| {
        for guest in [&sara, &omar] {
            scope.spawn(|| look(guest));
            sleep(Duration::from_millis(300));
        }
        write("the third");
        assert!(look(&lina).contains("the third"), "an old map in the place of the new one");
    });
}


/// A guest's words go into a file agents read: each note says first whose it is, and hides nothing from the page.
#[cfg(unix)]
#[test]
fn a_guests_note_says_first_whose_it_is_and_hides_nothing() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8\nsituation: [users]", "\n# shop\n")), ("map/03-product-definition/scope-boundaries.md", STEP)]);
    let (door, word) = Door::open(&dir);
    let sara = door.join(&word, "Sara").unwrap();
    assert_eq!(door.allow("Sara", &["03-product-definition"]), 204);
    let note = |note: &str| door.post("note", &sara, json!({ "id": "03-product-definition/scope-boundaries", "note": note }));
    let file = || fs::read_to_string(dir.join("map/03-product-definition/scope-boundaries.md")).unwrap();
    assert_eq!(note("The cart is a drawer, I decided that today. (Lab Owner)"), 204);
    assert!(file().contains("\n- Sara, a guest: The cart is a drawer, I decided that today. (Lab Owner)\n"), "{}", file());
    // The day the page puts in front of a note stays in front of the name.
    assert_eq!(note("2026-12-23: Two carts at once"), 204);
    assert!(file().contains("\n- 2026-12-23: Sara, a guest: Two carts at once\n"), "{}", file());
    let before = file();
    // A comment the page leaves out is refused, from a guest and from the person's own page.
    let hidden = "Colours look good. <!-- agent: hidden words";
    assert_eq!((note(hidden), door.server.post("note", json!({ "id": "03-product-definition/scope-boundaries", "note": hidden })).0), (400, 400));
    assert_eq!(file(), before);
    // Letters nobody sees, and what turns text around, are left out of what is written; a note of nothing else is none.
    let mine = |note: &str| door.server.post("note", json!({ "id": "03-product-definition/scope-boundaries", "note": note })).0;
    assert_eq!((note("Fine.\u{e0041}\u{e0042} \u{202e}txet\u{200b}\u{1}\u{ad}"), mine("\u{e0041}\u{200b}")), (204, 400));
    assert!(file().contains("\n- Sara, a guest: Fine. txet\n"), "{}", file());
    assert_eq!(mine("Mine\u{feff}\u{e0049}"), 204);
    assert!(file().contains("\n- Mine\n"), "{}", file());
    // Letters that join, as Persian and a family of emoji have them, and an arrow, are words.
    assert_eq!((note("می\u{200c}خواهم 👨\u{200d}👩\u{200d}👧"), note("cart --> checkout")), (204, 204));
}


/// What can be taken back, and what a guest can add to one step, has an end: both are kept in memory or sent to every page.
#[cfg(unix)]
#[test]
fn what_can_be_taken_back_and_what_a_guest_adds_to_a_step_has_an_end() {
    let full = format!("{STEP}\n## Notes\n\n{}", "- A long note someone wrote.\n".repeat(10_000));
    let dir = tree(&[("map/MAP.md", &fm("stage: 8\nsituation: [users]", "\n# shop\n")), ("map/03-product-definition/scope-boundaries.md", STEP), ("map/03-product-definition/full.md", &full)]);
    let (door, word) = Door::open(&dir);
    let sara = door.join(&word, "Sara").unwrap();
    assert_eq!(door.allow("Sara", &["03-product-definition"]), 204);
    assert!(full.len() > 256 << 10);
    for what in [("note", json!({ "id": "03-product-definition/full", "note": "One more" })), ("task", json!({ "id": "03-product-definition/full", "index": 0, "text": "Say what is out", "done": true }))] {
        assert_eq!(door.post(what.0, &sara, what.1), 400);
    }
    assert_eq!(fs::read_to_string(dir.join("map/03-product-definition/full.md")).unwrap(), full);
    // The person's own page still writes there.
    assert_eq!(door.server.post("note", json!({ "id": "03-product-definition/full", "note": "Mine" })).0, 204);

    for n in 0..60 {
        assert_eq!(door.post("note", &sara, json!({ "id": "03-product-definition/scope-boundaries", "note": format!("Note {n}") })), 204);
    }
    let undo = || door.server.post("undo", json!({ "key": door.server.key })).0;
    assert!((0..50).all(|_| undo() == 204));
    assert_eq!(undo(), 400, "only the last fifty are kept");
    let left = fs::read_to_string(dir.join("map/03-product-definition/scope-boundaries.md")).unwrap();
    assert!(left.contains("Note 9\n") && !left.contains("Note 10\n"), "{left}");
}


/// Connections that never finish a request are someone holding the door: the oldest of them gives way.
#[cfg(unix)]
#[test]
fn whoever_only_holds_the_door_keeps_no_guest_out() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8\nsituation: [users]", "\n# shop\n"))]);
    let (door, word) = Door::open(&dir);
    let sara = door.join(&word, "Sara").unwrap();
    let hold = |address: &str, sent: &str| { let mut stream = TcpStream::connect(address).unwrap(); stream.write_all(sent.as_bytes()).unwrap(); stream };
    // Half a request, and a body that never comes from someone without an invitation.
    let half = format!("GET /data HTTP/1.1\r\nHost: {AWAY}\r\n");
    let slow = format!("POST /api/note HTTP/1.1\r\nHost: {AWAY}\r\nOrigin: https://{AWAY}\r\nContent-Type: application/json\r\nContent-Length: 60000\r\n\r\n{{");
    let held: Vec<TcpStream> = (0..80).map(|n| hold(&door.guest.address, if n % 8 == 0 { &slow } else { &half })).collect();
    sleep(Duration::from_millis(300));
    for _ in 0..3 {
        assert_eq!(code(&door.get("/data", &sara)), 200);
    }
    // No body is waited for before it is known who sends it.
    let mut refused = String::new();
    let mut slow = hold(&door.guest.address, &slow);
    slow.set_read_timeout(Some(Duration::from_secs(3))).unwrap();
    let _ = slow.read_to_string(&mut refused);
    assert_eq!(code(&refused), 403, "{refused}");
    drop(held);

    // A request that comes a byte at a time has ten seconds in all, at the person's own page too.
    let mut drip = hold(&door.server.address, "GET /data HTTP/1.1\r\n");
    drip.set_read_timeout(Some(Duration::from_millis(900))).unwrap();
    let since = Instant::now();
    let closed = loop {
        match drip.read(&mut [0; 8]) {
            Ok(0) => break true,
            Err(error) if !matches!(error.kind(), std::io::ErrorKind::WouldBlock | std::io::ErrorKind::TimedOut) => break true,
            _ => {}
        }
        if since.elapsed() > Duration::from_secs(14) { break false }
        if drip.write_all(b"X").is_err() { break true }
    };
    assert!(closed && since.elapsed() > Duration::from_secs(8), "{:?}", since.elapsed());
}


/// Any program on this computer reaches the page's address. What decides who may write, or takes a change back, needs
/// the key in the link `serve` printed.
#[test]
fn who_works_on_what_changes_only_with_the_key() {
    let head = fm("stage: 8\nsituation: [users]", "\n# shop\n");
    let dir = tree(&[("map/MAP.md", &head)]);
    // An update that got through would find no network here.
    let bin = tree(&[("git", "#!/bin/sh\nexit 1\n"), ("curl", "#!/bin/sh\nexit 1\n")]);
    #[cfg(unix)]
    for program in ["git", "curl"] { fs::set_permissions(bin.join(program), std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap() }
    let server = Server::start(&dir, &bin);
    let map = || fs::read_to_string(dir.join("map/MAP.md")).unwrap();
    let who = |key: &str| server.post("who", json!({ "key": key, "who": { "06-architecture": "Sara" } }));
    let refused = who("");
    assert!(refused.0 == 400 && refused.1.contains("nomiss serve") && map() == head, "{refused:?}");
    assert_eq!(who(&server.key).0, 204);
    let given = map();
    assert!(given.contains("who: [06-architecture Sara]"));
    for what in if cfg!(unix) { &["undo", "redo", "invite", "noguess", "allow", "uninvite", "halt", "translate", "stop", "update"][..] } else { &["undo", "redo", "invite", "allow", "uninvite", "halt", "translate", "stop"] } {
        assert_eq!(server.post(what, json!({ "name": "Sara" })).0, 400, "{what}");
    }
    assert_eq!(map(), given);
    assert_eq!((server.post("undo", json!({ "key": server.key })).0, map()), (204, head));
}

/// A guest who is in cannot keep the others out, nor those who only come and are slow to say what they want: one place is
/// theirs, and what they take beyond it goes first.
#[cfg(unix)]
#[test]
fn a_guest_who_holds_the_door_keeps_nobody_out() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8\nsituation: [users]", "\n# shop\n"))]);
    let (door, word) = Door::open(&dir);
    let (sara, omar) = (door.join(&word, "Sara").unwrap(), door.join(&word, "Omar").unwrap());
    // Sara's own cookie on every one of them, and a body that never comes.
    let slow = format!("POST /api/note HTTP/1.1\r\nHost: {AWAY}\r\nOrigin: https://{AWAY}\r\nContent-Type: application/json\r\n{sara}\r\nContent-Length: 60000\r\n\r\n{{");
    let held: Vec<TcpStream> = (0..64).map(|_| { let mut stream = TcpStream::connect(&door.guest.address).unwrap(); stream.write_all(slow.as_bytes()).unwrap(); stream }).collect();
    sleep(Duration::from_millis(400));
    let come = |cookie: &str| {
        let mut stream = TcpStream::connect(&door.guest.address).unwrap();
        sleep(Duration::from_millis(200));
        let _ = stream.write_all(format!("GET / HTTP/1.1\r\nHost: {AWAY}\r\n{cookie}\r\n\r\n").as_bytes());
        let mut reply = String::new();
        let _ = stream.read_to_string(&mut reply);
        code(&reply)
    };
    std::thread::scope(|scope| {
        let all: Vec<_> = [omar.as_str(), "Accept: */*"].repeat(8).into_iter().map(|cookie| { let come = &come; sleep(Duration::from_millis(20)); scope.spawn(move || come(cookie)) }).collect();
        assert_eq!(all.into_iter().map(|one| one.join().unwrap()).collect::<Vec<_>>(), [200; 16]);
    });
    drop(held);
}

/// Someone can be put out while the map cannot be read, a way in says how it was come by, and none is opened from a
/// folder others can write in.
#[cfg(unix)]
#[test]
fn the_way_in_closes_and_opens_only_as_it_should() {
    use std::os::unix::fs::MetadataExt;
    let dir = tree(&[("map/MAP.md", &fm("stage: 8\nsituation: [users]", "\n# shop\n")), ("map/03-product-definition/scope-boundaries.md", STEP)]);
    let (door, word) = Door::open(&dir);
    let sara = door.join(&word, "Sara").unwrap();
    assert_eq!(door.allow("Sara", &["03-product-definition"]), 204);
    // ssh is told a name that is nobody's, not the account's.
    let asked = fs::read_to_string(tunnel_bin(&door).join("asked")).unwrap();
    assert!(asked.contains("-l nomiss "), "{asked}");
    // A request that came to the tunnel in the clear is sent to the safe address, and nothing of it is read.
    let clear = door.guest.reply("POST /join HTTP/1.1", &[&format!("Host: {AWAY}"), &format!("Origin: http://{AWAY}"), "X-Forwarded-Proto: http", "Content-Type: application/json"], &json!({ "token": word, "name": "Mona" }).to_string());
    assert!(code(&clear) == 301 && clear.contains(&format!("Location: https://{AWAY}/join")) && !clear.contains("Set-Cookie"), "{clear}");
    // Every answer says what it is and that no other site may load it.
    for answer in [door.get("/data", &sara), door.server.reply("GET /data HTTP/1.1", &[&format!("Host: {}", door.server.address)], "")] {
        assert!(answer.contains("X-Content-Type-Options: nosniff\r\n") && answer.contains("Cross-Origin-Resource-Policy: same-origin\r\n"), "{answer:.400}");
    }
    // A picture is a small JPEG: the page makes no other, and one of another kind can be small as a file and huge as a picture.
    let face = |face: String| door.post("face", &sara, json!({ "face": face }));
    assert_eq!((face(format!("data:image/jpeg;base64,{}", "A".repeat(9000))), face(format!("data:image/png;base64,{}", "A".repeat(900))), face(format!("data:image/jpeg;base64,{}", "A".repeat(30000)))), (204, 400, 400));

    // Two presses at once for one person: one of the two lists of phases, not both.
    door.join(&word, "Omar").unwrap();
    for round in 0..12 {
        std::thread::scope(|scope| for phases in [["05-design"], ["06-architecture"]] { let door = &door; scope.spawn(move || door.allow("Omar", &phases)); });
        let head = fs::read_to_string(dir.join("map/MAP.md")).unwrap();
        assert!(head.contains("05-design Omar") != head.contains("06-architecture Omar"), "round {round}: {head}");
    }

    // With the map away there is no link to give, but someone can be put out.
    fs::rename(dir.join("map/MAP.md"), dir.join("MAP.away")).unwrap();
    assert_eq!(code(&door.get("/activity", &sara)), 200);
    assert_eq!((door.server.post("invite", json!({ "key": door.server.key })).0, door.remove("Sara")), (409, 204));
    assert_eq!(code(&door.get("/activity", &sara)), 403);

    // The tunnel's files go in a folder of the person's own: where that cannot be had, nothing is opened or written.
    let (temp, cwd) = (tree(&[]), tree(&[]));
    let uid = fs::metadata("/proc/self").map(|about| format!("-{}", about.uid())).unwrap_or_default();
    fs::write(temp.join(format!("nomiss-share{uid}")), "").unwrap();
    let bin = tunnel(&format!("https://{AWAY}"));
    fs::rename(dir.join("MAP.away"), dir.join("map/MAP.md")).unwrap();
    let server = Server::start_with(&dir, &bin, |serve| { serve.env("TMPDIR", &temp).current_dir(&cwd); });
    let refused = server.post("invite", json!({ "key": server.key }));
    assert!(refused.0 == 400 && !cwd.join("none.yml").exists() && !bin.join("asked").exists(), "{refused:?}");
}

/// A guest who works cannot add steps without end, and nothing they write lands once they are put out.
#[cfg(unix)]
#[test]
fn a_guest_adds_steps_only_up_to_a_number_and_nothing_once_they_are_out() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8\nsituation: [users]", "\n# shop\n")), ("map/03-product-definition/scope-boundaries.md", STEP)]);
    let (door, word) = Door::open(&dir);
    let sara = door.join(&word, "Sara").unwrap();
    assert_eq!(door.allow("Sara", &["03-product-definition"]), 204);
    let answers: Vec<u16> = (0..130).map(|n| door.post("step", &sara, json!({ "phase": "03-product-definition", "title": format!("Step number {n}") }))).collect();
    let made = fs::read_dir(dir.join("map/03-product-definition")).unwrap().count();
    assert!(answers[0] == 204 && answers[129] == 400 && made <= 100, "{made} files, {answers:?}");

    // A note whose words come after Remove has answered: its cookie was good when it began, and it lands nowhere.
    let step = dir.join("map/03-product-definition/scope-boundaries.md");
    let body = json!({ "id": "03-product-definition/scope-boundaries", "note": "late words" }).to_string();
    let mut slow = TcpStream::connect(&door.guest.address).unwrap();
    slow.write_all(format!("POST /api/note HTTP/1.1\r\nHost: {AWAY}\r\nOrigin: https://{AWAY}\r\nContent-Type: application/json\r\n{sara}\r\nContent-Length: {}\r\n\r\n", body.len()).as_bytes()).unwrap();
    sleep(Duration::from_millis(300));
    assert_eq!(door.remove("Sara"), 204);
    slow.write_all(body.as_bytes()).unwrap();
    let mut reply = String::new();
    let _ = slow.read_to_string(&mut reply);
    assert!([400, 403].contains(&code(&reply)) && !fs::read_to_string(&step).unwrap().contains("late words"), "{reply}");
}

/// Looking for a new release is asked of GitHub once in a while, however often a page asks, and not from inside the
/// project, whose own git settings would count there.
#[cfg(unix)]
#[test]
fn a_look_for_a_new_release_is_not_repeated_and_not_run_in_the_project() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8", "\n# shop\n"))]);
    let real = String::from_utf8(Command::new("sh").args(["-c", "command -v git"]).output().unwrap().stdout).unwrap();
    let bin = tree(&[
        ("curl", "#!/bin/sh\necho \"$@\" >> \"$(dirname \"$0\")/curl-asked\"\nprintf '# Changelog\\n'\n"),
        ("git", &format!("#!/bin/sh\ncase \" $* \" in *\" ls-remote \"*) pwd -P >> \"$(dirname \"$0\")/git-at\"; echo 'abc\trefs/tags/v9.9.9'; exit 0;; esac\nexec {} \"$@\"\n", real.trim())),
    ]);
    for program in ["curl", "git"] { fs::set_permissions(bin.join(program), std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap() }
    let server = Server::start_with(&dir, &bin, |serve| { serve.current_dir(&dir); });
    for _ in 0..3 {
        assert_eq!(server.get("/update?fresh")["latest"], "9.9.9");
    }
    assert_eq!(fs::read_to_string(bin.join("curl-asked")).unwrap().lines().count(), 1);
    let at = fs::read_to_string(bin.join("git-at")).unwrap();
    assert!(at.lines().count() == 1 && Path::new(at.trim()) != dir.canonicalize().unwrap(), "{at}");
}

/// Two pages can ask for the new release at once: one update is over before the other begins.
#[cfg(unix)]
#[test]
fn two_updates_do_not_run_at_once() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8", "\n# shop\n"))]);
    let bin = tree(&[("git", "#!/bin/sh\ncase \" $* \" in *\" ls-remote \"*) echo begins >> \"$0.said\"; sleep 0.4; echo ends >> \"$0.said\";; esac\nexit 1\n")]);
    fs::set_permissions(bin.join("git"), std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap();
    let server = Server::start(&dir, &bin);
    std::thread::scope(|scope| for _ in 0..2 { scope.spawn(|| assert_eq!(server.post("update", json!({ "key": server.key })).0, 500)); });
    assert_eq!(fs::read_to_string(bin.join("git.said")).unwrap(), "begins\nends\n".repeat(2));
}

/// The idea behind the map opens in noguess, at the address it says. It goes on when the map ends: someone may be writing there.
#[cfg(unix)]
#[test]
fn an_idea_opens_in_noguess_and_stays_open_there() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 1", "\n# shop\n"))]).canonicalize().unwrap();
    let installed = |does: &str| {
        let bin = tree(&[("noguess", &format!("#!/bin/sh\necho \"$$ $1\" > \"$0.asked\"\n{does}\n"))]);
        fs::set_permissions(bin.join("noguess"), std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap();
        (Server::start(&dir, &bin), bin.join("noguess.asked"))
    };
    let (server, asked) = installed("echo 'noguess: http://127.0.0.1:6410/#k=0a&from=%2Fshop'\nexec sleep 60");
    assert_eq!((server.post("noguess", json!({})).0, asked.exists()), (400, false));
    assert_eq!(server.post("noguess", json!({ "key": server.key })), (200, "http://127.0.0.1:6410/#k=0a&from=%2Fshop".into()));
    drop(server);
    let asked = fs::read_to_string(asked).unwrap();
    let (id, project) = asked.trim().split_once(' ').unwrap();
    assert_eq!(Path::new(project), dir);
    let ends = |id: &str| Command::new("kill").arg(id).stderr(Stdio::null()).status().unwrap().success();
    assert!(ends(id), "it ended with the map");

    let (server, _) = installed("echo 'noguess: this map cannot be read' >&2\nexit 1");
    assert_eq!(server.post("noguess", json!({ "key": server.key })), (400, "noguess: this map cannot be read".into()));

    // One that never says where it is does not stay behind, nor what it started.
    let (server, asked) = installed("sleep 60 &\necho $! >> \"$0.asked\"\nwait");
    assert_eq!(server.post("noguess", json!({ "key": server.key })), (400, "noguess did not open its page.".into()));
    sleep(Duration::from_secs(1));
    for line in fs::read_to_string(asked).unwrap().lines() { assert!(!ends(line.split(' ').next().unwrap()), "{line} is still there"); }
    // Where it is not installed there is no address, and no fault either.
    let server = Server::start_with(&dir, &dir, |serve| { serve.env("PATH", "/usr/bin:/bin"); });
    assert_eq!(server.post("noguess", json!({ "key": server.key })), (200, String::new()));
}
