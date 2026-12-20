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

pub fn user_home() -> PathBuf {
    env::var_os("HOME").or_else(|| env::var_os("USERPROFILE")).map(PathBuf::from).unwrap_or_default()
}

pub fn inside(root: &Path, rel: &str) -> PathBuf {
    root.join(rel.trim_start_matches('/'))
}
