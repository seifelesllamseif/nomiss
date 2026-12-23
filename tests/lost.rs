//! A map someone deleted, emptied, moved or broke: nomiss says what brings it back, and puts nothing in its place.
mod common;

use common::{fm, tree};
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

const HEAD: &str = "---\nstage: 7\nsteps: fit\ntypes: [cli]\nfeatures: []\nsituation: []\nreview: none\n---\n\n# Shop\n\nA shop.\n";
const STEP: &str = "map/06-architecture/architecture-pattern.md";
const OWN: &str = "map/07-foundations/our-own.md";

fn git(dir: &Path, args: &[&str]) -> String {
    let out = Command::new("git").arg("-C").arg(dir).args(["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false"]).args(args).output().unwrap();
    assert!(out.status.success(), "git {args:?}: {}", String::from_utf8_lossy(&out.stderr));
    String::from_utf8(out.stdout).unwrap().trim().into()
}

fn commit(dir: &Path) -> String {
    git(dir, &["add", "-A"]);
    git(dir, &["commit", "-qm", "work"]);
    git(dir, &["rev-parse", "--short", "HEAD"])
}

/// What it printed, and how it ended.
fn nomiss(dir: &Path, args: &[&str]) -> (String, i32) {
    let out = Command::new(env!("CARGO_BIN_EXE_nomiss")).args(args).current_dir(dir).env("HOME", dir).output().unwrap();
    (String::from_utf8_lossy(&out.stdout).into_owned() + &String::from_utf8_lossy(&out.stderr), out.status.code().unwrap())
}

fn project() -> (PathBuf, String) {
    let step = fm("status: done\nguidance: 1", "\n## Decision\n\nWe log and stop.\n");
    let own = fm("title: Ours\nstatus: done", "\n## Decision\n\nOurs.\n");
    let dir = tree(&[("map/MAP.md", HEAD), (STEP, &step), (OWN, &own), ("src/main.rs", "fn main() {}\n")]);
    git(&dir, &["init", "-q"]);
    git(&dir, &["config", "core.autocrlf", "false"]); // Windows would give the restored files other line endings
    let rev = commit(&dir);
    (dir, rev)
}

/// Runs the command the text names after `before`, as the person or their agent would.
fn follow(dir: &Path, text: &str, before: &str) {
    let command = text.lines().find_map(|line| line.split_once(before)).unwrap_or_else(|| panic!("no '{before}' in {text}")).1;
    let args: Vec<&str> = command.strip_prefix("git ").unwrap_or_else(|| panic!("{command}")).split(' ').collect();
    git(dir, &args);
}

#[test]
fn a_deleted_map_comes_back_with_the_command_it_names() {
    let (dir, rev) = project();
    let whole = || fs::read_to_string(dir.join("map/MAP.md")).unwrap() == HEAD && dir.join(STEP).exists() && dir.join(OWN).exists();
    fs::remove_dir_all(dir.join("map")).unwrap();
    let (text, code) = nomiss(&dir, &["check"]);
    assert!(code == 2 && text.contains("Run: git checkout -- map\n"), "{text}");
    follow(&dir, &text, "Run: ");
    assert!(whole());

    // Committed, and more work after it.
    fs::remove_dir_all(dir.join("map")).unwrap();
    let by = commit(&dir);
    fs::write(dir.join("src/main.rs"), "fn main() { }\n").unwrap();
    commit(&dir);
    let (text, code) = nomiss(&dir, &["init"]);
    assert!(code == 2 && text.contains(&format!("commit {by} deleted it")) && text.contains("nomiss init --new"), "{text}");
    assert!(!dir.join("map").exists() && !dir.join("AGENTS.md").exists(), "init put nothing in its place");
    let (json, _) = nomiss(&dir, &["check", "--json"]);
    assert!(json.contains(&format!(r#""fix":"git checkout {rev} -- map""#)), "{json}");
    follow(&dir, &text, "To have it again: ");
    assert!(whole());

    // Only the head: what the step files hold since is left alone.
    fs::write(dir.join(STEP), "newer").unwrap();
    fs::remove_file(dir.join("map/MAP.md")).unwrap();
    follow(&dir, &nomiss(&dir, &["working", "a task"]).0, "Run: ");
    assert!(dir.join("map/MAP.md").exists() && fs::read_to_string(dir.join(STEP)).unwrap() == "newer");

    fs::remove_dir_all(dir.join("map")).unwrap();
    assert!(nomiss(&dir, &["init", "--new"]).1 == 0 && fs::read_to_string(dir.join("map/MAP.md")).unwrap().contains("situation: ask"));
}

#[test]
fn a_moved_map_is_found() {
    let (dir, _) = project();
    fs::create_dir(dir.join("docs")).unwrap();
    git(&dir, &["mv", "map", "docs/plan"]);
    let moved = "it was moved to docs/plan, and nomiss reads it only in map";
    let (text, _) = nomiss(&dir, &["check"]);
    assert!(text.contains(moved) && text.contains("move docs/plan back to map"), "{text}");
    let (text, code) = nomiss(&dir, &["check", "--staged"]);
    assert!(code == 0 && text.contains(moved), "{text}");
    commit(&dir);
    assert!(nomiss(&dir.join("src"), &["check"]).0.contains(moved), "from a folder inside too");
    // Another project's map in the same repository is not this one, moved.
    fs::write(dir.join("docs/plan/MAP.md"), HEAD.replace("# Shop", "# Docs")).unwrap();
    assert!(nomiss(&dir, &["check"]).0.contains("deleted it"));
}

#[test]
fn a_deleted_or_emptied_step_is_lost_not_missed() {
    let (dir, rev) = project();
    let lost = format!("06-architecture/architecture-pattern: git checkout {rev} -- {STEP}");
    assert!(!nomiss(&dir, &["check"]).0.contains("LOST"));
    fs::write(dir.join(STEP), "---\nstatus: not-started\nguidance: 1\n---\n\n## Decision\n").unwrap();
    fs::remove_file(dir.join(OWN)).unwrap();
    git(&dir, &["add", "-A"]);
    let (text, code) = nomiss(&dir, &["check", "--staged"]);
    assert!(code == 0 && text.contains(&lost) && text.contains(&format!("git checkout {rev} -- {OWN}")), "{text}");
    commit(&dir);
    assert!(nomiss(&dir, &["check"]).0.contains(&lost), "after the commit too");
    fs::remove_file(dir.join(STEP)).unwrap();
    commit(&dir);
    let (text, code) = nomiss(&dir, &["check"]);
    assert!(code == 1 && text.contains(&lost) && text.contains("NEXT: 06-architecture/architecture-pattern\n  bring"), "{text}");
    assert!(!text.contains("our-own"), "one of the project's own that a commit deleted is let go: {text}");
    follow(&dir, &text.lines().find(|l| l.contains("pattern: git")).unwrap().replace("[key] ", ""), "pattern: ");
    assert!(!nomiss(&dir, &["check"]).0.contains("LOST"));

    // An empty head put over the answered one.
    fs::write(dir.join("map/MAP.md"), HEAD.replace("situation: []", "situation: ask")).unwrap();
    commit(&dir);
    assert!(nomiss(&dir, &["check"]).0.contains(&format!("MAP: git checkout {rev} -- map/MAP.md")));
}

#[test]
fn a_name_the_shell_would_run_is_quoted() {
    let (dir, _) = project();
    let odd = "map/07-foundations/a;touch x.md";
    fs::copy(dir.join(OWN), dir.join(odd)).unwrap();
    let rev = commit(&dir);
    fs::remove_file(dir.join(odd)).unwrap();
    assert!(nomiss(&dir, &["check"]).0.contains(&format!("git checkout {rev} -- '{odd}'")));
}

#[test]
fn a_broken_file_names_the_last_version_that_reads() {
    let (dir, rev) = project();
    fs::write(dir.join(STEP), "oops").unwrap();
    assert!(nomiss(&dir, &["check"]).0.contains(&format!("the last version in git that reads: git show {rev}:./{STEP}")));
}
