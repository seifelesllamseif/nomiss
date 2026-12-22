use crate::assets;
use crate::helpers::fs::{link_dir, write_in};
use crate::helpers::git;
use crate::helpers::path::{basename, skills, user_home};
use crate::helpers::text::collapse;
use crate::store::{ASK, Blueprint, DESCRIBE_ME, Project};
use std::fs;
use std::io;
use std::path::Path;

const POINTER: &str = "This project keeps a nomiss map in map/ at the repository root. Before any work, use the nomiss skill: `nomiss path` prints where it is installed; read skills/nomiss/SKILL.md there and follow it.";

pub fn run(dir: &Path, agents: bool) -> i32 {
    if let Err(error) = write_head(dir) {
        eprintln!("{error}");
        return 1;
    }
    let mut code = 0;
    for file in agent_files(dir) {
        if let Err(error) = point_at_map(dir, &file) {
            eprintln!("{file} left as it was: {error}");
            code = 1;
        } else if git::output(dir, &["check-ignore", "-q", "--", &file]).is_some() {
            println!("note: git ignores {file}, so teammates' agents will not see the pointer; take it out of .gitignore to share it");
        }
    }
    if let Err(error) = hook(dir) {
        eprintln!("commit hook left as it was: {error}");
        code = 1;
    }
    if agents && let Err(error) = super::hook::install(dir) {
        eprintln!("agent stop hooks left as they were: {error}");
        code = 1;
    }
    if !link_skill() {
        code = 1;
    }
    if Project::load(dir).head.is_some_and(|head| head.is("situation", ASK)) {
        println!("next: ask your agent to fill the map. nomiss scan reads the code and has a few questions for you, so it starts with the steps that fit");
    }
    code
}

/// A git pre-commit hook that names the done steps a commit touches. Git runs it whoever commits (any
/// agent, any person), so the reminder does not depend on the agent having read the skill. It never blocks.
fn hook(dir: &Path) -> io::Result<()> {
    let (Some(hooks), Some(prefix)) = (git::output(dir, &["rev-parse", "--git-path", "hooks"]), git::output(dir, &["rev-parse", "--show-prefix"])) else {
        return Ok(()); // not a git repository: nothing runs on commit
    };
    // Hooks run at the top of the repository; a map in a subfolder is named.
    let at = prefix.trim().trim_end_matches('/');
    let line = format!("command -v nomiss >/dev/null 2>&1 && nomiss check --staged{}; true # nomiss: names the map steps a commit touches", if at.is_empty() { String::new() } else { format!(" '{}'", at.replace('\'', r"'\''")) });
    let file = dir.join(hooks.trim()).join("pre-commit");
    let current = match fs::read_to_string(&file) {
        Err(error) if error.kind() == io::ErrorKind::NotFound => String::new(),
        read => read?,
    };
    if current.contains("nomiss check --staged") {
        println!("the commit hook already runs nomiss");
        return Ok(());
    }
    let eol = if current.contains("\r\n") { "\r\n" } else { "\n" };
    // First thing after the shebang, so an `exit` further down the hook cannot skip it.
    let text = match current.split_once('\n') {
        Some((first, rest)) if first.starts_with("#!") => format!("{first}\n{line}{eol}{rest}"),
        _ if current.is_empty() => format!("#!/bin/sh{eol}{line}{eol}"),
        _ => format!("{line}{eol}{current}"),
    };
    fs::create_dir_all(file.parent().unwrap_or(dir))?;
    fs::write(&file, text)?;
    #[cfg(unix)]
    if current.is_empty() {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(&file, fs::Permissions::from_mode(0o755))?;
    }
    println!("the commit hook now runs nomiss: {}", file.display());
    Ok(())
}

fn write_head(dir: &Path) -> io::Result<()> {
    let head = dir.join("map").join("MAP.md");
    if head.exists() {
        return Ok(());
    }
    let types = Blueprint::installed().known_types.unwrap_or_default().join(", ");
    let name = package_name(dir).unwrap_or_else(|| basename(dir));
    write_in(dir, &head, &format!("---\nstage: 1   # the furthest phase reached; raise it as the project moves\ntypes: []   # what it ships, any of: {types}\nsituation: {ASK}   # who uses it and what hangs on it: nomiss scan reads the code and has the questions for the user\nreview: all   # every done step, and every key step left out, counts once someone who did not do the work checks it; key or none to relax\n---\n\n# {name}\n\n{DESCRIBE_ME}\n"))?;
    println!("created {}", head.display());
    Ok(())
}

fn package_name(dir: &Path) -> Option<String> {
    let text = fs::read_to_string(dir.join("package.json")).ok()?;
    let json: serde_json::Value = serde_json::from_str(&text).ok()?;
    json["name"].as_str().map(collapse).filter(|n| !n.is_empty())
}

fn agent_files(dir: &Path) -> Vec<String> {
    let list = git::output(dir, &["ls-files", "--", "AGENTS.md", "CLAUDE.md", "**/AGENTS.md", "**/CLAUDE.md", "**/SKILL.md"]).unwrap_or_default();
    let skills = skills(&list);
    let tracked: Vec<String> = list.lines().filter(|file| !file.ends_with("SKILL.md") && !skills.iter().any(|folder| file.starts_with(folder))).map(String::from).collect();
    let root = ["AGENTS.md", "CLAUDE.md"].into_iter().find(|f| dir.join(f).exists()).unwrap_or("AGENTS.md");
    let mut files = vec![root.to_string()];
    for file in &tracked {
        let hidden = re!(r"(^|/)(\.|node_modules/)").is_match(file);
        let has_agents_twin = file.strip_suffix("CLAUDE.md").is_some_and(|folder| tracked.contains(&format!("{folder}AGENTS.md")));
        if !hidden && !has_agents_twin && !files.contains(file) {
            files.push(file.clone());
        }
    }
    files
}

fn point_at_map(dir: &Path, file: &str) -> io::Result<()> {
    let target = dir.join(file);
    let current = match fs::read_to_string(&target) {
        Err(error) if error.kind() == io::ErrorKind::NotFound => String::new(),
        read => read?,
    };
    let eol = if current.contains("\r\n") { "\r\n" } else { "\n" };
    match current.split('\n').map(|l| l.strip_suffix('\r').unwrap_or(l)).find(|l| re!(r"keeps an? (engineering|nomiss) map in map/").is_match(l)) {
        Some(old) if old == POINTER => println!("{file} already points at the map"),
        Some(old) => {
            write_in(dir, &target, &current.replacen(old, POINTER, 1))?;
            println!("updated the map pointer in {file}");
        }
        None => {
            let gap = match (current.is_empty(), current.ends_with('\n')) {
                (true, _) => String::new(),
                (false, true) => eol.to_string(),
                (false, false) => eol.repeat(2),
            };
            write_in(dir, &target, &format!("{current}{gap}{POINTER}{eol}"))?;
            println!("pointed {file} at the map");
        }
    }
    Ok(())
}

fn link_skill() -> bool {
    let skill = assets::home().join("skills").join("nomiss");
    let mut linked = true;
    // ~/.agents/skills is the folder agents share, so it is made when missing; ~/.claude/skills only where Claude Code is.
    let (agents, claude) = (user_home().join(".agents"), user_home().join(".claude"));
    for (dir, make) in [(agents.join("skills"), true), (claude.join("skills"), claude.is_dir())] {
        let link = dir.join("nomiss");
        if fs::symlink_metadata(&link).is_ok() || !(make || dir.exists()) {
            continue;
        }
        match fs::create_dir_all(&dir).and_then(|()| link_dir(&skill, &link)) {
            Ok(()) => println!("linked the skill into {}", dir.display()),
            Err(error) => {
                eprintln!("could not link the skill into {}: {error}", dir.display());
                linked = false;
            }
        }
    }
    linked
}
