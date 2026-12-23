//! A done step goes back to needing a look when the code it names changes after it was decided.
//! "Decided" is the last commit that touched the step's file, so the history is git's, not a date.
use crate::helpers::{git, path::inside};
use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

type Commits = Vec<(String, Vec<String>)>;

/// Every commit that touched the map, with what it did to each file: what `decisions` reads.
pub const HISTORY: [&str; 7] = ["log", "--cc", "--format=%x00%H", "--name-status", "--relative", "--", "map"];

/// `steps` pairs each done step with the paths it follows: its `watch:` list (files or folders), or else the
/// files its Evidence names (a folder there is not proof, so it is not followed either).
pub fn changed(dir: &Path, steps: &[(String, Vec<String>, bool)]) -> Vec<String> {
    if steps.is_empty() {
        return Vec::new();
    }
    let log = |args: &[&str]| git::output(dir, &[&["--literal-pathspecs"], args].concat());
    // Ask git only about the paths some step follows: on a big repo that is the difference between seconds and
    // a fraction of one. A step watching the whole project (`.`) needs everything.
    // One that leads out of the project is not asked for: git would refuse the whole question, for every step.
    let mut followed: Vec<&str> = steps.iter().flat_map(|(_, paths, _)| paths.iter().map(|p| normal(p))).filter(|p| !leaves(p)).collect();
    followed.sort_unstable();
    followed.dedup();
    let only: Vec<&str> = if followed.contains(&"") { Vec::new() } else { [&["--"][..], &followed].concat() };
    // --cc: a merge that resolved a file counts as touching it. --no-renames: a moved file is its old name gone too.
    let Some(history) = log(&HISTORY) else { return Vec::new() };
    let decided = decisions(&history);
    // Formatting commits a project already lists for `git blame` to skip are not changes to a decision either.
    let ignored: BTreeSet<String> = log(&["rev-parse", "--show-toplevel"])
        .map(|top| crate::helpers::fs::read(&Path::new(top.trim()).join(".git-blame-ignore-revs")))
        .map(|text| text.lines().map(|line| line.split('#').next().unwrap_or("").trim().to_string()).filter(|l| !l.is_empty()).collect())
        .unwrap_or_default();
    let dirty_args = [&["diff", "--no-renames", "--name-only", "--relative", "HEAD"][..], &only, if only.is_empty() { &[] } else { &["map"][..] }].concat();
    let dirty: Vec<String> = log(&dirty_args).unwrap_or_default().lines().map(str::to_string).collect();

    let mut since: BTreeMap<String, Option<(Commits, BTreeSet<String>)>> = BTreeMap::new();
    let mut out = Vec::new();
    for (id, paths, watched) in steps {
        let file = format!("map/{id}.md");
        let Some((base, _)) = decided.get(&file) else { continue }; // never committed: nothing to compare with yet
        if dirty.contains(&file) {
            continue; // being rewritten right now
        }
        // ponytail: one log and one tree per distinct decision commit; steps decided together share them.
        let Some((after, then)) = since.entry(base.clone()).or_insert_with(|| {
            let range = format!("{base}..HEAD");
            let after = commits(&log(&[&["log", "--cc", "--no-renames", "--format=%x00%H", "--name-only", "--relative", &range][..], &only].concat())?);
            let then = log(&[&["ls-tree", "-r", "--name-only", base][..], &only].concat())?.lines().map(str::to_string).collect();
            Some((after, then))
        }) else { continue };
        // A path counts if it is there now or was there when the step was decided (deleting it is a change too).
        let paths: Vec<&str> = paths.iter().map(|p| normal(p)).filter(|p| {
            let now = inside(dir, p);
            if *watched { now.exists() || then.iter().any(|f| under(f, p)) } else { now.is_file() || then.contains(*p) }
        }).collect();
        // The map is the record, not the code: editing it never counts as a change.
        let hit = |files: &[String]| -> BTreeSet<&str> { files.iter().filter(|f| !f.starts_with("map/")).flat_map(|f| paths.iter().copied().filter(|p| under(f, p))).collect() };
        let mut touched = BTreeSet::new();
        let mut count = 0;
        for (_, files) in after.iter().filter(|(commit, _)| !ignored.contains(commit)) {
            let found = hit(files);
            count += usize::from(!found.is_empty());
            touched.extend(found);
        }
        let open = hit(&dirty);
        if count == 0 && open.is_empty() {
            continue;
        }
        let names: Vec<&str> = touched.union(&open).map(|p| if p.is_empty() { "the project" } else { p }).collect();
        let mut why = Vec::new();
        if count > 0 {
            why.push(format!("changed in {count} commit{} since it was decided", if count == 1 { "" } else { "s" }));
        }
        if !open.is_empty() {
            why.push("has uncommitted changes".to_string());
        }
        out.push(format!("{id}: {} {}", names.join(", "), why.join(", and ")));
    }
    out
}

/// The commit that last decided each step file, and the file's name in that commit. Moving a step (git mv, a
/// renamed phase folder) is not a decision: its old name's history carries over to the new one.
pub fn decisions(log: &str) -> BTreeMap<String, (String, String)> {
    let mut decided = BTreeMap::new();
    let mut moved: BTreeMap<String, String> = BTreeMap::new(); // old name -> name today
    for (commit, lines) in commits(log) {
        for line in lines {
            let fields: Vec<&str> = line.split('\t').collect();
            let now = |name: &str| moved.get(name).cloned().unwrap_or_else(|| name.to_string());
            match fields.as_slice() {
                [status, old, new] if status.starts_with('R') => {
                    let target = now(new);
                    if *status != "R100" {
                        decided.entry(target.clone()).or_insert_with(|| (commit.clone(), new.to_string()));
                    }
                    moved.insert(old.to_string(), target);
                }
                [.., name] => {
                    decided.entry(now(name)).or_insert_with(|| (commit.clone(), name.to_string()));
                }
                [] => {}
            }
        }
    }
    decided
}

/// A path with `..` in it can lead out of the project.
pub fn leaves(path: &str) -> bool {
    path.split('/').any(|part| part == "..")
}

/// `./src/` and `src` are the same path; `.` is the whole project.
pub fn normal(path: &str) -> &str {
    let path = path.trim_start_matches("./").trim_matches('/');
    if path == "." { "" } else { path }
}

pub fn under(file: &str, path: &str) -> bool {
    path.is_empty() || file == path || file.strip_prefix(path).is_some_and(|rest| rest.starts_with('/'))
}

/// A shallow clone has no history to compare against, so changes cannot be seen.
pub fn shallow(dir: &Path) -> bool {
    git::output(dir, &["rev-parse", "--is-shallow-repository"]).is_some_and(|out| out.trim() == "true")
}

/// `git log --format=%x00<hash> --name-only` as (hash, files), newest first.
pub fn commits(log: &str) -> Commits {
    log.split('\0').filter_map(|record| {
        let mut lines = record.lines().filter(|l| !l.is_empty());
        Some((lines.next()?.to_string(), lines.map(str::to_string).collect()))
    }).collect()
}
