use crate::assets;
use crate::helpers::path::user_home;
use crate::install::{Channel, release};
use serde_json::json;
use std::env;
use std::fs;
use std::path::{Path, PathBuf};

const VERSION: &str = env!("CARGO_PKG_VERSION");

pub fn run(as_json: bool) -> i32 {
    let exe = env::current_exe().and_then(|e| e.canonicalize()).unwrap_or_default();
    let channel = Channel::detect(&exe, assets::checkout());
    let (mut ok, mut fix) = (Vec::new(), Vec::new());

    match release::latest() {
        Ok(latest) if release::is_newer(&latest, VERSION) => fix.push(format!("nomiss {latest} is out, this is {VERSION}: run nomiss update")),
        Ok(latest) => ok.push(format!("latest release {latest}: up to date")),
        Err(problem) => ok.push(format!("latest release unknown: {problem}")),
    }

    let copies = copies_on_path();
    if copies.len() > 1 {
        let list: Vec<String> = copies.iter().map(|p| p.display().to_string()).collect();
        fix.push(format!("{} copies of nomiss on PATH, the first one runs: {}; keep one", copies.len(), list.join(", ")));
    }

    let home = assets::home();
    match &channel {
        Channel::Checkout(repo) => ok.push(format!("blueprint and skill read from the checkout {}", repo.display())),
        _ => match assets::edited(&home).as_slice() {
            [] => ok.push(format!("blueprint and skill in {}: as released", home.display())),
            edited => fix.push(format!(
                "edited by hand in {}: {}. An update keeps a copy in {} and replaces them; blueprint changes belong in the nomiss repo",
                home.display(),
                edited.join(", "),
                home.join("edits").display()
            )),
        },
    }

    let skill = home.join("skills").join("nomiss");
    for base in [user_home().join(".agents").join("skills"), user_home().join(".claude").join("skills")] {
        check_skill_folder(&base, &skill, &mut ok, &mut fix);
    }

    if as_json {
        let report = json!({ "version": VERSION, "exe": exe.display().to_string(), "installed_with": channel.name(), "ok": ok, "fix": fix });
        println!("{}", serde_json::to_string_pretty(&report).unwrap_or_default());
    } else {
        println!("nomiss {VERSION}, installed with {}: {}", channel.name(), exe.display());
        for line in &ok {
            println!("  {line}");
        }
        if !fix.is_empty() {
            println!("\nFIX ({})\n  {}", fix.len(), fix.join("\n  "));
        }
    }
    if fix.is_empty() { 0 } else { 1 }
}

fn check_skill_folder(base: &Path, skill: &Path, ok: &mut Vec<String>, fix: &mut Vec<String>) {
    if !base.exists() {
        return;
    }
    let link = base.join("nomiss");
    if fs::symlink_metadata(&link).is_err() {
        fix.push(format!("no nomiss skill in {}: run nomiss init in a project", base.display()));
    } else if !link.join("SKILL.md").is_file() {
        let target = fs::read_link(&link).map(|t| t.display().to_string()).unwrap_or_else(|_| "nothing".into());
        fix.push(format!("{} is broken, it points at {target}: delete it, then run nomiss init", link.display()));
    } else if link.canonicalize().ok() != skill.canonicalize().ok() {
        let target = link.canonicalize().unwrap_or_default();
        ok.push(format!("skill in {}: points at {}, not this install's {}", base.display(), target.display(), skill.display()));
    } else {
        ok.push(format!("skill in {}: linked", base.display()));
    }
    let old = base.join("engineering-map").join("SKILL.md");
    if fs::read_to_string(&old).is_ok_and(|text| text.contains("name: engineering-map")) {
        fix.push(format!("{} is the skill from before the rename to nomiss: remove that folder", old.parent().unwrap_or(base).display()));
    }
}

fn copies_on_path() -> Vec<PathBuf> {
    let name = if cfg!(windows) { "nomiss.exe" } else { "nomiss" };
    let mut copies: Vec<PathBuf> = Vec::new();
    for dir in env::var_os("PATH").map(|p| env::split_paths(&p).collect::<Vec<_>>()).unwrap_or_default() {
        let candidate = dir.join(name);
        if let Ok(real) = candidate.canonicalize()
            && real.is_file()
            && !copies.contains(&real)
        {
            copies.push(real);
        }
    }
    copies
}
