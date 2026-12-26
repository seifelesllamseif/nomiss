use super::{Report, is_key, says};
use crate::model::Value;
use crate::model::value::leading_int;
use crate::store::blueprint::applies;
use crate::store::project::with_users;
use crate::store::{Blueprint, Project, phase_of};
use std::collections::BTreeSet;

pub struct Scope<'a> {
    pub blueprint: &'a Blueprint,
    pub project: &'a Project,
    types: Vec<String>,
    features: Option<Vec<String>>,
    situation: Option<Vec<String>>,
    stage: i64,
    began: i64,
    /// The types, features and situation the project had when its map began.
    then: Vec<String>,
    out: BTreeSet<String>,
}

impl<'a> Scope<'a> {
    pub fn new(blueprint: &'a Blueprint, project: &'a Project, report: &mut Report) -> Self {
        let scope = Self::fitted(blueprint, project, report);
        if project.holds_all() { Scope { types: vec![], features: None, situation: None, began: 1, ..scope } } else { scope }
    }

    /// Only the steps that fit what MAP.md says of the project, even where it asks for every step.
    pub fn fitted(blueprint: &'a Blueprint, project: &'a Project, report: &mut Report) -> Self {
        let (types, mut features, mut situation, unsure) = (project.types(), project.features(), project.situation(), project.unsure());
        let situations: Vec<String> = blueprint.situations.iter().map(|(word, _)| word.clone()).collect();
        let known_types = blueprint.known_types.as_deref().unwrap_or(&types);
        let known_features = blueprint.known_features.as_deref().unwrap_or_default();
        let (features_now, situation_now) = (features.as_deref().unwrap_or_default(), situation.as_deref().unwrap_or_default());
        let stage = stage_of(project, report);
        let (began, then) = began_of(project, stage, &[&types, features_now, situation_now].concat(), report);
        for (key, have, known) in [
            ("type", types.as_slice(), known_types),
            ("feature", features_now, known_features),
            ("situation", situation_now, &situations),
            ("unsure", &unsure, &[known_types, known_features, &situations].concat()),
            ("began", &then, &[known_types, known_features, &situations].concat()),
        ] {
            for name in have.iter().filter(|name| !known.contains(name)) {
                report.invalid.push(format!("map/MAP.md: {key} \"{name}\" is not one of {}", known.join(", ")));
            }
        }
        let mut out: BTreeSet<String> = project.phases.keys().filter(|name| project.is_skipped(name)).cloned().collect();
        if project.product().is_some() {
            out.extend(blueprint.product_phases());
        }
        for words in [&mut features, &mut situation].into_iter().flatten() { words.extend_from_slice(&unsure) }
        Scope { blueprint, project, types, features, situation, stage, began, then, out }
    }

    /// The same scope, judged as if the project had reached `phase`.
    pub fn at_least(mut self, phase: i64) -> Self {
        self.stage = self.stage.max(phase);
        self
    }

    /// Whether the step is this project's concern now: its phase is not skipped, and it is opened, or it fits the
    /// project and waits for nothing.
    pub fn counts(&self, id: &str) -> bool {
        !self.is_out(id) && (self.project.steps.contains_key(id) || self.fits(id) && self.waits(id).is_none())
    }

    fn fits(&self, id: &str) -> bool {
        applies(self.blueprint.step_meta(id), &self.types, self.features.as_deref())
    }

    /// Why a step that fits is not asked for yet: the words of which `situation` needs one, or that it was behind the
    /// project when the map began. The second never holds a key step, which hurts whenever it was skipped, or one
    /// that fits only since the project grew, which nobody can have settled before.
    fn waits(&self, id: &str) -> Option<String> {
        let meta = self.blueprint.step_meta(id);
        let when = meta.and_then(|meta| meta.get("when")).map(Value::list).unwrap_or_default();
        let open = |now: &[String]| when.is_empty() || when.iter().any(|word| now.contains(word));
        if self.situation.as_ref().is_some_and(|now| !open(now)) {
            return Some(when.join(", "));
        }
        let behind = leading_int(phase_of(id)).is_some_and(|phase| phase < self.began) && open(&self.then) && applies(meta, &self.then, Some(&self.then));
        (behind && !is_key(self.blueprint, id, None)).then(|| LOOK_BACK.into())
    }

    /// The steps that fit but do not count yet, each as `id (what it waits for)`.
    pub fn not_yet<'i>(&self, ids: impl Iterator<Item = &'i String>) -> Vec<String> {
        ids.filter(|id| !self.is_out(id) && !self.project.steps.contains_key(*id) && self.fits(id))
            .filter_map(|id| self.waits(id).map(|why| format!("{id} ({why})"))).collect()
    }

    pub fn is_out(&self, id: &str) -> bool {
        self.out.contains(phase_of(id))
    }

    pub fn reached(&self, id: &str) -> bool {
        self.phase_number(id).is_some_and(|n| n <= self.stage)
    }

    /// Whether a step nobody opened is missed: its phase is over, or the project is in it and the step cannot wait for
    /// its end: it is key, is hard to change later, or names the stage it is required from.
    pub fn due(&self, id: &str) -> bool {
        let now = || is_key(self.blueprint, id, None) || says(self.blueprint, id, "changeability", "hard") || self.blueprint.step_meta(id).is_some_and(|meta| meta.contains_key("required_from"));
        self.passed(id) || self.reached(id) && now()
    }

    pub fn passed(&self, id: &str) -> bool {
        self.phase_number(id).is_some_and(|n| n < self.stage)
    }

    fn phase_number(&self, id: &str) -> Option<i64> {
        let phase = phase_of(id);
        if self.blueprint.has_phase(phase) {
            let from = self.blueprint.step_meta(id).and_then(|meta| meta.get("required_from")?.number()).map(|n| n as i64);
            return leading_int(phase).map(|n| from.map_or(n, |from| from.min(n)));
        }
        let after = self.project.phases.get(phase).and_then(|p| p.text("after")).and_then(|a| leading_int(&a));
        Some(after.filter(|&n| n != 0).unwrap_or(99))
    }
}

/// Why a step waits that belongs to a phase the project had passed before its map began.
pub const LOOK_BACK: &str = "look back";

/// Where the project stood when its map began: the phase, and the words that were true then. Phase 1, so every step,
/// when MAP.md does not say.
fn began_of(project: &Project, stage: i64, now: &[String], report: &mut Report) -> (i64, Vec<String>) {
    let Some(began) = project.head.as_ref().and_then(|head| head.get("began")).filter(|_| stage > 0) else { return (1, vec![]) };
    let words = began.list();
    let phase = words.first().and_then(|phase| phase.parse().ok()).unwrap_or(0);
    if !(1..=stage).contains(&phase) || words.len() == 1 && !now.is_empty() {
        let stood = [&[stage.to_string()], now].concat().join(", ");
        report.invalid.push(format!("map/MAP.md: began \"{}\" does not say where the project stood when this map began; write the phase, up to {stage}, and what was true then, such as began: [{stood}]", began.text()));
        return (1, vec![]);
    }
    (phase, with_users(words[1..].to_vec()))
}

/// Without a stage nothing counts as reached, so nothing would ever be missed: say so instead of passing.
fn stage_of(project: &Project, report: &mut Report) -> i64 {
    let Some(head) = project.head.as_ref().filter(|head| head.problem.is_none()) else { return 0 };
    let Some(raw) = head.get("stage") else {
        report.gaps.push("MAP: stage is not set; write the furthest phase the project has reached, 1 to 14".into());
        return 0;
    };
    match raw {
        Value::Number(n @ 0..=14) => *n as i64,
        other => {
            report.invalid.push(format!("map/MAP.md: stage \"{}\" is not a phase number (1 to 14)", other.text()));
            0
        }
    }
}
