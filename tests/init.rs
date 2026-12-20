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
