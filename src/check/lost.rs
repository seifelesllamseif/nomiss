//! What was in the map and is not any more: deleted, emptied or moved, by whoever. Git still has it, so nomiss names the
//! command that brings it back, and leaves running it to the person or their agent.
use super::scope::Scope;
use crate::helpers::fs::{files, read};
use crate::helpers::git;
use crate::helpers::text::quoted;
use crate::model::Document;
use crate::model::document::body;
use crate::store::{ASK, Project};
use std::collections::BTreeMap;
use std::path::Path;

/// Where the map went, and what brings it back.
pub struct Lost {
    pub why: String,
    pub fix: String,
}

/// None where git knows of no map here.
pub fn map(dir: &Path) -> Option<Lost> {
    const HEAD: &str = "map/MAP.md";
    if Project::has_map(dir) {
        return None;
    }
    // Only what is gone comes back: with step files still there, they may hold work nobody committed.
    let path = if files(&dir.join("map")).is_empty() { "map" } else { HEAD };
    let git_here = git_in(dir);
    let (rev, lost) = if let Some(at) = ["", "HEAD"].into_iter().find(|at| git::has(dir, &format!("{at}:./{HEAD}"))) {
        let fix = format!("{git_here} checkout {at}{}-- {path}", if at.is_empty() { "" } else { " " });
        (at.to_string(), Lost { why: "it was deleted here and git still has it".into(), fix })
    } else {
        let by = line(dir, &["log", "-1", "--format=%h", "--diff-filter=DR", "--", HEAD])?;
        let rev = line(dir, &["rev-parse", "--short", &format!("{by}~1")])?;
        let fix = format!("{git_here} checkout {rev} -- {path}");
        (rev, Lost { why: format!("commit {by} deleted it and git still has it, so unless that was on purpose bring it back"), fix })
    };
    let title = |text: &str| body(text).lines().find(|l| l.starts_with("# ")).map(str::to_string);
    let old = git::output(dir, &["show", &format!("{rev}:./{HEAD}")]).and_then(|text| title(&text));
    let list = git::output(dir, &["ls-files", "--cached", "--others", "--exclude-standard", "--", ":(glob)**/MAP.md"]).unwrap_or_default();
    let now = list.lines().find(|file| old.is_some() && title(&read(&dir.join(file))) == old).and_then(|file| file.strip_suffix("/MAP.md"));
    Some(now.map_or(lost, |now| Lost { why: format!("it was moved to {}, and nomiss reads it only in map", plain(now)), fix: format!("move {} back to map", plain(now)) }))
}

/// For whoever asks for a map that is not there: what happened, and what to do on its own.
pub fn no_map(dir: &Path) -> (String, String) {
    let root = line(dir, &["rev-parse", "--show-toplevel"]);
    let (why, fix) = map(dir).or_else(|| map(Path::new(&root?))).map_or((String::new(), "nomiss init".into()), |lost| (format!(": {}", lost.why), lost.fix));
    let how = if fix.starts_with("move ") { "To fix it, " } else { "Run: " };
    (format!("No map/MAP.md in {}{why}. {how}{fix}", dir.display()), fix)
}

/// The steps, and the map's head, that git has with something written and the map no longer does, as "id: command". A step
/// that does not count is left out, and so is one of the project's own once a commit deleted it.
pub(super) fn steps(scope: &Scope) -> Vec<String> {
    let project = scope.project;
    let blank = |step: Option<&Document>| step.is_none_or(|step| step.problem.is_none() && !written(step));
    let mut versions: BTreeMap<String, Vec<(String, bool)>> = BTreeMap::new();
    let log = git::output(&project.dir, &["log", "--relative", "--format=%x01%h", "--name-status", "--", "map"]).unwrap_or_default();
    for entry in log.split('\x01').skip(1) {
        let rev = entry.lines().next().unwrap_or_default();
        for change in entry.lines().skip(1) {
            let fields: Vec<&str> = change.split('\t').collect();
            let (Some(kind), Some(path)) = (fields.first(), fields.last()) else { continue };
            // A file that got another name is not lost under its old one.
            if let [kind, old, _] = fields[..] && kind.starts_with('R') { versions.entry(old.into()).or_default(); }
            versions.entry(path.to_string()).or_default().push((rev.into(), *kind == "D"));
        }
    }
    let mut out = Vec::new();
    for (path, versions) in versions {
        let Some(id) = path.strip_prefix("map/").and_then(|p| p.strip_suffix(".md")).filter(|id| !id.ends_with("/_phase")) else { continue };
        let gone = match id {
            "MAP" => project.is_unanswered(),
            _ if scope.blueprint.knows(id) => scope.counts(id) && blank(project.steps.get(id)),
            _ => blank(project.steps.get(id)) && versions.first().is_some_and(|(_, deleted)| !deleted),
        };
        let absent = !project.steps.contains_key(id);
        let had = |rev: &str| git::output(&project.dir, &["show", &format!("{rev}:./{path}")]).is_some_and(|text| {
            let old = Document::parse(&text);
            if id == "MAP" { old.has("situation") && !old.is("situation", ASK) } else { written(&old) && (absent || decided(&old)) }
        });
        if gone && let Some((rev, _)) = versions.iter().find(|(rev, deleted)| !deleted && had(rev)) {
            out.push(format!("{id}: {} checkout {rev} -- {}", git_in(&project.dir), plain(&path)));
        }
    }
    out
}

/// Whether a step file says anything a person or an agent would miss.
fn written(step: &Document) -> bool {
    decided(step) || step.get("status").is_some_and(|status| !status.is("not-started"))
}

fn decided(step: &Document) -> bool {
    !step.section("Decision").is_empty()
}

/// The last version of a file in the map that reads, for one that does not.
pub(super) fn readable(dir: &Path, path: &str) -> Option<String> {
    let revs = git::output(dir, &["log", "-10", "--format=%h", "--diff-filter=AM", "--", path])?;
    let rev = revs.lines().find(|rev| git::output(dir, &["show", &format!("{rev}:./{path}")]).is_some_and(|text| Document::parse(&text).problem.is_none()))?;
    Some(format!("{} show {}", git_in(dir), plain(&format!("{rev}:./{path}"))))
}

fn git_in(dir: &Path) -> String {
    let here = std::env::current_dir().and_then(|here| here.canonicalize()).ok();
    if here.is_some() && here == dir.canonicalize().ok() { "git".into() } else { format!("git -C {}", quoted(&dir.to_string_lossy())) }
}

/// A name for a command someone will run: a stranger's repository chose it, so what a shell would act on is quoted.
fn plain(path: &str) -> String {
    if re!(r"^[\w./:-]+$").is_match(path) { path.into() } else { quoted(path) }
}

fn line(dir: &Path, args: &[&str]) -> Option<String> {
    git::output(dir, args).map(|out| out.trim().to_string()).filter(|out| !out.is_empty())
}
