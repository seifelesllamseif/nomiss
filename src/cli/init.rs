use crate::assets;
use crate::helpers::fs::{link_dir, whole, write_in};
use crate::helpers::git;
use crate::helpers::path::{basename, skills, user_home};
use crate::helpers::text::{collapse, quoted};
use crate::store::{ASK, Blueprint, DESCRIBE_ME, Project};
use std::fs;
use std::io;
use std::path::Path;

const POINTER: &str = "This project keeps a nomiss map in map/ at the repository root: what was decided at each step of the project, with proof. Work that decides or adds something, or touches security, data, money or a release, starts with `nomiss working \"<the task in a few words>\" --as <your name>`, beside your first look at the code: it prints how to record the work and what the map says about it. Read it whole; there is no need to open map/ or the skill for it. Typos, copy and formatting need none of it. To check, show, fill or release from the map, use the nomiss skill; `nomiss skill` prints it.";

const REMINDER: &str = "nomiss check --staged";

pub fn run(dir: &Path, agents: Option<&[String]>, anew: bool) -> i32 {
    if let Some(unknown) = agents.unwrap_or_default().iter().find(|host| !super::hook::HOSTS.contains(&host.as_str())) {
        eprintln!("error: no agent '{unknown}' here. Known: {}", super::hook::HOSTS.join(", "));
        return 2;
    }
    // An empty map over one that was deleted or moved would hide that it can come back.
    let lost = crate::check::lost::map(dir);
    if !anew && let Some(lost) = &lost {
        eprintln!("This project had a map: {}. To have it again: {}\nFor an empty one instead: nomiss init --new", lost.why, lost.fix);
        return 2;
    }
    // Which map was let go, so that `check` does not ask for its steps back.
    let replaces = lost.and_then(|_| git::output(dir, &["rev-parse", "--short", "HEAD"]));
    let new = match write_head(dir, replaces.as_deref()) {
        Ok(new) => new,
        Err(error) => {
            eprintln!("{error}");
            return 1;
        }
    };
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
    if !link_skill() {
        code = 1;
    }
    // Asked with a new map only: a project that has one gets no surprise, and a no needs no remembering.
    let hosts = match agents {
        Some([]) => super::hook::in_use(dir),
        Some(named) => named.to_vec(),
        None if new => super::hook::ask(&super::hook::in_use(dir)),
        None => vec![],
    };
    if let Err(error) = super::hook::install(dir, &hosts) {
        eprintln!("agent stop hooks left as they were: {error}");
        code = 1;
    }
    if Project::load(dir).is_unanswered() {
        println!("next: run nomiss serve to see the map and start an agent on it, or ask yours to fill it. It holds every step; nomiss scan suggests the ones that fit");
    }
    code
}

/// Whether this clone has the commit reminder, which git does not clone, and an agents file that says what this nomiss says.
pub fn is_set_up(dir: &Path) -> bool {
    let hooked = git::output(dir, &["rev-parse", "--git-path", "hooks"]).is_none_or(|hooks| whole(&dir.join(hooks.trim()).join("pre-commit")).is_ok_and(|text| text.contains(REMINDER)));
    hooked && ["AGENTS.md", "CLAUDE.md"].iter().filter_map(|file| whole(&dir.join(file)).ok()).all(|text| pointer(&text).is_none_or(|line| line == POINTER))
}

/// A git pre-commit hook that names the done steps a commit touches. Git runs it whoever commits (any
/// agent, any person), so the reminder does not depend on the agent having read the skill. It never blocks.
fn hook(dir: &Path) -> io::Result<()> {
    let (Some(hooks), Some(prefix)) = (git::output(dir, &["rev-parse", "--git-path", "hooks"]), git::output(dir, &["rev-parse", "--show-prefix"])) else {
        return Ok(()); // not a git repository: nothing runs on commit
    };
    // Hooks run at the top of the repository; a map in a subfolder is named.
    let at = prefix.trim().trim_end_matches('/');
    let line = format!("command -v nomiss >/dev/null 2>&1 && {REMINDER}{}; true # nomiss: names the map steps a commit touches", if at.is_empty() { String::new() } else { format!(" {}", quoted(at)) });
    let file = dir.join(hooks.trim()).join("pre-commit");
    let current = match whole(&file) {
        Err(error) if error.kind() == io::ErrorKind::NotFound => String::new(),
        read => read?,
    };
    if current.contains(REMINDER) {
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
    crate::helpers::fs::swap(&file, text.as_bytes())?;
    #[cfg(unix)]
    if current.is_empty() {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(&file, fs::Permissions::from_mode(0o755))?;
    }
    println!("the commit hook now runs nomiss: {}", file.display());
    Ok(())
}

/// Whether it made a new map.
fn write_head(dir: &Path, replaces: Option<&str>) -> io::Result<bool> {
    let head = dir.join("map").join("MAP.md");
    if head.exists() {
        return Ok(false);
    }
    let types = Blueprint::installed().known_types.unwrap_or_default().join(", ");
    let replaces = replaces.map_or(String::new(), |rev| format!("replaces: [{}]   # the map git has up to this commit was let go on purpose\n", rev.trim()));
    let name = package_name(dir).unwrap_or_else(|| basename(dir));
    write_in(dir, &head, format!("---\nstage: 1   # the furthest phase reached; raise it as the project moves\nsteps: all   # every step counts; fit: only those that fit the lines below, and the others join as the project grows\ntypes: []   # what it ships, any of: {types}\nsituation: {ASK}   # who uses it and what hangs on it: nomiss scan reads the code and has the questions for the user\nreview: all   # every done step, and every key step left out, counts once someone who did not do the work checks it; key or none to relax\nauto: true   # agents decide in place of asking and list what they decided for you to go over; false: they ask you\n{replaces}---\n\n# {name}\n\n{DESCRIBE_ME}\n"))?;
    println!("created {}", head.display());
    Ok(true)
}

fn package_name(dir: &Path) -> Option<String> {
    let text = whole(&dir.join("package.json")).ok()?;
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

/// The line of an agents file that points at the map, whichever nomiss wrote it.
fn pointer(text: &str) -> Option<&str> {
    text.split('\n').map(|l| l.strip_suffix('\r').unwrap_or(l)).find(|l| re!(r"keeps an? (engineering|nomiss) map in map/").is_match(l))
}

fn point_at_map(dir: &Path, file: &str) -> io::Result<()> {
    let target = dir.join(file);
    let current = match whole(&target) {
        Err(error) if error.kind() == io::ErrorKind::NotFound => String::new(),
        read => read?,
    };
    let eol = if current.contains("\r\n") { "\r\n" } else { "\n" };
    match pointer(&current) {
        Some(old) if old == POINTER => println!("{file} already points at the map"),
        Some(old) => {
            write_in(dir, &target, current.replacen(old, POINTER, 1))?;
            println!("updated the map pointer in {file}");
        }
        None => {
            let gap = match (current.is_empty(), current.ends_with('\n')) {
                (true, _) => String::new(),
                (false, true) => eol.to_string(),
                (false, false) => eol.repeat(2),
            };
            write_in(dir, &target, format!("{current}{gap}{POINTER}{eol}"))?;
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
