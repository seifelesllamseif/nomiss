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
fn check_sums_up_the_phases_not_reached() {
    let (home, dir) = (tree(&[]), tree(&[]));
    init(&dir, &home);
    let out = Command::new(env!("CARGO_BIN_EXE_nomiss")).arg("check").arg(&dir).env("HOME", &home).output().unwrap();
    let text = String::from_utf8(out.stdout).unwrap();
    let rest = &text[text.find("NOT STARTED (").expect(&text)..];
    let block: Vec<&str> = rest.lines().take_while(|l| !l.is_empty()).collect();
    assert!(block.len() <= 6 && block.iter().skip(1).all(|l| !l.contains('/') || l.contains("--json")), "{rest}");
}
