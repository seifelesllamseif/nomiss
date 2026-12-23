use crate::check::{LOOK_BACK, Report, check, fitting, in_commit, lost, release, staged_lost, step_of};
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
        out.insert("not_yet".into(), json!(report.not_yet));
        out.insert("key".into(), json!(report.key));
        out.insert("theirs".into(), json!(report.theirs));
        // A line per name: agents and scripts read it, and an indented list costs an agent a quarter more to read.
        say(&format!("{{\n{}\n}}", out.iter().map(|(name, value)| format!("{}: {value}", json!(name))).collect::<Vec<_>>().join(",\n")));
    } else {
        if let Some(phase) = project.phase(&blueprint) {
            println!("The project is in phase {phase}.");
        }
        let mark = |entry: String| if report.key.iter().any(|k| k == step_of(&entry)) { format!("[key] {entry}") } else { entry };
        for (key, label, list) in sections(&report).into_iter().filter(|(_, _, list)| !list.is_empty()) {
            let lines: Vec<String> = match key {
                "not_started" => {
                    println!("\n{label} ({}), per phase\n  {}", list.len(), per_phase(list));
                    continue;
                }
                // Every line of these two is a key step already. The worst that is left to do says more than how much.
                "unfinished" => list.iter().map(|entry| {
                    let worst = report.open.iter().find(|(id, _)| id == step_of(entry)).map(|(_, tasks)| format!(": {}", cut(&tasks[0], 160)));
                    format!("{entry}{}", worst.unwrap_or_default())
                }).collect(),
                "set_aside" => list.clone(),
                _ => list.iter().cloned().map(mark).collect(),
            };
            println!("\n{label} ({})\n  {}", list.len(), lines.join("\n  "));
        }
        // Only where to start: the rest is in the steps.
        let rest: Vec<_> = report.open.iter().filter(|(id, _)| !report.unfinished.iter().any(|entry| step_of(entry) == id)).collect();
        if !rest.is_empty() {
            let lines: Vec<String> = rest.iter().take(5).map(|(id, tasks)| {
                let more = if tasks.len() > 1 { format!(" (+{} more)", tasks.len() - 1) } else { String::new() };
                mark(format!("{id}: {}{more}", cut(&tasks[0], 200)))
            }).collect();
            println!("\n{}OPEN TASKS ({} in {} steps), those in the steps that hurt most first\n  {}\n  (nomiss check --json lists each task)", if before_release { "OTHER " } else { "" }, rest.iter().map(|(_, tasks)| tasks.len()).sum::<usize>(), rest.len(), lines.join("\n  "));
        }
        if !report.not_yet.is_empty() {
            println!("\nNOT YET ({}): these fit the project but wait until it grows. Once one of these is true, add its word to situation in map/MAP.md\n  {}\n  (nomiss check --json lists each step)", report.not_yet.len(), openers(&blueprint, &report.not_yet).join("\n  "));
        }
        if (project.holds_all() || project.situation().is_none()) && !(report.missed.is_empty() && report.behind.is_empty()) {
            let fit = match project.situation() {
                Some(_) => format!("{} fit what map/MAP.md says of the project. With steps: fit only those count, and the others wait until it grows; that is the user's to decide", fitting(&blueprint, &project).len()),
                None => "nomiss scan has a few questions for the user; the answers say which fit, and with steps: fit the others wait until the project grows".into(),
            };
            println!("\nEVERY STEP COUNTS ({}): {fit}", blueprint.ids().count());
        }
        if !report.theirs.is_empty() {
            println!("\nOTHERS WORK ON ({}): leave the steps of these phases to them, whatever a list above says, unless the user hands you one\n  {}", report.theirs.len(), report.theirs.iter().map(|(phase, name)| format!("{phase}: {name}")).collect::<Vec<_>>().join("\n  "));
        }
        if report.is_clean() {
            println!("map is current");
        } else if let Some(next) = next {
            println!("\nNEXT: {}\n  {}", next.step, next.action);
        }
    }
    if report.failing() { 1 } else { 0 }
}

/// Prints a command's whole answer. A reader that closed the pipe has had enough.
pub fn say(text: &str) -> i32 {
    let _ = writeln!(std::io::stdout().lock(), "{}", text.trim_end());
    0
}

/// The commit hook: name the done steps this commit changes the files of, so they are updated in the same
/// commit. Always 0: a reminder, never a block (CI is where the check blocks).
pub fn staged(dir: &Path) -> i32 {
    let files = in_commit(dir);
    if files.iter().any(|file| file == "map/MAP.md") && !crate::helpers::git::has(dir, ":./map/MAP.md") && let Some(lost) = lost::map(dir) {
        eprintln!("nomiss: this commit leaves the project without its map: {}. To put it back: {}", lost.why, lost.fix);
        return 0;
    }
    if !Project::has_map(dir) {
        return 0;
    }
    let project = Project::load(dir);
    let lost = staged_lost(&Blueprint::installed(), &project, &files);
    if !lost.is_empty() {
        eprintln!("nomiss: this commit deletes, empties or breaks what the map holds here. Each command has the old text:\n  {}", lost.join("\n  "));
    }
    let steps = crate::check::staged(&project, &files);
    if !steps.is_empty() {
        let review = project.head.as_ref().and_then(|head| head.text("review")).is_some_and(|r| r == "all" || r == "key");
        let rest = if review { "The others need no note" } else { "For the others, add a line under Notes that they still hold" };
        eprintln!("nomiss: this commit changes files these done steps follow. If it alters what one decided, update that Decision in this commit. {rest}.\n  {}", steps.join("\n  "));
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

fn sections(report: &Report) -> [(&'static str, &'static str, &Vec<String>); 17] {
    [
        ("older", "OLDER NOMISS: these steps name newer guidance than this nomiss has. Either someone on the team runs a newer one: run `nomiss update`, until then this check can differ from theirs. Or the number is a mistake", &report.older),
        ("invalid", "INVALID: fix these files first, check cannot read them", &report.invalid),
        ("unfinished", "UNFINISHED: a release waits for these, since going without hurts users, their data or the money; the worst first. Finish each, or defer it or mark it n/a only if that is the real decision, with the reason", &report.unfinished),
        ("lost", "LOST: git has these with something written, and the map no longer does: someone deleted or emptied the file. Bring each back with its command. Taken out on purpose? Set the step to n/a or deferred, with the reason", &report.lost),
        ("missed", "MISSED: not opened, and due: the project is past their phase, or they cannot wait for its end", &report.missed),
        ("behind", "BEHIND: still not started, and overdue: the project has moved past their phase, or launched without them. Start each. Defer it or mark it n/a only if that is the real decision, with the reason", &report.behind),
        ("stale", "STALE: the guidance changed after these were decided, not the code. Re-read it, update the step and its guidance number", &report.stale),
        ("changed", "CHANGED: done steps whose files changed in git after the step file was last committed. Re-read each one: update its Decision, or add a line under Notes that it still holds, then commit the step file", &report.changed),
        ("unreviewed", "UNREVIEWED: decided steps that wait for a look by someone who did not do the work. Once it is committed, and before it is pushed or merged, start one fresh subagent and tell it only: run `nomiss review` here and do what it prints. Only if you cannot start one, ask the user", &report.unreviewed),
        ("review_later", "REVIEW LATER: steps whose second look can wait for the next review. One is asked for when a key step waits, when eight steps do, or before a release", &report.review_later),
        ("gaps", "GAPS", &report.gaps),
        ("for_now", "FOR NOW: an agent decided these without the user, who can keep or change each on the live map, or tell you. Kept: take the line out of For now and say so under Notes. Changed: do it, and update the Decision", &report.for_now),
        ("blocked", "BLOCKED", &report.blocked),
        ("for_blueprint", "FOR THE BLUEPRINT: lessons waiting to be promoted", &report.for_blueprint),
        ("unknown", "UNKNOWN: no such blueprint step (a typo, a renamed step, or one from a newer nomiss: `nomiss update`)", &report.unknown),
        ("not_started", "NOT STARTED", &report.not_started),
        ("set_aside", "SET ASIDE: this release goes out without these. Show them to whoever approves it", &report.set_aside),
    ]
}
