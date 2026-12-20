use super::Report;
use std::path::Path;

pub struct Next {
    pub step: String,
    pub action: String,
}

impl Report {
    pub fn next(&self, blueprint: &Path) -> Option<Next> {
        let guidance = |id: &str| blueprint.join(format!("{id}.md")).display().to_string();
        let first = |list: &[String]| list.first().cloned();
        let id_before = |entry: &str, sep: &str| entry.split(sep).next().unwrap_or(entry).to_string();

        if let Some(entry) = first(&self.invalid) {
            let file = id_before(&entry, ": ");
            let step = file.trim_start_matches("map/").trim_end_matches(".md").trim_end_matches("/_phase").to_string();
            return Some(Next { step, action: format!("fix {entry}") });
        }
        if let Some(id) = first(&self.missed) {
            let action = format!("read {}, then write map/{id}.md with what this project decided", guidance(&id));
            return Some(Next { step: id, action });
        }
        if let Some(id) = first(&self.behind) {
            let action = format!("decide map/{id}.md, defer it with a reason, or mark it n/a; guidance in {}", guidance(&id));
            return Some(Next { step: id, action });
        }
        if let Some(entry) = first(&self.stale) {
            let id = id_before(&entry, " (");
            let action = format!("re-read {}, update map/{id}.md, then set its guidance to the blueprint's version", guidance(&id));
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
        let id = first(&self.not_started)?;
        let action = format!("when the project gets there, read {} and write map/{id}.md", guidance(&id));
        Some(Next { step: id, action })
    }
}
