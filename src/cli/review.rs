//! The reviewer's brief. A fresh agent that did not do the work runs `nomiss review` and has all it needs: the rules as they
//! are written, not as the worker retells them, and for a step reviewed before, what changed since, so nobody proves the
//! same lines twice.
use super::args::Args;
use super::check::say;
use super::working::{resolve, sections, skill};
use crate::check::{AT_ONCE, check, done_when, normal, to_review, uncommitted, under};
use crate::helpers::fs::read;
use crate::helpers::git;
use crate::helpers::text::quoted;
use crate::store::{Blueprint, Project};
use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Write;

pub fn run(args: &Args) -> i32 {
    let (blueprint, project) = (Blueprint::installed(), Project::load(&args.dir));
    let named = match resolve(&args.steps, &blueprint, &project) {
        Ok(named) => named,
        Err(problem) => {
            eprintln!("error: {problem}");
            return 2;
        }
    };
    let asked = |id: &String| named.is_empty() || named.iter().any(|name| name == id || id.starts_with(&format!("{name}/")));
    let open = uncommitted(&project.dir);
    let touched = |files: &[String], id: &str| open.iter().any(|f| *f == format!("map/{id}.md") || files.iter().any(|p| under(f, normal(p))));
    let (early, mut waiting): (Vec<_>, Vec<_>) = to_review(&blueprint, &project, &check(&blueprint, &project)).into_iter()
        .filter(|step| asked(&step.id)).partition(|step| touched(&step.files, &step.id));
    let mut out = String::new();
    if !early.is_empty() {
        let _ = writeln!(out, "Not yet, their work is not committed, and a review counts only as a commit of its own after it: {}\n", early.iter().map(|step| step.id.as_str()).collect::<Vec<_>>().join(", "));
    }
    if waiting.is_empty() {
        out += if early.is_empty() { "No step waits for a review." } else { "No other step waits for a review." };
        return say(&out);
    }
    // A few over is one tired look at worst; a second reviewer for them costs as much as the first.
    let later = if waiting.len() > AT_ONCE + 3 { waiting.split_off(AT_ONCE) } else { vec![] };
    let head = git::output(&project.dir, &["rev-parse", "--short", "HEAD"]).unwrap_or_default().trim().to_string();
    let _ = writeln!(out, "{}", read(&skill(&blueprint, "review.md")).trim_end().replace("<commit>", if head.is_empty() { "<commit>" } else { &head }));
    // One diff for every step last reviewed on the same commit.
    let mut since: BTreeMap<&str, BTreeSet<String>> = BTreeMap::new();
    for step in &waiting {
        if let Some(commit) = &step.since {
            since.entry(commit).or_default().extend(step.files.iter().cloned());
        }
    }
    for (commit, files) in &since {
        // From git, not from the steps: their lists also name what did not change, and words that only look like a file.
        let names = git::output(&project.dir, &["diff", "--relative", "--no-renames", "--name-status", commit, "HEAD"]).unwrap_or_default();
        let (own, others): (Vec<_>, Vec<_>) = names.lines().filter_map(|line| line.split_once('\t')).filter(|(_, file)| !file.starts_with("map/")).partition(|(_, file)| files.iter().any(|f| under(file, normal(f))));
        let own: Vec<&str> = own.into_iter().map(|(_, file)| file).collect();
        if !own.is_empty() {
            let diff = git::output(&project.dir, &[&["--literal-pathspecs", "diff", "--relative", "--no-ext-diff", "--no-textconv", commit, "HEAD", "--"][..], &own].concat()).unwrap_or_default();
            let command = format!("git diff {commit} HEAD -- {}", own.iter().map(|f| quoted(f)).collect::<Vec<_>>().join(" "));
            let _ = if diff.len() > 8000 { writeln!(out, "\nWhat changed since the reviews made on {commit}: {command}") } else { writeln!(out, "\nWhat changed since the reviews made on {commit} ({command}):\n\n```diff\n{}\n```", diff.trim_end()) };
        }
        // A new file is in no step's list yet, and is where a rule about every file breaks first.
        let others: Vec<String> = others.into_iter().map(|(what, file)| format!("{file}{}", match what { "A" => " (new)", "D" => " (gone)", _ => "" })).collect();
        if !others.is_empty() {
            let more = if others.len() > 40 { format!(" and {} more", others.len() - 40) } else { String::new() };
            let _ = writeln!(out, "\nAlso changed since then, in no list of these steps: {}{more}", others[..others.len().min(40)].join(", "));
        }
    }
    for step in &waiting {
        let _ = writeln!(out, "\n# {}: map/{}.md\n", step.id, step.id);
        let said = sections(&read(&project.map_dir().join(format!("{}.md", step.id))));
        let _ = match &step.since {
            Some(commit) => writeln!(out, "Reviewed on {commit}, and what it says stood then; {}.{}", step.why, rewritten(&project, commit, &step.id, &said)),
            None => writeln!(out, "Check every line: {}.", step.why),
        };
        for (name, text) in said {
            let _ = writeln!(out, "## {name}\n{text}");
        }
        let lines = blueprint.steps.get(&step.id).map(done_when).unwrap_or_default();
        if !lines.is_empty() {
            let _ = writeln!(out, "Its Done when lines:\n{}", lines.join("\n"));
        }
    }
    if !later.is_empty() {
        let _ = writeln!(out, "\n{} more wait: once these are committed, run nomiss review again.", later.len());
    }
    say(&out)
}

/// What a step says now that it did not say when it was reviewed: its old review does not speak for that.
fn rewritten(project: &Project, commit: &str, id: &str, said: &[(String, String)]) -> String {
    let then = sections(&git::output(&project.dir, &["show", &format!("{commit}:./map/{id}.md")]).unwrap_or_default());
    let new: Vec<&str> = said.iter().filter(|part| part.0 != "Review" && !then.contains(part)).map(|(name, _)| name.as_str()).collect();
    if new.is_empty() { return String::new() }
    let before = then.iter().find(|(name, _)| name == "Decision" && new.contains(&"Decision")).map(|(_, text)| format!(" The Decision was: {text}")).unwrap_or_default();
    format!(" Rewritten since, so check it whole: {}.{before}", new.join(", "))
}
