mod args;
mod check;
mod init;
mod self_check;
mod update;
mod view;

use crate::assets;
use crate::store::Project;
use args::Args;

const HELP: &str = "nomiss: keep a project's map current, so nothing in its lifecycle gets missed

Usage: nomiss <command> [project-dir] [options]

Commands:
  init, i       Give a project a map/ and point its agents at it
  check, c      What is missed, behind or stale, and what to do next
  serve, s      Show the map live at http://127.0.0.1:6420
  view          Write the map once, as a static page
  data          Print the map as JSON, as the page reads it
  path          Print where nomiss and its blueprint live
  self check    Check this install: version, copies on PATH, hand edits, skill links
  update        Update to the latest release, the way it was installed

Options:
  --json         JSON output, for agents and scripts (check, self check)
  --port <n>     Port for serve [default: 6420, or NOMISS_PORT]
  -h, --help     Print this help
  -V, --version  Print the version

Examples:
  nomiss init               Start a map in this repository
  nomiss check              Before a merge or release; exits 1 if anything is missed
  nomiss check --json       The same report, for an agent or CI
  nomiss serve ../shop      The live map of another project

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
    let needs_map = matches!(args.command.as_deref(), Some("check" | "serve"));
    if needs_map && !Project::has_map(&args.dir) {
        let problem = format!("No map/MAP.md in {}", args.dir.display());
        if args.json {
            println!("{}", serde_json::json!({ "error": problem, "fix": "nomiss init", "recovery": "agent" }));
        } else {
            eprintln!("{problem}. Run: nomiss init");
        }
        return 2;
    }
    match args.command.as_deref() {
        Some("init") => init::run(&args.dir),
        Some("check") => check::run(&args.dir, args.json),
        Some("view") => view::page(&args.dir),
        Some("data") => view::data(&args.dir),
        Some("serve") => crate::server::serve(args.dir, args.port),
        Some("--version" | "-V") => {
            println!("nomiss {}", env!("CARGO_PKG_VERSION"));
            0
        }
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
        Some(other) => {
            eprintln!("error: unknown command '{other}'\n\nRun 'nomiss --help' to see the commands.");
            2
        }
    }
}
