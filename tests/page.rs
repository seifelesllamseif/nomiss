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

#[test]
fn evidence_reads_as_short_links_to_the_repo() {
    let dir = tree(&[("app.ts", "")]);
    let git = |args: &[&str]| std::process::Command::new("git").arg("-C").arg(&dir).args(["-c", "user.name=t", "-c", "user.email=t@t"]).args(args).output().unwrap();
    git(&["init", "-q", "-b", "staging"]);
    git(&["remote", "add", "origin", "git@github.com:acme/shop.git"]);
    git(&["add", "."]);
    git(&["commit", "-q", "-m", "x"]);
    let sha = String::from_utf8(git(&["rev-parse", "--short", "HEAD"]).stdout).unwrap().trim().to_string();
    let evidence = format!("## Decision\nx\n\n## Evidence\n\n- {sha}: login\n- staging:app.ts\n- https://github.com/acme/shop/blob/main/docs/plan.md\n- https://github.com/acme/shop/pull/7\n");
    std::fs::create_dir_all(dir.join("map/08-implementation")).unwrap();
    std::fs::write(dir.join("map/MAP.md"), fm("stage: 8", "\n# shop\n\nA shop.\n")).unwrap();
    std::fs::write(dir.join("map/08-implementation/auth.md"), fm("status: done", &evidence)).unwrap();
    let page = build(&Blueprint::installed(), Some(&Project::load(&dir))).to_string();
    assert!(page.contains(&format!(r#"<a href=\"https://github.com/acme/shop/commit/{sha}\" title=\"https://github.com/acme/shop/commit/{sha}\">{sha}</a>"#)));
    assert!(page.contains(">app.ts · staging</a>"));
    assert!(page.contains(">plan.md · main</a>"));
    assert!(page.contains(">#7</a>"));
    assert!(page.contains(r#""github":"https://github.com/acme/shop""#));
}

#[test]
fn shows_the_same_step_from_linked_maps() {
    let root = tree(&[
        ("web/map/MAP.md", &fm("stage: 10\nparts: [../api, ../gone]", "\n# shop\n\nA shop.\n")),
        ("web/map/10-deployment/backups.md", &fm("status: n/a", "## Decision\nNo database here.\n")),
        ("api/map/MAP.md", &fm("stage: 10\nproduct: ../web", "\n# shop-api\n\nIts API.\n")),
        ("api/map/10-deployment/backups.md", &fm("status: in-progress", "## Decision\nDaily backups, kept 7 days.\n")),
    ]);
    let web = build(&Blueprint::installed(), Some(&Project::load(&root.join("web")))).to_string();
    assert!(web.contains(r#""linked":[{"decision":"<p>Daily backups, kept 7 days.</p>","name":"shop-api","status":"in-progress"}]"#));
    let api = build(&Blueprint::installed(), Some(&Project::load(&root.join("api")))).to_string();
    assert!(api.contains(r#""name":"shop","status":"n/a""#));
    let report = nomiss::check::check(&Blueprint::installed(), &Project::load(&root.join("web")));
    assert!(report.gaps.contains(&"MAP: parts lists ../gone, which has no map/MAP.md".to_string()));
}
