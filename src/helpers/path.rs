use std::env;
use std::path::{Component, Path, PathBuf};

pub fn absolute(path: &Path) -> PathBuf {
    let mut out = PathBuf::new();
    for part in env::current_dir().unwrap_or_default().join(path).components() {
        match part {
            Component::ParentDir => { out.pop(); }
            Component::CurDir => {}
            part => out.push(part),
        }
    }
    out
}

pub fn basename(path: &Path) -> String {
    path.file_name().map_or(String::new(), |n| n.to_string_lossy().into_owned())
}

/// Never a folder relative to wherever nomiss was started: with no home at all it stops and says so.
pub fn user_home() -> PathBuf {
    let named = |path: &PathBuf| !path.as_os_str().is_empty();
    env::var_os("HOME").map(PathBuf::from).filter(named).or_else(env::home_dir).filter(named).unwrap_or_else(|| {
        eprintln!("no home folder: set HOME to a folder nomiss can keep its files in");
        std::process::exit(1);
    })
}

/// The folders in a list of files that hold an agent's skill (a SKILL.md): what is in them teaches an agent, often someone
/// else's, and is neither what the project does nor its own instructions.
pub fn skills(files: &str) -> Vec<&str> {
    files.lines().filter_map(|file| file.strip_suffix("SKILL.md")).filter(|folder| folder.ends_with('/')).collect()
}

pub fn inside(root: &Path, rel: &str) -> PathBuf {
    root.join(rel.trim_start_matches('/'))
}
