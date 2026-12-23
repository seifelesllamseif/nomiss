use crate::helpers::fs::own_temp;
use crate::helpers::path::basename;
use crate::page::{build, for_others, render};
use crate::store::{Blueprint, Project};
use std::fs;
use std::io::Write;
use std::path::Path;

pub fn page(dir: &Path) -> i32 {
    let written = own_temp("nomiss-view").and_then(|folder| {
        let out = folder.join(format!("{}.html", basename(dir)));
        // A file to send to someone.
        fs::write(&out, render(&map(dir, for_others), "")?).map(|()| out)
    });
    match written {
        Ok(out) => {
            println!("{}", out.display());
            0
        }
        Err(error) => {
            eprintln!("could not write the page: {error}");
            1
        }
    }
}

pub fn data(dir: &Path) -> i32 {
    // A closed pipe (`nomiss data | head`) is not an error.
    let _ = writeln!(std::io::stdout().lock(), "{}", map(dir, build));
    0
}

fn map(dir: &Path, build: fn(&Blueprint, Option<&Project>) -> serde_json::Value) -> serde_json::Value {
    let project = Project::has_map(dir).then(|| Project::load(dir));
    build(&Blueprint::installed(), project.as_ref())
}
