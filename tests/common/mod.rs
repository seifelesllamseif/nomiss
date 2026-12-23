#![allow(dead_code)]

use nomiss::check::{Report, check};
use nomiss::store::{Blueprint, Project};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering};

pub fn tree(files: &[(&str, &str)]) -> PathBuf {
    static NEXT: AtomicUsize = AtomicUsize::new(0);
    static SWEEP: std::sync::Once = std::sync::Once::new();
    SWEEP.call_once(sweep_old_trees);
    let root = std::env::temp_dir().join(format!("nomiss-test-{}-{}", std::process::id(), NEXT.fetch_add(1, Ordering::SeqCst)));
    let _ = fs::remove_dir_all(&root);
    fs::create_dir_all(&root).unwrap();
    for (path, body) in files {
        let file = root.join(path);
        fs::create_dir_all(file.parent().unwrap()).unwrap();
        fs::write(file, body).unwrap();
    }
    root
}

fn sweep_old_trees() {
    let hour = std::time::Duration::from_secs(3600);
    for entry in fs::read_dir(std::env::temp_dir()).into_iter().flatten().flatten() {
        let old = entry.metadata().and_then(|m| m.modified()).ok().and_then(|t| t.elapsed().ok()).is_some_and(|age| age > hour);
        if old && entry.file_name().to_string_lossy().starts_with("nomiss-test-") {
            let _ = fs::remove_dir_all(entry.path());
        }
    }
}

pub fn fm(meta: &str, body: &str) -> String {
    format!("---\n{meta}\n---\n{body}")
}

pub fn run_check(project: &Path, blueprint: &Path) -> Report {
    check(&Blueprint::load(blueprint), &Project::load(project))
}

pub fn sorted(mut list: Vec<String>) -> Vec<String> {
    list.sort();
    list
}

/// A copy of the program to run from elsewhere. Another program makes it: were it this one, a test that starts something
/// at that moment would hold the copy open for writing, and Linux refuses to run it ("Text file busy").
pub fn copy_program(to: &std::path::Path) {
    let from = env!("CARGO_BIN_EXE_nomiss");
    if cfg!(unix) { assert!(std::process::Command::new("cp").arg(from).arg(to).status().unwrap().success()) } else { std::fs::copy(from, to).unwrap(); }
}
