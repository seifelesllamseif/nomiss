mod common;

use common::{fm, tree};
use serde_json::{Value, json};
use std::path::Path;
use std::process::Command;

const PONYTAIL: &str = ".claude/skills/ponytail/SKILL.md";

/// `nomiss` in this folder, with a home of its own: what it printed.
fn nomiss(dir: &Path, home: &Path, args: &[&str]) -> String {
    let out = Command::new(env!("CARGO_BIN_EXE_nomiss")).args(args).current_dir(dir).env("HOME", home).env("USERPROFILE", home).output().unwrap();
    String::from_utf8([out.stdout, out.stderr].concat()).unwrap()
}

#[test]
fn an_agent_is_given_the_skills_for_its_work_and_told_which_it_did_not_open() {
    let home = tree(&[(PONYTAIL, "---\nname: ponytail\n---\n\nWrite less.\n")]);
    let dir = tree(&[("map/MAP.md", &fm("stage: 8\ntypes: [web]\nfeatures: []\nsituation: []", "\n# shop\n"))]);
    let run = |args: &[&str]| nomiss(&dir, &home, args);
    let given = run(&["working", "add a coupon field", "08-implementation/frontend", "--as", "main"]);
    assert!(given.contains("`nomiss use <name> --as main`") && given.contains("- ponytail: before you write"), "{given}");
    // One nobody has is offered once, with its command, and never used by itself.
    assert!(given.contains("Ask the user once") && given.contains("`nomiss use <name> --on`") && given.contains("- frontend-design: "), "{given}");
    assert!(run(&["working", "--done", "--as", "main"]).contains("nothing shows you opened: ponytail."));

    run(&["working", "08-implementation/frontend", "--as", "main"]);
    let opened = run(&["use", "ponytail", "--as", "main"]);
    assert!(opened.contains("Write less.") && !opened.contains("name: ponytail"), "{opened}");
    assert!(!run(&["working", "--done", "--as", "main"]).contains("nothing shows"));
    let used = nomiss::log::all(&dir).into_iter().find(|r| r["used"] == "ponytail").unwrap();
    assert_eq!((&used["agent"], &used["step"], &used["said"]), (&json!("main"), &json!("08-implementation/frontend"), &Value::Null));

    // Said is not seen, and what the people of the project turned down is not given.
    run(&["working", "08-implementation/frontend", "--as", "helper"]);
    assert!(!run(&["use", "ponytail", "--done", "--as", "helper"]).contains("Write less."));
    assert_eq!(nomiss::log::all(&dir).iter().find(|r| r["agent"] == "helper" && r["used"] == "ponytail").unwrap()["said"], true);
    for (skills, here) in [("off", false), ("[ponytail]", true)] {
        std::fs::write(dir.join("map/MAP.md"), fm(&format!("stage: 8\ntypes: [web]\nfeatures: []\nsituation: []\nskills: {skills}"), "\n# shop\n")).unwrap();
        let given = run(&["working", "08-implementation/frontend", "--as", "main"]);
        assert_eq!((given.contains("- ponytail:"), given.contains("frontend-design")), (here, false), "{given}");
    }
    for wrong in ["../ponytail", "nope", "grilling"] { assert!(run(&["use", wrong]).starts_with("error: "), "{wrong}") }
}

#[test]
fn a_skill_an_agent_opened_by_its_own_means_is_seen() {
    let opened = |tool: &str, input: Value| nomiss::skills::opened(tool, &input);
    assert_eq!(opened("Skill", json!({ "skill": "ponytail:ponytail-review", "args": "x" })).as_deref(), Some("ponytail-review"));
    assert_eq!(opened("skill", json!({ "name": "grilling" })).as_deref(), Some("grilling"));
    assert_eq!(opened("", json!({ "command": "sed -n 1,80p /home/me/.agents/skills/grilling/SKILL.md" })).as_deref(), Some("grilling"));
    assert_eq!(opened("Bash", json!({ "command": "ls .agents/skills" })), None);
}

/// Its repository stands in for the real one by a setting of git's.
#[cfg(unix)]
#[test]
fn a_skill_turned_on_is_copied_from_its_repository_and_nothing_else_is() {
    let secret = tree(&[("key.txt", "secret\n")]).join("key.txt");
    let repo = tree(&[("skills/ponytail/SKILL.md", "Write less."), ("skills/ponytail/more/how.md", "How."), ("skills/other/SKILL.md", "Other."), (".old/skills/ponytail/SKILL.md", "Old.")]);
    std::os::unix::fs::symlink(&secret, repo.join("skills/ponytail/notes.md")).unwrap();
    for args in [&["init", "-q"][..], &["add", "-A"], &["-c", "user.name=a", "-c", "user.email=a@example.com", "commit", "-qm", "skills"]] {
        assert!(Command::new("git").arg("-C").arg(&repo).args(args).status().unwrap().success());
    }
    let (home, dir) = (tree(&[]), tree(&[("map/MAP.md", "---\nstage: 8\n---\n")]));
    let run = |args: &[&str], from: &Path| {
        let out = Command::new(env!("CARGO_BIN_EXE_nomiss")).args(args).current_dir(&dir).env("HOME", &home).env("GIT_CONFIG_COUNT", "1")
            .env("GIT_CONFIG_KEY_0", format!("url.{}.insteadOf", from.display())).env("GIT_CONFIG_VALUE_0", "https://github.com/DietrichGebert/ponytail").output().unwrap();
        (out.status.success(), String::from_utf8([out.stdout, out.stderr].concat()).unwrap())
    };
    let head = || std::fs::read_to_string(dir.join("map/MAP.md")).unwrap();
    // One that cannot be had is not on.
    let (went, said) = run(&["use", "ponytail", "--on"], &repo.join("gone"));
    assert!(!went && said.contains("could not be read") && !head().contains("skills"), "{said}");

    assert!(run(&["use", "ponytail", "--on"], &repo).0);
    let at = |file: &str| std::fs::read_to_string(dir.join(".agents/skills").join(file)).ok();
    assert_eq!((at("ponytail/SKILL.md").as_deref(), at("ponytail/more/how.md").as_deref(), at("other/SKILL.md")), (Some("Write less."), Some("How."), None));
    assert!(!at("ponytail/notes.md").unwrap().contains("secret\n"), "a link in it is not followed");
    assert!(head().contains("skills: [ponytail]"), "{}", head());
    assert!(run(&["use", "ponytail", "--off"], &repo).0 && head().contains("skills: off") && at("ponytail/SKILL.md").is_some());
}
