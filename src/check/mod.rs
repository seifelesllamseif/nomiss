mod changed;
mod evidence;
mod next;
mod report;
mod review;
mod scope;

pub use evidence::{has_evidence, on_branch};
pub use next::Next;
pub use report::Report;
pub use scope::LOOK_BACK;

use crate::helpers::fs::read;
use crate::helpers::git;
use crate::helpers::text::{cut, first_sentence};
use crate::model::document::body;
use crate::model::step_file::tasks;
use crate::model::value::leading_int;
use crate::model::{Document, Value};
use crate::scan::scan;
use crate::store::blueprint::applies;
use crate::store::{ASK, Blueprint, DESCRIBE_ME, Project, phase_of};
use scope::Scope;
use std::collections::BTreeSet;
use std::path::Path;

pub const STATUSES: [&str; 6] = ["not-started", "in-progress", "done", "deferred", "n/a", "blocked"];

/// The phase a release is judged at, whatever `stage` says: deploying is what a release does.
const DEPLOYMENT: i64 = 10;

pub fn check(blueprint: &Blueprint, project: &Project) -> Report {
    let mut report = Report::default();
    let scope = Scope::new(blueprint, project, &mut report);
    check_head(blueprint, project, &mut report);
    check_growth(blueprint, project, &mut report);
    check_phase_files(blueprint, project, &mut report);
    check_unopened(&scope, &mut report);
    check_step_files(&scope, &mut report);
    let done = followed(project);
    // A watch path that is not there (a typo, a glob) would follow nothing, silently.
    for (id, paths, _) in done.iter().filter(|(_, _, watched)| *watched) {
        for path in paths.iter().filter(|p| !crate::helpers::path::inside(&project.dir, changed::normal(p)).exists()) {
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
    let mode = review_mode(project);
    if mode == "all" || mode == "key" {
        let decided: Vec<_> = project.steps.iter()
            .filter(|(id, step)| !scope.is_out(id) && step.problem.is_none() && ["done", "n/a", "deferred"].iter().any(|s| step.is("status", s)))
            // Leaving out a step nobody is hurt by takes no second opinion.
            .filter(|(id, step)| mode == "all" && step.is("status", "done") || is_key(blueprint, id, Some(step)))
            .map(|(id, step)| (id, step, done_when(blueprint.steps.get(id).unwrap_or(step))))
            .collect();
        report.unreviewed = review::unreviewed(&project.dir, &decided);
    }
    let ids: BTreeSet<&String> = blueprint.planned.iter().chain(blueprint.steps.keys()).chain(project.steps.keys()).collect();
    report.not_yet = scope.not_yet(ids.iter().copied());
    report.key = ids.into_iter().filter(|id| scope.counts(id) && is_key(blueprint, id, project.steps.get(*id))).cloned().collect();
    report.key.sort_by_key(|id| !is_first(blueprint, id));
    report.open = project.steps.iter()
        .filter(|(id, step)| !scope.is_out(id) && step.problem.is_none() && (["in-progress", "blocked"].iter().any(|s| step.is("status", s)) || report.behind.contains(id)))
        .map(|(id, step)| (id.clone(), open_tasks(step))).filter(|(_, tasks)| !tasks.is_empty()).collect();
    // Until MAP.md is answered nobody knows which steps count: answering is the one thing to do.
    if unanswered(project) {
        report.missed.clear();
        report.behind.clear();
        report.not_started.clear();
    }
    let Report { key, missed, behind, stale, changed, unreviewed, gaps, not_started, open, .. } = &mut report;
    open.sort_by_key(|(id, _)| rank(blueprint, key, id));
    for list in [missed, behind, stale, changed, unreviewed, gaps] {
        list.sort_by_key(|entry| rank(blueprint, key, entry));
    }
    not_started.sort_by(|a, b| (phase_of(a), rank(blueprint, key, a)).cmp(&(phase_of(b), rank(blueprint, key, b))));
    report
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

fn unanswered(project: &Project) -> bool {
    project.head.as_ref().is_some_and(|head| head.is("situation", ASK))
}

/// The step a report line is about: `id`, `id: what` or `id (what)`.
pub fn step_of(entry: &str) -> &str {
    entry.split([' ', ':']).next().unwrap_or("")
}

fn review_mode(project: &Project) -> String {
    project.head.as_ref().and_then(|head| head.text("review")).unwrap_or_default()
}

/// `check` before a release: every key step up to deployment that is not settled (done, deferred or n/a, or its phase
/// skipped) fails too, opened or not, in one list. What the release goes out without is listed for whoever approves it.
pub fn release(blueprint: &Blueprint, project: &Project) -> Report {
    let mut report = check(blueprint, project);
    if unanswered(project) { return report }
    let scope = Scope::new(blueprint, project, &mut Report::default()).at_least(DEPLOYMENT);
    let why = |text: &str| Some(first_sentence(text)).filter(|s| !s.is_empty()).unwrap_or("no reason written".into());
    // A file check cannot read or place fails on its own already.
    let broken = |id: &String| report.unknown.contains(id) || report.invalid.iter().any(|entry| entry.starts_with(&format!("map/{id}.md: ")));
    for id in report.key.iter().filter(|id| scope.reached(id) && !broken(id)) {
        let step = project.steps.get(id);
        let status = step.map_or("not opened".into(), |step| step.text("status").unwrap_or("not-started".into()));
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
        report.set_aside.push(format!("{name} (phase skipped): {}", why(&body(&read(&project.map_dir().join(name).join("_phase.md"))))));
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

/// For the commit hook: done steps whose files this commit changes while their step file is not in it, as
/// "id: file, file".
pub fn staged(project: &Project) -> Vec<String> {
    let files: Vec<String> = git::output(&project.dir, &["diff", "--cached", "--name-only", "--relative"])
        .unwrap_or_default().lines().map(str::to_string).collect();
    followed(project).into_iter().filter(|(id, _, _)| !files.contains(&format!("map/{id}.md"))).filter_map(|(id, paths, _)| {
        let hit: Vec<&str> = files.iter().filter(|f| !f.starts_with("map/") && paths.iter().any(|p| changed::under(f, changed::normal(p)))).map(String::as_str).collect();
        (!hit.is_empty()).then(|| format!("{id}: {}", hit.join(", ")))
    }).collect()
}

/// For agent stop hooks: what this session's work left the map behind on. `since` is when the session began
/// (commits after it are this session's); without it only uncommitted work counts. Older backlog is left to
/// `check`, so a stop is never held up by work this session did not touch.
pub fn turn(blueprint: &Blueprint, project: &Project, since: Option<std::time::SystemTime>) -> Vec<String> {
    let git = |args: &[&str]| git::output(&project.dir, args).unwrap_or_default();
    let mut files: BTreeSet<String> = git(&["diff", "--name-only", "--relative", "HEAD"]).lines()
        .chain(git(&["ls-files", "--others", "--exclude-standard"]).lines()).map(str::to_string).collect();
    if let Some(start) = since.and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok()) {
        let log = git(&["log", &format!("--since=@{}", start.as_secs()), "--format=", "--name-only", "--relative", "HEAD"]);
        files.extend(log.lines().filter(|l| !l.is_empty()).map(str::to_string));
    }
    if files.is_empty() {
        return Vec::new();
    }
    let report = check(blueprint, project);
    let followed = followed(project);
    let split = |entry: &String| entry.split_once(": ").map(|(id, what)| (id.to_string(), what.to_string())).unwrap_or_default();
    let touched = |id: &str| followed.iter().any(|(step, paths, _)| step == id && files.iter().any(|f| !f.starts_with("map/") && paths.iter().any(|p| changed::under(f, changed::normal(p)))));
    let mut out = Vec::new();
    for (id, what) in report.changed.iter().map(split).filter(|(id, _)| touched(id)) {
        out.push(format!("- map/{id}.md: {what}. Update its Decision, or say under Notes that it still holds, and commit it."));
    }
    for (id, what) in report.unreviewed.iter().map(split).filter(|(id, _)| files.contains(&format!("map/{id}.md"))) {
        out.push(format!("- map/{id}.md: {what}. Start a fresh reviewer for it now, given only the step, its Done when lines and the code, to try to prove its Decision wrong and check each line."));
    }
    out
}

fn check_head(blueprint: &Blueprint, project: &Project, report: &mut Report) {
    if let Some(problem) = project.head.as_ref().and_then(|head| head.problem.as_ref()) {
        report.invalid.push(format!("map/MAP.md: {problem}"));
        return;
    }
    let unanswered = unanswered(project);
    if unanswered {
        report.gaps.push("MAP: not answered yet; run nomiss scan: it shows the types and features the code has, and has the questions for the user that set stage, situation and began".into());
    }
    if read(&project.map_dir().join("MAP.md")).contains(DESCRIBE_ME) {
        report.gaps.push("MAP: still says \"What this project is\"; write what it is, who uses it, whether it is live".into());
    }
    if let Some(known) = &blueprint.known_types
        && project.head.is_some()
        && !unanswered
        && project.types().is_empty()
    {
        report.gaps.push(format!("MAP: types is empty; list what it ships, any of: {}", known.join(", ")));
    }
    if let Some(known) = &blueprint.known_features
        && project.head.is_some()
        && !unanswered
        && project.features().is_none()
    {
        report.gaps.push(format!("MAP: features is not set; list what the product does, any of: {}, or features: [] for none", known.join(", ")));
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

/// The project grew: the code shows something MAP.md does not list, so steps are not asked for. `without` names what
/// was looked at and is not so.
fn check_growth(blueprint: &Blueprint, project: &Project, report: &mut Report) {
    let types = Some(project.types()).filter(|types| !types.is_empty());
    let (features, situation) = (project.features(), project.situation());
    if types.is_none() && features.is_none() && situation.is_none() { return }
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
        for f in found.iter().filter(|f| !have.iter().any(|word| word == f.word) && opens(f.word)) {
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
    let ids: BTreeSet<&String> = blueprint.planned.iter().chain(blueprint.steps.keys()).collect();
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
            let want = guidance.get("version").cloned().unwrap_or(Value::Number(1.0));
            let have = step.get("guidance").cloned().unwrap_or(Value::Number(1.0));
            if have.number() < want.number() && status != "not-started" {
                report.stale.push(format!("{id} (decided on v{}, blueprint is v{})", have.text(), want.text()));
            } else if have.number() > want.number() {
                report.older.push(format!("{id} (decided on v{}, this nomiss has v{})", have.text(), want.text()));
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
