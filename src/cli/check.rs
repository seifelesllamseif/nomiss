use crate::check::{LOOK_BACK, Report, check, release, step_of};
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
        for (key, _, list) in sections(&report) {
            out.insert(key.into(), json!(list));
        }
        out.insert("not_yet".into(), json!(report.not_yet));
        out.insert("key".into(), json!(report.key));
        let _ = writeln!(std::io::stdout().lock(), "{}", serde_json::to_string_pretty(&out).unwrap_or_default());
    } else {
        for (key, label, list) in sections(&report).into_iter().filter(|(_, _, list)| !list.is_empty()) {
            if key == "not_started" {
                println!("\n{label} ({}), per phase\n  {}", list.len(), per_phase(list));
            } else {
                // Every line of these two is a key step already.
                let marked = !["unfinished", "set_aside"].contains(&key);
                let mark = |entry: &String| if marked && report.key.iter().any(|k| k == step_of(entry)) { format!("[key] {entry}") } else { entry.clone() };
                println!("\n{label} ({})\n  {}", list.len(), list.iter().map(mark).collect::<Vec<_>>().join("\n  "));
            }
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
    lines.push((waiting(LOOK_BACK), "a look back: from phases the project had passed when this map began; lower the phase in began to go through them too".into()));
    lines.into_iter().filter(|(n, _)| *n > 0).map(|(n, line)| format!("{n} wait for {line}")).collect()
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
        ("older", "OLDER NOMISS: these steps were decided on newer guidance than this nomiss has, so someone on the team runs a newer one. Run `nomiss update`: until then this check can differ from theirs", &report.older),
        ("invalid", "INVALID: fix these files first, check cannot read them", &report.invalid),
        ("unfinished", "UNFINISHED: key steps a release waits for, the most damaging to skip first. Finish each, or defer it or mark it n/a only if that is the real decision, with the reason", &report.unfinished),
        ("missed", "MISSED: not opened, in a phase this project has already reached", &report.missed),
        ("behind", "BEHIND: still not started, in a phase this project has moved past. Start it. Defer it or mark it n/a only if that is the real decision, with the reason", &report.behind),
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
