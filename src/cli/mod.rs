mod args;
mod check;
mod hook;
mod init;
mod name;
mod scan;
mod self_check;
mod update;
mod view;

use crate::assets;
use crate::store::Project;
use args::Args;

const HELP: &str = "nomiss: keep a project's map current, so nothing in its lifecycle gets missed

Usage: nomiss <command> [project-dir] [options]

Commands:
  init, i       Give a project a map/, point its agents at it, add the commit hook
  scan          What the code shows, and the questions that fit the map to the project
  check, c      What is missed, behind or stale, and what to do next
  serve, s      Show the map live at http://127.0.0.1:6420
  view          Write the map once, as a static page
  data          Print the map as JSON, as the page reads it
  working       Tell the live map an agent is on a step: working <step>, then --done
  hook          What an agent host runs when an agent stops: hook stop <claude|codex|cursor|gemini>
  name          Is a name free as a domain, in the app stores and as social handles?
  path          Print where nomiss and its blueprint live
  self check    Check this install: version, copies on PATH, hand edits, skill links
  update        Update to the latest release, the way it was installed

Options:
  --json         JSON output, for agents and scripts (check, self check, name)
  --agents       For init: also add the stop hook for the agent hosts in use
  --staged       For check: only the done steps a commit changes the files of (the commit hook)
  --release      For check: also fail until every key step up to deployment is settled
  --port <n>     Port for serve [default: 6420, or NOMISS_PORT]
  --as <name>    Which agent is working, for working [default: agent]
  --done         The agent finished its step, for working
  -h, --help     Print this help
  -V, --version  Print the version

project-dir defaults to the nearest folder up with map/MAP.md.";

/// Headings bold on a terminal; plain when piped or NO_COLOR is set.
fn help() -> String {
    use std::io::IsTerminal;
    if !std::io::stdout().is_terminal() || std::env::var_os("NO_COLOR").is_some() {
        return HELP.to_string();
    }
    re!(r"(?m)^([A-Z][a-z]+:)").replace_all(HELP, "\x1b[1m$1\x1b[0m").into_owned()
}

pub fn run(args: Vec<String>) -> i32 {
    let args = Args::parse(args);
    if args.help {
        println!("{}", help());
        return 0;
    }
    if args.version {
        println!("nomiss {}", env!("CARGO_PKG_VERSION"));
        return 0;
    }
    if let Some(option) = &args.unknown_option {
        return unknown("option", option, &["--json", "--staged", "--release", "--agents", "--port", "--as", "--done", "--help", "--version"]);
    }
    let needs_map = matches!(args.command.as_deref(), Some("check" | "serve" | "working"));
    if needs_map && !args.staged && !Project::has_map(&args.dir) {
        let problem = format!("No map/MAP.md in {}", args.dir.display());
        if args.json {
            println!("{}", serde_json::json!({ "error": problem, "fix": "nomiss init", "recovery": "agent" }));
        } else {
            eprintln!("{problem}. Run: nomiss init");
        }
        return 2;
    }
    let code = match args.command.as_deref() {
        Some("init") => init::run(&args.dir, args.agents),
        Some("hook") => match args.names.as_slice() {
            [event, host] if event == "stop" && hook::HOSTS.contains(&host.as_str()) => hook::stop(host),
            _ => {
                eprintln!("error: usage: nomiss hook stop <{}>", hook::HOSTS.join("|"));
                2
            }
        },
        Some("check") if args.staged => check::staged(&args.dir),
        Some("check") => check::run(&args.dir, args.json, args.release),
        Some("scan") => scan::run(&args.dir),
        Some("view") => view::page(&args.dir),
        Some("data") => view::data(&args.dir),
        Some("serve") => crate::server::serve(args.dir, args.port),
        Some("working") => working(&args),
        Some("name") => name::run(&args.names, args.json),
        Some("self check") => self_check::run(args.json),
        Some("update") => update::run(),
        Some("path") => {
            println!("{}", assets::home().display());
            0
        }
        None | Some("help") => {
            println!("{}", help());
            0
        }
        Some(other) => unknown("command", other, &["init", "scan", "check", "serve", "view", "data", "working", "name", "hook", "path", "self check", "update", "help"]),
    };
    if matches!(args.command.as_deref(), Some("init" | "scan" | "check")) && !args.json && !args.staged && let Some(notice) = update::notice() {
        eprintln!("\n{notice}");
    }
    code
}

fn working(args: &Args) -> i32 {
    let step = args.step.as_deref().map(|s| s.trim_end_matches(".md").trim_start_matches("map/"));
    if !args.done {
        let Some(step) = step else {
            eprintln!("error: which step? Run: nomiss working <phase>/<step>, or nomiss working --done");
            return 2;
        };
        if !Project::load(&args.dir).steps.contains_key(step) && !crate::store::Blueprint::installed().knows(step) {
            eprintln!("error: no step '{step}'. Step ids look like 08-implementation/frontend.");
            return 2;
        }
    }
    if args.agent.as_deref().is_some_and(|a| a.trim().is_empty()) {
        eprintln!("error: --as needs a name, such as --as main");
        return 2;
    }
    let agent = args.agent.as_deref().unwrap_or("agent");
    let step = step.filter(|_| !args.done);
    match crate::activity::report(&args.dir, agent, step) {
        Ok(()) => {
            println!("{}", step.map_or(format!("{agent} is done"), |step| format!("{agent} is on {step}; the live map shows it")));
            0
        }
        Err(error) => {
            eprintln!("could not record the activity: {error}");
            1
        }
    }
}

fn unknown(kind: &str, given: &str, known: &[&str]) -> i32 {
    eprintln!("error: unknown {kind} '{given}'");
    // One edit, or two for a long name: every one-edit typo, almost no real words.
    let close = |d: usize, k: &str| d <= if k.len() >= 7 { 2 } else { 1 };
    if let Some(near) = known.iter().map(|k| (distance(given, k), k)).filter(|(d, k)| close(*d, k)).min_by_key(|(d, _)| *d) {
        eprintln!("\n  Did you mean '{}'?", near.1);
    }
    eprintln!("\nRun 'nomiss --help' to see the commands and options.");
    2
}

/// Edit distance where swapping two neighbouring letters counts as one edit.
fn distance(a: &str, b: &str) -> usize {
    let (a, b): (Vec<char>, Vec<char>) = (a.chars().collect(), b.chars().collect());
    let mut d: Vec<Vec<usize>> = (0..=a.len()).map(|i| (0..=b.len()).map(|j| if i == 0 { j } else if j == 0 { i } else { 0 }).collect()).collect();
    for i in 1..=a.len() {
        for j in 1..=b.len() {
            let cost = usize::from(a[i - 1] != b[j - 1]);
            d[i][j] = (d[i - 1][j] + 1).min(d[i][j - 1] + 1).min(d[i - 1][j - 1] + cost);
            if i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1] {
                d[i][j] = d[i][j].min(d[i - 2][j - 2] + 1);
            }
        }
    }
    d[a.len()][b.len()]
}
