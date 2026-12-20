use super::Report;
use crate::model::Value;
use crate::model::value::leading_int;
use crate::store::{Blueprint, Project, phase_of};
use std::collections::BTreeSet;

pub struct Scope<'a> {
    pub blueprint: &'a Blueprint,
    pub project: &'a Project,
    pub types: Vec<String>,
    pub features: Option<Vec<String>>,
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
        let mut out = blueprint.later_phases();
        out.extend(project.phases.keys().filter(|name| project.is_skipped(name)).cloned());
        if project.product().is_some() {
            out.extend(blueprint.product_phases());
        }
        let stage = stage_of(project, report);
        Scope { blueprint, project, types, features, stage, out }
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

fn stage_of(project: &Project, report: &mut Report) -> i64 {
    let raw = project.head.as_ref().and_then(|head| head.get("stage")).cloned().unwrap_or(Value::Number(0.0));
    match raw {
        Value::Number(n) if n.fract() == 0.0 && n >= 0.0 => n as i64,
        other => {
            report.invalid.push(format!("map/MAP.md: stage \"{}\" is not a phase number (1 to 14)", other.text()));
            0
        }
    }
}
