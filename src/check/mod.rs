mod changed;
mod evidence;
pub mod lost;
mod next;
mod report;
mod review;
mod scope;

pub use changed::{normal, under};
pub use evidence::{has_evidence, objects};
pub use next::Next;
pub use report::Report;
pub use scope::LOOK_BACK;

use crate::helpers::fs::read;
use crate::helpers::git;
use crate::helpers::text::{cut, first_sentence};
use crate::model::document::body;
use crate::model::step_file::{for_now, tasks};
use crate::model::value::leading_int;
use crate::model::{Document, Value};
use crate::scan::scan;
use crate::store::blueprint::applies;
use crate::store::{Blueprint, DESCRIBE_ME, Project, phase_of};
use scope::Scope;
use std::cmp::Ordering;
use std::collections::BTreeSet;
use std::path::Path;

pub const STATUSES: [&str; 6] = ["not-started", "in-progress", "done", "deferred", "n/a", "blocked"];

/// The phase a release is judged at, whatever `stage` says: deploying is what a release does.
const DEPLOYMENT: i64 = 10;

/// The steps one reviewer is given. With more in one go the last ones get a tired look.
pub const AT_ONCE: usize = 8;

pub fn check(blueprint: &Blueprint, project: &Project) -> Report {
    let mut report = Report { theirs: project.theirs(), ..Report::default() };
    let scope = Scope::new(blueprint, project, &mut report);
    check_head(blueprint, project, &mut report);
    check_growth(blueprint, project, &mut report);
    check_phase_files(blueprint, project, &mut report);
    check_unopened(&scope, &mut report);
    check_step_files(&scope, &mut report);
    check_lost(&scope, &mut report);
    let done = followed(project);
    // A watch path that is not there (a typo, a glob) would follow nothing, silently.
    for (id, paths, _) in done.iter().filter(|(_, _, watched)| *watched) {
        for path in paths.iter().filter(|p| changed::leaves(p) || !crate::helpers::path::inside(&project.dir, changed::normal(p)).exists()) {
            report.gaps.push(format!("{id}: watch names {path}, which is not in the project"));
        }
    }
    if git::unreadable(&project.dir) {
        report.gaps.push("MAP: git cannot read this repository, so what changed in the code cannot be seen; git status here says why (in a container, often that the folder belongs to another user)".to_string());
    } else if !done.is_empty() && changed::shallow(&project.dir) {
        report.gaps.push("MAP: this clone has only part of the git history, so code changed since a step was decided cannot be seen; run git fetch --unshallow (in GitHub Actions, fetch-depth: 0)".to_string());
    } else {
        report.changed = changed::changed(&project.dir, &done);
    }
    let decided: Vec<_> = project.steps.iter().filter(|(id, step)| !scope.is_out(id) && under_review(blueprint, project, id, step))
        .map(|(id, step)| (id, step, done_when(blueprint.steps.get(id).unwrap_or(step)))).collect();
    if !decided.is_empty() {
        report.unreviewed = review::unreviewed(&project.dir, &decided);
        // Where a reviewer looks at every done step, a change to its files is the reviewer's to weigh, not its author's.
        for entry in std::mem::take(&mut report.changed) {
            let to = |list: &[String]| list.iter().any(|e| step_of(e) == step_of(&entry));
            match decided.iter().any(|(id, ..)| *id == step_of(&entry)) {
                false => report.changed.push(entry),
                true if !to(&report.unreviewed) => report.unreviewed.push(entry),
                true => {}
            }
        }
        // One reviewer for many steps costs a fraction of one for each, so a step that hurts nobody waits: for a key
        // step, for enough others to fill a review, or for a release.
        if report.unreviewed.len() < AT_ONCE && !report.unreviewed.iter().any(|entry| is_key(blueprint, step_of(entry), project.steps.get(step_of(entry)))) {
            // What a reviewer said fails does not wait.
            report.review_later = report.unreviewed.extract_if(.., |entry| !entry.contains(": review fails: ")).collect();
        }
    }
    let ids: BTreeSet<&String> = blueprint.ids().chain(project.steps.keys()).collect();
    report.not_yet = scope.not_yet(ids.iter().copied());
    report.key = ids.into_iter().filter(|id| scope.counts(id) && is_key(blueprint, id, project.steps.get(*id))).cloned().collect();
    report.key.sort_by_key(|id| !is_first(blueprint, id));
    report.open = project.steps.iter()
        .filter(|(id, step)| !scope.is_out(id) && step.problem.is_none() && (["in-progress", "blocked"].iter().any(|s| step.is("status", s)) || report.behind.contains(id)))
        .map(|(id, step)| (id.clone(), open_tasks(step))).filter(|(_, tasks)| !tasks.is_empty()).collect();
    report.for_now = project.steps.iter().filter(|(id, step)| !scope.is_out(id) && step.problem.is_none())
        .flat_map(|(id, step)| for_now(step.section("For now")).into_iter().map(move |(line, ..)| format!("{id}: {line}"))).collect();
    // Until MAP.md is answered nobody knows which steps count: answering is the one thing to do.
    if project.is_unanswered() {
        report.missed.clear();
        report.behind.clear();
        report.not_started.clear();
    }
    let Report { key, lost, missed, behind, stale, changed, unreviewed, review_later, gaps, for_now, not_started, open, .. } = &mut report;
    open.sort_by_key(|(id, _)| rank(blueprint, key, id));
    for list in [lost, missed, behind, stale, changed, unreviewed, review_later, gaps, for_now] {
        list.sort_by_key(|entry| rank(blueprint, key, entry));
    }
    not_started.sort_by(|a, b| (phase_of(a), rank(blueprint, key, a)).cmp(&(phase_of(b), rank(blueprint, key, b))));
    report
}

/// The blueprint's steps that count when only those that fit the project do, whatever `steps` in MAP.md says.
pub fn fitting<'a>(blueprint: &'a Blueprint, project: &Project) -> Vec<&'a String> {
    let scope = Scope::fitted(blueprint, project, &mut Report::default());
    blueprint.ids().filter(|id| scope.counts(id)).collect()
}

/// Where a report line comes in its list: the map's own head, key steps, the most damaging to skip first, what is hard to
/// change later, and the rest.
fn rank(blueprint: &Blueprint, key: &[String], entry: &str) -> usize {
    let id = step_of(entry);
    if id == "MAP" { return 0 }
    1 + key.iter().position(|k| k == id).unwrap_or(key.len() + usize::from(!says(blueprint, id, "changeability", "hard")))
}

fn says(blueprint: &Blueprint, id: &str, key: &str, value: &str) -> bool {
    blueprint.steps.get(id).is_some_and(|guide| guide.is(key, value))
}

/// A step that hurts users, their data or the money when skipped: `key: true` in the blueprint or on the project's own
/// step, or `key: first`, which lets someone in or loses data for good.
pub fn is_key(blueprint: &Blueprint, id: &str, step: Option<&Document>) -> bool {
    is_first(blueprint, id) || says(blueprint, id, "key", "true") || step.is_some_and(|step| step.is("key", "true"))
}

fn is_first(blueprint: &Blueprint, id: &str) -> bool {
    says(blueprint, id, "key", "first")
}

fn open_tasks(step: &Document) -> Vec<String> {
    tasks(step.section("Tasks")).into_iter().filter(|task| !task.done).map(|task| task.text).collect()
}

/// The step a report line is about: `id`, `id: what` or `id (what)`.
pub fn step_of(entry: &str) -> &str {
    entry.split([' ', ':']).next().unwrap_or("")
}

fn review_mode(project: &Project) -> String {
    project.head.as_ref().and_then(|head| head.text("review")).unwrap_or_default()
}

/// Whether someone other than its author has to check a step, as `review` in MAP.md says: every done step with `all`, and
/// with `all` or `key` each key step that is done, deferred or n/a.
fn under_review(blueprint: &Blueprint, project: &Project, id: &str, step: &Document) -> bool {
    let mode = review_mode(project);
    step.problem.is_none() && ["done", "n/a", "deferred"].iter().any(|s| step.is("status", s))
        // Leaving out a step nobody is hurt by takes no second opinion.
        && (mode == "all" && step.is("status", "done") || (mode == "all" || mode == "key") && is_key(blueprint, id, Some(step)))
}

/// A decided step that waits for a reviewer, for the reviewer's brief.
pub struct Waiting {
    pub id: String,
    pub why: String,
    /// The commit the last review was made on, when what it says still stands apart from what changed after it.
    pub since: Option<String>,
    /// What the step follows: only a change to these, or to the step itself, can have broken what was reviewed.
    pub files: Vec<String>,
}

/// Every step a reviewer has to look at: with no review that counts, or with code that changed since.
pub fn to_review(blueprint: &Blueprint, project: &Project, report: &Report) -> Vec<Waiting> {
    let followed = followed(project);
    let mut out: Vec<Waiting> = Vec::new();
    for entry in report.unreviewed.iter().chain(&report.review_later) {
        let id = step_of(entry);
        let Some(step) = project.steps.get(id) else { continue };
        let whole = review::fault(step, &done_when(blueprint.steps.get(id).unwrap_or(step))).is_none();
        out.push(Waiting {
            id: id.to_string(),
            why: entry[id.len()..].trim_start_matches(':').trim().to_string(),
            since: whole.then(|| review::reviewed_on(&project.dir, step)).flatten(),
            files: followed.iter().find(|(step, _, _)| step == id).map(|(_, paths, _)| paths.clone()).unwrap_or_default(),
        });
    }
    out
}

/// `check` before a release: every key step up to deployment that is not settled (done, deferred or n/a, or its phase
/// skipped) fails too, opened or not, in one list. What the release goes out without is listed for whoever approves it.
pub fn release(blueprint: &Blueprint, project: &Project) -> Report {
    let mut report = check(blueprint, project);
    report.unreviewed.append(&mut report.review_later);
    if project.is_unanswered() { return report }
    let scope = Scope::new(blueprint, project, &mut Report::default()).at_least(DEPLOYMENT);
    let why = |text: &str| Some(first_sentence(text)).filter(|s| !s.is_empty()).unwrap_or("no reason written".into());
    // A file check cannot read or place fails on its own already.
    let broken = |id: &String| report.unknown.contains(id) || report.invalid.iter().any(|entry| entry.starts_with(&format!("map/{id}.md: ")));
    for id in report.key.iter().filter(|id| scope.reached(id) && !broken(id)) {
        let step = project.steps.get(id);
        let status = step.map_or("not opened".into(), |step| step.text("status").unwrap_or("not-started".into()));
        report.set_aside.extend(report.for_now.iter().filter(|entry| step_of(entry) == id).map(|entry| entry.replacen(':', " (decided without the user):", 1)));
        if status == "done" { continue }
        if let Some(step) = step.filter(|_| ["deferred", "n/a"].contains(&status.as_str())) {
            report.set_aside.push(format!("{id} ({status}): {}", why(step.section("Decision"))));
            continue;
        }
        let tasks = step.map(open_tasks).unwrap_or_default();
        let open = match tasks.len() {
            0 => String::new(),
            1 => ", 1 open task".into(),
            n => format!(", {n} open tasks"),
        };
        report.unfinished.push(format!("{id} ({status}{open})"));
        if !tasks.is_empty() && !report.open.iter().any(|(listed, _)| listed == id) {
            report.open.push((id.clone(), tasks));
        }
    }
    let Report { key, open, .. } = &mut report;
    open.sort_by_key(|(id, _)| rank(blueprint, key, id));
    let waiting: BTreeSet<&str> = report.unfinished.iter().map(|entry| step_of(entry)).collect();
    for list in [&mut report.missed, &mut report.behind, &mut report.not_started] {
        list.retain(|id| !waiting.contains(id.as_str()));
    }
    // A key step this project does not need yet is part of what the release goes out without.
    let held = report.not_yet.iter().filter(|entry| is_key(blueprint, step_of(entry), None) && scope.reached(step_of(entry)));
    report.set_aside.extend(held.map(|entry| entry.replacen('(', "(not yet: ", 1)));
    for name in project.phases.keys().filter(|name| project.is_skipped(name)) {
        // Skipped on the page, where nobody is asked why.
        let said = first_sentence(&body(&read(&project.map_dir().join(name).join("_phase.md"))));
        report.set_aside.push(format!("{name} (phase skipped): {}", if said.is_empty() { format!("no reason written; write it in map/{name}/_phase.md from what the project is, without asking") } else { said }));
    }
    if !["all", "key"].contains(&review_mode(project).as_str()) {
        report.set_aside.push("MAP (no review): nobody but its author has checked any step".into());
    }
    report
}

/// Each done step with the paths it follows: its `watch` list (files or folders), or the files its Evidence names.
fn followed(project: &Project) -> Vec<(String, Vec<String>, bool)> {
    project.steps.iter()
        .filter(|(id, step)| !project.is_skipped(phase_of(id)) && step.problem.is_none() && step.is("status", "done"))
        .map(|(id, step)| {
            let watch = step.list("watch");
            if watch.is_empty() { (id.clone(), evidence::paths(step.section("Evidence")), false) } else { (id.clone(), watch, true) }
        })
        .filter(|(_, paths, _)| !paths.is_empty())
        .collect()
}

/// The files a commit takes in, relative to the project.
pub fn in_commit(dir: &Path) -> Vec<String> {
    git::output(dir, &["diff", "--cached", "--name-only", "--no-renames", "--relative"]).unwrap_or_default().lines().map(str::to_string).collect()
}

/// For the commit hook: what this commit deletes, empties or breaks in the map, each with the command that has the old text.
pub fn staged_lost(blueprint: &Blueprint, project: &Project, files: &[String]) -> Vec<String> {
    if !files.iter().any(|file| file.starts_with("map/")) {
        return vec![];
    }
    let gone = git::output(&project.dir, &["diff", "--cached", "--name-only", "--no-renames", "--diff-filter=D", "--relative", "--", "map"]).unwrap_or_default();
    let kept = gone.lines().filter(|file| crate::helpers::path::inside(&project.dir, file).exists()).count();
    let lost = lost::steps(&Scope::new(blueprint, project, &mut Report::default())).into_iter().filter(|(id, _)| files.contains(&format!("map/{id}.md"))).map(|(id, command)| format!("{id}: {command}"));
    let broken = broken(project).into_iter().filter(|path| files.contains(path)).filter_map(|path| Some(format!("{path} does not read any more: {}", lost::readable(&project.dir, &path)?)));
    let out = (kept > 0).then(|| format!("{kept} {} of the map stay on this computer and leave git, where everyone else has them: git reset -q -- map", if kept == 1 { "file" } else { "files" }));
    lost.chain(broken).chain(out).collect()
}

/// For the commit hook: done steps whose files this commit changes while their step file is not in it, as
/// "id: file, file".
pub fn staged(project: &Project, files: &[String]) -> Vec<String> {
    followed(project).into_iter().filter(|(id, _, _)| !files.contains(&format!("map/{id}.md"))).filter_map(|(id, paths, _)| {
        let hit: Vec<&str> = files.iter().filter(|f| !f.starts_with("map/") && paths.iter().any(|p| changed::under(f, changed::normal(p)))).map(String::as_str).collect();
        (!hit.is_empty()).then(|| format!("{id}: {}", hit.join(", ")))
    }).collect()
}

/// What is not committed yet, relative to the project.
pub fn uncommitted(dir: &Path) -> BTreeSet<String> {
    let git = |args: &[&str]| git::output(dir, args).unwrap_or_default();
    git(&["diff", "--name-only", "--relative", "HEAD"]).lines().chain(git(&["ls-files", "--others", "--exclude-standard"]).lines()).map(str::to_string).collect()
}

/// How many lines of one kind an agent is told in full when it finishes.
const LISTED: usize = 8;

/// How the line about decisions a change may have made wrong starts.
pub const MAY_BE_WRONG: &str = "- Done steps whose files it changed";

/// What one piece of work left the map behind on, as `- ` lines: the steps it wrote, and the done steps whose files it
/// changed. `since` is when the work began (commits after it are its own); without it only uncommitted work counts.
/// Older backlog is left to `check`, so nobody is held up by work this piece did not touch.
pub fn behind_on(project: &Project, report: &Report, since: Option<std::time::SystemTime>) -> Vec<String> {
    let open = uncommitted(&project.dir);
    let mut files = open.clone();
    if let Some(start) = since.and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok()) {
        let log = git::output(&project.dir, &["log", &format!("--since=@{}", start.as_secs()), "--format=", "--name-only", "--relative", "HEAD"]).unwrap_or_default();
        files.extend(log.lines().filter(|l| !l.is_empty()).map(str::to_string));
    }
    let followed = followed(project);
    let wrote = |id: &str| files.contains(&format!("map/{id}.md"));
    let moved = |id: &str, files: &BTreeSet<String>| followed.iter().any(|(step, paths, _)| step == id && files.iter().any(|f| !f.starts_with("map/") && paths.iter().any(|p| changed::under(f, changed::normal(p)))));
    let mut out: Vec<String> = report.invalid.iter().filter(|entry| files.iter().any(|f| entry.starts_with(&format!("{f}: "))))
        .chain(report.gaps.iter().filter(|entry| wrote(step_of(entry)) || files.contains("map/MAP.md") && step_of(entry) == "MAP")).map(|entry| format!("- {entry}")).collect();
    // A map written in one go has a line for every step; the worst come first, and the rest is `check`'s to list.
    let more = out.len().saturating_sub(LISTED);
    out.truncate(LISTED);
    if more > 0 { out.push(format!("- and {more} more like these; nomiss check lists them all")) }
    // A done step whose files changed and whose own file did not: it may now say something false.
    // More than its first sentence: what the change made wrong is often further down.
    let said = |id: &str| project.steps.get(id).map(|step| step.section("Decision").split_whitespace().collect::<Vec<_>>().join(" ")).unwrap_or_default();
    let untold: Vec<&str> = followed.iter().map(|(id, _, _)| id.as_str()).filter(|id| !wrote(id) && moved(id, &files)).collect();
    if !untold.is_empty() {
        let own = report.changed.iter().any(|entry| untold.contains(&step_of(entry)));
        out.push(format!("{MAY_BE_WRONG}, each with the start of its Decision. Read the whole of it in map/<step>.md first. Update the Decision of any it makes wrong{}\n{}", if own { ", and add a line under Notes of the others that they still hold:" } else { "; leave the others alone:" },
            untold.iter().enumerate().map(|(at, id)| if at < LISTED { format!("  - {id}: {}", cut(&said(id), 300)) } else { format!("  - {id}") }).collect::<Vec<_>>().join("\n")));
    }
    if report.unreviewed.iter().any(|entry| wrote(step_of(entry)) || moved(step_of(entry), &files)) {
        let (when, uncommitted) = if open.is_empty() { ("Before this is pushed or merged", "") } else { ("Once this is committed, and before it is pushed or merged", " Nobody asked for a commit? Say in your report that the review waits.") };
        out.push(format!("- {} for a second look. {when}, start one fresh subagent and tell it only: run `nomiss review` in {} and do what it prints.{uncommitted}", if report.unreviewed.len() == 1 { "1 step waits".into() } else { format!("{} steps wait", report.unreviewed.len()) }, project.dir.display()));
    }
    out
}

fn check_head(blueprint: &Blueprint, project: &Project, report: &mut Report) {
    if let Some(problem) = project.head.as_ref().and_then(|head| head.problem.as_ref()) {
        report.invalid.push(format!("map/MAP.md: {problem}"));
        return;
    }
    if project.is_unanswered() {
        report.gaps.push("MAP: not answered yet; run nomiss scan: it shows the types and features the code has, and has the questions for the user that set stage, steps, situation and began".into());
    }
    if read(&project.map_dir().join("MAP.md")).contains(DESCRIBE_ME) {
        report.gaps.push("MAP: still says \"What this project is\"; write what it is, who uses it, whether it is live".into());
    }
    for (phase, name) in project.who().iter().filter(|(phase, _)| !blueprint.has_phase(phase) && !project.phases.contains_key(phase)) {
        report.gaps.push(format!("MAP: who gives {name} the phase {phase}, which this map does not have"));
    }
    // With every step on the map, what it ships and does leaves none out.
    let limited = !project.is_unanswered() && !project.holds_all();
    if let Some(known) = &blueprint.known_types
        && project.head.is_some()
        && limited
        && project.types().is_empty()
        && !is_unknown(blueprint, project)
    {
        report.gaps.push(format!("MAP: types is empty; list what it ships, any of: {}; while nobody knows, list in unsure what it could be", known.join(", ")));
    }
    if let Some(known) = &blueprint.known_features
        && project.head.is_some()
        && limited
        && project.features().is_none()
    {
        report.gaps.push(format!("MAP: features is not set; list what the product does, any of: {}, or features: [] for none", known.join(", ")));
    }
    if let Some(steps) = project.head.as_ref().and_then(|head| head.text("steps"))
        && !["all", "fit"].contains(&steps.as_str())
    {
        report.gaps.push(format!("MAP: steps is \"{steps}\"; set it to all (every step counts) or fit (only those that fit the types, features and situation)"));
    }
    if let Some(review) = project.head.as_ref().and_then(|head| head.text("review"))
        && !["all", "key", "none"].contains(&review.as_str())
    {
        report.gaps.push(format!("MAP: review is \"{review}\"; set it to all (every decided step needs a review by someone else), key (only key steps) or none"));
    }
    let product = project.product();
    for linked in project.linked() {
        if !Project::has_map(&project.dir.join(&linked)) {
            let key = if product.as_ref() == Some(&linked) { "product is" } else { "parts lists" };
            report.gaps.push(format!("MAP: {key} {linked}, which has no map/MAP.md"));
        }
    }
    let Some(head) = &project.head else { return };
    for list in ["Rules", "Pitfalls"] {
        for named in re!(concat!(r"\(([0-9]{2}-[^/()", space!(), "]+/[^/()", space!(), r"]+)\)")).captures_iter(head.section(list)) {
            if !blueprint.knows(&named[1]) && !project.steps.contains_key(&named[1]) {
                report.gaps.push(format!("MAP: {list} names {}, which is not a step", &named[1]));
            }
        }
    }
}

/// Nobody could say yet what the project is: `unsure` has types, and `types` none.
fn is_unknown(blueprint: &Blueprint, project: &Project) -> bool {
    let unsure = project.unsure();
    project.types().is_empty() && blueprint.known_types.iter().flatten().any(|word| unsure.contains(word))
}

/// The project grew: the code shows something MAP.md does not list, so steps are not asked for. `without` names what
/// was looked at and is not so.
fn check_growth(blueprint: &Blueprint, project: &Project, report: &mut Report) {
    let unknown = is_unknown(blueprint, project);
    let types = Some(project.types()).filter(|types| !types.is_empty() || unknown);
    let (features, situation) = (project.features(), project.situation());
    if types.is_none() && features.is_none() && situation.is_none() || project.holds_all() { return }
    let (Some(found), Some(head)) = (scan(&project.dir), &project.head) else { return };
    let without = head.list("without");
    // Whether any step counts with the word that does not count without it.
    let opens = |word: &str| {
        let with = |list: &[String]| [list, &[word.to_string()]].concat();
        let (types, features) = (types.as_deref().unwrap_or_default(), features.as_deref());
        blueprint.steps.values().any(|step| !applies(Some(&step.meta), types, features) && applies(Some(&step.meta), &with(types), features.map(with).as_deref()))
    };
    let mut ask = |word: &str, why: String| if !without.iter().any(|w| w == word) {
        report.gaps.push(format!("MAP: {why}; add it, so its steps count, or write without: [{word}] if it is not so"));
    };
    for (key, have, found) in [("types", &types, &found.types), ("features", &features, &found.features)] {
        let Some(have) = have else { continue };
        for f in found.iter().filter(|f| !have.iter().any(|word| word == f.word) && (unknown && key == "types" || opens(f.word))) {
            ask(f.word, format!("the code shows {} ({}) and {key} does not list it", f.word, f.shown_by));
        }
    }
    // The code cannot always show where data is kept, and leaving it out leaves out the backups.
    let listed = |word: &str| features.iter().flatten().any(|f| f == word);
    if listed("backend") && !listed("database") && !found.features.iter().any(|f| f.word == "database") && opens("database") {
        ask("database", "features lists backend but not database (any place the project keeps data of its own)".into());
    }
    if found.people > 1 && situation.is_some_and(|now| !now.iter().any(|word| word == "team")) {
        ask("team", format!("the code shows team ({} people commit here) and situation does not list it", found.people));
    }
}

fn check_phase_files(blueprint: &Blueprint, project: &Project, report: &mut Report) {
    for (name, phase) in &project.phases {
        if let Some(problem) = &phase.problem {
            report.invalid.push(format!("map/{name}/_phase.md: {problem}"));
        } else if phase.has("status") && !phase.is("status", "skipped") {
            report.invalid.push(format!("map/{name}/_phase.md: status \"{}\" can only be skipped", phase.text("status").unwrap_or_default()));
        } else if blueprint.has_phase(name) {
            continue;
        } else if !phase.has("title") {
            report.invalid.push(format!("map/{name}/_phase.md: a project phase needs a title"));
        } else if !phase.text("after").and_then(|after| leading_int(&after)).is_some_and(|n| (1..=14).contains(&n)) {
            report.invalid.push(format!("map/{name}/_phase.md: a project phase needs after: and the phase it comes after, such as after: 08-implementation"));
        }
    }
}

fn check_unopened(scope: &Scope, report: &mut Report) {
    let (blueprint, project) = (scope.blueprint, scope.project);
    let ids: BTreeSet<&String> = blueprint.ids().collect();
    for id in ids.into_iter().filter(|id| scope.counts(id)) {
        match project.steps.get(id) {
            None if scope.due(id) => report.missed.push(id.clone()),
            None => report.not_started.push(id.clone()),
            Some(step) if step.get("status").is_none_or(|s| s.is("not-started")) => {
                if scope.passed(id) { report.behind.push(id.clone()) } else { report.not_started.push(id.clone()) }
            }
            Some(_) => {}
        }
    }
}

/// What was deleted or emptied is brought back from git, not decided again. A file that does not read gets its last version that did.
fn check_lost(scope: &Scope, report: &mut Report) {
    let lost = lost::steps(scope);
    report.lost = lost.iter().map(|(id, command)| format!("{id}: {command}")).collect();
    let is_lost = |id: &str| lost.iter().any(|(gone, _)| gone == id);
    for list in [&mut report.missed, &mut report.behind, &mut report.not_started] {
        list.retain(|id| !is_lost(id));
    }
    // A step with its Decision gone lacks nothing else.
    report.gaps.retain(|gap| !is_lost(step_of(gap)));
    let broken = broken(scope.project);
    for entry in &mut report.invalid {
        if let Some(show) = broken.iter().filter(|path| entry.starts_with(&format!("{path}: "))).find_map(|path| lost::readable(&scope.project.dir, path)) {
            *entry += &format!("; the last version in git that reads: {show}");
        }
    }
}

/// The files of the map that do not read.
fn broken(project: &Project) -> Vec<String> {
    let head = project.head.iter().map(|head| ("MAP", head));
    head.chain(project.steps.iter().map(|(id, step)| (id.as_str(), step))).filter(|(_, file)| file.problem.is_some()).map(|(id, _)| format!("map/{id}.md")).collect()
}

fn check_step_files(scope: &Scope, report: &mut Report) {
    let (blueprint, project) = (scope.blueprint, scope.project);
    for (id, step) in &project.steps {
        if let Some(problem) = &step.problem {
            report.invalid.push(format!("map/{id}.md: {problem}"));
            continue;
        }
        let guidance = blueprint.steps.get(id);
        let own = !blueprint.knows(id);
        if own && !step.has("title") {
            report.unknown.push(id.clone());
            continue;
        }
        if own && !blueprint.has_phase(phase_of(id)) && !project.phases.contains_key(phase_of(id)) {
            report.invalid.push(format!("map/{id}.md: not in a phase; move it into the folder of the phase it belongs to, or give its folder a _phase.md with title: and after:"));
            continue;
        }
        if scope.is_out(id) {
            continue;
        }
        let status = step.get("status").cloned().unwrap_or(Value::Text("not-started".into()));
        if !STATUSES.iter().any(|known| status.is(known)) {
            report.invalid.push(format!("map/{id}.md: status \"{}\" is not one of {}", status.text(), STATUSES.join(", ")));
            continue;
        }
        let status = status.text();
        if own && status == "not-started" && scope.passed(id) {
            report.behind.push(id.clone());
        }
        if let Some(guidance) = guidance {
            let [have, want] = [step.get("guidance"), guidance.get("version")].map(|version| version.cloned().unwrap_or(Value::Number(1)));
            match have.number().zip(want.number()).map(|(have, want)| have.cmp(&want)) {
                Some(Ordering::Less) if status != "not-started" => report.stale.push(format!("{id} (decided on v{}, blueprint is v{})", have.text(), want.text())),
                Some(Ordering::Greater) => report.older.push(format!("{id} (decided on v{}, this nomiss has v{})", have.text(), want.text())),
                _ => {}
            }
        }
        if status == "done" && let Some(guidance) = guidance {
            check_proof(id, step, done_when(guidance), report);
        }
        check_sections(id, &status, step, &scope.project.dir, report);
    }
}

/// What has to hold before a step is done, a `- ` line each.
pub fn done_when(step: &Document) -> Vec<String> {
    items(step.section("Done when"))
}

/// A section's `- ` bullets, each with its indented continuation lines joined on.
fn items(section: &str) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    let mut open = false;
    for line in section.lines() {
        let text = line.trim();
        if text.starts_with("- ") {
            out.push(text.to_string());
            open = true;
        } else if open && !text.is_empty() && line.starts_with([' ', '\t']) {
            let last = out.last_mut().expect("open");
            last.push(' ');
            last.push_str(text);
        } else {
            open = false;
        }
    }
    out
}

/// The Done when lines that no claim quotes. A claim (a Holds line up to its last `Checked:`, with something after
/// it) quotes a line when at least 80% of the line's words are in it, and every no, not or never is;
/// case, punctuation and markdown do not count. Each claim covers one line only.
fn unquoted<'a>(done_when: &'a [String], claims: &[String]) -> Vec<&'a String> {
    let words = |text: &str| text.to_lowercase().split(|c: char| !c.is_alphanumeric()).filter(|w| !w.is_empty()).map(str::to_string).collect::<Vec<_>>();
    let negations = |words: &[String]| words.iter().filter(|w| ["no", "not", "never", "nothing", "none"].contains(&w.as_str())).count();
    let mut claims: Vec<Option<Vec<String>>> = claims.iter()
        .filter_map(|c| c.rsplit_once("Checked:").filter(|(_, how)| !how.trim().is_empty()).map(|(claim, _)| Some(words(claim))))
        .collect();
    // ponytail: greedy, first fitting claim wins; a claim that fits two lines can starve one, rare in practice.
    done_when.iter().filter(|line| {
        let line = words(line.trim_start_matches("- "));
        let fit = claims.iter().position(|c| c.as_ref().is_some_and(|c| line.iter().filter(|w| c.contains(w)).count() * 5 >= line.len() * 4 && negations(c) >= negations(&line)));
        fit.map(|i| claims[i] = None).is_none()
    }).collect()
}

/// The Done when lines a step says nothing about yet, neither as proof nor as what is left.
pub fn unsaid(done_when: &[String], step: &Document) -> Vec<String> {
    let said: Vec<String> = items(step.section("Tasks")).into_iter().chain(items(step.section("Evidence"))).map(|line| format!("{line} Checked: -")).collect();
    unquoted(done_when, &said).into_iter().cloned().collect()
}

/// Done when lines named in a message: quoted, long ones cut short.
fn named(lines: &[&String]) -> String {
    lines.iter().map(|line| {
        format!("\"{}\"", cut(line.trim_start_matches("- "), 60))
    }).collect::<Vec<_>>().join(", ")
}

/// A done step shows in its Evidence that each of the blueprint's Done when lines holds, one
/// `- Holds: <the line>. Checked: <file, commit or command>` line each. A file that merely exists is not proof.
fn check_proof(id: &str, step: &Document, done_when: Vec<String>, report: &mut Report) {
    let lines = items(step.section("Evidence"));
    if let Some(line) = lines.iter().find(|l| l.starts_with("- Fails:")) {
        report.gaps.push(format!("{id}: done, but its Evidence says a Done when line fails ({}); fix it, or set it back to in-progress", &line[2..]));
        return;
    }
    let holds: Vec<String> = lines.into_iter().filter(|l| l.starts_with("- Holds:") && l.contains("Checked:")).collect();
    let missing = unquoted(&done_when, &holds);
    if !missing.is_empty() {
        let want = done_when.len();
        report.gaps.push(format!("{id}: done, but its Evidence shows {} of its {want} Done when lines holding; quote each of these in its own line, - Holds: <line>. Checked: <file or command>: {}", want - missing.len(), named(&missing)));
    }
}

fn check_sections(id: &str, status: &str, step: &Document, project_dir: &Path, report: &mut Report) {
    // An in-progress step with open Tasks and no Decision is waiting on an answer, not a gap.
    let waiting = status == "in-progress" && !step.section("Tasks").is_empty();
    if status != "not-started" && !waiting && step.section("Decision").is_empty() {
        report.gaps.push(format!("{id}: {status} with no Decision"));
    }
    let evidence = step.section("Evidence");
    if status == "done" && evidence.is_empty() {
        report.gaps.push(format!("{id}: done with no Evidence"));
    } else if status == "done" && !has_evidence(evidence, project_dir) {
        report.gaps.push(format!("{id}: Evidence names no URL, commit, PR or existing file (a folder is not enough: name the file)"));
    }
    if status == "blocked" {
        report.blocked.push(id.to_string());
    }
    if !step.section("For the blueprint").is_empty() {
        report.for_blueprint.push(id.to_string());
    }
}
