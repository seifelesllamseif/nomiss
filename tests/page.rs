mod common;

use common::{fm, tree};
use nomiss::page::{build, render};
use nomiss::store::{Blueprint, Project};

#[test]
fn fills_the_built_page_with_a_project() {
    let project = Project::load(&tree(&[("map/MAP.md", &fm("stage: 3", "\n# DoTogether\n\nA shared to-do app.\n"))]));
    let html = render(&build(&Blueprint::installed(), Some(&project)), "<i id=extra></i>").unwrap();
    assert!(html.contains("<title>DoTogether: nomiss</title>"));
    assert!(html.contains("\"name\":\"DoTogether\""));
    assert!(!html.contains("/*DATA*/") && !html.contains("/*FONT*/"));
    assert!(html.contains("<i id=extra></i></body>"));
}

#[test]
fn shows_a_projects_own_experience_under_the_step() {
    let story = "## Decision\nx\n\n## From experience\n\nOur first deploy wiped the sessions table.\n";
    let project = Project::load(&tree(&[
        ("map/MAP.md", &fm("stage: 10", "\n# shop\n\nA shop.\n")),
        ("map/10-deployment/migrations.md", &fm("status: done", story)),
    ]));
    let page = build(&Blueprint::installed(), Some(&project)).to_string();
    assert!(page.contains("Our first deploy wiped the sessions table."));
}
