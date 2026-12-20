mod common;

use common::tree;
use nomiss::server::actions::Action;
use std::fs;

fn skip(phase: &str) -> Action {
    Action::Skip { phase: phase.into(), reason: "no users yet".into() }
}

#[test]
fn skip_and_unskip_leave_a_phase_file_the_user_wrote() {
    let written = "---\nstatus: skipped\ntitle: Ours\n---\n\nKept by hand.\n";
    let dir = tree(&[("map/13-growth/_phase.md", written), ("map/12-analytics-feedback/_phase.md", "Notes on this phase.\n")]);
    let map = dir.join("map");
    assert!(skip("13-growth").apply(&map).is_err());
    assert!(Action::Unskip { phase: "13-growth".into() }.apply(&map).is_err());
    assert!(skip("12-analytics-feedback").apply(&map).is_err());
    assert_eq!(fs::read_to_string(map.join("13-growth/_phase.md")).unwrap(), written);
    assert_eq!(fs::read_to_string(map.join("12-analytics-feedback/_phase.md")).unwrap(), "Notes on this phase.\n");
}

#[test]
fn skip_and_unskip_own_their_own_file() {
    let dir = tree(&[("map/MAP.md", "")]);
    let (map, file) = (dir.join("map"), dir.join("map/13-growth/_phase.md"));
    skip("13-growth").apply(&map).unwrap();
    assert_eq!(fs::read_to_string(&file).unwrap(), "---\nstatus: skipped\n---\n\nno users yet\n");
    Action::Skip { phase: "13-growth".into(), reason: "later".into() }.apply(&map).unwrap();
    assert!(fs::read_to_string(&file).unwrap().ends_with("later\n"));
    Action::Unskip { phase: "13-growth".into() }.apply(&map).unwrap();
    assert!(!file.exists());
}
