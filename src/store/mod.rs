pub mod blueprint;
pub mod project;

pub use blueprint::Blueprint;
pub use project::{ASK, DESCRIBE_ME, Project};

use crate::helpers::fs::{files, names, stays_in};
use crate::model::Document;
use std::collections::BTreeMap;
use std::path::Path;

pub type Steps = BTreeMap<String, Document>;

fn load_steps(dir: &Path) -> Steps {
    files(dir).into_iter().filter(|f| is_step_file(f)).map(|f| (f[..f.len() - 3].to_string(), Document::load(&dir.join(&f)))).collect()
}

fn is_step_file(path: &str) -> bool {
    let name = path.rsplit('/').next().unwrap_or(path);
    name.ends_with(".md") && !name.starts_with('_') && name != "MAP.md"
}

fn load_phases(dir: &Path) -> Steps {
    names(dir).into_iter().filter_map(|name| {
        let file = dir.join(&name).join("_phase.md");
        stays_in(dir, &file).then(|| (name, Document::load(&file)))
    }).collect()
}

pub fn phase_of(id: &str) -> &str {
    id.split('/').next().unwrap_or("")
}
