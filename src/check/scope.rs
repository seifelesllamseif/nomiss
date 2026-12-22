use super::Report;
use crate::model::Value;
use crate::model::value::leading_int;
use crate::store::blueprint::applies;
use crate::store::{Blueprint, Project, phase_of};
use std::collections::BTreeSet;

pub struct Scope<'a> {
    pub blueprint: &'a Blueprint,
    pub project: &'a Project,
    types: Vec<String>,
    features: Option<Vec<String>>,
    stage: i64,
    out: BTreeSet<String>,
}

impl<'a> Scope<'a> {
    pub fn new(blueprint: &'a Blueprint, project: &'a Project, report: &mut Report) -> Self {
        let types = project.types();
        let known = blueprint.known_types.clone().unwrap_or_else(|| types.clone());
        for name in types.iter().filter(|t| !known.contains(t)) {
            report.invalid.push(format!("map/MAP.md: type \"{name}\" is not one of {}", known.join(", ")));
        }
        let features = project.features();
        let known_features = blueprint.known_features.clone().unwrap_or_default();
        for name in features.iter().flatten().filter(|f| !known_features.contains(f)) {
            report.invalid.push(format!("map/MAP.md: feature \"{name}\" is not one of {}", known_features.join(", ")));
        }
        let mut out: BTreeSet<String> = project.phases.keys().filter(|name| project.is_skipped(name)).cloned().collect();
        if project.product().is_some() {
            out.extend(blueprint.product_phases());
        }
        let stage = stage_of(project, report);
        Scope { blueprint, project, types, features, stage, out }
    }

    /// The same scope, judged as if the project had reached `phase`.
    pub fn at_least(mut self, phase: i64) -> Self {
        self.stage = self.stage.max(phase);
        self
    }

    /// Whether the step is this project's concern: its phase is not skipped, and it is opened or fits what the
    /// project ships.
    pub fn counts(&self, id: &str) -> bool {
        !self.is_out(id) && (self.project.steps.contains_key(id) || applies(self.blueprint.step_meta(id), &self.types, self.features.as_deref()))
    }

    pub fn is_out(&self, id: &str) -> bool {
        self.out.contains(phase_of(id))
    }

    pub fn reached(&self, id: &str) -> bool {
        self.phase_number(id).is_some_and(|n| n <= self.stage)
    }

    pub fn passed(&self, id: &str) -> bool {
        self.phase_number(id).is_some_and(|n| n < self.stage)
    }

    fn phase_number(&self, id: &str) -> Option<i64> {
        let phase = phase_of(id);
        if self.blueprint.has_phase(phase) {
            let from = self.blueprint.step_meta(id).and_then(|meta| meta.get("required_from")).map(|n| n.number() as i64);
            return leading_int(phase).map(|n| from.map_or(n, |from| from.min(n)));
        }
        let after = self.project.phases.get(phase).and_then(|p| p.text("after")).and_then(|a| leading_int(&a));
        Some(after.filter(|&n| n != 0).unwrap_or(99))
    }
}

/// Without a stage nothing counts as reached, so nothing would ever be missed: say so instead of passing.
fn stage_of(project: &Project, report: &mut Report) -> i64 {
    let Some(head) = project.head.as_ref().filter(|head| head.problem.is_none()) else { return 0 };
    let Some(raw) = head.get("stage") else {
        report.gaps.push("MAP: stage is not set; write the furthest phase the project has reached, 1 to 14".into());
        return 0;
    };
    match raw {
        Value::Number(n) if (0.0..=14.0).contains(n) => *n as i64,
        other => {
            report.invalid.push(format!("map/MAP.md: stage \"{}\" is not a phase number (1 to 14)", other.text()));
            0
        }
    }
}
