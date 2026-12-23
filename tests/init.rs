mod common;

use common::tree;
use std::fs;
use std::process::Command;

fn init(dir: &std::path::Path, home: &std::path::Path) {
    let status = Command::new(env!("CARGO_BIN_EXE_nomiss")).arg("init").arg(dir).env("HOME", home).output().unwrap().status;
    assert!(status.success());
}

#[test]
fn pointer_line_keeps_the_file_line_endings() {
    let home = tree(&[]);
    let dir = tree(&[("AGENTS.md", "# Agents\r\n\r\nUse pnpm.\r\n")]);
    init(&dir, &home);
    let once = fs::read(dir.join("AGENTS.md")).unwrap();
    let text = String::from_utf8(once.clone()).unwrap();
    assert!(text.starts_with("# Agents\r\n\r\nUse pnpm.\r\n\r\nThis project keeps a nomiss map"));
    assert!(text.ends_with(".\r\n") && !text.replace("\r\n", "").contains('\n'));
    init(&dir, &home);
    assert_eq!(fs::read(dir.join("AGENTS.md")).unwrap(), once);
}

#[test]
fn pointer_line_in_a_plain_file() {
    let home = tree(&[]);
    let dir = tree(&[("CLAUDE.md", "# Claude")]);
    init(&dir, &home);
    let text = fs::read_to_string(dir.join("CLAUDE.md")).unwrap();
    assert!(text.starts_with("# Claude\n\nThis project keeps a nomiss map") && text.ends_with(".\n") && !text.contains('\r'));
}

#[test]
fn a_file_it_cannot_read_is_left_alone() {
    let home = tree(&[]);
    let dir = tree(&[]);
    let utf16: Vec<u8> = "\u{feff}# Agents\n\nUse tabs.\n".encode_utf16().flat_map(u16::to_le_bytes).collect();
    fs::write(dir.join("AGENTS.md"), &utf16).unwrap();
    let out = Command::new(env!("CARGO_BIN_EXE_nomiss")).arg("init").arg(&dir).env("HOME", &home).output().unwrap();
    assert!(!out.status.success());
    assert_eq!(fs::read(dir.join("AGENTS.md")).unwrap(), utf16);
}

#[test]
fn a_repo_inside_a_mapped_folder_gets_its_own_map() {
    let home = tree(&[]);
    let outer = tree(&[("map/MAP.md", "---\nstage: 1\n---\n"), ("inner/.git", "gitdir: elsewhere\n")]);
    let inner = outer.join("inner");
    let out = Command::new(env!("CARGO_BIN_EXE_nomiss")).arg("init").current_dir(&inner).env("HOME", &home).output().unwrap();
    assert!(out.status.success());
    assert!(inner.join("map/MAP.md").exists());
}

#[test]
fn the_skill_is_linked_on_a_fresh_machine() {
    let home = tree(&[]);
    init(&tree(&[]), &home);
    assert!(fs::symlink_metadata(home.join(".agents/skills/nomiss")).is_ok());
    assert!(!home.join(".claude").exists(), "no Claude Code, no ~/.claude made");
    let home = tree(&[(".claude/settings.json", "{}")]);
    init(&tree(&[]), &home);
    assert!(fs::symlink_metadata(home.join(".claude/skills/nomiss")).is_ok());
}

#[test]
fn a_new_map_asks_one_thing_and_then_sums_up_the_phases_not_reached() {
    let (home, dir) = (tree(&[]), tree(&[]));
    init(&dir, &home);
    let check = || String::from_utf8(Command::new(env!("CARGO_BIN_EXE_nomiss")).arg("check").arg(&dir).env("HOME", &home).output().unwrap().stdout).unwrap();
    let text = check();
    assert!(!text.contains("MISSED") && !text.contains("NOT STARTED") && text.contains("NEXT: MAP\n  fix map/MAP.md: not answered yet; run nomiss scan"), "{text}");
    let head = dir.join("map/MAP.md");
    fs::write(&head, fs::read_to_string(&head).unwrap().replace("situation: ask", "situation: []")).unwrap();
    let text = check();
    let rest = &text[text.find("NOT STARTED (").expect(&text)..];
    let block: Vec<&str> = rest.lines().take_while(|l| !l.is_empty()).collect();
    assert!(block.len() <= 6 && block.iter().skip(1).all(|l| !l.contains('/') || l.contains("--json")), "{rest}");
}

#[test]
fn an_agent_on_a_new_map_decides_by_itself_once_it_says_what_the_project_is() {
    let (home, dir) = (tree(&[]), tree(&[]));
    init(&dir, &home);
    let head = dir.join("map/MAP.md");
    let told = |from: &str, to: &str| {
        let text = fs::read_to_string(&head).unwrap();
        assert!(text.contains("\nauto: true ") && text.contains(from), "{text}");
        fs::write(&head, text.replace(from, to)).unwrap();
        let out = Command::new(env!("CARGO_BIN_EXE_nomiss")).args(["working", "all", "--as", "claude"]).current_dir(&dir).env("HOME", &home).output().unwrap();
        String::from_utf8(out.stdout).unwrap().contains("# Decide, do not ask")
    };
    assert!(!told("situation: ask", "situation: ask"), "nothing is known yet");
    assert!(!told("situation: ask", "situation: [users]"), "nobody said what it is");
    assert!(told("What this project is, in two or three sentences.", "A shop for bread."));
}

#[test]
fn every_part_of_the_project_points_at_the_map_and_someone_elses_skill_does_not() {
    let home = tree(&[]);
    let dir = tree(&[("AGENTS.md", "# Shop\n"), ("packages/api/AGENTS.md", "# API\n"), ("skills/pay/AGENTS.md", "# Pay\n"), ("skills/pay/SKILL.md", "")]);
    for args in [&["init", "-q"][..], &["add", "."]] {
        assert!(Command::new("git").arg("-C").arg(&dir).args(args).status().unwrap().success());
    }
    init(&dir, &home);
    let points = |file: &str| fs::read_to_string(dir.join(file)).unwrap().contains("keeps a nomiss map");
    assert!(points("AGENTS.md") && points("packages/api/AGENTS.md") && !points("skills/pay/AGENTS.md"));
}

#[test]
fn the_commit_hook_names_the_steps_a_commit_touches() {
    let home = tree(&[]);
    let dir = tree(&[
        ("map/MAP.md", "---\nstage: 7\nreview: all\n---\n"),
        ("map/07-foundations/tooling.md", "---\nstatus: done\n---\n## Decision\nx\n## Evidence\n- package.json\n"),
        ("package.json", "{}"),
        ("README.md", "x"),
    ]);
    let git = |args: &[&str]| Command::new("git").arg("-C").arg(&dir).args(["-c", "user.name=t", "-c", "user.email=t@t"]).args(args)
        .env("PATH", std::env::join_paths(std::iter::once(std::path::Path::new(env!("CARGO_BIN_EXE_nomiss")).parent().unwrap().to_path_buf()).chain(std::env::split_paths(&std::env::var_os("PATH").unwrap()))).unwrap())
        .output().unwrap();
    git(&["init", "-q", "-b", "main"]);
    // A hook the project already has keeps every line, and nomiss runs before an exit in it could skip it.
    fs::create_dir_all(dir.join(".git/hooks")).unwrap();
    fs::write(dir.join(".git/hooks/pre-commit"), "#!/bin/sh\r\nnpm run lint\r\nexit 0\r\n").unwrap();
    #[cfg(unix)]
    fs::set_permissions(dir.join(".git/hooks/pre-commit"), std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap();
    init(&dir, &home);
    init(&dir, &home);
    let hook = fs::read_to_string(dir.join(".git/hooks/pre-commit")).unwrap();
    assert!(hook.starts_with("#!/bin/sh\r\ncommand -v nomiss") && hook.ends_with("\r\nnpm run lint\r\nexit 0\r\n"), "{hook:?}");
    assert_eq!(hook.matches("nomiss check --staged").count(), 1);
    // Endings kept as they were; sh itself needs LF to run it, and the project has no npm here.
    fs::write(dir.join(".git/hooks/pre-commit"), hook.replace("npm run lint\r\n", "").replace("\r\n", "\n")).unwrap();

    git(&["add", "-A"]);
    assert!(git(&["commit", "-q", "-m", "start"]).status.success());
    fs::write(dir.join("package.json"), "{\"scripts\":{}}").unwrap();
    fs::write(dir.join("README.md"), "y").unwrap();
    git(&["add", "-A"]);
    let out = git(&["commit", "-q", "-m", "a script"]);
    let said = String::from_utf8_lossy(&out.stderr);
    assert!(out.status.success(), "the hook never blocks");
    assert!(said.contains("nomiss: this commit changes files") && said.contains("07-foundations/tooling: package.json") && said.contains("The others need no note"), "{said}");
    // The step committed with its code: nothing to say.
    fs::write(dir.join("package.json"), "{\"scripts\":{\"a\":\"b\"}}").unwrap();
    fs::write(dir.join("map/07-foundations/tooling.md"), "---\nstatus: done\n---\n## Decision\ny\n## Evidence\n- package.json\n").unwrap();
    git(&["add", "-A"]);
    assert!(!String::from_utf8_lossy(&git(&["commit", "-q", "-m", "with its step"]).stderr).contains("nomiss:"));
}

#[test]
fn a_map_in_a_subfolder_gets_a_hook_that_names_it() {
    let home = tree(&[]);
    let repo = tree(&[("web/package.json", "{}")]);
    Command::new("git").arg("-C").arg(&repo).args(["init", "-q"]).status().unwrap();
    init(&repo.join("web"), &home);
    let hook = fs::read_to_string(repo.join(".git/hooks/pre-commit")).unwrap();
    assert!(hook.starts_with("#!/bin/sh\n") && hook.contains("nomiss check --staged 'web';"), "{hook}");
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        assert!(fs::metadata(repo.join(".git/hooks/pre-commit")).unwrap().permissions().mode() & 0o111 != 0);
    }
}

#[cfg(unix)]
#[test]
fn init_writes_nothing_through_a_link_that_leaves_the_project() {
    let (home, yours) = (tree(&[]), tree(&[("notes.md", "mine\n")]));
    let run = |dir: &std::path::Path, args: &[&str]| Command::new(env!("CARGO_BIN_EXE_nomiss")).args(args).arg(dir).env("HOME", &home).output().unwrap();
    let link = |to: &std::path::Path, from: std::path::PathBuf| {
        fs::create_dir_all(from.parent().unwrap()).unwrap();
        std::os::unix::fs::symlink(to, from).unwrap();
    };
    // A cloned repository can hold a link to a file you have, or to one your shell would run once it exists.
    let cloned = tree(&[("package.json", "{\"name\": \"x\\ntouch pwned\"}")]);
    link(&yours.join(".zshenv"), cloned.join("map/MAP.md"));
    assert!(!run(&cloned, &["init"]).status.success());
    let cloned = tree(&[]);
    link(&yours.join("notes.md"), cloned.join("AGENTS.md"));
    link(&yours.join("settings.json"), cloned.join(".claude/settings.json"));
    let out = run(&cloned, &["init", "--agents"]);
    assert!(!out.status.success() && String::from_utf8_lossy(&out.stderr).contains("AGENTS.md left as it was"), "{out:?}");
    assert_eq!(fs::read_dir(&yours).unwrap().count(), 1);
    assert_eq!(fs::read_to_string(yours.join("notes.md")).unwrap(), "mine\n");
    // One agent file linked to the other in the same project is common, and fine.
    let ours = tree(&[("docs/AGENTS.md", "# Agents\n")]);
    link(std::path::Path::new("docs/AGENTS.md"), ours.join("CLAUDE.md"));
    init(&ours, &home);
    assert!(fs::read_to_string(ours.join("docs/AGENTS.md")).unwrap().contains("keeps a nomiss map"));
}

#[cfg(unix)]
#[test]
fn a_folder_with_an_apostrophe_can_still_commit() {
    let home = tree(&[]);
    let repo = tree(&[("bob's app/package.json", "{}")]);
    let git = |args: &[&str]| Command::new("git").arg("-C").arg(&repo).args(["-c", "user.name=t", "-c", "user.email=t@t.test"]).args(args).output().unwrap();
    git(&["init", "-q"]);
    init(&repo.join("bob's app"), &home);
    git(&["add", "."]);
    let out = git(&["commit", "-m", "x"]);
    assert!(out.status.success(), "{}", String::from_utf8_lossy(&out.stderr));
}
