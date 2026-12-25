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
fn only_scripts_with_this_pages_own_word_run() {
    let project = Project::load(&tree(&[("map/MAP.md", &fm("stage: 3", "\n# __NONCE__\n"))]));
    let page = || render(&build(&Blueprint::installed(), Some(&project)), r#"<script nonce="__NONCE__">1</script>"#).unwrap();
    let word = |html: &str| html.split("'nonce-").nth(1).unwrap().split('\'').next().unwrap().to_string();
    let (html, again) = (page(), page());
    assert_eq!(html.matches(&format!(r#"nonce="{}">"#, word(&html))).count(), html.matches(r#"nonce=""#).count());
    assert!(html.contains(&format!(r#"<script nonce="{}">1</script>"#, word(&html))));
    // A map that names the placeholder does not learn the word.
    assert!(html.contains("\"name\":\"__NONCE__\"") && word(&html) != word(&again));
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
    std::fs::create_dir_all(dir.join("map/08-implementation")).unwrap();
    std::fs::write(dir.join("map/MAP.md"), fm("stage: 8", "\n# shop\n\nA shop.\n")).unwrap();
    // Git, asked for all of them at once, stops at the one that points out of the repository: the others are links all the same.
    for odd in ["1234567 app.ts:3-9", "staging:../shop.ts"] {
        let evidence = format!("## Decision\nx\n\n## Evidence\n\n- {sha}: login\n- {odd}\n- staging:app.ts\n- https://github.com/acme/shop/blob/main/docs/plan.md\n- https://github.com/acme/shop/pull/7\n");
        std::fs::write(dir.join("map/08-implementation/auth.md"), fm("status: done", &evidence)).unwrap();
        let page = build(&Blueprint::installed(), Some(&Project::load(&dir))).to_string();
        assert!(page.contains(&format!(r#"<a href=\"https://github.com/acme/shop/commit/{sha}\" title=\"https://github.com/acme/shop/commit/{sha}\">{sha}</a>"#)));
        assert!(page.contains(&format!("<li>{odd}</li>")), "what git does not have stays as it is");
        assert!(page.contains(">app.ts (staging)</a>"));
        assert!(page.contains(">plan.md (main)</a>"));
        assert!(page.contains(">#7</a>"));
        assert!(page.contains(r#""github":"https://github.com/acme/shop""#));
    }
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
    assert!(web.contains(r#""linked":[{"name":"shop-api","status":"in-progress","decision":"<p>Daily backups, kept 7 days.</p>"}]"#));
    let api = build(&Blueprint::installed(), Some(&Project::load(&root.join("api")))).to_string();
    assert!(api.contains(r#""name":"shop","status":"n/a""#));
    let report = nomiss::check::check(&Blueprint::installed(), &Project::load(&root.join("web")));
    assert!(report.gaps.contains(&"MAP: parts lists ../gone, which has no map/MAP.md".to_string()));
}

#[test]
fn history_never_carries_an_email_only_a_github_username() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8", "\n# shop\n\nA shop.\n")), ("map/08-implementation/auth.md", &fm("status: in-progress", "## Decision\nx\n"))]);
    let commit = |email: &str| {
        let git = |args: &[&str]| std::process::Command::new("git").arg("-C").arg(&dir).args(["-c", "user.name=Mona", "-c", &format!("user.email={email}")]).args(args).output().unwrap();
        git(&["add", "-A"]);
        git(&["commit", "-q", "-m", "x"]);
    };
    std::process::Command::new("git").arg("-C").arg(&dir).args(["init", "-q"]).output().unwrap();
    commit("mona@example.com");
    std::fs::write(dir.join("map/08-implementation/auth.md"), fm("status: done", "## Decision\ny\n")).unwrap();
    commit("123+mona-l@users.noreply.github.com");
    let page = build(&Blueprint::installed(), Some(&Project::load(&dir))).to_string();
    assert!(!page.contains("example.com") && !page.contains("noreply"), "an email reached the page");
    assert!(page.contains(r#""login":"mona-l""#) && page.contains(r#""login":null"#));

    // Git ends the lines of a file as Windows does where it is told to, and that is no change.
    let versions = || build(&Blueprint::installed(), Some(&Project::load(&dir)))["phases"].as_array().unwrap().iter().flat_map(|phase| phase["items"].as_array().unwrap()).find(|step| step["id"] == "08-implementation/auth").unwrap()["history"].clone();
    let before = versions();
    std::fs::write(dir.join("map/08-implementation/auth.md"), fm("status: done", "## Decision\ny\n").replace('\n', "\r\n")).unwrap();
    assert_eq!((before.as_array().unwrap().len(), &before), (2, &versions()));
}

#[test]
fn a_step_id_in_the_text_links_to_that_step_but_not_inside_a_link_code_or_path() {
    let html = nomiss::page::markdown::to_html("See 14-maintenance/technical-debt. And `09-quality/e2e-testing`, map/10-deployment/dns.md, 10-deployment/tls.md or https://github.com/a/b/blob/main/blueprint/08-implementation/payments.md.");
    assert!(html.contains(r##"<a href="#14-maintenance/technical-debt" data-step="14-maintenance/technical-debt">14-maintenance/technical-debt</a>"##), "{html}");
    assert!(html.contains("<code>09-quality/e2e-testing</code>"), "{html}");
    assert!(html.contains("map/10-deployment/dns.md") && html.contains("10-deployment/tls.md"), "{html}");
    assert_eq!(html.matches("data-step").count(), 1, "{html}");
}

#[test]
fn a_waiting_step_is_on_the_page_apart_from_the_steps_that_count() {
    let page = |situation: &str| build(&Blueprint::installed(), Some(&Project::load(&tree(&[("map/MAP.md", &fm(&format!("stage: 8\ntypes: [web]\nfeatures: []\nsituation: {situation}"), "\n# shop\n\nA shop.\n"))]))));
    let of = |page: &serde_json::Value, list: &str| {
        let phase = page["phases"].as_array().unwrap().iter().find(|phase| phase["id"] == "07-foundations").unwrap();
        phase[list].as_array().unwrap().iter().find(|step| step["id"] == "07-foundations/branching").map(|step| step["waits"].clone())
    };
    let alone = page("[]");
    assert_eq!((of(&alone, "items"), of(&alone, "waiting")), (None, Some(serde_json::json!(["users", "team", "critical"]))));
    let grown = page("[team]");
    assert_eq!((of(&grown, "items"), of(&grown, "waiting")), (Some(serde_json::Value::Null), None));
    assert_eq!((&grown["project"]["situation"], &grown["situations"][4][0]), (&serde_json::json!(["team"]), &"team".into()));
}

#[cfg(unix)]
#[test]
fn a_map_file_linked_from_outside_the_map_is_not_read() {
    let yours = tree(&[("key.md", "SECRET-KEY"), ("_phase.md", "SECRET-KEY")]);
    let dir = tree(&[("map/MAP.md", &fm("stage: 8", "\n# shop\n")), ("map/08-implementation/frontend.md", &fm("status: done", "Ours."))]);
    std::os::unix::fs::symlink(yours.join("key.md"), dir.join("map/08-implementation/api.md")).unwrap();
    std::os::unix::fs::symlink(&yours, dir.join("map/13-growth")).unwrap();
    let page = build(&Blueprint::installed(), Some(&Project::load(&dir))).to_string();
    assert!(page.contains("Ours.") && !page.contains("SECRET-KEY"));
    std::fs::remove_file(dir.join("map/MAP.md")).unwrap();
    std::os::unix::fs::symlink(yours.join("key.md"), dir.join("map/MAP.md")).unwrap();
    assert!(!build(&Blueprint::installed(), Some(&Project::load(&dir))).to_string().contains("SECRET-KEY"));
}

#[test]
fn headings_without_end_and_indented_lines_make_a_page() {
    let html = nomiss::page::markdown::to_html;
    assert_eq!(html(&"# a\n".repeat(100_000)).matches("<h3>").count(), 100_000);
    assert_eq!(html("## A\n  \n# B\n  - one\n    more\n- two"), "<h3>A</h3><h3>B</h3><ul><li>one more</li><li>two</li></ul>");
    assert_eq!(html("a\n\n  indented"), "<p>a</p><p>indented</p>");
}

#[test]
fn what_agents_write_is_laid_out_as_they_meant_it() {
    let html = nomiss::page::markdown::to_html;
    assert_eq!(html("| Way | Cost |\n|---|:-:|\n| [By hand](https://a.b/c) | a \\| b |\nAfter"), "<div class=\"wide\"><table><thead><tr><th>Way</th><th>Cost</th></tr></thead><tbody><tr><td><a href=\"https://a.b/c\" title=\"https://a.b/c\">By hand</a></td><td>a | b</td></tr></tbody></table></div><p>After</p>");
    assert_eq!(html("Pages:\n- one\n  - deeper\n  - too\n\n- two\nEnd"), "<p>Pages:</p><ul><li>one<ul><li>deeper</li><li>too</li></ul></li><li>two</li></ul><p>End</p>");
    assert_eq!(html("a\n```\nx\n\n- <y>\n```\nb"), "<p>a</p><pre>x\n\n- &lt;y&gt;</pre><p>b</p>");
    assert_eq!(html("```\nopen"), "<pre>open</pre>");
    assert_eq!(html("- Holds: It pays. Checked: `pay.ts`"), "<ul><li class=\"holds\">It pays.<small><code>pay.ts</code></small></li></ul>");
    assert_eq!(html("See [the doc](docs/a.md), [x](javascript:alert) and | this |"), "<p>See the doc, [x](javascript:alert) and | this |</p>");
    assert!(!html("[a](https://b.c/\"onclick=\"x)").contains("\"onclick"));
}

#[test]
fn a_step_and_a_project_say_what_they_are_in_one_plain_line() {
    let gist = nomiss::page::markdown::gist;
    for (text, said) in [
        ("Shops **cannot** take `cards` & lose sales. Nobody told them.", "Shops cannot take cards & lose sales"),
        ("## What\n\n![A shop](https://a.b/c.png)\n\nMore", "A shop"),
        ("- Small shops\n- [Cafés](https://a.b)\n  - with a <till>", "Small shops, Cafés, with a <till>"),
        ("**We sell to:**\n\n1. Shops.\n2. Cafés\n\nNobody else.", "We sell to: Shops. Cafés"),
        ("| a | b |\n|---|---|\n| c | d |\n\n```\ncode\n```\n\nAs the table says.", "As the table says"),
        ("| a | b |\n|---|---|", ""),
    ] {
        assert_eq!(gist(text), said, "{text}");
    }
    let page = build(&Blueprint::installed(), Some(&Project::load(&tree(&[("map/MAP.md", &fm("stage: 1", "\n# shop\n\n## What\n\nA shop. It sells.\n")), ("map/01-idea/problem.md", &fm("status: done", "## Decision\n- No cards\n- No cash\n"))]))));
    assert_eq!((&page["project"]["gist"], &page["phases"][0]["items"][0]["gist"]), (&"A shop. It sells".into(), &"No cards, No cash".into()));
}

/// One word nobody knows took the whole page with it, and a file with a merge conflict looked like work nobody did.
#[test]
fn what_cannot_be_read_says_so_and_takes_nothing_else_along() {
    let project = Project::load(&tree(&[
        ("map/MAP.md", &fm("stage: 3", "\n# shop\n")),
        ("map/01-idea/problem.md", &fm("status: complete", "## Decision\nx\n")),
        ("map/01-idea/2026-Plan.md", &fm("title: 2026\nstatus: done", "## Decision\nx\n")),
        ("map/01-idea/ours.md", "<<<<<<< HEAD\n---\ntitle: Ours\n---\n=======\n>>>>>>> other\n"),
        ("map/20-hardware/_phase.md", "title: Hardware\n"),
    ]));
    let page = build(&Blueprint::installed(), Some(&project));
    let step = |id: &str| page["phases"].as_array().unwrap().iter().flat_map(|p| p["items"].as_array().unwrap()).find(|s| s["id"] == id).unwrap().clone();
    let misspelled = step("01-idea/problem");
    assert_eq!(misspelled["status"], "broken");
    assert!(misspelled["broken"].as_str().unwrap().contains("complete"));
    assert_eq!((&step("01-idea/2026-Plan")["title"], &step("01-idea/2026-Plan")["status"]), (&"2026".into(), &"done".into()));
    assert!(step("01-idea/ours")["broken"].as_str().unwrap().contains("merge conflict"));
    assert!(page["phases"].as_array().unwrap().iter().any(|p| p["id"] == "20-hardware" && p["body"].as_str().unwrap().contains("cannot be read")));
}
