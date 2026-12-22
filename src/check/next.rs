use super::{Report, is_first, rank, step_of};
use crate::store::Blueprint;
use std::collections::BTreeSet;

#[derive(Clone)]
pub struct Next {
    pub step: String,
    pub action: String,
}

impl Report {
    pub fn next(&self, blueprint: &Blueprint) -> Option<Next> {
        let first = |list: &[String]| list.first().cloned();
        let about = |entry: &str| {
            let id = step_of(entry).to_string();
            let what = entry.strip_prefix(&format!("{id}: ")).unwrap_or(entry).to_string();
            (id, what)
        };

        if let Some(entry) = first(&self.invalid) {
            let file = entry.split(": ").next().unwrap_or(&entry);
            let step = file.trim_start_matches("map/").trim_end_matches(".md").trim_end_matches("/_phase").to_string();
            return Some(Next { step, action: format!("fix {entry}") });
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
            let done_when = if blueprint.knows(&id) { format!("every Done when line in {} holds", guidance(blueprint, &id)) } else { "its Tasks are done".into() };
            let start = self.open.iter().find(|(open, _)| *open == id).map(|(_, tasks)| format!(", starting with \"{}\"", tasks[0])).unwrap_or_default();
            let action = format!("{verb} map/{id}.md before the release{start}, until {done_when}; defer it or mark it n/a only if that is the real decision, with the reason");
            return Some(Next { step: id, action });
        }
        let due = self.missed.iter().chain(&self.behind).min_by_key(|id| rank(blueprint, &self.key, id));
        let open = self.open.iter().find(|(id, _)| self.key.contains(id) && !self.blocked.contains(id))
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
            let action = format!("re-read {}, update map/{id}.md, then set its guidance to the blueprint's version", guidance(blueprint, &id));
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
                format!("{what}: start the reviewer yourself now, a fresh subagent that did not do the work, and give it only map/{id}.md, the Done when lines in {} and the code, never your summary; it tries to prove the Decision wrong, checks each Done when line, and writes the step's ## Review. Only if you cannot start one, ask the user", if blueprint.knows(&id) { guidance(blueprint, &id) } else { format!("map/{id}.md") })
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
        while let Some(dep) = depends_on(&id).into_iter().find(|dep| open.contains(dep) && !seen.contains(dep)) {
            seen.insert(dep.clone());
            id = dep;
        }
        let read = guidance(blueprint, &id);
        let mut action = if self.missed.contains(&id) {
            format!("read {read}, then write map/{id}.md with what this project decided")
        } else if self.behind.contains(&id) {
            let read = if blueprint.steps.contains_key(&id) { format!(" (guidance in {read})") } else { String::new() }; // none for the project's own
            format!("start map/{id}.md{read}; defer it or mark it n/a only if that is the real decision")
        } else {
            format!("nothing is overdue. Next in line: read {read} and write map/{id}.md when the project gets to it")
        };
        if id != wanted {
            action.push_str(&format!(" ({wanted} depends on it)"));
        }
        let tools = blueprint.catalog_file(&id);
        if !self.not_started.contains(&id) && tools.exists() {
            action.push_str(&format!("; before the work, offer the user the two or three tools in {} that fit the project", tools.display()));
        }
        Next { step: id, action }
    }
}

fn guidance(blueprint: &Blueprint, id: &str) -> String {
    blueprint.dir.join(format!("{id}.md")).display().to_string()
}
