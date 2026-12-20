use super::{Steps, load_phases, load_steps};
use crate::model::Document;
use std::path::{Path, PathBuf};

pub const DESCRIBE_ME: &str = "What this project is, in two or three sentences.";

pub struct Project {
    pub dir: PathBuf,
    pub head: Option<Document>,
    pub steps: Steps,
    pub phases: Steps,
}

impl Project {
    pub fn load(dir: &Path) -> Self {
        let map = dir.join("map");
        let head_file = map.join("MAP.md");
        let head = head_file.exists().then(|| Document::load(&head_file));
        Project { dir: dir.to_path_buf(), head, steps: load_steps(&map), phases: load_phases(&map) }
    }

    pub fn has_map(dir: &Path) -> bool {
        dir.join("map").join("MAP.md").exists()
    }

    pub fn map_dir(&self) -> PathBuf {
        self.dir.join("map")
    }

    pub fn types(&self) -> Vec<String> {
        self.head.as_ref().map(|head| head.list("types")).unwrap_or_default()
    }

    pub fn features(&self) -> Option<Vec<String>> {
        self.head.as_ref().filter(|head| head.has("features")).map(|head| head.list("features"))
    }

    pub fn product(&self) -> Option<String> {
        self.head.as_ref().and_then(|head| head.text("product")).filter(|p| !p.is_empty())
    }

    /// `product` and every `parts` entry: maps whose decisions show beside this one's.
    pub fn linked(&self) -> Vec<String> {
        let parts = self.head.as_ref().map(|head| head.list("parts")).unwrap_or_default();
        self.product().into_iter().chain(parts).filter(|p| !p.is_empty()).collect()
    }

    pub fn is_skipped(&self, phase: &str) -> bool {
        self.phases.get(phase).is_some_and(|p| p.is("status", "skipped"))
    }
}
