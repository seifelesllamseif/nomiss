use super::{Blueprint, Steps, load_phases, load_steps};
use crate::helpers::fs::{read, stays_in};
use crate::helpers::git;
use crate::helpers::text::is_unseen;
use crate::model::Document;
use crate::model::value::leading_int;
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

pub const DESCRIBE_ME: &str = "What this project is, in two or three sentences.";
/// What `init` writes as the situation, for the agent to replace with the user's answers.
pub const ASK: &str = "ask";

pub struct Project {
    pub dir: PathBuf,
    pub head: Option<Document>,
    pub steps: Steps,
    pub phases: Steps,
}

impl Project {
    pub fn load(dir: &Path) -> Self {
        let map = dir.join("map");
        // A `map` that is a link to a folder elsewhere is not this project's, to read or to write in.
        if !stays_in(dir, &map) { return Project { dir: dir.into(), head: None, steps: Steps::new(), phases: Steps::new() } }
        let head_file = map.join("MAP.md");
        let head = stays_in(&map, &head_file).then(|| Document::load(&head_file));
        Project { dir: dir.to_path_buf(), head, steps: load_steps(&map), phases: load_phases(&map) }
    }

    pub fn has_map(dir: &Path) -> bool {
        let map = dir.join("map");
        stays_in(dir, &map) && stays_in(&map, &map.join("MAP.md"))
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

    /// Whether every step counts, whatever fits. A new map starts so, and only the user's yes makes it smaller.
    pub fn holds_all(&self) -> bool {
        self.head.as_ref().is_some_and(|head| head.is("steps", "all"))
    }

    /// The types and features that leave steps out, or nothing where every step counts.
    pub fn limits(&self) -> (Vec<String>, Option<Vec<String>>) {
        if self.holds_all() { (vec![], None) } else { (self.types(), self.features()) }
    }

    /// Whether agents decide what they would ask, and close steps, by themselves.
    pub fn is_auto(&self) -> bool {
        self.head.as_ref().is_some_and(|head| head.is("auto", "true"))
    }

    /// Whether an agent is told to ask nothing: not before the person said what the project is and what hangs on it.
    pub fn decides(&self) -> bool {
        self.is_auto() && !self.is_unanswered() && !read(&self.map_dir().join("MAP.md")).contains(DESCRIBE_ME)
    }

    /// Whether nobody has answered the scan's questions yet.
    pub fn is_unanswered(&self) -> bool {
        self.head.as_ref().is_some_and(|head| head.is("situation", ASK))
    }

    /// What is true of the project now, such as `users` or `money`. None until MAP.md says: then every step counts.
    pub fn situation(&self) -> Option<Vec<String>> {
        self.head.as_ref().filter(|head| head.has("situation") && !head.is("situation", ASK)).map(|head| with_users(head.list("situation")))
    }

    /// What nobody could say of it yet, of the features and the situation: it counts as if it were so, and is not said to be.
    pub fn unsure(&self) -> Vec<String> {
        with_users(self.head.as_ref().map(|head| head.list("unsure")).unwrap_or_default())
    }

    pub fn product(&self) -> Option<String> {
        self.head.as_ref().and_then(|head| head.text("product")).filter(|p| !p.is_empty())
    }

    /// `product` and every `parts` entry: maps whose decisions show beside this one's.
    pub fn linked(&self) -> Vec<String> {
        let parts = self.head.as_ref().map(|head| head.list("parts")).unwrap_or_default();
        self.product().into_iter().chain(parts).filter(|p| !p.is_empty()).collect()
    }

    /// The phase its `stage` says it is in.
    pub fn phase<'a>(&self, blueprint: &'a Blueprint) -> Option<&'a String> {
        let stage = self.head.as_ref()?.get("stage")?.number()? as i64;
        blueprint.phases.keys().find(|name| leading_int(name) == Some(stage))
    }

    /// Who works on which phase, as `who` in MAP.md has it: `[03-product-definition Sara]`.
    pub fn who(&self) -> Vec<(String, String)> {
        let list = self.head.as_ref().map(|head| head.list("who")).unwrap_or_default();
        list.iter().filter_map(|entry| entry.split_once(' ')).map(|(phase, name)| (phase.to_string(), name.trim().to_string())).filter(|(_, name)| !name.is_empty()).collect()
    }

    /// The phases someone other than the person at this clone works on, by the name git has for them.
    pub fn theirs(&self) -> BTreeMap<String, String> {
        let who = self.who();
        if who.is_empty() { return BTreeMap::new() }
        let is_me = self.is_me();
        who.into_iter().filter(|(_, name)| !is_me(name)).collect()
    }

    /// Whether a name reads as the person at this clone.
    pub fn is_me(&self) -> impl Fn(&str) -> bool {
        let me = me(&self.dir).unwrap_or_default().to_lowercase();
        move |name| { let name = name.to_lowercase(); name == me || !name.contains(' ') && me.split(' ').next() == Some(&name) || !me.contains(' ') && name.split(' ').next() == Some(&me) }
    }

    pub fn is_skipped(&self, phase: &str) -> bool {
        self.phases.get(phase).is_some_and(|p| p.is("status", "skipped"))
    }
}

/// The person at this clone, by the name git has for them.
pub fn me(dir: &Path) -> Option<String> {
    git::output(dir, &["config", "user.name"]).map(|name| name.trim().to_string()).filter(|name| !name.is_empty())
}

/// A name that reads back from a list in MAP.md as it was written, and that nothing unseen makes look like another.
pub fn is_person(name: &str) -> bool {
    !name.is_empty() && name.chars().count() <= 40 && !name.starts_with('\'') && !name.contains(|c: char| is_unseen(c) || c != ' ' && c.is_whitespace() || "[]{}\",#<>\\".contains(c))
}

/// Strangers, a client and a crowd are users too; a step names only `users`.
pub fn with_users(mut words: Vec<String>) -> Vec<String> {
    if words.iter().any(|word| ["public", "client", "scale"].contains(&word.as_str())) && !words.iter().any(|word| word == "users") {
        words.push("users".into());
    }
    words
}
