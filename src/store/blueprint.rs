use super::{Steps, load_phases, load_steps};
use crate::assets;
use crate::helpers::fs::read;
use crate::helpers::text::first_sentence;
use crate::model::{Document, Meta, Value};
use std::collections::BTreeSet;
use std::path::{Path, PathBuf};

pub struct Blueprint {
    pub dir: PathBuf,
    pub steps: Steps,
    pub phases: Steps,
    pub planned: BTreeSet<String>,
    pub known_types: Option<Vec<String>>,
    pub known_features: Option<Vec<String>>,
    /// What can be true of a project, such as `team`, each with what it means.
    pub situations: Vec<(String, String)>,
}

impl Blueprint {
    pub fn load(dir: &Path) -> Self {
        let phases = load_phases(dir);
        let planned = phases.iter().flat_map(|(name, phase)| phase.list("nodes").into_iter().map(move |step| format!("{name}/{step}"))).collect();
        let types_file = dir.join("_types.md");
        let types_doc = types_file.exists().then(|| Document::load(&types_file));
        let known_types = types_doc.as_ref().map(|doc| doc.list("types"));
        let known_features = types_doc.as_ref().map(|doc| doc.list("features")).filter(|features| !features.is_empty());
        let situations = types_doc.map(|doc| {
            let means = |word: &str| doc.section("Situation").lines().find_map(|line| line.strip_prefix(&format!("- **{word}**: "))).unwrap_or(word).trim_end_matches('.').to_string();
            doc.list("situations").into_iter().map(|word| { let means = means(&word); (word, means) }).collect()
        }).unwrap_or_default();
        Blueprint { dir: dir.to_path_buf(), steps: load_steps(dir), phases, planned, known_types, known_features, situations }
    }

    pub fn installed() -> Self {
        Self::load(&assets::home().join("blueprint"))
    }

    pub fn has_phase(&self, name: &str) -> bool {
        self.phases.contains_key(name)
    }

    pub fn product_phases(&self) -> BTreeSet<String> {
        self.phases.iter().filter(|(_, phase)| phase.is("level", "product")).map(|(name, _)| name.clone()).collect()
    }

    pub fn numbered_phases(&self) -> Vec<&String> {
        self.phases.keys().filter(|name| re!(r"^[0-9]{2}-").is_match(name)).collect()
    }

    pub fn step_meta(&self, id: &str) -> Option<&Meta> {
        self.steps.get(id).map(|step| &step.meta)
    }

    /// Every step there is, written or only planned.
    pub fn ids(&self) -> impl Iterator<Item = &String> {
        self.steps.keys().chain(self.planned.iter().filter(|id| !self.steps.contains_key(*id)))
    }

    pub fn knows(&self, id: &str) -> bool {
        self.steps.contains_key(id) || self.planned.contains(id)
    }

    /// What a type or a feature is, in the sentence _types.md opens with, so that nobody has to go and read the file.
    pub fn means(&self, word: &str) -> String {
        let types = read(&self.dir.join("_types.md"));
        let said = types.split_once(&format!("- **{word}**: ")).map_or("", |(_, rest)| rest);
        first_sentence(said.split("\n- **").next().unwrap_or(said))
    }

    /// Where the catalog lists tools for a step; the file may not exist.
    pub fn catalog_file(&self, id: &str) -> PathBuf {
        self.dir.with_file_name("catalog").join(format!("{id}.md"))
    }

    /// The catalog's entries for a step that suit a project of these types, one markdown line each.
    pub fn catalog(&self, id: &str, types: &[String]) -> Vec<String> {
        let text = std::fs::read_to_string(self.catalog_file(id)).unwrap_or_default();
        let suits = |line: &str| re!(r"^- \*\*[^*]+\*\* \(([a-z, ]+)\):").captures(line).is_none_or(|c| c[1].split(", ").any(|t| types.iter().any(|have| have == t)));
        text.lines().filter(|line| line.starts_with("- ") && (types.is_empty() || suits(line))).map(String::from).collect()
    }
}

pub fn applies(step: Option<&Meta>, types: &[String], features: Option<&[String]>) -> bool {
    let wants = |key| step.and_then(|meta: &Meta| meta.get(key)).filter(|v| v.truthy()).map(Value::list);
    let for_type = types.is_empty() || wants("for").is_none_or(|list| list.iter().any(|name| types.contains(name)));
    let has_feature = features.is_none_or(|have| wants("needs").is_none_or(|list| list.iter().any(|name| have.contains(name))));
    for_type && has_feature
}
