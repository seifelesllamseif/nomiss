//! nomiss's own map holds its decision records (map/06-architecture/decision-records.md): a decision that is hard to undo
//! says why. Whether it names what was turned down is for whoever reviews it to see.
use nomiss::store::{Blueprint, Project};
use std::path::Path;

#[test]
fn a_decision_that_is_hard_to_undo_says_why() {
    let map = Project::load(Path::new(env!("CARGO_MANIFEST_DIR")));
    let hard: Vec<_> = Blueprint::installed().steps.into_iter().filter(|(_, step)| step.is("changeability", "hard")).map(|(id, _)| id).collect();
    let decided: Vec<_> = hard.iter().filter(|id| map.steps.get(*id).is_some_and(|step| !step.section("Decision").is_empty())).collect();
    assert!(decided.len() > 10, "the search finds nothing any more: {decided:?}");
    let bare: Vec<_> = decided.iter().filter(|id| map.steps[**id].section("Rationale").is_empty()).collect();
    assert!(bare.is_empty(), "{bare:?} have no ## Rationale in map/: say why, and what was turned down");
}
