mod args;
mod check;
mod find;
mod forgot;
mod hook;
mod init;
mod name;
mod prove;
mod review;
mod scan;
mod self_check;
mod update;
mod view;
mod working;

pub use check::say;
pub use working::{DECIDE, map_brief, step_brief};

use crate::assets;
use crate::model::document::body;
use crate::store::{Blueprint, Project};
use args::Args;

const HELP: &str = "nomiss: keep a project's map current, so nothing in its lifecycle gets missed

Usage: nomiss <command> [project-dir] [options]

Commands:
  init, i       Give a project a map/, point its agents at it, add the commit hook
  forgot        What this project probably forgot, with no setup and no map
  scan          What the code shows, and the questions that fit the map to the project
  check, c      What is missed, behind or stale, and what to do next
  prove         The test and check commands behind the done steps; with --run, runs them again
  serve, s      Show the map live at http://127.0.0.1:6420
  view          Write the map once, as a static page
  data          Print the map as JSON, as the page reads it
  working       What the map says about '<a task in words>' or <step>..., before work; with --done, what it still lacks
  review        The steps that wait for a second look, for a fresh agent that did not do the work
  skill         What an agent follows: skill, or skill <work|fill|review|more|catalog/<step>>
  use           Print one of the skills for a step, for an agent to follow, and show on the map that it did
  hook          What an agent host runs when an agent stops: hook stop <claude|codex|cursor|gemini>
  name          Is a name free as a domain, in the app stores and as social handles?
  path          Print where nomiss and its blueprint live
  self check    Check this install: version, copies on PATH, hand edits, skill links
  update        Update to the latest release, the way it was installed

Options:
  --json         JSON output, for agents and scripts (check, self check, name)
  --agents       For init: also add the stop hook for the agent hosts in use, or for those named: --agents=claude,codex
  --new          For init: an empty map, though git still has the old one
  --staged       For check: only the done steps a commit changes the files of (the commit hook)
  --release      For check: also fail until every key step up to deployment is settled
  --port <n>     Port for serve [default: 6420, or NOMISS_PORT]
  --run          For prove: run them, after you have read them
  --as <name>    Which agent is working, for working and use [default: agent]
  --done         The agent finished its step, for working; for use: it follows the skill already
  --helped <what>  For use: what the skill changed in the work
  --useless <why>  For use: why it was no help
  --on, --off    For use: whether agents here may use the skill from now on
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
        return unknown("option", option, &["--json", "--staged", "--release", "--agents", "--new", "--port", "--run", "--as", "--done", "--help", "--version"]);
    }
    let needs_map = matches!(args.command.as_deref(), Some("check" | "serve" | "working" | "review" | "use" | "prove"));
    if needs_map && !args.staged && !Project::has_map(&args.dir) {
        let (problem, fix) = crate::check::lost::no_map(&args.dir);
        if args.json {
            println!("{}", serde_json::json!({ "error": problem, "fix": fix, "recovery": "agent" }));
        } else {
            eprintln!("{problem}");
        }
        return 2;
    }
    let code = match args.command.as_deref() {
        Some("init") => init::run(&args.dir, args.agents.as_deref(), args.new),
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
        Some("forgot") => forgot::run(&args.dir),
        Some("prove") => prove::run(&args.dir, args.run),
        Some("view") => view::page(&args.dir),
        Some("data") => view::data(&args.dir),
        Some("serve") => crate::server::serve(args.dir, args.port),
        Some("working") => working::run(&args),
        Some("review") => review::run(&args),
        Some("skill") => skill(args.names.first().map_or("SKILL", |name| name.trim_end_matches(".md"))),
        Some("use") => match args.names.as_slice() {
            [name, file @ ..] if file.len() < 2 => crate::skills::use_it(&args.dir, name, file.first().map(String::as_str), args.agent.as_deref().unwrap_or("agent"),
                &crate::skills::Asked { said: args.done, helped: args.helped, useless: args.useless, turn: args.turn }),
            _ => {
                eprintln!("error: which skill? Run: nomiss use <name> --as <your name>");
                2
            }
        },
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
        Some(other) => unknown("command", other, &["init", "forgot", "scan", "check", "prove", "serve", "view", "data", "working", "review", "skill", "use", "name", "hook", "path", "self check", "update", "help"]),
    };
    if matches!(args.command.as_deref(), Some("init" | "forgot" | "scan" | "check")) && !args.json && !args.staged && let Some(notice) = update::notice() {
        eprintln!("\n{notice}");
    }
    code
}

/// Prints the skill, a file of it, or the catalog's tools for a step. An agent is never sent to nomiss's own folder: it lies
/// outside the project, where many agents may not read without asking, and one nobody watches stops there.
fn skill(name: &str) -> i32 {
    let blueprint = Blueprint::installed();
    let file = name.strip_prefix("catalog/").map_or_else(|| working::skill(&blueprint, &format!("{name}.md")), |step| blueprint.catalog_file(step));
    match std::fs::read_to_string(file) {
        Ok(text) => check::say(body(&text).trim_start()),
        Err(_) => {
            eprintln!("error: no text '{name}'. Run: nomiss skill, or nomiss skill <work, fill, review, more or catalog/<phase>/<step>>");
            2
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
