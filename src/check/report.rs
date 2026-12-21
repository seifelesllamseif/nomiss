#[derive(Debug, Default)]
pub struct Report {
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
}

impl Report {
    pub fn failing(&self) -> bool {
        [&self.missed, &self.behind, &self.stale, &self.changed, &self.unreviewed, &self.gaps, &self.invalid, &self.unknown].iter().any(|list| !list.is_empty())
    }

    pub fn is_clean(&self) -> bool {
        !self.failing() && self.blocked.is_empty() && self.for_blueprint.is_empty() && self.not_started.is_empty()
    }
}
