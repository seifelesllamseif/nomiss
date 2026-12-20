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
fn an_unknown_command_is_an_error() {
    assert_eq!(run(args(&["nope"])), 2);
}

#[test]
fn short_aliases_run_their_command() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 1\ntypes: [web]\nfeatures: []", "\n# demo\n"))]);
    let dir = dir.to_str().unwrap();
    assert_eq!(run(args(&["c", dir])), run(args(&["check", dir])));
    assert_ne!(run(args(&["c", dir])), 2);
}
