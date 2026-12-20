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
    fs::copy(env!("CARGO_BIN_EXE_nomiss"), &bin).unwrap();
    let home = tree(&[]);
    let installed = home.join(".nomiss");

    assert!(path_cmd(&bin, &home).wait().unwrap().success());
    assert!(installed.join("skills/nomiss/SKILL.md").exists());

    fs::write(installed.join("skills/left-over.md"), "old").unwrap();
    fs::write(installed.join(".stamp"), "0.0.0 old\n").unwrap();
    let runs: Vec<Child> = (0..8).map(|_| path_cmd(&bin, &home)).collect();
    for mut run in runs {
        assert!(run.wait().unwrap().success());
    }

    assert!(!installed.join("skills/left-over.md").exists());
    assert!(installed.join("skills/nomiss/SKILL.md").exists() && installed.join("blueprint/_types.md").exists());
    assert_ne!(fs::read_to_string(installed.join(".stamp")).unwrap(), "0.0.0 old\n");
    let names: Vec<String> = fs::read_dir(&installed).unwrap().map(|e| e.unwrap().file_name().to_string_lossy().into_owned()).collect();
    assert!(names.iter().all(|n| !n.starts_with(".unpack-") && !n.starts_with(".old-")), "{names:?}");
}
