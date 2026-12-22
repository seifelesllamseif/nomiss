#[derive(Debug, Default)]
pub struct Report {
    /// Every key step that applies to this project, whatever its state, the most damaging to skip first.
    pub key: Vec<String>,
    /// Only before a release: key steps up to deployment that are not settled. It fails.
    pub unfinished: Vec<String>,
    /// Only before a release: what was decided away (key steps n/a or deferred, skipped phases, reviews off),
    /// for whoever approves it. It never fails.
    pub set_aside: Vec<String>,
    pub missed: Vec<String>,
    pub behind: Vec<String>,
    pub stale: Vec<String>,
    pub changed: Vec<String>,
    pub unreviewed: Vec<String>,
    pub gaps: Vec<String>,
    pub invalid: Vec<String>,
    pub unknown: Vec<String>,
    pub blocked: Vec<String>,
    pub for_blueprint: Vec<String>,
    pub not_started: Vec<String>,
    /// Steps that fit the project but do not count yet, each with what it waits for. It never fails.
    pub not_yet: Vec<String>,
    /// Steps decided on guidance newer than this nomiss has: someone on the team runs a newer nomiss.
    pub older: Vec<String>,
}

impl Report {
    pub fn failing(&self) -> bool {
        [&self.missed, &self.behind, &self.stale, &self.changed, &self.unreviewed, &self.gaps, &self.invalid, &self.unknown, &self.unfinished].iter().any(|list| !list.is_empty())
    }

    pub fn is_clean(&self) -> bool {
        !self.failing() && self.older.is_empty() && self.blocked.is_empty() && self.for_blueprint.is_empty() && self.not_started.is_empty()
    }
}
