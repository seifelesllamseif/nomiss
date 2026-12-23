use std::collections::BTreeMap;

#[derive(Debug, Default)]
pub struct Report {
    /// Every key step that applies to this project, whatever its state, the most damaging to skip first.
    pub key: Vec<String>,
    /// Only before a release: key steps up to deployment that are not settled. It fails.
    pub unfinished: Vec<String>,
    /// Only before a release: what it goes out without (key steps n/a, deferred or not needed yet, skipped phases, reviews
    /// off), for whoever approves it. It never fails.
    pub set_aside: Vec<String>,
    /// Steps, or MAP, that git has with something written and the map no longer does, each with the command that brings it back.
    pub lost: Vec<String>,
    pub missed: Vec<String>,
    pub behind: Vec<String>,
    pub stale: Vec<String>,
    pub changed: Vec<String>,
    pub unreviewed: Vec<String>,
    /// Steps whose second look can wait for company: none is key, and they are too few to fill a review. It never fails.
    pub review_later: Vec<String>,
    pub gaps: Vec<String>,
    pub invalid: Vec<String>,
    pub unknown: Vec<String>,
    pub blocked: Vec<String>,
    /// Steps under way, blocked or overdue that say what is left, the most damaging first, each with its open tasks. It never fails.
    pub open: Vec<(String, Vec<String>)>,
    /// What an agent decided without the person, step by step, theirs to keep or change. It never fails.
    pub for_now: Vec<String>,
    pub for_blueprint: Vec<String>,
    pub not_started: Vec<String>,
    /// Steps that fit the project but do not count yet, each with what it waits for. It never fails.
    pub not_yet: Vec<String>,
    /// Steps decided on guidance newer than this nomiss has: someone on the team runs a newer nomiss.
    pub older: Vec<String>,
    /// Phases someone else works on, each with their name. What is due there is not the next thing to do here.
    pub theirs: BTreeMap<String, String>,
}

impl Report {
    pub fn failing(&self) -> bool {
        [&self.lost, &self.missed, &self.behind, &self.stale, &self.changed, &self.unreviewed, &self.gaps, &self.invalid, &self.unknown, &self.unfinished].iter().any(|list| !list.is_empty())
    }

    pub fn is_clean(&self) -> bool {
        !self.failing() && self.older.is_empty() && self.blocked.is_empty() && self.review_later.is_empty() && self.for_blueprint.is_empty() && self.not_started.is_empty() && self.open.is_empty()
    }
}
