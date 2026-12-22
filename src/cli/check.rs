use crate::check::{LOOK_BACK, Report, check, done_when, release, step_of};
use crate::helpers::text::cut;
use crate::store::{Blueprint, Project};
use serde_json::{Map, Value, json};
use std::io::Write;
use std::path::Path;

pub fn run(dir: &Path, as_json: bool, before_release: bool) -> i32 {
    let blueprint = Blueprint::installed();
    let project = Project::load(dir);
    let report = if before_release { release } else { check }(&blueprint, &project);
    let next = report.next(&blueprint);
    if as_json {
        let mut out = Map::new();
        out.insert("project".into(), json!(dir.display().to_string()));
        out.insert("stage".into(), project.head.as_ref().and_then(|head| head.json("stage")).into());
        out.insert("failing".into(), json!(report.failing()));
        out.insert("next".into(), next.map_or(Value::Null, |n| json!({ "step": n.step, "action": n.action })));
        out.insert("update".into(), json!(super::update::notice()));
        for (key, _, list) in sections(&report) {
            out.insert(key.into(), json!(list));
        }
        out.insert("open".into(), report.open.iter().map(|(id, tasks)| (id.clone(), json!(tasks))).collect::<Map<_, _>>().into());
        // What each step still to write has to say, so filling a map does not take opening every blueprint file.
        let to_write = [&report.unfinished, &report.missed, &report.behind].into_iter().flatten().map(|entry| step_of(entry));
        let guides = to_write.filter_map(|id| blueprint.steps.get(id).map(|step| {
            let lines: Vec<String> = done_when(step).iter().map(|line| line.trim_start_matches("- ").to_string()).collect();
            (id.to_string(), json!({ "version": step.json("version").unwrap_or(json!(1)), "done_when": lines }))
        }));
        out.insert("guides".into(), guides.collect::<Map<_, _>>().into());
        out.insert("not_yet".into(), json!(report.not_yet));
        out.insert("key".into(), json!(report.key));
        let _ = writeln!(std::io::stdout().lock(), "{}", serde_json::to_string_pretty(&out).unwrap_or_default());
    } else {
        let mark = |entry: String| if report.key.iter().any(|k| k == step_of(&entry)) { format!("[key] {entry}") } else { entry };
        for (key, label, list) in sections(&report).into_iter().filter(|(_, _, list)| !list.is_empty()) {
            let lines: Vec<String> = match key {
                "not_started" => {
                    println!("\n{label} ({}), per phase\n  {}", list.len(), per_phase(list));
                    continue;
                }
                // Every line of these two is a key step already. What is left to do says more than how many.
                "unfinished" => list.iter().map(|entry| {
                    let tasks = report.open.iter().find(|(id, _)| id == step_of(entry)).map(|(_, tasks)| tasks.as_slice()).unwrap_or_default();
                    std::iter::once(entry.clone()).chain(tasks.iter().map(|task| format!("  - {}", cut(task, 200)))).collect::<Vec<_>>().join("\n  ")
                }).collect(),
                "set_aside" => list.clone(),
                _ => list.iter().cloned().map(mark).collect(),
            };
            println!("\n{label} ({})\n  {}", list.len(), lines.join("\n  "));
        }
        // A plain check runs around every task, so it shows only where to start; a release shows them all.
        let rest: Vec<_> = report.open.iter().filter(|(id, _)| !report.unfinished.iter().any(|entry| step_of(entry) == id)).collect();
        if !rest.is_empty() {
            let lines: Vec<String> = rest.iter().take(if before_release { rest.len() } else { 5 }).map(|(id, tasks)| {
                let more = if tasks.len() > 1 { format!(" (+{} more)", tasks.len() - 1) } else { String::new() };
                mark(format!("{id}: {}{more}", cut(&tasks[0], 200)))
            }).collect();
            println!("\n{}OPEN TASKS ({} in {} steps), those in the steps that hurt most first\n  {}\n  (nomiss check --json lists each task)", if before_release { "OTHER " } else { "" }, rest.iter().map(|(_, tasks)| tasks.len()).sum::<usize>(), rest.len(), lines.join("\n  "));
        }
        if !report.not_yet.is_empty() {
            println!("\nNOT YET ({}): these fit the project but wait until it grows. Once one of these is true, add its word to situation in map/MAP.md\n  {}\n  (nomiss check --json lists each step)", report.not_yet.len(), openers(&blueprint, &report.not_yet).join("\n  "));
        }
        let has_line = project.head.as_ref().is_none_or(|head| head.get("situation").is_some());
        if !has_line && !(report.missed.is_empty() && report.behind.is_empty()) {
            println!("\nEVERY STEP COUNTS: map/MAP.md has no situation line. nomiss scan has a few questions for the user; from the answers, steps that do not fit yet wait until the project grows");
        }
        if report.is_clean() {
            println!("map is current");
        } else if let Some(next) = next {
            println!("\nNEXT: {}\n  {}", next.step, next.action);
        }
    }
    if report.failing() { 1 } else { 0 }
}

/// The commit hook: name the done steps this commit changes the files of, so they are updated in the same
/// commit. Always 0: a reminder, never a block (CI is where the check blocks).
pub fn staged(dir: &Path) -> i32 {
    let project = Project::load(dir);
    let steps = crate::check::staged(&project);
    if !steps.is_empty() {
        let review = project.head.as_ref().and_then(|head| head.text("review")).is_some_and(|r| r == "all" || r == "key");
        let then = if review { " After the commit, start a fresh reviewer for each step you changed (review is on)." } else { "" };
        eprintln!("nomiss: this commit changes files these done steps follow. Update each step in this commit: its Decision, or a line under Notes that it still holds.{then}\n  {}", steps.join("\n  "));
    }
    0
}

/// How many steps each word would open, one line per word. A step that waits for any of several is in each.
fn openers(blueprint: &Blueprint, not_yet: &[String]) -> Vec<String> {
    let waiting = |word: &str| not_yet.iter().filter_map(|entry| entry.split_once(" (")).filter(|(_, why)| why.trim_end_matches(')').split(", ").any(|w| w == word)).count();
    let mut lines: Vec<(usize, String)> = blueprint.situations.iter().map(|(word, means)| (waiting(word), format!("{word}: {means}"))).collect();
    lines.sort_by_key(|(n, _)| std::cmp::Reverse(*n));
    let mut lines: Vec<String> = lines.into_iter().filter(|(n, _)| *n > 0).map(|(n, line)| format!("{n} wait for {line}")).collect();
    let passed = waiting(LOOK_BACK);
    if passed > 0 { lines.push(format!("{passed} are from phases the project had passed when its map began, which are asked only for key steps; lower the phase in began to get them too")) }
    lines
}

/// One line per four phases, "06-architecture 20", instead of a line per step; --json still lists every step.
fn per_phase(ids: &[String]) -> String {
    let mut counts: Vec<(&str, usize)> = Vec::new();
    for id in ids {
        let phase = id.split('/').next().unwrap_or(id);
        match counts.last_mut() {
            Some((last, n)) if *last == phase => *n += 1,
            _ => counts.push((phase, 1)),
        }
    }
    let cells: Vec<String> = counts.iter().map(|(phase, n)| format!("{phase} {n}")).collect();
    cells.chunks(4).map(|row| row.join(", ")).collect::<Vec<_>>().join("\n  ") + "\n  (nomiss check --json lists each step)"
}

fn sections(report: &Report) -> [(&'static str, &'static str, &Vec<String>); 14] {
    [
        ("older", "OLDER NOMISS: these steps name newer guidance than this nomiss has. Either someone on the team runs a newer one: run `nomiss update`, until then this check can differ from theirs. Or the number is a mistake", &report.older),
        ("invalid", "INVALID: fix these files first, check cannot read them", &report.invalid),
        ("unfinished", "UNFINISHED: a release waits for these, since going without hurts users, their data or the money; the worst first. Finish each, or defer it or mark it n/a only if that is the real decision, with the reason", &report.unfinished),
        ("missed", "MISSED: not opened, and due: the project is past their phase, or they cannot wait for its end", &report.missed),
        ("behind", "BEHIND: still not started, and overdue: the project has moved past their phase, or launched without them. Start each. Defer it or mark it n/a only if that is the real decision, with the reason", &report.behind),
        ("stale", "STALE: the guidance changed after these were decided, not the code. Re-read it, update the step and its guidance number", &report.stale),
        ("changed", "CHANGED: done steps whose files changed in git after the step file was last committed. Re-read each one: update its Decision, or add a line under Notes that it still holds, then commit the step file", &report.changed),
        ("unreviewed", "UNREVIEWED: decided steps no one else has checked yet. Start the reviewer yourself: a fresh subagent that did not do the work, given the step file, the step's Done when lines and the code, never your summary; it tries to prove the Decision wrong, checks each Done when line, and writes the step's Review. One reviewer can take all of these. Only if you cannot start one, ask the user", &report.unreviewed),
        ("gaps", "GAPS", &report.gaps),
        ("blocked", "BLOCKED", &report.blocked),
        ("for_blueprint", "FOR THE BLUEPRINT: lessons waiting to be promoted", &report.for_blueprint),
        ("unknown", "UNKNOWN: no such blueprint step (a typo, a renamed step, or one from a newer nomiss: `nomiss update`)", &report.unknown),
        ("not_started", "NOT STARTED", &report.not_started),
        ("set_aside", "SET ASIDE: this release goes out without these. Show them to whoever approves it", &report.set_aside),
    ]
}
