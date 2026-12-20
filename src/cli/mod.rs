mod args;
mod check;
mod init;
mod self_check;
mod update;
mod view;

use crate::assets;
use crate::store::Project;
use args::Args;

const USAGE: &str = "nomiss <command> [project-dir]   (project-dir defaults to .)
  init    give a project a map/ and point its agents at the instructions
  check   what is missed, stale or missing evidence, and what to do next; exits 1 if any
          (--json for agents and scripts)
  serve   the map on http://127.0.0.1:6420, live (--port N or NOMISS_PORT to change)
  view    write the map once, as a static page
  data    print the map as JSON, as the page reads it
  path    where this tool and its blueprint live

nomiss self check   is this install current and whole: version, copies on PATH,
                    hand edits, skill links; exits 1 if anything needs fixing (--json)
nomiss update       update to the latest release, the way it was installed

nomiss --version   which version this is";

pub fn run(args: Vec<String>) -> i32 {
    let args = Args::parse(args);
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
        other => {
            eprintln!("{USAGE}");
            if other.is_some() { 2 } else { 0 }
        }
    }
}
