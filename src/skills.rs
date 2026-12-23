//! The skills an agent is to follow at a step, from catalog/skills.md: which ones, whether they are on this computer, and
//! what says that an agent opened one.
use crate::activity::{self, State};
use crate::helpers::fs::{own_temp, read, write_in};
use crate::helpers::git;
use crate::helpers::path::user_home;
use crate::model::Document;
use crate::model::document::{body, set_line};
use crate::store::{Blueprint, Project, phase_of};
use serde_json::Value;
use std::fmt::Write;
use std::fs;
use std::path::{Path, PathBuf};

pub struct Skill {
    pub name: String,
    /// Phases and steps.
    at: Vec<String>,
    /// The moment to open it, and what it does.
    pub what: String,
    pub link: String,
}

pub fn all(blueprint: &Blueprint) -> Vec<Skill> {
    let text = read(&blueprint.dir.with_file_name("catalog").join("skills.md"));
    re!(r"(?m)^- \*\*([\w-]+)\*\* \(([^)]+)\): (.+) (https://github\.com/\S+)$").captures_iter(&text.replace('\r', ""))
        .map(|c| Skill { name: c[1].into(), at: c[2].split(", ").map(String::from).collect(), what: c[3].into(), link: c[4].into() }).collect()
}

/// Those the project's people did not turn down: `skills` in MAP.md's head names the ones they want,
/// or says `off`. With no such line nobody asked them yet.
pub fn wanted(blueprint: &Blueprint, project: &Project) -> Vec<Skill> {
    all(blueprint).into_iter().filter(|skill| project.head.as_ref().is_none_or(|head| skill.is_wanted(head))).collect()
}

pub fn at(blueprint: &Blueprint, project: &Project, ids: &[String]) -> Vec<Skill> {
    wanted(blueprint, project).into_iter().filter(|skill| ids.iter().any(|id| skill.fits(id))).collect()
}

/// Those an agent at work on these steps can open now.
pub fn given(dir: &Path, ids: &[String]) -> Vec<String> {
    at(&Blueprint::installed(), &Project::load(dir), ids).into_iter().filter(|skill| skill.is_here(dir)).map(|skill| skill.name).collect()
}

impl Skill {
    pub fn is_wanted(&self, head: &Document) -> bool {
        !head.has("skills") || head.list("skills").contains(&self.name)
    }

    pub fn fits(&self, id: &str) -> bool {
        self.at.iter().any(|at| at == id || at == phase_of(id))
    }

    /// Copies it, with the files it names, from its repository into the project's `.agents/skills`. Nothing of it is run.
    fn fetch(&self, dir: &Path) -> Result<(), String> {
        let room = own_temp("nomiss-skills").map_err(|error| error.to_string())?.join(format!("{}-{}", self.name, crate::helpers::clock::now_ms()));
        let (from, to) = (room.to_string_lossy(), dir.join(".agents/skills").join(&self.name));
        // A link in it becomes a small text file, so nothing outside the copy is read.
        let got = git::output(dir, &["-c", "core.symlinks=false", "-c", "http.lowSpeedLimit=1000", "-c", "http.lowSpeedTime=20", "clone", "--quiet", "--depth", "1", &self.link, &from])
            .and_then(|_| git::output(&room, &["ls-files"]));
        let copied = got.ok_or(format!("{} could not be read. Is there a connection, and is git installed?", self.link)).and_then(|files| {
            let own = format!("/{}/SKILL.md", self.name);
            let main = files.lines().filter(|file| file.ends_with(&own)).min_by_key(|file| file.len()).ok_or(format!("{} has no skill {} any more.", self.link, self.name))?;
            let folder = main.trim_end_matches("SKILL.md");
            // Its SKILL.md comes last: a folder without one is no skill yet.
            files.lines().filter(|file| file.starts_with(folder) && *file != main).chain([main])
                .try_for_each(|file| fs::read(room.join(file)).and_then(|bytes| write_in(dir, &to.join(&file[folder.len()..]), bytes))).map_err(|error| error.to_string())
        });
        let _ = fs::remove_dir_all(&room);
        copied
    }

    pub fn is_here(&self, dir: &Path) -> bool {
        find(dir, &self.name).is_some()
    }
}

/// The folder of a skill on this computer: the person's own first, since a project can be a stranger's.
pub fn find(dir: &Path, name: &str) -> Option<PathBuf> {
    if !re!(r"^[\w-]+$").is_match(name) { return None }
    let home = user_home();
    let plugins = || {
        let list: Value = serde_json::from_str(&read(&home.join(".claude/plugins/installed_plugins.json"))).unwrap_or_default();
        list["plugins"].as_object().into_iter().flat_map(|all| all.values()).flat_map(|versions| versions.as_array().into_iter().flatten()).filter_map(|plugin| plugin["installPath"].as_str().map(PathBuf::from)).collect::<Vec<_>>()
    };
    let kept = |root: &Path| [".agents", ".claude", ".codex", ".gemini", ".opencode", ".config/opencode"].map(|agent| root.join(agent)).to_vec();
    [kept(&home), plugins(), kept(dir)].concat().into_iter().map(|root| root.join("skills").join(name)).find(|folder| folder.join("SKILL.md").is_file())
}

fn unknown(name: &str, known: &[Skill]) -> String {
    format!("no skill '{name}'. Those nomiss knows: {}", known.iter().map(|skill| skill.name.as_str()).collect::<Vec<_>>().join(", "))
}

/// Has agents use this skill in the project, adding it when this computer has none, or keeps them from it: MAP.md with that
/// in its head. Before the first answer the ones already here count as used.
pub fn turned(dir: &Path, map: &str, name: &str, on: bool) -> Result<String, String> {
    let known = all(&Blueprint::installed());
    let skill = known.iter().find(|skill| skill.name == name).ok_or_else(|| unknown(name, &known))?;
    let head = Document::parse(map);
    let mut names = if head.has("skills") { head.list("skills") } else { known.iter().filter(|skill| skill.is_here(dir)).map(|skill| skill.name.clone()).collect() };
    names.retain(|had| *had != name && had != "off");
    if on { names.push(name.into()) }
    let text = set_line(map, "skills", &if names.is_empty() { "off".into() } else { format!("[{}]", names.join(", ")) }).ok_or("map/MAP.md has no head")?;
    if on && !skill.is_here(dir) { skill.fetch(dir)? }
    Ok(text)
}

/// `nomiss use <skill> --on`, or `--off`.
pub fn turn(dir: &Path, name: &str, on: bool) -> i32 {
    let map = dir.join("map/MAP.md");
    let done = fs::read_to_string(&map).map_err(|error| format!("map/MAP.md: {error}")).and_then(|text| turned(dir, &text, name, on)).and_then(|text| write_in(dir, &map, text).map_err(|error| error.to_string()));
    match done {
        Ok(()) if on => println!("{name} is on: map/MAP.md lists it, and agents here are given it at its steps. Open it with: nomiss use {name} --as <your name>"),
        Ok(()) => println!("{name} is off: agents here are not given it any more. Its files stay where they are"),
        Err(error) => { eprintln!("error: {error}"); return 1 }
    }
    0
}

/// What an agent is told about them beside the steps it works on.
pub fn brief(blueprint: &Blueprint, project: &Project, ids: &[String], agent: &str) -> String {
    let (here, missing): (Vec<Skill>, Vec<Skill>) = at(blueprint, project, ids).into_iter().partition(|skill| skill.is_here(&project.dir));
    let mut out = String::new();
    if !here.is_empty() {
        let _ = writeln!(out, "\n# Skills for this work\nOpen each at its moment with `nomiss use <name> --as {agent}` and work the way it says, without asking. One you follow already in this session: add --done, and it prints nothing.");
        here.iter().for_each(|skill| { let _ = writeln!(out, "- {}: {}", skill.name, skill.what); });
    }
    if !missing.is_empty() {
        let asked = project.head.as_ref().is_some_and(|head| head.has("skills"));
        out += if asked { "\n# Skills this project uses that are not on this computer\nAdd each with `nomiss use <name> --on`, then use it.\n" }
            else { "\n# Skills that would help here and are not on this computer\nAsk the user once, together with your other questions, which of these to add. Then run `nomiss use <name> --on` for each they take, and with `--off` for one they turn down. With nobody to ask, go on without them.\n" };
        missing.iter().for_each(|skill| { let _ = writeln!(out, "- {}: {} {}", skill.name, skill.what, skill.link); });
    }
    out
}

/// The skills an agent was given since its work began, on this computer, and that nothing shows it opened.
pub fn unused(project: &Path, agent: &str) -> Vec<String> {
    let own = activity::work(project, agent);
    let used: Vec<&str> = own.iter().filter_map(|record| record["used"].as_str()).collect();
    let mut left: Vec<String> = own.iter().flat_map(|record| record["skills"].as_array().into_iter().flatten()).filter_map(Value::as_str).filter(|name| !used.contains(name)).map(String::from).collect();
    left.sort();
    left.dedup();
    left
}

/// The skill a tool call opens: by the agent's own tool for it, or by reading its file.
pub fn opened(tool: &str, input: &Value) -> Option<String> {
    let name = if tool.eq_ignore_ascii_case("skill") { ["skill", "name"].iter().find_map(|key| input[key].as_str()).map(String::from) }
        else { ["command", "file_path", "filePath", "path"].iter().find_map(|key| re!(r"skills/([\w-]+)/SKILL\.md").captures(input[key].as_str()?).map(|found| found[1].to_string())) }?;
    // A plugin's skill carries the plugin's name in front.
    name.rsplit(':').next().filter(|name| re!(r"^[\w-]+$").is_match(name)).map(String::from)
}

/// `nomiss use <skill>`: prints it, and records that this agent opened it.
pub fn use_it(dir: &Path, name: &str, agent: &str, said: bool) -> i32 {
    let Some(folder) = find(dir, name) else {
        let known = all(&Blueprint::installed());
        if known.iter().any(|skill| skill.name == name) {
            eprintln!("error: {name} is not on this computer. Once the user agreed to it, add it with: nomiss use {name} --on");
        } else {
            eprintln!("error: {}", unknown(name, &known));
        }
        return 2;
    };
    if let Err(error) = activity::report(dir, agent, State::Used(name, said)) {
        eprintln!("could not record it: {error}");
    }
    if said {
        println!("{agent} follows {name}; the map shows it");
        return 0;
    }
    println!("{agent} opened {name}; the map shows it. Follow it now. Files it names are in {}\n", folder.display());
    crate::cli::say(body(&read(&folder.join("SKILL.md")).replace("\r\n", "\n")).trim_start())
}
