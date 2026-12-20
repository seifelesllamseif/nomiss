use super::{Steps, load_phases, load_steps};
use crate::assets;
use crate::model::{Document, Meta};
use std::collections::BTreeSet;
use std::path::{Path, PathBuf};

pub struct Blueprint {
    pub dir: PathBuf,
    pub steps: Steps,
    pub phases: Steps,
    pub planned: BTreeSet<String>,
    pub known_types: Option<Vec<String>>,
}

impl Blueprint {
    pub fn load(dir: &Path) -> Self {
        let phases = load_phases(dir);
        let planned = phases.iter().flat_map(|(name, phase)| phase.list("nodes").into_iter().map(move |step| format!("{name}/{step}"))).collect();
        let types_file = dir.join("_types.md");
        let known_types = types_file.exists().then(|| Document::load(&types_file).list("types"));
        Blueprint { dir: dir.to_path_buf(), steps: load_steps(dir), phases, planned, known_types }
    }

    pub fn installed() -> Self {
        Self::load(&assets::home().join("blueprint"))
    }

    pub fn has_phase(&self, name: &str) -> bool {
        self.phases.contains_key(name)
    }

    pub fn later_phases(&self) -> BTreeSet<String> {
        self.phases.iter().filter(|(_, phase)| phase.is("scope", "later")).map(|(name, _)| name.clone()).collect()
    }

    pub fn numbered_phases(&self) -> Vec<&String> {
        self.phases.keys().filter(|name| re!(r"^[0-9]{2}-").is_match(name)).collect()
    }

    pub fn step_meta(&self, id: &str) -> Option<&Meta> {
        self.steps.get(id).map(|step| &step.meta)
    }

    pub fn knows(&self, id: &str) -> bool {
        self.steps.contains_key(id) || self.planned.contains(id)
    }
}

pub fn applies(step: Option<&Meta>, types: &[String]) -> bool {
    let target = step.and_then(|meta| meta.get("for")).filter(|v| v.truthy());
    types.is_empty() || target.is_none_or(|t| t.list().iter().any(|name| types.contains(name)))
}
