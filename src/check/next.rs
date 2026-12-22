use super::Report;
use crate::store::Blueprint;
use std::collections::BTreeSet;

pub struct Next {
    pub step: String,
    pub action: String,
}

impl Report {
    pub fn next(&self, blueprint: &Blueprint) -> Option<Next> {
        let first = |list: &[String]| list.first().cloned();
        let id_before = |entry: &str, sep: &str| entry.split_once(sep).map_or(entry, |(id, _)| id).to_string();

        if let Some(entry) = first(&self.invalid) {
            let file = id_before(&entry, ": ");
            let step = file.trim_start_matches("map/").trim_end_matches(".md").trim_end_matches("/_phase").to_string();
            return Some(Next { step, action: format!("fix {entry}") });
        }
        if let Some(entry) = self.gaps.iter().find(|gap| gap.starts_with("MAP: ")) {
            return Some(Next { step: "MAP".into(), action: format!("fix map/MAP.md: {}", &entry[5..]) });
        }
        if let Some(id) = first(&self.missed).or_else(|| first(&self.behind)) {
            return Some(self.undecided(blueprint, id));
        }
        if let Some(entry) = first(&self.stale) {
            let id = id_before(&entry, " (");
            let action = format!("re-read {}, update map/{id}.md, then set its guidance to the blueprint's version", guidance(blueprint, &id));
            return Some(Next { step: id, action });
        }
        if let Some(entry) = first(&self.changed) {
            let id = id_before(&entry, ": ");
            let what = entry.strip_prefix(&format!("{id}: ")).unwrap_or(&entry);
            let action = format!("{what}: re-read map/{id}.md against those changes, update its Decision if it no longer holds or say under Notes that it still does, then commit it");
            return Some(Next { step: id, action });
        }
        if let Some(entry) = first(&self.unreviewed) {
            let id = id_before(&entry, ": ");
            let what = entry.strip_prefix(&format!("{id}: ")).unwrap_or(&entry);
            let action = if what.starts_with("review fails") {
                format!("{what}: fix the work, then have the reviewer check map/{id}.md again")
            } else {
                format!("{what}: start the reviewer yourself now, a fresh subagent that did not do the work, and give it only map/{id}.md, the Done when lines in {} and the code, never your summary; it writes the step's ## Review. Only if you cannot start one, ask the user", if blueprint.knows(&id) { guidance(blueprint, &id) } else { format!("map/{id}.md") })
            };
            return Some(Next { step: id, action });
        }
        if let Some(entry) = first(&self.gaps) {
            let id = id_before(&entry, ": ");
            let problem = entry.strip_prefix(&format!("{id}: ")).unwrap_or(&entry);
            return Some(Next { action: format!("fix map/{id}.md: {problem}"), step: id });
        }
        if let Some(id) = first(&self.unknown) {
            let action = format!("rename map/{id}.md to a blueprint step, or give it a title to keep it as a project step");
            return Some(Next { step: id, action });
        }
        if let Some(entry) = first(&self.unfinished) {
            let id = id_before(&entry, " (");
            let done_when = if blueprint.knows(&id) { format!("every Done when line in {} holds", guidance(blueprint, &id)) } else { "its Tasks are done".into() };
            let action = format!("finish map/{id}.md before the release, until {done_when}; defer it or mark it n/a only if that is the real decision, with the reason");
            return Some(Next { step: id, action });
        }
        first(&self.not_started).map(|id| self.undecided(blueprint, id))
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
            format!("start map/{id}.md (guidance in {read}); defer it or mark it n/a only if that is the real decision")
        } else {
            format!("when the project gets there, read {read} and write map/{id}.md")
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
