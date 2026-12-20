mod args;
mod check;
mod init;
mod view;

use crate::assets;
use crate::store::Project;
use args::Args;

const USAGE: &str = "nomiss <command> [project-dir]   (project-dir defaults to .)
  init    give a project a map/ and point its agents at the instructions
  check   what is missed, stale or missing evidence; exits 1 if any
  serve   the map on http://127.0.0.1:6420, live (--port N or NOMISS_PORT to change)
  view    write the map once, as a static page
  data    print the map as JSON, as the page reads it
  path    where this tool and its blueprint live

nomiss --version   which version this is";

pub fn run(args: Vec<String>) -> i32 {
    let args = Args::parse(args);
    let needs_map = matches!(args.command.as_deref(), Some("check" | "serve"));
    if needs_map && !Project::has_map(&args.dir) {
        eprintln!("No map/MAP.md in {}. Run: nomiss init", args.dir.display());
        return 2;
    }
    match args.command.as_deref() {
        Some("init") => init::run(&args.dir),
        Some("check") => check::run(&args.dir),
        Some("view") => view::page(&args.dir),
        Some("data") => view::data(&args.dir),
        Some("serve") => crate::server::serve(args.dir, args.port),
        Some("--version" | "-V") => {
            println!("nomiss {}", env!("CARGO_PKG_VERSION"));
            0
        }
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
