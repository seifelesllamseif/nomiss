//! What was in the map and is not any more: deleted, emptied or moved, by whoever. Git still has it, so nomiss names the
//! command that brings it back, and leaves running it to the person or their agent. No command here may cost anyone work:
//! it names the newest version there is, and never puts one over text that git does not have.
use super::scope::Scope;
use crate::helpers::fs::{files, read};
use crate::helpers::git;
use crate::helpers::text::quoted;
use crate::model::Document;
use crate::model::document::body;
use crate::store::{ASK, Project};
use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

const HEAD: &str = "map/MAP.md";

/// Where the map went, and what brings it back.
pub struct Lost {
    pub why: String,
    pub fix: String,
}

/// None where git knows of no map here.
pub fn map(dir: &Path) -> Option<Lost> {
    if Project::has_map(dir) {
        return None;
    }
    if skipped(dir).contains(HEAD) {
        return Some(Lost { why: "this is a sparse checkout that leaves it out".into(), fix: format!("{} sparse-checkout add {}map", git_in(dir), line(dir, &["rev-parse", "--show-prefix"]).unwrap_or_default()) });
    }
    // The index first: it holds what was staged and not committed yet.
    let (rev, why) = if git::has(dir, &format!(":./{HEAD}")) {
        (String::new(), "it was deleted here and git still has it".into())
    } else if git::has(dir, &format!("HEAD:./{HEAD}")) {
        (line(dir, &["rev-parse", "--short", "HEAD"])?, "it was deleted here and git still has it".into())
    } else {
        let Some(log) = line(dir, &["log", "-1", "-m", "--full-history", "--format=%h %p", "--diff-filter=DR", "--", HEAD]) else {
            let branch = elsewhere(dir)?;
            return Some(Lost { why: format!("the branch {} has it and this one was made before it", plain(&branch)), fix: format!("merge {} into this branch, or work on that one", plain(&branch)) });
        };
        let (by, parents) = log.lines().next()?.split_once(' ')?;
        let had = parents.split(' ').find(|parent| git::has(dir, &format!("{parent}:./{HEAD}")))?;
        (had.into(), format!("commit {by} deleted it and git still has it, so unless that was on purpose bring it back"))
    };
    let title = |text: &str| body(text).lines().find(|l| l.starts_with("# ")).map(str::to_string);
    let old = git::output(dir, &["show", &format!("{rev}:./{HEAD}")]).and_then(|text| title(&text));
    let list = git::output(dir, &["ls-files", "--cached", "--others", "--exclude-standard", "--", ":(glob)**/MAP.md"]).unwrap_or_default();
    // A folder that was there beside the map is a copy, or another project's.
    let then = if rev.is_empty() { "HEAD" } else { &rev };
    let now = list.lines().find(|file| old.is_some() && title(&read(&dir.join(file))) == old && !git::has(dir, &format!("{then}:./{file}")));
    if let Some(now) = now.and_then(|file| file.strip_suffix("/MAP.md")) {
        return Some(Lost { why: format!("it was moved to {}, and nomiss reads it only in map", plain(now)), fix: format!("move {} back to map", plain(now)) });
    }
    // Only what is gone comes back: a step file still there may hold work nobody committed.
    let here: Vec<String> = files(&dir.join("map")).into_iter().filter(|file| file.ends_with(".md")).map(|file| format!("map/{file}")).collect();
    let had = || if rev.is_empty() { git::output(dir, &["ls-files", "--", "map"]) } else { git::output(dir, &["ls-tree", "-r", "--name-only", &rev, "--", "map"]) }.unwrap_or_default();
    let paths = if here.is_empty() { "map".into() } else { had().lines().filter(|file| !here.iter().any(|h| h == file)).map(spec).collect::<Vec<_>>().join(" ") };
    let fix = checkout(dir, &rev, &paths);
    let taken = dir.join("map");
    Some(Lost { why, fix: if taken.exists() && !taken.is_dir() { format!("move the file named map away, then run {fix}") } else { fix } })
}

/// A branch that has the map, where this one never did.
fn elsewhere(dir: &Path) -> Option<String> {
    let commit = line(dir, &["log", "--branches", "--remotes", "-1", "--format=%h", "--", HEAD])?;
    let branches = git::output(dir, &["for-each-ref", "--contains", &commit, "--sort=-committerdate", "--format=%(refname:short)", "refs/heads", "refs/remotes"])?;
    branches.lines().find(|branch| git::has(dir, &format!("{branch}:./{HEAD}"))).map(String::from)
}

/// For whoever asks for a map that is not there: what happened, and what to do on its own.
pub fn no_map(dir: &Path) -> (String, String) {
    let root = line(dir, &["rev-parse", "--show-toplevel"]);
    let (why, fix) = map(dir).or_else(|| map(Path::new(&root?))).map_or((String::new(), "nomiss init".into()), |lost| (format!(": {}", lost.why), lost.fix));
    let how = if fix.starts_with("move ") || fix.starts_with("merge ") { "To fix it, " } else { "Run: " };
    (format!("No map/MAP.md in {}{why}. {how}{fix}", dir.display()), fix)
}

/// The steps, and the map's head, that git has with something written and the map no longer does: each id and its command.
/// One of the project's own is let go once a commit deleted it or gave it another name.
pub(super) fn steps(scope: &Scope) -> Vec<(String, String)> {
    let (project, dir) = (scope.project, &scope.project.dir);
    // `init --new` names the commit whose map was let go: what is older is not lost.
    let since = project.head.as_ref().and_then(|head| head.text("replaces")).filter(|rev| re!(r"^[0-9a-f]{4,40}$").is_match(rev));
    let range = since.as_ref().map_or("HEAD".into(), |rev| format!("{rev}..HEAD"));
    // Every side of a merge, and what the merge itself changed.
    let log = git::output(dir, &["log", "-m", "--full-history", "--relative", "--format=%x01%h %p", "--name-status", &range, "--", "map"]).unwrap_or_default();
    let staged = if since.is_some() { String::new() } else { git::output(dir, &["ls-files", "--", "map"]).unwrap_or_default() };
    // Newest first: where each file can be had from, and whether the last thing that happened to it was a commit deleting it.
    let mut versions: BTreeMap<&str, (Vec<&str>, bool)> = staged.lines().map(|path| (path, (vec![""], false))).collect();
    let mut renamed: BTreeSet<&str> = BTreeSet::new();
    for entry in log.split('\x01').skip(1) {
        let mut lines = entry.lines();
        let revs: Vec<&str> = lines.next().unwrap_or_default().split(' ').collect();
        for change in lines {
            let fields: Vec<&str> = change.split('\t').collect();
            let (Some(kind), Some(path)) = (fields.first(), fields.last()) else { continue };
            if let [kind, old, _] = fields[..] && kind.starts_with('R') && !versions.contains_key(old) { renamed.insert(old); }
            let from = if *kind == "D" { &revs[1..] } else { &revs[..1] };
            versions.entry(path).or_insert_with(|| (vec![], *kind == "D")).0.extend(from.iter().filter(|rev| since.as_ref().is_none_or(|old| !rev.starts_with(old.as_str()) && !old.starts_with(**rev))));
        }
    }
    let left_out = skipped(dir);
    let mut out = Vec::new();
    for (path, (revs, deleted)) in versions {
        let Some(id) = path.strip_prefix("map/").and_then(|p| p.strip_suffix(".md")).filter(|id| !id.ends_with("/_phase")) else { continue };
        let (now, known) = (project.steps.get(id), scope.blueprint.knows(id));
        let gone = match id {
            "MAP" => project.is_unanswered(),
            _ if known => !scope.is_out(id),
            _ => !deleted && !renamed.contains(path),
        };
        // Without a Decision, unless someone is at work on it. A file that does not read is for `readable`.
        let blank = id == "MAP" || now.is_none_or(|step| step.problem.is_none() && !decided(step) && !["in-progress", "blocked"].iter().any(|s| step.is("status", s)));
        if !gone || !blank || left_out.contains(path) {
            continue;
        }
        // ponytail: git is asked once for each version of what is gone; `cat-file --batch`, as in page/history.rs, if hundreds go at once often.
        let rev = revs.iter().find(|rev| git::output(dir, &["show", &format!("{rev}:./{path}")]).is_some_and(|text| {
            let old = Document::parse(&text);
            match (id, now) {
                ("MAP", _) => old.has("situation") && !old.is("situation", ASK),
                (_, Some(_)) => decided(&old),
                _ if !known => old.has("title") && !project.steps.values().any(|step| step.text("title") == old.text("title")),
                // A step that does not count while it has no file: only what was done is missed.
                _ => old.is("status", "done") || scope.counts(id) && (decided(&old) || old.get("status").is_some_and(|status| !status.is("not-started"))),
            }
        }));
        if let Some(rev) = rev {
            let safe = id != "MAP" && now.is_none_or(|step| step.sections.values().all(|text| text.is_empty())) || git::output(dir, &["diff", "--quiet", "HEAD", "--", &literal(path)]).is_some();
            out.push((id.into(), if safe { checkout(dir, rev, &spec(path)) } else { show(dir, rev, path) }));
        }
    }
    out
}

fn decided(step: &Document) -> bool {
    !step.section("Decision").is_empty()
}

/// The last version of a file in the map that reads, for one that does not.
pub fn readable(dir: &Path, path: &str) -> Option<String> {
    let revs = git::output(dir, &["log", "-10", "--format=%h", "--diff-filter=AM", "--", &literal(path)])?;
    let rev = revs.lines().find(|rev| git::output(dir, &["show", &format!("{rev}:./{path}")]).is_some_and(|text| Document::parse(&text).problem.is_none()))?;
    Some(show(dir, rev, path))
}

/// What a sparse checkout leaves out: git has it, and nobody deleted it.
fn skipped(dir: &Path) -> BTreeSet<String> {
    git::output(dir, &["ls-files", "-t", "--", "map"]).unwrap_or_default().lines().filter_map(|line| line.strip_prefix("S ")).map(str::to_string).collect()
}

fn checkout(dir: &Path, rev: &str, paths: &str) -> String {
    format!("{} checkout {rev}{}-- {paths}", git_in(dir), if rev.is_empty() { "" } else { " " })
}

fn show(dir: &Path, rev: &str, path: &str) -> String {
    format!("{} show {}", git_in(dir), plain(&format!("{rev}:./{path}")))
}

fn git_in(dir: &Path) -> String {
    let here = std::env::current_dir().and_then(|here| here.canonicalize()).ok();
    if here.is_some() && here == dir.canonicalize().ok() { "git".into() } else { format!("git -C {}", quoted(&dir.to_string_lossy())) }
}

/// A name for a command someone will run: a stranger's repository chose it, so what a shell would act on is quoted.
fn plain(path: &str) -> String {
    if re!(r"^[\w./:-]+$").is_match(path) { path.into() } else { quoted(path) }
}

/// The same for git, which reads `*` and `[` in a path as a pattern.
fn literal(path: &str) -> String {
    if path.contains(['*', '?', '[', '\\']) { format!(":(literal){path}") } else { path.into() }
}

fn spec(path: &str) -> String {
    plain(&literal(path))
}

fn line(dir: &Path, args: &[&str]) -> Option<String> {
    git::output(dir, args).map(|out| out.trim().to_string()).filter(|out| !out.is_empty())
}
