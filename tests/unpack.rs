mod common;

use common::tree;
use std::fs;
use std::path::Path;
use std::process::{Child, Command};

fn path_cmd(bin: &Path, home: &Path) -> Child {
    Command::new(bin).arg("path").env("HOME", home).env("USERPROFILE", home).stdout(std::process::Stdio::null()).spawn().unwrap()
}

#[test]
fn an_update_replaces_the_installed_copy_whole_even_when_runs_overlap() {
    let outside = tree(&[]);
    let bin = outside.join(Path::new(env!("CARGO_BIN_EXE_nomiss")).file_name().unwrap());
    common::copy_program(&bin);
    let home = tree(&[]);
    let installed = home.join(".nomiss");

    assert!(path_cmd(&bin, &home).wait().unwrap().success());
    assert!(installed.join("skills/nomiss/SKILL.md").exists());

    let skill = installed.join("skills/nomiss/SKILL.md");
    let released = fs::read(&skill).unwrap();
    fs::write(&skill, "my own notes").unwrap();
    assert_eq!(nomiss::assets::edited(&installed), ["skills/nomiss/SKILL.md"]);

    fs::write(installed.join("skills/left-over.md"), "old").unwrap();
    fs::write(installed.join(".stamp"), "0.0.0 old\n").unwrap();
    let runs: Vec<Child> = (0..8).map(|_| path_cmd(&bin, &home)).collect();
    for mut run in runs {
        assert!(run.wait().unwrap().success());
    }

    // A file someone put there is no part of the new copy, and is not lost either.
    assert!(!installed.join("skills/left-over.md").exists());
    assert_eq!(fs::read_to_string(installed.join("edits/skills/left-over.md")).unwrap(), "old");
    assert_eq!(fs::read(&skill).unwrap(), released);
    assert_eq!(fs::read_to_string(installed.join("edits/skills/nomiss/SKILL.md")).unwrap(), "my own notes");
    assert!(nomiss::assets::edited(&installed).is_empty());
    assert!(installed.join("skills/nomiss/SKILL.md").exists() && installed.join("blueprint/_types.md").exists());
    assert_ne!(fs::read_to_string(installed.join(".stamp")).unwrap(), "0.0.0 old\n");
    // Their licences ask for it: every copy carries the notices of what is inside, the crates and the page's packages.
    let notices = fs::read_to_string(installed.join("THIRD-PARTY.md")).unwrap();
    let crates = include_str!("../Cargo.lock").lines().filter_map(|line| line.strip_prefix("name = \"")?.strip_suffix('"')).filter(|name| *name != "nomiss");
    let missing: Vec<&str> = crates.filter(|name| !notices.contains(&format!("`{name}`"))).collect();
    assert!(missing.is_empty() && notices.contains("## react - "), "add these crates to THIRD-PARTY.md, each with its copyright line: {missing:?}");
    let names: Vec<String> = fs::read_dir(&installed).unwrap().map(|e| e.unwrap().file_name().to_string_lossy().into_owned()).collect();
    assert!(names.iter().all(|n| ![".unpack", ".old", ".lock"].contains(&n.as_str())), "{names:?}");
}

#[test]
fn an_update_that_ends_halfway_does_not_write_over_an_edit_it_kept() {
    let outside = tree(&[]);
    let bin = outside.join(Path::new(env!("CARGO_BIN_EXE_nomiss")).file_name().unwrap());
    common::copy_program(&bin);
    let home = tree(&[]);
    let installed = home.join(".nomiss");
    assert!(path_cmd(&bin, &home).wait().unwrap().success());

    // As an older nomiss left it: another file was released then, and someone changed it.
    let record = fs::read_to_string(installed.join(".files")).unwrap();
    let older: String = record.lines().map(|line| if line.ends_with("\tskills/nomiss/SKILL.md") { "0000000000000000\tskills/nomiss/SKILL.md\n".into() } else { format!("{line}\n") }).collect();
    fs::write(installed.join(".files"), older).unwrap();
    fs::write(installed.join("skills/nomiss/SKILL.md"), "my own notes").unwrap();
    fs::write(installed.join(".stamp"), "0.0.0 old\n").unwrap();

    // A folder where a file belongs stops it once the new folders are in place.
    let notices = installed.join("THIRD-PARTY.md");
    fs::remove_file(&notices).unwrap();
    fs::create_dir_all(notices.join("in the way")).unwrap();
    path_cmd(&bin, &home).wait().unwrap();
    assert_eq!(fs::read_to_string(installed.join(".stamp")).unwrap(), "0.0.0 old\n");
    fs::remove_dir_all(&notices).unwrap();

    assert!(path_cmd(&bin, &home).wait().unwrap().success());
    assert_ne!(fs::read_to_string(installed.join(".stamp")).unwrap(), "0.0.0 old\n");
    assert_eq!(fs::read_to_string(installed.join("edits/skills/nomiss/SKILL.md")).unwrap(), "my own notes");
}
