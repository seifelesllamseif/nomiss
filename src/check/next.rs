use super::{Report, is_first, rank, step_of};
use crate::store::{Blueprint, phase_of};
use std::collections::BTreeSet;

#[derive(Clone)]
pub struct Next {
    pub step: String,
    pub action: String,
}

impl Report {
    pub fn next(&self, blueprint: &Blueprint) -> Option<Next> {
        // What waits in a phase someone else works on is theirs to do.
        let mine = |id: &str| !self.theirs.contains_key(phase_of(id));
        let first = |list: &[String]| list.iter().find(|entry| mine(step_of(entry))).cloned();
        let about = |entry: &str| {
            let id = step_of(entry).to_string();
            let what = entry.strip_prefix(&format!("{id}: ")).unwrap_or(entry).to_string();
            (id, what)
        };

        if let Some(entry) = self.invalid.first().cloned() {
            let file = entry.split(": ").next().unwrap_or(&entry);
            let step = file.trim_start_matches("map/").trim_end_matches(".md").trim_end_matches("/_phase").to_string();
            return Some(Next { step, action: format!("fix {entry}") });
        }
        if let Some(entry) = self.lost.first().cloned() {
            let (step, command) = about(&entry);
            return Some(Next { action: format!("bring map/{step}.md back from git: {command}"), step });
        }
        if let Some(entry) = self.gaps.iter().find(|gap| gap.starts_with("MAP: ")) {
            let what = &entry[5..];
            // The clone is what lacks something here, not the file.
            let action = if what.starts_with("this clone") { what.into() } else { format!("fix map/MAP.md: {what}") };
            return Some(Next { step: "MAP".into(), action });
        }
        if let Some(entry) = first(&self.unfinished) {
            let id = step_of(&entry).to_string();
            let verb = if entry.ends_with("(not opened)") { "write" } else { "finish" };
            let done_when = if blueprint.knows(&id) { format!("every Done when line holds (`nomiss working {id}` prints them)") } else { "its Tasks are done".into() };
            let start = self.open.iter().find(|(open, _)| *open == id).map(|(_, tasks)| format!(", starting with \"{}\"", tasks[0])).unwrap_or_default();
            let action = format!("{verb} map/{id}.md before the release{start}, until {done_when}; defer it or mark it n/a only if that is the real decision, with the reason");
            return Some(Next { step: id, action });
        }
        let due = self.missed.iter().chain(&self.behind).filter(|id| mine(id)).min_by_key(|id| rank(blueprint, &self.key, id));
        let open = self.open.iter().find(|(id, _)| mine(id) && self.key.contains(id) && !self.blocked.contains(id))
            .map(|(id, tasks)| Next { step: id.clone(), action: format!("in map/{id}.md, still to do: {}", tasks[0]) });
        // A hole already found in a step that lets someone in or loses data comes before the steps nobody opened.
        if let Some(open) = open.as_ref().filter(|open| is_first(blueprint, &open.step)) && due.is_none_or(|id| rank(blueprint, &self.key, &open.step) < rank(blueprint, &self.key, id)) {
            return Some(open.clone());
        }
        if let Some(id) = due {
            return Some(self.undecided(blueprint, id.clone()));
        }
        if let Some(entry) = first(&self.stale) {
            let id = step_of(&entry).to_string();
            let action = format!("run `nomiss working {id}`, weigh its Decision against the guidance it prints, update map/{id}.md, then set its guidance number to the one printed");
            return Some(Next { step: id, action });
        }
        if let Some(entry) = first(&self.changed) {
            let (id, what) = about(&entry);
            let action = format!("{what}: re-read map/{id}.md against those changes, update its Decision if it no longer holds or say under Notes that it still does, then commit it");
            return Some(Next { step: id, action });
        }
        if let Some(entry) = first(&self.unreviewed) {
            let (id, what) = about(&entry);
            let action = if what.starts_with("review fails") {
                format!("{what}: fix the work, then have the reviewer check map/{id}.md again")
            } else {
                format!("{what}: start one fresh subagent that did not do the work and tell it only to run `nomiss review` here and do what it prints. Only if you cannot start one, ask the user")
            };
            return Some(Next { step: id, action });
        }
        if let Some(entry) = first(&self.gaps) {
            let (id, problem) = about(&entry);
            return Some(Next { action: format!("fix map/{id}.md: {problem}"), step: id });
        }
        if let Some(id) = first(&self.unknown) {
            let action = format!("rename map/{id}.md to a blueprint step, or give it a title to keep it as a project step");
            return Some(Next { step: id, action });
        }
        open.or_else(|| first(&self.not_started).map(|id| self.undecided(blueprint, id)))
    }

    fn undecided(&self, blueprint: &Blueprint, wanted: String) -> Next {
        let open: BTreeSet<&String> = self.missed.iter().chain(&self.behind).chain(&self.not_started).collect();
        let mut id = wanted.clone();
        let mut seen = BTreeSet::from([id.clone()]);
        let depends_on = |id: &str| blueprint.step_meta(id).and_then(|meta| meta.get("depends_on")).map(|v| v.list()).unwrap_or_default();
        while let Some(dep) = depends_on(&id).into_iter().find(|dep| open.contains(dep) && !seen.contains(dep) && !self.theirs.contains_key(phase_of(dep))) {
            seen.insert(dep.clone());
            id = dep;
        }
        let mut action = if self.missed.contains(&id) {
            format!("run `nomiss working {id}` for its guidance, then write map/{id}.md with what this project decided")
        } else if self.behind.contains(&id) {
            let read = if blueprint.steps.contains_key(&id) { format!(" (`nomiss working {id}` prints its guidance)") } else { String::new() }; // none for the project's own
            format!("start map/{id}.md{read}; defer it or mark it n/a only if that is the real decision")
        } else {
            format!("nothing is overdue. Next in line, when the project gets to it: run `nomiss working {id}` for its guidance and write map/{id}.md")
        };
        if id != wanted {
            action.push_str(&format!(" ({wanted} depends on it)"));
        }
        if !self.not_started.contains(&id) && blueprint.catalog_file(&id).exists() {
            action.push_str(&format!("; before the work, offer the user the two or three tools that fit the project from `nomiss skill catalog/{id}`"));
        }
        Next { step: id, action }
    }
}
