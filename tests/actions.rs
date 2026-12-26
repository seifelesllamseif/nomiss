mod common;

use common::tree;
use nomiss::server::actions::{Action, Target};
use std::fs;

fn skip(phase: &str) -> Action {
    Action::Skip { phase: phase.into(), reason: "no users yet".into() }
}

#[test]
fn skip_and_unskip_leave_a_phase_file_the_user_wrote() {
    let written = "---\nstatus: skipped\ntitle: Ours\n---\n\nKept by hand.\n";
    let dir = tree(&[("map/13-growth/_phase.md", written), ("map/12-analytics-feedback/_phase.md", "Notes on this phase.\n")]);
    let map = dir.join("map");
    assert!(skip("13-growth").apply(&map, None).is_err());
    assert!(Action::Unskip { phase: "13-growth".into() }.apply(&map, None).is_err());
    assert!(skip("12-analytics-feedback").apply(&map, None).is_err());
    assert_eq!(fs::read_to_string(map.join("13-growth/_phase.md")).unwrap(), written);
    assert_eq!(fs::read_to_string(map.join("12-analytics-feedback/_phase.md")).unwrap(), "Notes on this phase.\n");
}

#[test]
fn skip_and_unskip_own_their_own_file() {
    let dir = tree(&[("map/MAP.md", "")]);
    let (map, file) = (dir.join("map"), dir.join("map/13-growth/_phase.md"));
    skip("13-growth").apply(&map, None).unwrap();
    assert_eq!(fs::read_to_string(&file).unwrap(), "---\nstatus: skipped\n---\n\nno users yet\n");
    Action::Skip { phase: "13-growth".into(), reason: "later".into() }.apply(&map, None).unwrap();
    assert!(fs::read_to_string(&file).unwrap().ends_with("later\n"));
    // On the page nobody is asked why.
    let target = Target { map: map.clone(), blueprint: std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("blueprint") };
    Action::parse("skip", &serde_json::json!({ "phase": "13-growth" }), &target).unwrap().apply(&map, None).unwrap();
    assert_eq!(fs::read_to_string(&file).unwrap(), "---\nstatus: skipped\n---\n");
    Action::Unskip { phase: "13-growth".into() }.apply(&map, None).unwrap();
    assert!(!file.exists());
}

#[test]
fn a_situation_switch_changes_that_list_and_nothing_else() {
    let turn = |head: &str, word: &str, on: bool| {
        let dir = tree(&[("map/MAP.md", head)]);
        Action::Situation { word: word.into(), on }.apply(&dir.join("map"), None).map(|_| fs::read_to_string(dir.join("map/MAP.md")).unwrap())
    };
    let head = "---\r\nstage: 8   # raise it\r\nsituation: [users]   # who uses it\r\nreview: all\r\n---\r\n\r\nsituation: [none] is only text here.\r\n";
    let grown = head.replace("[users]", "[users, team]");
    assert_eq!(turn(head, "team", true).unwrap(), grown);
    assert_eq!(turn(&grown, "team", true).unwrap(), grown);
    assert_eq!(turn(&grown, "team", false).unwrap(), head);
    assert_eq!(turn("---\nsituation: ask   # answer\n---\n", "money", true).unwrap(), "---\nsituation: [money]   # answer\n---\n");
    assert_eq!(turn("---\nsituation:\n---\n", "money", true).unwrap(), "---\nsituation: [money]\n---\n");
    assert!(turn("---\nstage: 8\n---\n\nsituation: [users]\n", "team", true).is_err());
    // Known now, whichever it is: no longer among what nobody could say.
    let unsure = "---\nsituation: [users]\nunsure: [team, money]\n---\n";
    assert_eq!(turn(unsure, "team", true).unwrap(), "---\nsituation: [users, team]\nunsure: [money]\n---\n");
    assert_eq!(turn(unsure, "team", false).unwrap(), "---\nsituation: [users]\nunsure: [money]\n---\n");
}

#[test]
fn a_skill_switch_keeps_the_others_and_takes_only_known_names() {
    let turn = |head: &str, on: bool| {
        let dir = tree(&[("map/MAP.md", head)]);
        Action::Skill { name: "ponytail".into(), on }.apply(&dir.join("map"), None).unwrap();
        fs::read_to_string(dir.join("map/MAP.md")).unwrap()
    };
    assert_eq!(turn("---\nstage: 8\n---\n", false), "---\nstage: 8\nskills_off: [ponytail]\n---\n");
    assert_eq!(turn("---\nstage: 8\n---\n", true), "---\nstage: 8\n---\n");
    assert_eq!(turn("---\nskills_off: [grilling]   # ours\n---\n", false), "---\nskills_off: [grilling, ponytail]   # ours\n---\n");
    assert_eq!(turn("---\nskills_off: [ponytail, grilling]\n---\n", true), "---\nskills_off: [grilling]\n---\n");
    let target = Target { map: "map".into(), blueprint: std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("blueprint") };
    assert!(Action::parse("skill", &serde_json::json!({ "name": "x]\nstage: 1", "on": true }), &target).is_err());
}

#[cfg(unix)]
#[test]
fn the_page_writes_nothing_through_a_link_that_leaves_the_map() {
    let yours = tree(&[("notes.md", "mine\n")]);
    let map = tree(&[("map/MAP.md", "")]).join("map");
    fs::create_dir(map.join("08-implementation")).unwrap();
    std::os::unix::fs::symlink(yours.join("notes.md"), map.join("08-implementation/api.md")).unwrap();
    std::os::unix::fs::symlink(&yours, map.join("13-growth")).unwrap();
    assert!(Action::Note { id: "08-implementation/api".into(), note: "x".into() }.apply(&map, None).is_err());
    assert!(Action::Step { title: "Planted".into(), phase: "13-growth".into() }.apply(&map, None).is_err());
    assert!(skip("13-growth").apply(&map, None).is_err());
    assert_eq!(fs::read_dir(&yours).unwrap().count(), 1);
    assert_eq!(fs::read_to_string(yours.join("notes.md")).unwrap(), "mine\n");
}

#[test]
fn a_title_reads_back_as_it_was_given() {
    let target = Target { map: tree(&[("map/MAP.md", "")]).join("map"), blueprint: std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("blueprint") };
    for title in ["#1 priority", "Fix issue #12", "[Later] rework", "2026", "\"Quoted\" #2", "'tis: a \"test\"", "Plain"] {
        let step = Action::parse("step", &serde_json::json!({ "phase": "01-idea", "title": title }), &target).unwrap();
        let file = step.file(&target.map);
        step.apply(&target.map, None).unwrap();
        assert_eq!(nomiss::model::Document::load(&file).text("title").unwrap(), title.replace("'tis: a \"test\"", "'tis: a 'test'"));
    }
}
