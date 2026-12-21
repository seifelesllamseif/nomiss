use crate::assets;
use crate::helpers::fs::link_dir;
use crate::helpers::git;
use crate::helpers::path::{basename, user_home};
use crate::store::{Blueprint, DESCRIBE_ME};
use std::fs;
use std::io;
use std::path::Path;

const POINTER: &str = "This project keeps a nomiss map in map/ at the repository root. Before any work, use the nomiss skill: `nomiss path` prints where it is installed; read skills/nomiss/SKILL.md there and follow it.";

pub fn run(dir: &Path) -> i32 {
    if let Err(error) = write_head(dir) {
        eprintln!("{error}");
        return 1;
    }
    let mut code = 0;
    for file in agent_files(dir) {
        if let Err(error) = point_at_map(dir, &file) {
            eprintln!("{file} left as it was: {error}");
            code = 1;
        }
    }
    if !link_skill() {
        code = 1;
    }
    code
}

fn write_head(dir: &Path) -> io::Result<()> {
    let map = dir.join("map");
    fs::create_dir_all(&map)?;
    let head = map.join("MAP.md");
    if head.exists() {
        return Ok(());
    }
    let types = Blueprint::installed().known_types.unwrap_or_default().join(", ");
    let name = package_name(dir).unwrap_or_else(|| basename(dir));
    fs::write(&head, format!("---\nstage: 1   # the furthest phase reached; raise it as the project moves\ntypes: []   # what it ships, any of: {types}\n---\n\n# {name}\n\n{DESCRIBE_ME}\n"))?;
    println!("created {}", head.display());
    Ok(())
}

fn package_name(dir: &Path) -> Option<String> {
    let text = fs::read_to_string(dir.join("package.json")).ok()?;
    let json: serde_json::Value = serde_json::from_str(&text).ok()?;
    json["name"].as_str().filter(|n| !n.is_empty()).map(String::from)
}

fn agent_files(dir: &Path) -> Vec<String> {
    let tracked: Vec<String> = git::output(dir, &["ls-files", "--", "AGENTS.md", "CLAUDE.md", "**/AGENTS.md", "**/CLAUDE.md"])
        .unwrap_or_default().lines().filter(|l| !l.is_empty()).map(String::from).collect();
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
            fs::write(&target, current.replacen(old, POINTER, 1))?;
            println!("updated the map pointer in {file}");
        }
        None => {
            let gap = match (current.is_empty(), current.ends_with('\n')) {
                (true, _) => String::new(),
                (false, true) => eol.to_string(),
                (false, false) => eol.repeat(2),
            };
            fs::write(&target, format!("{current}{gap}{POINTER}{eol}"))?;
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
