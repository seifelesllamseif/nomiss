use crate::check::check;
use crate::store::{Blueprint, Project};
use std::path::Path;

pub fn run(dir: &Path) -> i32 {
    let report = check(&Blueprint::installed(), &Project::load(dir));
    let sections: [(&str, &Vec<String>); 9] = [
        ("INVALID: fix these files first, check cannot read them", &report.invalid),
        ("MISSED: not opened, in a phase this project has already reached", &report.missed),
        ("BEHIND: still not started, in a phase this project has moved past. Decide it, defer it with a reason, or mark it n/a", &report.behind),
        ("STALE: guidance changed, re-read and update", &report.stale),
        ("GAPS", &report.gaps),
        ("BLOCKED", &report.blocked),
        ("FOR THE BLUEPRINT: lessons waiting to be promoted", &report.for_blueprint),
        ("UNKNOWN: no such blueprint step (a typo, or a renamed step)", &report.unknown),
        ("NOT STARTED", &report.not_started),
    ];
    for (label, list) in sections.iter().filter(|(_, list)| !list.is_empty()) {
        println!("\n{label} ({})\n  {}", list.len(), list.join("\n  "));
    }
    if report.is_clean() {
        println!("map is current");
    }
    if report.failing() { 1 } else { 0 }
}
