//! With `review: all` in MAP.md, a decided step counts only once someone other than its author has checked its
//! Decision and its Done when lines, and only until the step changes again.
use super::changed::{HISTORY, commits, decisions};
use super::{items, named, unquoted};
use crate::helpers::git;
use crate::model::Document;
use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

/// A patch as git itself writes it, not as a diff tool of the reader's shows it.
const PATCH: [&str; 4] = ["--unified=0", "--relative", "--no-ext-diff", "--no-textconv"];

/// Per file, the lines a change added.
type Added = BTreeMap<String, Vec<String>>;

/// `steps` pairs each decided step with its status and its Done when lines.
pub fn unreviewed(dir: &Path, steps: &[(&String, &Document, Vec<String>)]) -> Vec<String> {
    let git = |args: &[&str]| git::output(dir, &[&["--literal-pathspecs"], args].concat());
    let decided = git(&HISTORY).map(|log| decisions(&log)).unwrap_or_default();
    let dirty = git(&[&["diff"], &PATCH[..], &["HEAD", "--", "map"]].concat()).map(|d| added(&d)).unwrap_or_default();
    let mut shown: BTreeMap<String, (BTreeSet<String>, Added)> = BTreeMap::new();
    let mut out = Vec::new();
    for (id, step, done_when) in steps {
        let review = step.section("Review");
        let problem = if let Some(fault) = fault(step, done_when) {
            fault
        } else {
            // The review has to be the step file's latest change, and a change of its own: work edited in the same
            // change could slip past it. Uncommitted edits are the latest; else the last commit, unless a commit
            // the review never saw (one merged in from another branch) touched the file after it.
            let file = format!("map/{id}.md");
            let latest = dirty.get(&file).map(Some).or_else(|| {
                let (commit, then) = decided.get(&file)?;
                let (later, files) = shown.entry(commit.clone()).or_insert_with(|| {
                    let range = format!("{commit}..HEAD");
                    let later = git(&["log", "--format=%x00%H", "--name-status", "--relative", &range, "--", "map"]).map(|log| {
                        commits(&log).into_iter().flat_map(|(_, lines)| lines).filter(|l| !l.starts_with("R100")).filter_map(|l| l.rsplit('\t').next().map(str::to_string)).collect()
                    }).unwrap_or_default();
                    let files = git(&[&["show", "--format=", "--cc"], &PATCH[..], &[commit, "--", "map"]].concat()).map(|d| added(&d)).unwrap_or_default();
                    (later, files)
                });
                Some(if later.contains(&file) { None } else { files.get(then) })
            });
            let reviewed: Vec<&str> = review.lines().map(str::trim).filter(|l| !l.is_empty()).collect();
            let other = |l: &&String| { let l = l.trim(); !l.is_empty() && l != "## Review" && !reviewed.contains(&l) };
            let Some(latest) = latest else { continue }; // never committed: the review is as new as the rest
            match latest.filter(|changes| changes.iter().any(|l| reviewed.contains(&l.trim()))) {
                None => "changed after its review".to_string(),
                Some(changes) if changes.iter().any(|l| other(&l)) => "reviewed in the same change as the work; commit the work, then the review".to_string(),
                Some(_) => continue,
            }
        };
        out.push(format!("{id}: {problem}"));
    }
    out
}

/// What is wrong with a step's review as it is written, whatever happened after it.
pub fn fault(step: &Document, done_when: &[String]) -> Option<String> {
    let status = step.text("status").unwrap_or_default();
    let review = step.section("Review");
    let by = step.text("by").unwrap_or_default();
    if review.is_empty() {
        let author = if by.is_empty() { " and no by: line that says who did the work" } else { "" };
        return Some(format!("{status} with no review{author}"));
    }
    let reviewer = review.lines().find_map(|l| l.trim().strip_prefix("By "))
        .map(|rest| rest.split(',').next().unwrap_or("").trim().trim_end_matches('.').to_string()).unwrap_or_default();
    let lines: Vec<String> = items(review).into_iter().filter(|l| l.starts_with("- Holds:") || l.starts_with("- Fails:")).collect();
    // Only a done step is checked line by line; otherwise one line says whether the reason holds.
    // The Decision has a line of its own: a reviewer who reads only the Done when lines leaves a wrong one standing.
    let decision = "- the Decision".to_string();
    let mut missing = if status == "done" { unquoted(done_when, &lines) } else { vec![] };
    // A Done when line can start with the same words: "The decision and its reason are written".
    let on_decision = |l: &String| re!(r"(?i)^- (holds|fails):\W*((the|its|this|the step's) )?decision\b").is_match(l) && unquoted(done_when, std::slice::from_ref(l)).len() == done_when.len();
    if status == "done" && !lines.iter().any(on_decision) {
        missing.insert(0, &decision);
    }
    if by.is_empty() {
        Some("names no author; add by: with who did the work".to_string())
    } else if reviewer.is_empty() {
        Some("review names no reviewer; start it with By <who>".to_string())
    } else if reviewer.eq_ignore_ascii_case(&by) {
        Some(format!("reviewed by its own author, {by}"))
    } else if lines.is_empty() {
        Some("review has no Holds or Fails line".to_string())
    } else if !missing.is_empty() {
        Some(format!("review has no Holds or Fails line for {}", named(&missing)))
    } else if let Some(line) = lines.iter().find(|l| l.rsplit_once("Checked:").is_none_or(|(_, how)| how.trim().is_empty())) {
        Some(format!("review line says nothing was checked: {line}"))
    } else {
        lines.iter().find(|l| l.starts_with("- Fails:")).map(|line| format!("review fails: {}", &line[2..]))
    }
}

/// The commit a step's review was made on, as its `By <who>, on <commit>` line says, if this clone has it.
pub fn reviewed_on(dir: &Path, step: &Document) -> Option<String> {
    let line = step.section("Review").lines().find(|l| l.trim().starts_with("By "))?;
    let commit = re!(r"\bon ([0-9a-f]{7,40})\b").captures(line)?[1].to_string();
    git::has(dir, &format!("{commit}^{{commit}}")).then_some(commit)
}

/// The lines a diff adds, per file (the name after the change). A file whose diff adds nothing is still
/// listed, with no lines. A merge's combined diff (`--cc`) counts only what the merge itself added, not what
/// it took from one side.
fn added(diff: &str) -> Added {
    let mut files = Added::new();
    let mut file: Option<String> = None;
    let (mut header, mut columns) = (false, 1);
    for line in diff.lines() {
        if line.starts_with("--- ") {
            header = true;
            continue;
        }
        if header && let Some(name) = line.strip_prefix("+++ ") {
            file = name.strip_prefix("b/").map(str::to_string);
            if let Some(name) = &file {
                files.entry(name.clone()).or_default();
            }
        } else if line.starts_with("@@") {
            columns = line.chars().take_while(|c| *c == '@').count() - 1; // @@ one parent, @@@ two
        } else if let (Some(name), Some(marks), Some(text)) = (&file, line.get(..columns), line.get(columns..))
            && marks.contains('+') && !marks.contains('-')
        {
            files.entry(name.clone()).or_default().push(text.to_string());
        }
        header = false;
    }
    files
}
