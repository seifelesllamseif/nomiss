use nomiss::assets;
use nomiss::page::{build, render};
use nomiss::store::{Blueprint, Project};

#[test]
fn fills_the_built_page_with_a_project() {
    let project = Project::load(&assets::home().join("examples").join("dotogether"));
    let html = render(&build(&Blueprint::installed(), Some(&project)), "<i id=extra></i>").unwrap();
    assert!(html.contains("<title>DoTogether: nomiss</title>"));
    assert!(html.contains("\"name\":\"DoTogether\""));
    assert!(!html.contains("/*DATA*/") && !html.contains("/*FONT*/"));
    assert!(html.contains("<i id=extra></i></body>"));
}
