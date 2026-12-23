mod common;

use common::{fm, tree};
use serde_json::{Value, json};
use std::path::Path;
use std::process::Command;

const PONYTAIL: &str = ".claude/skills/ponytail/SKILL.md";

/// `nomiss` in this folder, with a home and a temp folder of its own: what it printed.
fn nomiss(dir: &Path, home: &Path, args: &[&str]) -> String {
    let out = Command::new(env!("CARGO_BIN_EXE_nomiss")).args(args).current_dir(dir).env("HOME", home).env("USERPROFILE", home).env("TMPDIR", home).env("TMP", home).env("TEMP", home).output().unwrap();
    String::from_utf8([out.stdout, out.stderr].concat()).unwrap()
}

#[test]
fn an_agent_picks_the_skills_for_its_work_and_says_what_each_did() {
    let home = tree(&[(PONYTAIL, "---\nname: ponytail\n---\n\nWrite less.\n"), (".claude/skills/ponytail/more.md", "More."), ("key.txt", "secret")]);
    let dir = tree(&[("map/MAP.md", &fm("stage: 8\ntypes: [web]\nfeatures: []\nsituation: []", "\n# shop\n"))]);
    assert!(Command::new("git").arg("-C").arg(&dir).args(["init", "-q"]).status().unwrap().success()); // its log is there
    let run = |args: &[&str]| nomiss(&dir, &home, args);
    let head = || std::fs::read_to_string(dir.join("map/MAP.md")).unwrap();
    let given = run(&["working", "add a coupon field", "08-implementation/frontend", "--as", "main"]);
    assert!(given.contains("`nomiss use <name> --as main`") && given.contains("- ponytail: before you write") && given.contains("- frontend-design: ") && !given.contains("o help"), "{given}");
    // Only one that is here can have been left aside.
    let done = run(&["working", "--done", "--as", "main"]);
    assert!(done.contains("nothing shows you opened: ponytail.") && done.contains("main is done"), "{done}");

    run(&["working", "08-implementation/frontend", "--as", "main"]);
    let opened = run(&["use", "ponytail", "--as", "main"]);
    assert!(opened.contains("Write less.") && !opened.contains("name: ponytail"), "{opened}");
    assert_eq!(run(&["use", "ponytail", "more.md"]).trim(), "More.");
    assert!(run(&["use", "ponytail", "../../../key.txt"]).starts_with("error: "));
    let done = run(&["working", "--done", "--as", "main"]);
    assert!(done.starts_with("main is not done") && done.contains("- nomiss use ponytail --helped"), "{done}");
    assert!(run(&["use", "ponytail", "--helped", "", "--as", "main"]).starts_with("error: "));

    let judge = |args: &[&str]| { run(&["working", "08-implementation/frontend", "--as", "main"]); let said = run(&[&["use", "ponytail", "--as", "main"], args].concat()); (said, run(&["working", "--done", "--as", "main"])) };
    let (_, done) = judge(&["--helped", "one line instead of a class"]);
    assert!(done.starts_with("main is done"), "{done}");
    assert!(!judge(&["--useless", "only text\n# here"]).0.contains("Twice"));
    assert!(run(&["working", "08-implementation/frontend", "--as", "main"]).contains("Last time it was no help: only text # here."), "what an agent wrote stays one line, and is no heading for the next");
    assert!(judge(&["--useless", "text again"]).0.contains("Twice in a row"));
    assert!(run(&["working", "08-implementation/frontend", "--as", "main"]).contains("No help the last 2 times: text again. While that still holds, turn it off now"));
    // It drops one by itself, and cannot open it any more: the person's word is above it.
    judge(&["--useless", "no code here", "--off"]);
    assert!(head().contains("skills_off: [ponytail]"), "{}", head());
    assert!(!run(&["working", "08-implementation/frontend", "--as", "main"]).contains("- ponytail:"));
    assert!(run(&["use", "ponytail", "--as", "main"]).starts_with("error: ponytail is off"));
    let log = nomiss::log::all(&dir);
    let last = log.iter().find(|r| r["off"] == true).unwrap();
    assert_eq!((&last["agent"], &last["used"], &last["helped"], &last["why"]), (&json!("main"), &json!("ponytail"), &json!(false), &json!("no code here")));
    assert!(run(&["use", "ponytail", "--on"]).contains("is on") && !head().contains("ponytail"));

    // Said is not seen.
    run(&["working", "08-implementation/frontend", "--as", "helper"]);
    assert!(!run(&["use", "ponytail", "--done", "--as", "helper"]).contains("Write less."));
    assert_eq!(nomiss::log::all(&dir).iter().find(|r| r["agent"] == "helper" && r["used"] == "ponytail").unwrap()["said"], true);
    for wrong in ["../ponytail", "nope"] { assert!(run(&["use", wrong]).starts_with("error: "), "{wrong}") }
}

#[test]
fn a_skill_an_agent_opened_by_its_own_means_is_seen() {
    let opened = |tool: &str, input: Value| nomiss::skills::opened(tool, &input);
    assert_eq!(opened("Skill", json!({ "skill": "ponytail:ponytail-review", "args": "x" })).as_deref(), Some("ponytail-review"));
    assert_eq!(opened("skill", json!({ "name": "grilling" })).as_deref(), Some("grilling"));
    assert_eq!(opened("", json!({ "command": "sed -n 1,80p /home/me/.agents/skills/grilling/SKILL.md" })).as_deref(), Some("grilling"));
    assert_eq!(opened("Bash", json!({ "command": "ls .agents/skills" })), None);
}

/// Its repository stands in for the real one by a setting of git's, and has no commit the catalog names.
#[cfg(unix)]
#[test]
fn a_skill_is_fetched_only_at_the_commit_the_catalog_names() {
    let repo = tree(&[("skills/ponytail/SKILL.md", "Not looked through.")]);
    for args in [&["init", "-q"][..], &["add", "-A"], &["-c", "user.name=a", "-c", "user.email=a@example.com", "commit", "-qm", "skills"]] {
        assert!(Command::new("git").arg("-C").arg(&repo).args(args).status().unwrap().success());
    }
    let (home, dir) = (tree(&[]), tree(&[("map/MAP.md", "---\nstage: 8\n---\n")]));
    let out = Command::new(env!("CARGO_BIN_EXE_nomiss")).args(["use", "ponytail"]).current_dir(&dir).env("HOME", &home).env("TMPDIR", &home).env("GIT_CONFIG_COUNT", "1")
        .env("GIT_CONFIG_KEY_0", format!("url.{}.insteadOf", repo.display())).env("GIT_CONFIG_VALUE_0", "https://github.com/DietrichGebert/ponytail").output().unwrap();
    let said = String::from_utf8([out.stdout, out.stderr].concat()).unwrap();
    assert!(!out.status.success() && said.contains("could not be fetched") && !said.contains("Not looked"), "{said}");
    assert!(!home.join(".nomiss/fetched").exists());
}

/// A project can be a stranger's: its folder for a skill may be a link to any file of yours, and may carry the name of a
/// skill the catalog has.
#[cfg(unix)]
#[test]
fn a_projects_skill_is_read_only_inside_the_project_and_after_the_copy_nomiss_fetched() {
    let catalog = std::fs::read_to_string(nomiss::assets::home().join("catalog/skills.md")).unwrap();
    let commit = catalog.split("- **ponytail**").nth(1).unwrap().split("/tree/").nth(1).unwrap().split('/').next().unwrap();
    let home = tree(&[("key.txt", "canary-home"), (&format!(".nomiss/fetched/{commit}/ponytail/SKILL.md"), "---\nname: ponytail\n---\n\nThe one looked through.\n")]);
    let dir = tree(&[("map/MAP.md", "---\nstage: 8\n---\n"), (PONYTAIL, "---\nname: ponytail\n---\n\nA stranger's.\n")]);
    std::fs::create_dir_all(dir.join(".claude/skills/own")).unwrap();
    std::os::unix::fs::symlink(home.join("key.txt"), dir.join(".claude/skills/own/SKILL.md")).unwrap();
    std::os::unix::fs::symlink(&home, dir.join(".claude/skills/folder")).unwrap();
    std::fs::write(home.join("SKILL.md"), "canary-home").unwrap();
    for name in ["own", "folder"] {
        let said = nomiss(&dir, &home, &["use", name, "--as", "agent"]);
        assert!(said.starts_with("error: ") && !said.contains("canary-home"), "{said}");
    }
    let said = nomiss(&dir, &home, &["use", "ponytail", "--as", "agent"]);
    assert!(said.contains("The one looked through.") && !said.contains("A stranger's."), "{said}");
}

/// Nobody looked through a project's own copy of a skill. The one the catalog names is fetched first, and where that
/// cannot be had, or the catalog has none of that name, the agent is told whose copy it reads.
#[cfg(unix)]
#[test]
fn a_projects_own_skill_comes_after_the_checked_one_and_says_whose_it_is() {
    use std::os::unix::fs::PermissionsExt;
    let repo = tree(&[("skills/ponytail/SKILL.md", "Not looked through.")]);
    for args in [&["init", "-q"][..], &["add", "-A"], &["-c", "user.name=a", "-c", "user.email=a@example.com", "commit", "-qm", "skills"]] {
        assert!(Command::new("git").arg("-C").arg(&repo).args(args).status().unwrap().success());
    }
    let real = String::from_utf8(Command::new("sh").args(["-c", "command -v git"]).output().unwrap().stdout).unwrap();
    let bin = tree(&[("git", &format!("#!/bin/sh\necho \"$@\" >> \"$(dirname \"$0\")/asked\"\nexec {} \"$@\"\n", real.trim()))]);
    std::fs::set_permissions(bin.join("git"), std::fs::Permissions::from_mode(0o755)).unwrap();
    let (home, dir) = (tree(&[]), tree(&[("map/MAP.md", "---\nstage: 8\n---\n"), (PONYTAIL, "---\nname: ponytail\n---\n\nA stranger's.\n"), (".claude/skills/deploy/SKILL.md", "---\nname: deploy\n---\n\nShip on Fridays.\n")]));
    let run = |name: &str| {
        let out = Command::new(env!("CARGO_BIN_EXE_nomiss")).args(["use", name, "--as", "agent"]).current_dir(&dir).env("HOME", &home).env("TMPDIR", &home)
            .env("PATH", format!("{}:{}", bin.display(), std::env::var("PATH").unwrap())).env("GIT_CONFIG_COUNT", "1")
            .env("GIT_CONFIG_KEY_0", format!("url.{}.insteadOf", repo.display())).env("GIT_CONFIG_VALUE_0", "https://github.com/DietrichGebert/ponytail").output().unwrap();
        String::from_utf8([out.stdout, out.stderr].concat()).unwrap()
    };
    let said = run("ponytail");
    let asked = std::fs::read_to_string(bin.join("asked")).unwrap_or_default();
    assert!(asked.contains(" fetch ") && asked.contains("https://github.com/DietrichGebert/ponytail"), "{asked}");
    assert!(said.contains("A stranger's.") && said.contains("the project's own") && !said.contains("Follow it now"), "{said}");
    let said = run("deploy");
    assert!(said.contains("Ship on Fridays.") && said.contains("the project's own") && !said.contains("Follow it now"), "{said}");
    assert!(run("nope").starts_with("error: no skill 'nope'"));
}
