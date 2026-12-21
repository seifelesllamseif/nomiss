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
