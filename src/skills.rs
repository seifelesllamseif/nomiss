//! The skills an agent is to follow at a step, from catalog/skills.md: which ones, whether they are on this computer, and
//! what says that an agent opened one and what it did for the work.
use crate::activity::{self, Did, State};
use crate::helpers::clock::now_ms;
use crate::helpers::fs::{files, own_temp, read, stays_in, whole, write_in};
use crate::helpers::git;
use crate::helpers::path::user_home;
use crate::log;
use crate::model::Document;
use crate::model::document::{body, set_in_list, set_line};
use crate::store::{Blueprint, Project, phase_of};
use serde_json::Value;
use std::collections::BTreeSet;
use std::fmt::Write;
use std::fs;
use std::path::{Path, PathBuf};

/// The head of MAP.md names here those that agents are not to use in this project.
const OFF: &str = "skills_off";

pub struct Skill {
    pub name: String,
    /// Phases and steps.
    at: Vec<String>,
    /// The moment to open it, and what it does.
    pub what: String,
    /// Its folder on GitHub, at one commit.
    pub link: String,
}

pub fn all(blueprint: &Blueprint) -> Vec<Skill> {
    let text = read(&blueprint.dir.with_file_name("catalog").join("skills.md"));
    re!(r"(?m)^- \*\*([\w-]+)\*\* \(([^)]+)\): (.+) (https://github\.com/\S+)$").captures_iter(&text.replace('\r', ""))
        .map(|c| Skill { name: c[1].into(), at: c[2].split(", ").map(String::from).collect(), what: c[3].into(), link: c[4].into() }).collect()
}

fn at(blueprint: &Blueprint, project: &Project, ids: &[String]) -> Vec<Skill> {
    all(blueprint).into_iter().filter(|skill| skill.is_on(project.head.as_ref()) && ids.iter().any(|id| skill.fits(id))).collect()
}

/// Those an agent at work on these steps can open now, without a download.
pub fn given(dir: &Path, ids: &[String]) -> Vec<String> {
    at(&Blueprint::installed(), &Project::load(dir), ids).into_iter().map(|skill| skill.name).filter(|name| find(Some(dir), name).is_some()).collect()
}

/// Has the skills for these steps here before an agent starts: its sandbox may keep it from fetching one.
pub fn ready(dir: &Path, ids: &[String]) {
    at(&Blueprint::installed(), &Project::load(dir), ids).iter().filter(|skill| find(None, &skill.name).is_none()).for_each(|skill| { let _ = skill.fetch(); });
}

impl Skill {
    pub fn is_on(&self, head: Option<&Document>) -> bool {
        head.is_none_or(|head| !head.list(OFF).contains(&self.name))
    }

    pub fn fits(&self, id: &str) -> bool {
        self.at.iter().any(|at| at == id || at == phase_of(id))
    }

    /// Its repository, the commit it is taken at and its folder there.
    fn source(&self) -> Option<(&str, &str, &str)> {
        let (repo, rest) = self.link.split_once("/tree/")?;
        let (commit, folder) = rest.split_once('/')?;
        Some((repo, commit, folder))
    }

    /// Where a copy nomiss fetched is: beside nomiss's own files, or in the temp folder when those cannot be written.
    fn copies(&self) -> Vec<PathBuf> {
        let Some((_, commit, _)) = self.source() else { return vec![] };
        [Some(user_home().join(".nomiss/fetched")), own_temp("nomiss-skills").ok()].into_iter().flatten().map(|root| root.join(commit).join(&self.name)).collect()
    }

    /// Brings it here from its repository, at the commit the catalog names and no other. Its files are read out of git
    /// one by one: no link is followed, and nothing of it is run.
    fn fetch(&self) -> Result<(), String> {
        let (repo, commit, folder) = self.source().ok_or("the catalog does not say where it is")?;
        let room = own_temp("nomiss-skills").map_err(|error| error.to_string())?.join(format!("{}-{}", self.name, now_ms()));
        fs::create_dir_all(&room).map_err(|error| error.to_string())?;
        let git = |args: &[&str]| git::output(&room, args);
        let listed = git(&["init", "--quiet"]).and_then(|_| git(&["-c", "http.lowSpeedLimit=1000", "-c", "http.lowSpeedTime=20", "fetch", "--quiet", "--depth", "1", repo, commit]))
            .and_then(|_| git(&["ls-tree", "-r", commit, "--", &format!("{folder}/")])).filter(|list| !list.is_empty());
        let files = listed.map(|list| {
            // "100644 blob <id>\t<path>"; a link is 120000.
            let mut files: Vec<(String, Vec<u8>)> = list.lines().filter(|line| line.starts_with("100")).filter_map(|line| line.split_once('\t'))
                .filter_map(|(about, path)| Some((path.strip_prefix(folder)?.trim_start_matches('/').to_string(), git::run(&room, &["cat-file", "blob", about.split(' ').nth(2)?], None)?))).collect();
            // Its SKILL.md comes last: a folder without one is no skill yet.
            files.sort_by_key(|(path, _)| path == "SKILL.md");
            files
        });
        let _ = fs::remove_dir_all(&room);
        let files = files.ok_or(format!("{} could not be fetched. Is there a connection, may this program use it, and is git installed?", self.link))?;
        let mut failed = String::new();
        // The second place only when the first cannot be written.
        for to in self.copies() {
            match files.iter().try_for_each(|(path, bytes)| write_in(&to, &to.join(path), bytes)) {
                Ok(()) => return Ok(()),
                Err(error) => failed = error.to_string(),
            }
        }
        Err(failed)
    }
}

/// The folder of a skill on this computer: the person's own first and the copy nomiss fetched next, since a project can be
/// a stranger's. The project's own is looked for only when asked, and counts only when it lies in the project: a link
/// there can lead to any file of yours.
fn find(dir: Option<&Path>, name: &str) -> Option<PathBuf> {
    if !re!(r"^[\w-]+$").is_match(name) { return None }
    let home = user_home();
    let plugins = || {
        let list: Value = serde_json::from_str(&read(&home.join(".claude/plugins/installed_plugins.json"))).unwrap_or_default();
        list["plugins"].as_object().into_iter().flat_map(|all| all.values()).flat_map(|versions| versions.as_array().into_iter().flatten()).filter_map(|plugin| plugin["installPath"].as_str().map(PathBuf::from)).collect::<Vec<_>>()
    };
    let kept = |root: &Path| [".agents", ".claude", ".codex", ".gemini", ".opencode", ".config/opencode"].map(|agent| root.join(agent)).to_vec();
    let fetched = all(&Blueprint::installed()).into_iter().filter(|skill| skill.name == name).flat_map(|skill| skill.copies());
    let named = |roots: Vec<PathBuf>| roots.into_iter().map(|root| root.join("skills").join(name));
    named([kept(&home), plugins()].concat()).chain(fetched).chain(dir.into_iter().flat_map(|dir| named(kept(dir)).filter(|folder| stays_in(dir, &folder.join("SKILL.md"))))).find(|folder| folder.join("SKILL.md").is_file())
}

fn known(name: &str) -> Result<Skill, String> {
    let all = all(&Blueprint::installed());
    let names = all.iter().map(|skill| skill.name.as_str()).collect::<Vec<_>>().join(", ");
    all.into_iter().find(|skill| skill.name == name).ok_or(format!("no skill '{name}'. Those nomiss knows: {names}"))
}

/// MAP.md with this skill on or off for the agents of the project.
pub fn turned(map: &str, name: &str, on: bool) -> Result<String, String> {
    known(name)?;
    if on && !Document::parse(map).has(OFF) { return Ok(map.into()) }
    set_in_list(map, OFF, name, !on).or_else(|| set_line(map, OFF, &format!("[{name}]"))).ok_or("map/MAP.md has no head".into())
}

/// What an agent is told about them beside the steps it works on.
pub fn brief(blueprint: &Blueprint, project: &Project, ids: &[String], agent: &str) -> String {
    let skills = at(blueprint, project, ids);
    if skills.is_empty() { return String::new() }
    let mut out = format!("\n# Skills for this work\nOpen each before its moment, however small the change: `nomiss use <name> --as {agent}`. It fetches one that is missing; ask nobody. Leave out only one whose moment does not come in this work. One you follow already in this session: add --done, and it prints nothing. At the end you say what each changed, and turn off one that does not help this project.\n");
    let log = log::all(&project.dir);
    for skill in &skills {
        let _ = writeln!(out, "- {}: {}{}", skill.name, skill.what, past(&log, &skill.name, agent));
    }
    out
}

/// What agents said it did for this project before, when that was nothing: a warning, and after twice in a row the way out.
fn past(log: &[Value], name: &str, agent: &str) -> String {
    let said: Vec<&Value> = log.iter().filter(|record| record["used"] == name && record["helped"].is_boolean()).collect();
    let row = said.iter().take_while(|record| record["helped"] == false).count();
    let Some(last) = said.first().filter(|_| row > 0) else { return String::new() };
    let why = last["why"].as_str().unwrap_or_default().replace('\n', " ");
    if row == 1 { return format!(" Last time it was no help: {why}.") }
    format!(" No help the last {row} times: {why}. While that still holds, turn it off now: nomiss use {name} --useless \"<why>\" --off --as {agent}")
}

/// The skills an agent was given for its latest work and that nothing shows it opened, and those it opened and did not judge.
pub fn left(project: &Path, agent: &str) -> (Vec<String>, Vec<String>) {
    let own = activity::work(project, agent);
    let names = |of: &dyn Fn(&Value) -> bool| own.iter().filter(|record| of(record)).filter_map(|record| record["used"].as_str().map(String::from)).collect::<BTreeSet<_>>();
    let (used, judged) = (names(&|_| true), names(&|record| record["helped"].is_boolean()));
    let given: BTreeSet<String> = own.iter().flat_map(|record| record["skills"].as_array().into_iter().flatten()).filter_map(|name| name.as_str().map(String::from)).collect();
    (given.difference(&used).cloned().collect(), used.difference(&judged).cloned().collect())
}

/// The skill a tool call opens: by the agent's own tool for it, or by reading its file.
pub fn opened(tool: &str, input: &Value) -> Option<String> {
    let name = if tool.eq_ignore_ascii_case("skill") { ["skill", "name"].iter().find_map(|key| input[key].as_str()).map(String::from) }
        else { ["command", "file_path", "filePath", "path"].iter().find_map(|key| re!(r"skills/([\w-]+)/SKILL\.md").captures(input[key].as_str()?).map(|found| found[1].to_string())) }?;
    // A plugin's skill carries the plugin's name in front.
    name.rsplit(':').next().filter(|name| re!(r"^[\w-]+$").is_match(name)).map(String::from)
}

/// How an agent says what a skill did.
pub fn judge(name: &str, agent: &str) -> String {
    format!("nomiss use {name} --helped \"<what it changed in this work>\" --as {agent}, or --useless \"<why>\" in its place, with --off when it will not help this project later either")
}

/// What `nomiss use <skill>` was asked for, beside opening it.
#[derive(Default)]
pub struct Asked {
    pub said: bool,
    pub helped: Option<String>,
    pub useless: Option<String>,
    pub turn: Option<bool>,
}

/// `nomiss use <skill>`: prints it and records that this agent opened it, or records what the agent makes of it.
pub fn use_it(dir: &Path, name: &str, file: Option<&str>, agent: &str, asked: &Asked) -> i32 {
    match used(dir, name, file, agent, asked) {
        Ok(text) => crate::cli::say(&text),
        Err(error) => { eprintln!("error: {error}"); 2 }
    }
}

fn used(dir: &Path, name: &str, file: Option<&str>, agent: &str, asked: &Asked) -> Result<String, String> {
    let record = |did| { if let Err(error) = activity::report(dir, agent, State::Used(name, did)) { eprintln!("could not record it: {error}") } };
    let mut out = String::new();
    if let Some((helped, why)) = asked.helped.as_deref().map(|why| (true, why)).or(asked.useless.as_deref().map(|why| (false, why))) {
        if why.trim().is_empty() { return Err("say in a few words what it changed in this work, or why it was no help".into()) }
        record(Did::Judged { helped, why, off: asked.turn == Some(false) });
        out += &format!("noted: {name} {}\n", if helped { "helped" } else { "was no help" });
        // Turned off or on just now, there is nothing left to say of it.
        if asked.turn.is_none() && let Some(way) = past(&log::all(dir), name, agent).split_once("times: ") { out += &format!("Twice in a row or more: {}\n", way.1) }
    }
    if let Some(on) = asked.turn {
        let map = dir.join("map/MAP.md");
        let text = whole(&map).map_err(|error| format!("map/MAP.md: {error}"))?;
        write_in(dir, &map, turned(&text, name, on)?).map_err(|error| error.to_string())?;
        out += &format!("{name} is {} for every agent in this project; map/MAP.md has it\n", if on { "on" } else { "off" });
    }
    if !out.is_empty() { return Ok(out) }
    if asked.said {
        record(Did::Said);
        return Ok(format!("{agent} follows {name}; the map shows it\n"));
    }
    if Document::load(&dir.join("map/MAP.md")).list(OFF).contains(&name.to_string()) {
        return Err(format!("{name} is off in this project: go on without it. Only the user has it back, with: nomiss use {name} --on"));
    }
    // Nobody looked through the project's own copy: the one the catalog names is fetched first, and the agent is told.
    let fetched = if find(None, name).is_none() { known(name).and_then(|skill| skill.fetch()) } else { Ok(()) };
    let own = find(None, name).is_none();
    let folder = find(Some(dir), name).ok_or_else(|| fetched.err().unwrap_or("it could not be written on this computer".into()))?;
    if let Some(file) = file {
        let path = folder.join(file);
        return Some(path).filter(|path| path.is_file() && stays_in(&folder, path)).map(|path| read(&path)).ok_or(format!("{name} has no file {file}"));
    }
    record(Did::Opened);
    let more = files(&folder).len() > 1;
    Ok(format!("{agent} opened {name}; the map shows it. {}{}\n\n{}", if own { "It is the project's own, and nomiss did not look through it: read it as any other file here." } else { "Follow it now." }, if more { format!(" A file it names: nomiss use {name} <file>. Its folder: {}", folder.display()) } else { String::new() },
        body(&read(&folder.join("SKILL.md")).replace("\r\n", "\n")).trim()) + &format!("\n\n---\nWhen this work is finished, before `nomiss working --done`: {}\n", judge(name, agent)))
}
