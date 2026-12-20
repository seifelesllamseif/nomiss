#![allow(dead_code)]

use nomiss::check::{Report, check};
use nomiss::store::{Blueprint, Project};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering};

pub fn tree(files: &[(&str, &str)]) -> PathBuf {
    static NEXT: AtomicUsize = AtomicUsize::new(0);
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
