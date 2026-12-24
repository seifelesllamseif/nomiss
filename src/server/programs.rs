//! The agent programs the map can start: how each is run without anyone at its prompt, and what it prints as it works.
//! It is the program the person has, signed in as they are; nomiss reads none of its keys.
use crate::activity;
use crate::helpers::text::{collapse, cut};
use crate::skills;
use serde_json::Value;
use std::env;
use std::io::{self, BufRead, BufReader, Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::mpsc::{RecvTimeoutError, sync_channel};
use std::thread;
use std::time::{Duration, Instant};

/// The words that start it (the task on stdin, an event a line on stdout) and that go on with a session. Nobody can
/// answer a permission prompt here, so each runs in the mode its maker has for that. Add one only after running it on a
/// project, asking and answering included.
pub struct Program {
    pub command: &'static str,
    pub name: &'static str,
    pub start: &'static str,
    pub resume: &'static str,
    /// The models that suit a step that is words, and one that is code. Only its maker's names that follow the newest.
    pub fits: Option<[&'static str; 2]>,
    /// The words that start it for an answer alone, with no tools and nothing of the person's set-up. And how many letters
    /// of a map are put to it at once, of what someone waits to see and of the rest: one that reads much of its own before
    /// each answer gets more of them.
    pub translates: Option<(&'static str, [usize; 2])>,
    /// What it sets for the commands it runs.
    sign: &'static str,
    /// What only it reads in a project. Several read AGENTS.md, so that one tells nothing.
    own: &'static [&'static str],
}

const PROGRAMS: [Program; 4] = [
    Program {
        command: "claude",
        name: "Claude Code",
        start: "-p --output-format stream-json --verbose --permission-mode auto --permission-prompts none",
        resume: "-p --output-format stream-json --verbose --permission-mode auto --permission-prompts none --resume SESSION",
        fits: Some(["sonnet", "opus"]),
        translates: Some(("-p --output-format stream-json --verbose --strict-mcp-config --setting-sources= --no-session-persistence --tools= --system-prompt=Translator", [2_000, 8_000])),
        sign: "CLAUDECODE",
        own: &["CLAUDE.md", ".claude"],
    },
    Program {
        command: "codex",
        name: "Codex",
        start: "exec --json --skip-git-repo-check --sandbox workspace-write -",
        resume: "exec --skip-git-repo-check --sandbox workspace-write resume --json SESSION -",
        fits: None,
        translates: Some(("exec --json --skip-git-repo-check --sandbox read-only --ephemeral --ignore-user-config --disable shell_tool -c model_reasoning_effort=low -", [12_000, 12_000])),
        sign: "CODEX_THREAD_ID",
        own: &[".codex"],
    },
    // Without yolo it runs no command at all here, and in its sandbox it cannot keep the session an answer goes back to.
    Program {
        command: "gemini",
        name: "Gemini CLI",
        start: "--output-format stream-json --skip-trust --approval-mode yolo",
        resume: "--output-format stream-json --skip-trust --approval-mode yolo --resume SESSION",
        fits: None,
        translates: None,
        sign: "GEMINI_CLI",
        own: &["GEMINI.md", ".gemini"],
    },
    // It tries again without a word when a limit is reached: only its log says so.
    Program {
        command: "opencode",
        name: "OpenCode",
        start: "run --format json --print-logs --log-level ERROR",
        resume: "run --format json --print-logs --log-level ERROR --session SESSION",
        fits: None,
        translates: None,
        sign: "OPENCODE",
        own: &["opencode.json", "opencode.jsonc", ".opencode"],
    },
];

/// Those this computer has.
pub fn found() -> impl Iterator<Item = &'static Program> {
    PROGRAMS.iter().filter(|program| find(program.command).is_some())
}

/// The one to offer first: the agent that ran `nomiss serve`, else the last at work on this map, else the only one the
/// project has files for. A person still says yes to it.
pub fn recommended(project: &Path) -> Option<&'static str> {
    let here: Vec<&Program> = found().collect();
    let ran = || here.iter().find(|p| env::var_os(p.sign).is_some());
    let worked = || {
        let reports = activity::current(project);
        let known = reports.iter().filter_map(|r| Some((r["at"].as_u64()?, here.iter().find(|p| r["agent"].as_str().is_some_and(|name| name.to_lowercase().starts_with(p.command)))?)));
        known.max_by_key(|(at, _)| *at).map(|(_, p)| p)
    };
    let at_home = || {
        let mut those = here.iter().filter(|p| p.own.iter().any(|name| project.join(name).exists()));
        those.next().filter(|_| those.next().is_none())
    };
    ran().or_else(worked).or_else(at_home).map(|p| p.command)
}

/// The name of a model, or none where the person set it in the program: it goes on a command line.
pub fn model(name: &Value) -> Result<String, String> {
    let name = name.as_str().unwrap_or("");
    re!(r"^([A-Za-z0-9][\w.:/@\[\]-]{0,99})?$").is_match(name).then(|| name.into()).ok_or("this is no name of a model".into())
}

/// Whether an agent runs this command: some give it a terminal, and a question there would hang.
pub fn run_by_an_agent() -> bool {
    PROGRAMS.iter().map(|p| p.sign).chain(["CURSOR_AGENT"]).any(|sign| env::var_os(sign).is_some())
}

pub fn find(command: &str) -> Option<PathBuf> {
    let ends: &[&str] = if cfg!(windows) { &[".exe", ".cmd", ".bat"] } else { &[""] };
    // A relative folder there, or an empty one, is wherever nomiss runs: a stranger's repository.
    env::split_paths(&env::var_os("PATH")?).filter(|dir| dir.is_absolute()).flat_map(|dir| ends.iter().map(move |end| dir.join(format!("{command}{end}")))).find(|file| file.is_file())
}

/// Tells nomiss's own stop hook that the map started this agent: it was told how to finish, and the hook's reminder
/// would push the questions it ends its turn with out of its last words.
pub const FROM_THE_MAP: &str = "NOMISS_FROM_THE_MAP";

/// How often it is asked whether to go on while the program is silent.
const TICK: Duration = Duration::from_millis(200);
/// What it said last may still be on its way when it is gone.
const LAST_WORDS: Duration = Duration::from_secs(2);
/// A longer line comes in pieces: no event is this long, and memory has an end.
const LONGEST_LINE: u64 = 8 << 20;

impl Program {
    /// Runs it once with these words, on `model` or, with none, as the person set it. `hear` gets what it printed so far, again and again, and ends it by saying no.
    pub fn talk(&self, project: &Path, args: &str, model: &str, words: String, hear: impl Fn(&Heard) -> bool) -> io::Result<Heard> {
        let (reader, writer) = io::pipe()?;
        // The agent runs the nomiss that started it, whichever is installed.
        let own = env::current_exe()?.parent().map(Path::to_path_buf);
        let path = env::join_paths(own.into_iter().chain(env::split_paths(&env::var_os("PATH").unwrap_or_default()))).map_err(io::Error::other)?;
        let file = find(self.command).ok_or(io::ErrorKind::NotFound)?;
        let mut command = Command::new(file);
        // A group of its own, so that the helpers it starts itself end with it.
        #[cfg(unix)]
        std::os::unix::process::CommandExt::process_group(&mut command, 0);
        command.args(args.split(' '));
        if !model.is_empty() { command.args(["--model", model]); }
        let mut child = command.current_dir(project).env("PATH", path).env(FROM_THE_MAP, "1")
            // A map an agent opened has these from it, and they would tie this one to that session.
            .env_remove("CLAUDECODE").env_remove("CLAUDE_CODE_SESSION_ID").env_remove("CLAUDE_CODE_CHILD_SESSION")
            .stdin(Stdio::piped()).stdout(writer.try_clone()?).stderr(writer).spawn()?;
        // It holds our end of the pipe, which would never close.
        drop(command);
        let mut helper = leash(&mut child)?;
        let mut stdin = child.stdin.take();
        thread::spawn(move || stdin.as_mut().map(|stdin| stdin.write_all(words.as_bytes())));
        let (send, lines) = sync_channel(64);
        thread::spawn(move || {
            let mut reader = BufReader::new(reader);
            loop {
                let mut line = vec![];
                if !reader.by_ref().take(LONGEST_LINE).read_until(b'\n', &mut line).is_ok_and(|read| read > 0) || send.send(line).is_err() { break }
            }
        });
        // It is over once it is gone, not once the pipe closes: a program it left running can hold that open and talk on.
        let (mut heard, mut closed, mut gone) = (Heard::default(), false, None::<Instant>);
        while hear(&heard) {
            match lines.recv_timeout(TICK) {
                Ok(line) => heard.line(String::from_utf8_lossy(&line).trim_end(), project),
                Err(RecvTimeoutError::Timeout) => {}
                Err(RecvTimeoutError::Disconnected) => { closed = true; thread::sleep(TICK / 4) }
            }
            if gone.is_none() && child.try_wait()?.is_some() { gone = Some(Instant::now()) }
            if gone.is_some_and(|since| closed || since.elapsed() > LAST_WORDS) { break }
        }
        drop(helper.stdin.take());
        let ended = child.wait()?;
        helper.wait()?;
        heard.failed |= !ended.success();
        Ok(heard)
    }
}

/// A helper that ends the agent and all it started once the pipe to it closes: when its turn is over or stopped, and also
/// when nomiss itself ends in any way, so that nothing goes on where nobody sees it.
pub fn leash(agent: &mut Child) -> io::Result<Child> {
    let id = agent.id();
    #[cfg(unix)]
    let mut helper = Command::new("sh");
    #[cfg(unix)]
    // In a group of its own, so that what ends nomiss and its group leaves it time to do this.
    std::os::unix::process::CommandExt::process_group(&mut helper, 0)
        .args(["-c", r#"read _; kill -TERM "-$0" || exit; for i in 1 2 3; do sleep 1; kill -0 "-$0" || exit; done; kill -9 "-$0""#, &id.to_string()]);
    #[cfg(windows)]
    let mut helper = Command::new("cmd");
    #[cfg(windows)]
    std::os::windows::process::CommandExt::raw_arg(&mut helper, format!("/C set /p _= & taskkill /T /F /PID {id}"));
    let held = helper.stdin(Stdio::piped()).stdout(Stdio::null()).stderr(Stdio::null()).spawn();
    if held.is_err() { let _ = agent.kill(); }
    held
}

/// What a model read and wrote, and what it was given again out of its cache, which costs a fraction of that.
#[derive(Default, Clone, Copy)]
pub struct Tokens {
    pub new: u64,
    pub again: u64,
}

impl std::ops::AddAssign for Tokens {
    fn add_assign(&mut self, more: Tokens) {
        self.new += more.new;
        self.again += more.again;
    }
}

/// The numbers under `new`, without what `within` of them came out of the cache, and those under `again`.
fn tokens(at: &Value, new: &[&str], within: &str, again: &str) -> Tokens {
    let n = |key: &str| at.pointer(key).and_then(Value::as_u64).unwrap_or(0);
    Tokens { new: new.iter().map(|key| n(key)).sum::<u64>().saturating_sub(n(within)), again: n(again) }
}

/// What an agent program printed so far.
#[derive(Default)]
pub struct Heard {
    pub session: String,
    /// The model at work, from the programs that say it.
    pub model: String,
    /// What it is doing, in a line.
    pub now: String,
    pub said: String,
    /// The last words with a question in them: a stop hook of the person's own can have it say more after those.
    pub asked: String,
    pub error: String,
    pub failed: bool,
    /// What this turn used, or with `whole` what the session did up to here: some programs count on from the turn before.
    pub tokens: Tokens,
    pub whole: bool,
    /// The message counted last: it comes once for each of its parts.
    pub counted: String,
    /// The skills it opened by itself.
    pub skills: Vec<String>,
    /// The message that is still coming in, a piece at a time.
    pub coming: String,
    /// Lines that are no events: how a program says that it could not start.
    pub plain: Vec<String>,
}

impl Heard {
    pub fn why(&self) -> String {
        // Warnings come before what stopped it.
        let from = self.plain.iter().rposition(|line| re!(r"(?i)error[^:]*:").is_match(line)).unwrap_or(0);
        let said = [self.error.clone(), self.said.clone(), self.plain[from..].join("\n")].into_iter().find(|text| !text.trim().is_empty()).unwrap_or("it ended without a word".into());
        // Some hand on the answer of the model's server as it came.
        let inner = re!(r#""message":\s*("(?:[^"\\]|\\.)+")"#).captures(&said).and_then(|found| serde_json::from_str(&found[1]).ok());
        cut(&inner.unwrap_or(said), 1500)
    }

    fn line(&mut self, line: &str, project: &Path) {
        let Ok(event) = serde_json::from_str::<Value>(line) else {
            let line = match re!(r#"error\.error="(?:\w+: )?((?:[^"\\]|\\.)+)""#).captures(line) {
                Some(found) => { self.now = cut(&found[1], 140); found.get(1).unwrap().as_str() }
                None => line,
            };
            // A stack trace is for the program's makers.
            if !line.trim().is_empty() && !line.starts_with("YOLO mode is enabled") && !re!(r"^\s+at ").is_match(line) { self.plain.push(cut(line, 1500)) }
            if self.plain.len() > 12 { self.plain.remove(0); }
            return;
        };
        let session = ["session_id", "thread_id", "sessionID"].iter().find_map(|key| event[key].as_str());
        // It goes back on a command line.
        if let Some(session) = session.filter(|id| re!(r"^[A-Za-z0-9][A-Za-z0-9_-]*$").is_match(id)) {
            self.session = session.to_string();
        }
        // Gemini CLI says "auto" where it picks one itself as it goes.
        if let Some(model) = event["model"].as_str().filter(|&model| model != "auto") { self.model = cut(model, 60) }
        let coming = std::mem::take(&mut self.coming);
        let item = [&event["item"], &event["part"]].into_iter().find(|item| item.is_object()).unwrap_or(&Value::Null);
        match event["type"].as_str().unwrap_or("") {
            // Claude Code
            "assistant" => {
                if let Some(id) = event["message"]["id"].as_str().filter(|&id| id != self.counted) {
                    self.tokens += tokens(&event["message"]["usage"], &["/input_tokens", "/cache_creation_input_tokens", "/output_tokens"], "", "/cache_read_input_tokens");
                    self.counted = id.to_string();
                }
                for part in event["message"]["content"].as_array().into_iter().flatten() { match part["text"].as_str() {
                    Some(text) if event["parent_tool_use_id"].is_null() => self.say(text),
                    // One of its own helpers talks to it, not to the person.
                    Some(_) => {}
                    None => self.does(part["name"].as_str().unwrap_or(""), &part["input"], project),
                } }
            }
            "result" => {
                self.failed = event["is_error"] == true || event["status"] == "error";
                if let Some(text) = event["result"].as_str() { self.said = text.trim().to_string() }
                if let Some(text) = event["error"]["message"].as_str() { self.error = text.to_string() }
                // Each model with what it used, its helpers' too.
                if let Some(models) = event["modelUsage"].as_object() {
                    (self.whole, self.tokens) = (true, Tokens::default());
                    for used in models.values() { self.tokens += tokens(used, &["/inputTokens", "/cacheCreationInputTokens", "/outputTokens"], "", "/cacheReadInputTokens") }
                }
                self.tokens += tokens(&event["stats"], &["/input_tokens", "/output_tokens"], "/cached", "/cached");
            }
            // Codex
            "item.started" | "item.completed" => match item["text"].as_str().filter(|_| item["type"] == "agent_message") {
                Some(text) => self.say(text),
                None => self.does("", if item["changes"].is_array() { &item["changes"][0] } else { item }, project),
            },
            "turn.completed" => (self.whole, self.tokens) = (true, tokens(&event["usage"], &["/input_tokens", "/output_tokens"], "/cached_input_tokens", "/cached_input_tokens")),
            "turn.failed" => (self.failed, self.error) = (true, event["error"]["message"].as_str().unwrap_or("").to_string()),
            "error" => self.error = ["/message", "/error/data/message", "/error/message", "/error/name"].iter().find_map(|at| event.pointer(at)?.as_str()).unwrap_or("").to_string(),
            // OpenCode
            "step_finish" => self.tokens += tokens(&item["tokens"], &["/input", "/output", "/reasoning", "/cache/write"], "", "/cache/read"),
            "text" => self.say(item["text"].as_str().unwrap_or("")),
            "tool_use" if item.is_object() => self.does(item["tool"].as_str().unwrap_or(""), &item["state"]["input"], project),
            // Gemini CLI, a message a few words at a time
            "tool_use" => self.does(event["tool_name"].as_str().unwrap_or(""), &event["parameters"], project),
            "message" if event["role"] == "assistant" => {
                self.coming = coming + event["content"].as_str().unwrap_or("");
                self.say(&self.coming.clone());
            }
            _ => {}
        }
    }

    fn say(&mut self, text: &str) {
        if text.trim().is_empty() { return }
        self.said = text.trim().to_string();
        self.now = cut(&collapse(text), 140);
        if !questions(text).1.is_empty() { self.asked = self.said.clone() }
    }

    /// What a tool call does, in a few words.
    fn does(&mut self, tool: &str, input: &Value, project: &Path) {
        if let Some(skill) = skills::opened(tool, input).filter(|skill| !self.skills.contains(skill)) { self.skills.push(skill) }
        let text = |keys: &[&str]| keys.iter().find_map(|key| input[key].as_str()).filter(|text| !text.is_empty());
        let now = if let Some(said) = text(&["description"]) {
            said.to_string()
        } else if let Some(command) = text(&["command"]) {
            // A line says enough: what runs first, not the shell or the script around it.
            let command = re!(r#"(?s)^\S*sh -l?c ['"](.*)['"]$"#).captures(command).map_or(command, |found| found.get(1).unwrap().as_str());
            let first = re!(r"\d?[<>]|[;|&\n]").split(command).map(str::trim).find(|part| !part.is_empty() && !part.starts_with("cd ")).unwrap_or("");
            format!("Runs {}", if re!(r"^[\w./~-]+( |$)").is_match(first) && !re!(r"^(for|while|until|if|case) ").is_match(first) { first } else { "a script" })
        } else if let Some(file) = text(&["file_path", "filePath", "path"]) {
            format!("{} {}", if tool.to_ascii_lowercase().starts_with("read") { "Reads" } else { "Writes" }, Path::new(file).strip_prefix(project).map_or(file.into(), Path::to_string_lossy))
        } else if let Some(pattern) = text(&["pattern", "query"]) {
            format!("Looks for {pattern}")
        } else {
            return;
        };
        self.now = cut(&collapse(&now), 140);
    }
}

pub struct Question {
    pub ask: String,
    /// More than one answer can be true.
    pub many: bool,
    pub answers: Vec<String>,
}

/// An agent's words apart from its questions: `ASK: <question>`, or `ASK ANY:`, with the answers in the list under it.
pub fn questions(text: &str) -> (String, Vec<Question>) {
    let (mut before, mut asks): (Vec<&str>, Vec<Question>) = (vec![], vec![]);
    for line in text.lines() {
        if let Some(found) = re!(r"^[\s*#>-]*ASK[ _-]?(ANY)?:[\s*]*(.*?)[\s*]*$").captures(line) {
            asks.push(Question { ask: found[2].to_string(), many: found.get(1).is_some(), answers: vec![] });
        } else if let Some(question) = asks.last_mut() {
            match re!(r"^\s*([-*•]|\d+[.)])\s+(.+?)\s*$").captures(line) {
                Some(answer) => question.answers.push(answer[2].to_string()),
                None if question.answers.is_empty() && !line.trim().is_empty() => question.ask = format!("{} {}", question.ask, line.trim()).trim().to_string(),
                None => {}
            }
        } else {
            before.push(line);
        }
    }
    (before.join("\n").trim().to_string(), asks)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn an_agent_is_understood_whichever_program_it_is() {
        let hear = |lines: &[&str]| {
            let mut heard = Heard::default();
            lines.iter().for_each(|line| heard.line(line, Path::new("/shop")));
            heard
        };
        let claude = hear(&[
            r#"{"type":"system","subtype":"init","session_id":"a-1","model":"a-model"}"#,
            r#"{"type":"assistant","message":{"content":[{"type":"text","text":"Let me look."},{"type":"tool_use","name":"Grep","input":{"pattern":"rate limit"}}]}}"#,
            r#"{"type":"assistant","parent_tool_use_id":"t","message":{"content":[{"type":"text","text":"ASK: a helper's own?"}]}}"#,
        ]);
        assert_eq!((claude.session.as_str(), claude.now.as_str(), claude.said.as_str(), claude.asked.as_str()), ("a-1", "Looks for rate limit", "Let me look.", ""));
        assert_eq!(claude.model, "a-model");
        // As each program printed it: a message comes in parts, and Claude Code and Codex end on what the whole session used.
        let used = |lines: &[&str]| { let heard = hear(lines); (heard.tokens.new, heard.tokens.again, heard.whole) };
        let part = r#"{"type":"assistant","message":{"id":"m1","usage":{"input_tokens":2,"cache_creation_input_tokens":10500,"cache_read_input_tokens":15736,"output_tokens":16},"content":[]}}"#;
        assert_eq!(used(&[part, part]), (10518, 15736, false));
        assert_eq!(used(&[part, r#"{"type":"result","usage":{"input_tokens":2},"modelUsage":{"a":{"inputTokens":1223,"outputTokens":168,"cacheReadInputTokens":68442,"cacheCreationInputTokens":10785}}}"#]), (12176, 68442, true));
        assert_eq!(used(&[r#"{"type":"turn.completed","usage":{"input_tokens":54788,"cached_input_tokens":44249,"output_tokens":51}}"#]), (10590, 44249, true));
        let step = |input: u32, read: u32| json!({ "type": "step_finish", "part": { "tokens": { "input": input, "output": 10, "reasoning": 5, "cache": { "write": 0, "read": read } } } }).to_string();
        assert_eq!(used(&[&step(53100, 0), &step(518, 52736)]), (53648, 52736, false));
        assert_eq!(used(&[r#"{"type":"result","status":"success","stats":{"total_tokens":110,"input_tokens":100,"output_tokens":10,"cached":60}}"#]), (50, 60, false));
        let ended = hear(&[r#"{"type":"result","subtype":"success","is_error":true,"result":"Not logged in. Please run /login"}"#]);
        assert!(ended.failed && ended.why().starts_with("Not logged in"));
        let codex = hear(&[
            r#"{"type":"thread.started","thread_id":"b_2"}"#,
            r#"{"type":"item.completed","item":{"type":"agent_message","text":"ASK: Is it live?\n- Yes\n- No"}}"#,
            r#"{"type":"item.started","item":{"type":"command_execution","command":"cargo test"}}"#,
        ]);
        assert_eq!((codex.session.as_str(), codex.now.as_str(), codex.asked.lines().count()), ("b_2", "Runs cargo test", 3));
        assert_eq!(hear(&[r#"{"type":"turn.failed","error":{"message":"usage limit"}}"#]).why(), "usage limit");
        let opencode = hear(&[
            r#"{"type":"tool_use","sessionID":"ses_3","part":{"tool":"bash","state":{"input":{"command":"node --test"}}}}"#,
            r#"{"type":"text","sessionID":"ses_3","part":{"text":"All pass."}}"#,
        ]);
        assert_eq!((opencode.session.as_str(), opencode.said.as_str()), ("ses_3", "All pass."));
        let limit = hear(&[r#"level=ERROR message="stream error" agent=build error.error="AI_APICallError: Free usage limit reached.""#]);
        assert_eq!((limit.now.as_str(), limit.why().as_str()), ("Free usage limit reached.", "Free usage limit reached."));
        let gemini = [
            r#"{"type":"init","session_id":"d-4","model":"auto"}"#,
            r#"{"type":"message","role":"user","content":"finish it"}"#,
            r#"{"type":"message","role":"assistant","content":"Let me","delta":true}"#,
            r#"{"type":"message","role":"assistant","content":" look.","delta":true}"#,
            r#"{"type":"tool_use","tool_name":"read_file","parameters":{"file_path":"/shop/README.md"}}"#,
            r#"{"type":"tool_result","status":"success","output":""}"#,
            r#"{"type":"message","role":"assistant","content":"ASK: Is it live?\n","delta":true}"#,
            r#"{"type":"message","role":"assistant","content":"- Yes\n- No","delta":true}"#,
            r#"{"type":"result","status":"success","stats":{}}"#,
        ];
        let halfway = hear(&gemini[..5]);
        assert_eq!((halfway.session.as_str(), halfway.model.as_str(), halfway.said.as_str(), halfway.now.as_str()), ("d-4", "", "Let me look.", "Reads README.md"));
        let gemini = hear(&gemini);
        assert_eq!((gemini.said.as_str(), gemini.asked.lines().count(), gemini.failed), ("ASK: Is it live?\n- Yes\n- No", 3, false));
        let ended = hear(&["YOLO mode is enabled. All tool calls will be automatically approved.", r#"{"type":"result","status":"error","error":{"message":"[API Error: {\"error\":{\"code\":400,\"message\":\"API key not valid.\"}}]"}}"#]);
        assert!(ended.failed && ended.plain.is_empty() && ended.why() == "API key not valid.");
        for (command, now) in [("cd map && ls -la 2>/dev/null | head", "Runs ls -la"), ("/bin/zsh -lc \"pwd\nls\"", "Runs pwd"), ("/bin/zsh -lc 'cat README.md'", "Runs cat README.md"), ("cat <<'E' > a.md\nx\nE", "Runs cat"), ("mk(){ echo $1; }; mk a", "Runs a script"), ("for f in *; do cat $f; done", "Runs a script")] {
            assert_eq!(hear(&[&json!({ "type": "tool_use", "part": { "tool": "bash", "state": { "input": { "command": command } } } }).to_string()]).now, now);
        }
        // A session goes back on a command line, and what did not start says why in plain text.
        assert_eq!(hear(&[r#"{"type":"system","session_id":"--settings=x"}"#]).session, "");
        assert_eq!(hear(&["error: unknown option '--json'"]).why(), "error: unknown option '--json'");
        assert_eq!(hear(&["Ripgrep is not available.", "A critical error occurred:TierError: Not for this account.", "    at setup (file:///x.js:1:2)"]).why(), "A critical error occurred:TierError: Not for this account.");
    }

    #[test]
    fn questions_come_out_of_an_agents_words() {
        let (said, asks) = questions("The README says it is live.\n\n**ASK: How far along is it?**\n- Being built\n- Live\n\nASK ANY: What is it for,\nmore than one can be true?\n1. To earn money\n2. A client ordered it\n");
        let asks: Vec<_> = asks.iter().map(|q| (q.ask.as_str(), q.many, q.answers.join("|"))).collect();
        assert_eq!(said, "The README says it is live.");
        assert_eq!(asks, [("How far along is it?", false, "Being built|Live".into()), ("What is it for, more than one can be true?", true, "To earn money|A client ordered it".to_string())]);
        assert!(questions("Rate limits are in.\n- one\n- two").1.is_empty());
        assert!(questions("ASKANY: Who may see it?\n- Staff").1[0].many);
    }
}
