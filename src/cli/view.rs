use crate::helpers::path::basename;
use crate::page::{build, render};
use crate::store::{Blueprint, Project};
use std::env;
use std::fs;
use std::io::Write;
use std::path::Path;

pub fn page(dir: &Path) -> i32 {
    let out = env::temp_dir().join(format!("nomiss-{}.html", basename(dir)));
    let written = render(&data_for(dir), "").and_then(|html| fs::write(&out, html));
    match written {
        Ok(()) => {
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
    let _ = writeln!(std::io::stdout().lock(), "{}", data_for(dir));
    0
}

fn data_for(dir: &Path) -> serde_json::Value {
    let project = Project::has_map(dir).then(|| Project::load(dir));
    build(&Blueprint::installed(), project.as_ref())
}
