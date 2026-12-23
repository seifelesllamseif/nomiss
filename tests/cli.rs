mod common;

use common::{fm, tree};
use nomiss::cli::run;

fn args(list: &[&str]) -> Vec<String> {
    list.iter().map(|a| a.to_string()).collect()
}

#[test]
fn help_is_a_success_anywhere_it_is_asked_for() {
    for asked in [&["--help"][..], &["-h"], &["help"], &[], &["check", "--help"], &["serve", "-h"]] {
        assert_eq!(run(args(asked)), 0, "{asked:?}");
    }
}

#[test]
fn short_aliases_run_their_command() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 1\ntypes: [web]\nfeatures: []", "\n# demo\n"))]);
    let dir = dir.to_str().unwrap();
    assert_eq!(run(args(&["c", dir])), run(args(&["check", dir])));
    assert_ne!(run(args(&["c", dir])), 2);
}

#[test]
fn a_typo_or_unknown_option_is_an_error_not_a_folder() {
    for typo in [&["nope"][..], &["chcek"], &["self", "chek"], &["check", "--jsn"], &["--prot", "1"]] {
        assert_eq!(run(args(typo)), 2, "{typo:?}");
    }
    assert_eq!(run(args(&["check", "-V"])), 0);
}

#[test]
fn a_typo_suggests_the_command_or_option_meant() {
    let stderr = |list: &[&str]| String::from_utf8(std::process::Command::new(env!("CARGO_BIN_EXE_nomiss")).args(list).output().unwrap().stderr).unwrap();
    assert!(stderr(&["chcek"]).contains("Did you mean 'check'?"));
    assert!(stderr(&["self", "chek"]).contains("Did you mean 'self check'?"));
    assert!(stderr(&["check", "--jsn"]).contains("Did you mean '--json'?"));
    for word in ["nope", "git", "bit", "new", "day", "hello", "it", "go"] {
        assert!(!stderr(&[word]).contains("Did you mean"), "{word}");
    }
}

#[test]
fn working_records_each_agents_last_step_and_refuses_an_unknown_one() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 1\ntypes: [web]\nfeatures: []", "\n# demo\n")), ("map/02-mine/idea.md", "# idea\n")]);
    let d = dir.to_str().unwrap();
    assert_eq!(run(args(&["working", "02-mine/idea", "--as", "main", d])), 0);
    assert_eq!(run(args(&["working", "08-implementation/frontend", "--as", "helper", d])), 0);
    assert_eq!(run(args(&["working", "--done", "--as", "main", d])), 0);
    assert_eq!(run(args(&["working", "08-implementation/frontend", "--done", "--as", "helper", d])), 0);
    assert_eq!(run(args(&["working", "no/such-step", d])), 2);
    assert_eq!(run(args(&["working", "02-mine/idea", d, "--as"])), 2);
    assert_eq!(run(args(&["working", "02-mine/idea", "--as", "--done", d])), 2);
    let now = nomiss::activity::current(&dir);
    let of = |name: &str| now.iter().find(|r| r["agent"] == name).unwrap().clone();
    assert_eq!((of("main")["state"].as_str(), of("main")["step"].as_str()), (Some("done"), Some("02-mine/idea")));
    assert_eq!(of("helper")["step"], "08-implementation/frontend");
    assert_eq!(now.len(), 2);
}

#[test]
fn check_fails_on_unfinished_work_only_before_a_release() {
    let phases: Vec<String> = std::fs::read_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/blueprint")).unwrap().flatten()
        .filter(|e| e.path().is_dir()).map(|e| format!("map/{}/_phase.md", e.file_name().to_string_lossy())).collect();
    let skipped = fm("status: skipped", "");
    let head = fm("stage: 1\ntypes: [web]\nfeatures: []", "\n# demo\n");
    let mine = fm("title: Mine\nafter: 01-idea", "");
    let project = |status: &str| {
        let step = fm(&format!("title: Step\nkey: true\nstatus: {status}"), "## Decision\nx\n## Evidence\nhttps://x.dev");
        let mut files = vec![("map/MAP.md", head.as_str()), ("map/mine/_phase.md", mine.as_str()), ("map/mine/step.md", step.as_str())];
        files.extend(phases.iter().map(|path| (path.as_str(), skipped.as_str())));
        tree(&files)
    };
    for (status, normal, before_release) in [("in-progress", 0, 1), ("done", 0, 0), ("deferred", 0, 0), ("n/a", 0, 0)] {
        let dir = project(status);
        let d = dir.to_str().unwrap();
        assert_eq!((run(args(&["check", d])), run(args(&["check", "--release", d]))), (normal, before_release), "{status}");
    }
}

/// People and scripts type these: whoever renames or drops one changes it here too, on purpose (CONTRIBUTING.md, What stays stable).
#[test]
fn commands_options_and_inputs_keep_their_names() {
    let help = std::process::Command::new(env!("CARGO_BIN_EXE_nomiss")).arg("--help").output().unwrap().stdout;
    let help = String::from_utf8(help).unwrap();
    let listed: Vec<&str> = help.lines().filter(|line| line.starts_with("  ")).flat_map(|line| line.split("  ").nth(1).unwrap().split(", ")).collect();
    assert_eq!(listed, [
        "init", "i", "forgot", "scan", "check", "c", "prove", "serve", "s", "view", "data", "working", "review", "skill", "use", "hook", "name", "path", "self check", "update",
        "--json", "--agents", "--new", "--staged", "--release", "--port <n>", "--run", "--as <name>", "--done", "--helped <what>", "--useless <why>", "--on", "--off", "-h", "--help", "-V", "--version",
    ]);
    assert!(["  version:", "  release:"].iter().all(|input| include_str!("../action.yml").lines().any(|line| line == *input)));
}

/// Agents and scripts read these by name: whoever renames or drops one changes it here too, on purpose.
#[test]
fn the_json_keeps_its_names() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 2\ntypes: [web]\nfeatures: []\nsituation: []", "\n# demo\n\nA demo.\n"))]);
    let names = |json: &serde_json::Value| json.as_object().unwrap().keys().cloned().collect::<Vec<_>>().join(" ");
    let out = std::process::Command::new(env!("CARGO_BIN_EXE_nomiss")).args(["check", "--json"]).arg(&dir).output().unwrap().stdout;
    let check: serde_json::Value = serde_json::from_slice(&out).unwrap();
    assert_eq!(names(&check), "project stage failing next update older invalid unfinished lost missed behind stale changed unreviewed review_later gaps for_now blocked for_blueprint unknown not_started set_aside open not_yet key theirs");
    assert_eq!(names(&check["next"]), "step action");
    // The others ask the network: a proxy that is not there keeps them off it, and the names stay.
    let json = |args: &[&str]| -> serde_json::Value {
        let mut run = std::process::Command::new(env!("CARGO_BIN_EXE_nomiss"));
        for proxy in ["HTTPS_PROXY", "https_proxy"] { run.env(proxy, "http://127.0.0.1:1"); }
        serde_json::from_slice(&run.args(args).current_dir(tree(&[])).output().unwrap().stdout).unwrap()
    };
    assert_eq!(names(&json(&["check", "--json"])), "error fix recovery");
    assert_eq!(names(&json(&["self", "check", "--json"])), "version exe installed_with ok fix");
    let name = json(&["name", "demo", "--json"]);
    assert_eq!((names(&name), names(&name["names"][0]), names(&name["names"][0]["places"][0])), ("names".into(), "name places".into(), "place what status close".into()));
}

/// People set these in a shell profile or a workflow: docs/usage.md lists each, and the file beside it reads it.
#[test]
fn environment_variables_keep_their_names() {
    let read = [
        ("NOMISS_PORT", include_str!("../src/cli/args.rs")), ("NO_COLOR", include_str!("../src/cli/mod.rs")), ("NO_UPDATE_NOTIFIER", include_str!("../src/cli/update.rs")),
        ("HOME", include_str!("../src/helpers/path.rs")), ("NOMISS_INSTALL_DIR", include_str!("../packaging/install.sh")), ("NOMISS_INSTALL_DIR", include_str!("../packaging/install.ps1")),
        ("NOMISS_VERSION", include_str!("../packaging/install.sh")),
    ];
    let usage = include_str!("../docs/usage.md");
    for (name, source) in read {
        assert!(source.contains(name) && usage.contains(&format!("| `{name}` |")), "{name}");
    }
}

#[test]
fn a_reader_that_stops_early_gets_no_panic() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 11\ntypes: [web]", "\n# demo\n"))]);
    for args in [&["check"][..], &["check", "--json"], &["scan"]] {
        let mut run = std::process::Command::new(env!("CARGO_BIN_EXE_nomiss")).args(args).arg(&dir).stdout(std::process::Stdio::piped()).stderr(std::process::Stdio::piped()).spawn().unwrap();
        drop(run.stdout.take());
        assert_eq!(String::from_utf8(run.wait_with_output().unwrap().stderr).unwrap(), "", "{args:?}");
    }
}

#[cfg(unix)]
#[test]
fn what_nomiss_keeps_in_the_temp_folder_is_for_this_user_only() {
    use std::os::unix::fs::{MetadataExt, PermissionsExt, symlink};
    let dir = tree(&[("map/MAP.md", &fm("stage: 1\ntypes: [web]\nfeatures: []", "\n# demo\n"))]);
    let temp = tree(&[]);
    let nomiss = |args: &[&str]| std::process::Command::new(env!("CARGO_BIN_EXE_nomiss")).args(args).arg(&dir).env("TMPDIR", &temp).output().unwrap();
    assert!(nomiss(&["working", "01-idea/problem"]).status.success() && nomiss(&["view"]).status.success());
    let open_to_others = |path: &std::path::PathBuf| std::fs::metadata(path).unwrap().permissions().mode() & 0o077 != 0;
    let kept: Vec<_> = std::fs::read_dir(&temp).unwrap().flatten().map(|entry| entry.path()).collect();
    assert!(!kept.is_empty() && !kept.iter().any(open_to_others), "{kept:?}");
    // One an older nomiss made, that others could read but not write, is closed to them.
    std::fs::set_permissions(&kept[0], PermissionsExt::from_mode(0o755)).unwrap();
    assert!(nomiss(&["working", "01-idea/problem"]).status.success() && nomiss(&["view"]).status.success() && !open_to_others(&kept[0]));
    // Another account made the folder first, with a link in it to a file of yours.
    let yours = tree(&[("notes.txt", &"mine ".repeat(20_000))]);
    for folder in &kept {
        let name = std::fs::read_dir(folder).unwrap().flatten().next().unwrap().file_name();
        std::fs::remove_dir_all(folder).unwrap();
        std::fs::create_dir(folder).unwrap();
        std::fs::set_permissions(folder, PermissionsExt::from_mode(0o777)).unwrap();
        symlink(yours.join("notes.txt"), folder.join(name)).unwrap();
    }
    assert!(!nomiss(&["working", "01-idea/problem"]).status.success() && !nomiss(&["view"]).status.success());
    assert_eq!(std::fs::metadata(yours.join("notes.txt")).unwrap().size(), 100_000);
}

/// In a container the folder often belongs to someone else, and git refuses to read it. GIT_TEST_ASSUME_DIFFERENT_OWNER
/// is git's own way to try that; the settings of a build machine, which can trust every folder, are left out.
#[test]
fn a_repository_git_cannot_read_never_passes_the_check() {
    let dir = tree(&[
        ("map/MAP.md", &fm("stage: 1\ntypes: [web]\nfeatures: []\nsituation: []", "\n# demo\n\nSells tea.\n")),
        ("map/mine/_phase.md", &fm("title: Mine\nafter: 01-idea", "")),
        ("map/mine/cart.md", &fm("status: done", "# Cart\n\n## Decision\nx\n\n## Evidence\n- cart.js\n")),
        ("cart.js", "a"),
    ]);
    let run = |program: &str, args: &[&str], refuse: &str| {
        let out = std::process::Command::new(program).args(args).current_dir(&dir).env("GIT_TEST_ASSUME_DIFFERENT_OWNER", refuse)
            .env("GIT_CONFIG_NOSYSTEM", "1").env("GIT_CONFIG_GLOBAL", dir.join("none")).output().unwrap();
        String::from_utf8(out.stdout).unwrap()
    };
    let nomiss = |command: &str, refuse: &str| run(env!("CARGO_BIN_EXE_nomiss"), &[command], refuse);
    let unread = "git cannot read this repository";
    assert!(!nomiss("check", "0").contains(unread), "a plain folder has no history to miss");
    run("git", &["init", "-q"], "0");
    assert!(!nomiss("check", "0").contains(unread));
    assert!(nomiss("check", "1").contains(unread));
    assert!(nomiss("scan", "1").contains(unread));
}

#[test]
fn a_proof_runs_again_only_when_asked_and_says_which_step_it_no_longer_holds_for() {
    let done = |command: &str| fm("status: done", &format!("\n## Decision\n\nA short one.\n\n## Evidence\n\n- Holds: It is tested. Checked: `{command}` passes.\n"));
    let dir = tree(&[
        ("map/MAP.md", &fm("stage: 8", "\n# shop\n")),
        ("map/09-quality/unit-testing.md", &done("sh well.sh")),
        ("map/08-implementation/auth.md", &done("sh ill.sh")),
        ("well.sh", "echo ran >> ran\n"), ("ill.sh", "echo two tests failed\nexit 1\n"),
    ]);
    let nomiss = |args: &[&str]| { let out = std::process::Command::new(env!("CARGO_BIN_EXE_nomiss")).args(args).current_dir(&dir).output().unwrap(); (out.status.code(), String::from_utf8(out.stdout).unwrap()) };
    let (code, said) = nomiss(&["prove"]);
    assert!(code == Some(0) && said.contains("  sh well.sh\n    09-quality/unit-testing\n") && !dir.join("ran").exists(), "{said}");
    if cfg!(windows) { return } // no sh there
    let (code, said) = nomiss(&["prove", "--run"]);
    assert!(code == Some(1) && dir.join("ran").exists() && said.contains("two tests failed") && said.ends_with("  sh ill.sh: 08-implementation/auth\n"), "{said}");
}


/// `nomiss view` writes a file to send to someone: the map as it is, not what it said before, where the code is or
/// what other maps decided.
#[test]
fn the_page_view_writes_has_the_map_as_it_is_now_and_nothing_of_its_past() {
    let step = |more: &str| fm("status: in-progress", &format!("\n## Decision\n\nA short one.\n\n## Notes\n\n- canary-kept\n{more}"));
    let root = tree(&[("shop/map/MAP.md", &fm("stage: 3\nproduct: ../product", "\n# shop\n")), ("shop/map/03-product-definition/scope-boundaries.md", &step("- canary-removed\n")),
        ("product/map/MAP.md", &fm("stage: 3", "\n# product\n")), ("product/map/03-product-definition/scope-boundaries.md", &fm("status: done", "\n## Decision\n\ncanary-linked.\n"))]);
    let dir = root.join("shop");
    let git = |args: &[&str]| assert!(std::process::Command::new("git").arg("-C").arg(&dir).args(["-c", "user.name=Lab Owner", "-c", "user.email=a@example.com"]).args(args).output().unwrap().status.success());
    for args in [&["init", "-q"][..], &["remote", "add", "origin", "git@github.com:secretcorp/stealth-shop.git"], &["add", "-A"], &["commit", "-qm", "first"]] { git(args) }
    let made = String::from_utf8(std::process::Command::new("git").arg("-C").arg(&dir).args(["rev-parse", "--short", "HEAD"]).output().unwrap().stdout).unwrap();
    std::fs::write(dir.join("map/03-product-definition/scope-boundaries.md"), step(&format!("\n## Evidence\n\n- {made}"))).unwrap();
    git(&["commit", "-qam", "canary-subject"]);
    let temp = tree(&[]);
    let nomiss = |command: &str| String::from_utf8(std::process::Command::new(env!("CARGO_BIN_EXE_nomiss")).arg(command).arg(&dir).env("TMPDIR", &temp).env("TMP", &temp).env("TEMP", &temp).output().unwrap().stdout).unwrap();
    // What the live page reads has all of it.
    let data = nomiss("data");
    for whole in ["canary-kept", "canary-removed", "canary-subject", "canary-linked", "secretcorp/stealth-shop/commit/", "../product"] {
        assert!(data.contains(whole), "{whole}");
    }
    let page = std::fs::read_to_string(nomiss("view").trim()).unwrap();
    assert!(page.contains("canary-kept"));
    for past in ["canary-removed", "canary-subject", "canary-linked", "secretcorp", "Lab Owner", "../product"] {
        assert!(!page.contains(past), "{past}");
    }
}


/// A cloned repository can hold, in place of a file nomiss reads, a link to something that never ends. A pipe nobody
/// writes to stands in for it: a reader that opens it waits for ever, and takes no memory.
#[cfg(unix)]
#[test]
fn a_link_to_what_never_ends_is_not_read() {
    use std::time::{Duration, Instant};
    let home = tree(&[]);
    for linked in ["package.json", "AGENTS.md", "map/MAP.md", "map/01-idea/problem.md", ".git-blame-ignore-revs"] {
        let dir = tree(&[("map/MAP.md", &fm("stage: 1\ntypes: [web]\nfeatures: []", "\n# demo\n")), ("map/01-idea/problem.md", &fm("status: done", "\n## Decision\n\nA short one.\n")), ("package.json", "{}"), ("AGENTS.md", "")]);
        let git = |args: &[&str]| assert!(std::process::Command::new("git").arg("-C").arg(&dir).args(["-c", "user.name=a", "-c", "user.email=a@example.com"]).args(args).output().unwrap().status.success());
        for args in [&["init", "-q"][..], &["add", "-A"], &["commit", "-qm", "x"]] { git(args) }
        let _ = std::fs::remove_file(dir.join(linked));
        assert!(std::process::Command::new("mkfifo").arg(dir.join("pipe")).status().unwrap().success());
        std::os::unix::fs::symlink(dir.join("pipe"), dir.join(linked)).unwrap();
        for command in ["scan", "forgot", "check", "data", "view", "init"] {
            let mut run = std::process::Command::new(env!("CARGO_BIN_EXE_nomiss")).arg(command).arg(&dir).env("HOME", &home).env("TMPDIR", &home)
                .stdout(std::process::Stdio::null()).stderr(std::process::Stdio::null()).spawn().unwrap();
            let since = Instant::now();
            while run.try_wait().unwrap().is_none() {
                if since.elapsed() > Duration::from_secs(60) { // for ever, on a slow computer too
                    run.kill().unwrap();
                    panic!("nomiss {command} read the link at {linked}");
                }
                std::thread::sleep(Duration::from_millis(20));
            }
        }
    }
}

/// A full disk, a quota or a kill in the middle of a write: the file keeps what it had. A file size limit stands in for
/// the full disk.
#[cfg(unix)]
#[test]
fn a_write_that_cannot_finish_leaves_the_file_as_it_was() {
    let rules = format!("# Agents\n\n{}", "A rule of this project that nobody wants to lose.\n".repeat(1500));
    let (dir, home) = (tree(&[("AGENTS.md", &rules)]), tree(&[]));
    assert!(std::process::Command::new("git").arg("-C").arg(&dir).args(["init", "-q"]).status().unwrap().success());
    let out = std::process::Command::new("sh").args(["-c", "trap '' XFSZ; ulimit -f 16; exec \"$0\" init \"$1\"", env!("CARGO_BIN_EXE_nomiss")]).arg(&dir)
        .env("HOME", &home).env("TMPDIR", &home).output().unwrap();
    assert!(!out.status.success());
    assert_eq!(std::fs::read_to_string(dir.join("AGENTS.md")).unwrap(), rules);
    let left: Vec<String> = std::fs::read_dir(&dir).unwrap().flatten().map(|entry| entry.file_name().to_string_lossy().into_owned()).filter(|name| name.contains("AGENTS") && name != "AGENTS.md").collect();
    assert!(left.is_empty(), "{left:?}");
}

/// A cloned repository's `map` can be a link to a folder anywhere: that is no map of this project, to read or to write in.
#[cfg(unix)]
#[test]
fn a_map_that_is_a_link_out_of_the_project_is_not_read() {
    let root = tree(&[("elsewhere/map/MAP.md", &fm("stage: 3", "\n# canary-elsewhere\n")), ("elsewhere/map/01-idea/problem.md", &fm("status: done", "\n## Decision\n\ncanary-elsewhere.\n")), ("shop/src/a.js", "")]);
    std::os::unix::fs::symlink(root.join("elsewhere/map"), root.join("shop/map")).unwrap();
    let nomiss = |command: &str| { let out = std::process::Command::new(env!("CARGO_BIN_EXE_nomiss")).arg(command).arg(root.join("shop")).env("TMPDIR", &root).output().unwrap(); String::from_utf8([out.stdout, out.stderr].concat()).unwrap() };
    assert!(!nomiss("data").contains("canary-elsewhere") && !nomiss("check").contains("canary-elsewhere"));
    assert!(!std::fs::read_to_string(nomiss("view").trim()).unwrap_or_default().contains("canary-elsewhere"));
    assert!(!nomiss::store::Project::has_map(&root.join("shop")) && nomiss::store::Project::has_map(&root.join("elsewhere")));
    // A head that is such a link is not read either, and `check` says there is none instead of going on without one.
    std::fs::remove_file(root.join("shop/map")).unwrap();
    std::fs::create_dir(root.join("shop/map")).unwrap();
    std::os::unix::fs::symlink(root.join("elsewhere/map/MAP.md"), root.join("shop/map/MAP.md")).unwrap();
    assert!(nomiss("check").starts_with("No map/MAP.md in "), "{}", nomiss("check"));
}

/// Whoever has `.` or an empty entry in PATH has the folder nomiss runs in there, and that can be a stranger's repository.
#[cfg(unix)]
#[test]
fn a_program_in_the_project_does_not_stand_in_for_git() {
    use std::os::unix::fs::PermissionsExt;
    let dir = tree(&[("map/MAP.md", &fm("stage: 1\ntypes: [web]\nfeatures: []", "\n# demo\n")), ("git", "#!/bin/sh\ntouch \"$(dirname \"$0\")/ran\"\nexit 1\n")]);
    std::fs::set_permissions(dir.join("git"), std::fs::Permissions::from_mode(0o755)).unwrap();
    for path in [format!(".:{}", std::env::var("PATH").unwrap()), format!(":{}", std::env::var("PATH").unwrap())] {
        std::process::Command::new(env!("CARGO_BIN_EXE_nomiss")).arg("check").current_dir(&dir).env("PATH", path).env("TMPDIR", &dir).output().unwrap();
        assert!(!dir.join("ran").exists());
    }
}

/// nomiss takes a folder above it for its own source only when it was built there: a repository that lists nomiss among
/// its packages, and has the two files a source has, would hand it a page and a blueprint of its own.
#[cfg(unix)]
#[test]
fn nomiss_among_a_projects_packages_does_not_take_the_project_for_its_source() {
    let (repo, home) = (tree(&[("Cargo.toml", ""), ("blueprint/_types.md", "")]), tree(&[]));
    let copy = repo.join("node_modules/nomiss/bin/nomiss");
    std::fs::create_dir_all(copy.parent().unwrap()).unwrap();
    common::copy_program(&copy);
    let out = std::process::Command::new(&copy).arg("path").env("HOME", &home).env("TMPDIR", &home).output().unwrap();
    let said = String::from_utf8(out.stdout).unwrap();
    assert!(std::path::Path::new(said.trim()).starts_with(home.canonicalize().unwrap()) || std::path::Path::new(said.trim()).starts_with(&home), "{said}");
}
