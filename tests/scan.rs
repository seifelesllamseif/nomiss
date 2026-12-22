mod common;

use common::tree;
use nomiss::scan::{Found, Scan, scan};
use std::path::Path;
use std::process::Command;

fn git(dir: &Path, args: &[&str]) {
    assert!(Command::new("git").arg("-C").arg(dir).args(args).output().unwrap().status.success(), "{args:?}");
}

fn read(files: &[(&str, &str)]) -> Scan {
    let dir = tree(files);
    git(&dir, &["init", "-q"]);
    scan(&dir).unwrap()
}

fn words(list: &[Found]) -> Vec<String> {
    list.iter().map(|found| format!("{}: {}", found.word, found.shown_by)).collect()
}

#[test]
fn every_finding_names_the_file_that_shows_it() {
    let shop = read(&[
        ("package.json", r#"{"private": true, "bin": "x.js", "dependencies": {"next": "1", "@stripe/stripe-js": "1"}}"#),
        ("app/api/orders/route.ts", "export const POST = 1"),
        ("app/login.ts", "await client.auth.signUp({ email })"),
        ("requirements.txt", "# tools\nopenai>=1\n"),
        ("functions/pay/handler.ts", "verify(Deno.env.get('PAY_WEBHOOK_SECRET'))"),
    ]);
    assert_eq!(words(&shop.types), ["web: package.json: next"]);
    assert_eq!(words(&shop.features), ["backend: app/api/orders/route.ts", "accounts: app/login.ts", "payments: package.json: @stripe/stripe-js", "llm: requirements.txt: openai", "webhooks: functions/pay/handler.ts: WEBHOOK_SECRET"]);
}

#[test]
fn a_server_and_a_place_for_data_are_told_apart() {
    let features = |files: &[(&str, &str)]| read(files).features.iter().map(|found| found.word).collect::<Vec<_>>();
    assert_eq!(features(&[("package.json", r#"{"private": true, "dependencies": {"pg": "1"}}"#)]), ["backend", "database"]);
    assert_eq!(features(&[("pubspec.yaml", "dependencies:\n  sqflite: ^2.0.0\n")]), ["database"]);
    assert_eq!(features(&[("package.json", r#"{"private": true, "dependencies": {"express": "1"}}"#)]), ["backend"]);
}

#[test]
fn tests_samples_and_installed_code_are_not_the_project() {
    let library = read(&[
        (".gitignore", "node_modules\n"),
        ("package.json", r#"{"files": ["lib"], "devDependencies": {"stripe": "1", "react-dom": "1"}}"#),
        ("node_modules/x/package.json", r#"{"dependencies": {"electron": "1"}}"#),
        ("examples/shop/package.json", r#"{"dependencies": {"next": "1", "resend": "1"}}"#),
        ("lib/send.test.ts", "fetch('https://api.openai.com')"),
        ("docs/index.html", "<p>"),
        ("skills/pay/SKILL.md", ""),
        ("skills/pay/starter/package.json", r#"{"dependencies": {"next": "1"}}"#),
        ("skills/pay/scripts/charge.py", "post('https://api.stripe.com')"),
    ]);
    assert_eq!((words(&library.types), words(&library.features)), (vec!["library: package.json".to_string()], vec![]));
}

#[test]
fn a_command_an_app_and_a_page_are_told_apart() {
    let types = |files: &[(&str, &str)]| read(files).types.iter().map(|found| found.word).collect::<Vec<_>>();
    assert_eq!(types(&[("Cargo.toml", "[package]\nname = \"x\"\n[dependencies]\nregex = \"1\"\n"), ("src/main.rs", "")]), ["cli"]);
    assert_eq!(types(&[("Cargo.toml", "[package]\nname = \"x\"\n[dependencies]\naxum = \"1\"\n"), ("src/main.rs", "")]), ["service"]);
    assert_eq!(types(&[("src-tauri/Cargo.toml", "[dependencies]\ntauri = \"2\"\n"), ("src-tauri/src/main.rs", ""), ("package.json", r#"{"dependencies": {"react-dom": "1"}}"#)]), ["desktop"]);
    assert_eq!(types(&[("pubspec.yaml", "dependencies:\n  flutter:\n    sdk: flutter\n"), ("macos/Runner.xcodeproj/project.pbxproj", "SDKROOT = macosx;")]), ["mobile"]);
    assert_eq!(types(&[("index.html", "<p>")]), ["web"]);
    assert!(types(&[("notes.md", "Try stripe.")]).is_empty());
}

#[test]
fn one_person_under_two_names_is_one_and_a_bot_is_none() {
    let dir = tree(&[]);
    git(&dir, &["init", "-q"]);
    let commit_to = |file: &str, name: &str, address: &str, times: usize| for _ in 0..times {
        let file = dir.join(file);
        std::fs::create_dir_all(file.parent().unwrap()).unwrap();
        std::fs::write(&file, std::fs::read_to_string(&file).unwrap_or_default() + name).unwrap();
        git(&dir, &["add", "."]);
        git(&dir, &["-c", &format!("user.name={name}"), "-c", &format!("user.email={address}"), "commit", "-q", "-m", "x"]);
    };
    let commit = |name: &str, address: &str, times: usize| commit_to("log.txt", name, address, times);
    let people = || scan(&dir).unwrap().people;
    commit("Sam Lee", "sam@home.test", 3);
    commit("samlee", "sam@work.test", 2);
    commit("Sam", "7+samlee@users.noreply.github.com", 3);
    commit("dependabot[bot]", "49699333+dependabot[bot]@users.noreply.github.com", 4);
    commit("Kim", "kim@home.test", 2);
    commit_to("skills/pay/SKILL.md", "Lou", "lou@home.test", 3);
    assert_eq!(people(), 1);
    commit("Kim", "kim@home.test", 1);
    assert_eq!(people(), 2);
}

#[test]
fn the_command_reads_the_code_then_asks_only_what_it_cannot_know() {
    let dir = tree(&[("package.json", r#"{"private": true, "dependencies": {"next": "1"}}"#)]);
    let out = || String::from_utf8(Command::new(env!("CARGO_BIN_EXE_nomiss")).arg("scan").arg(&dir).output().unwrap().stdout).unwrap();
    let outside = out();
    assert!(outside.contains("not in a git repository") && outside.contains("Keep them all, or only those that fit this project?") && outside.contains("2. How far along is it?") && outside.contains("6. Who builds it?"), "{outside}");
    git(&dir, &["init", "-q"]);
    let text = out();
    assert!(text.contains("web: package.json: next") && text.contains("types: [web]") && text.contains("features: []") && !text.contains("without:"), "{text}");
    // What each word means is said here, so nobody has to open the file that defines them.
    assert!(text.contains("    accounts: people or client apps sign in") && !text.contains("mobile: "), "{text}");
    // A form's server function: the head says at once that there is no data behind it, or asks for the word.
    std::fs::create_dir_all(dir.join("app/api/join")).unwrap();
    std::fs::write(dir.join("app/api/join/route.ts"), "").unwrap();
    assert!(out().contains("features: [backend]\n  without: [database]"));
}

#[test]
fn the_readers_own_git_settings_do_not_change_what_is_found() {
    let dir = tree(&[("src/pay.ts", "fetch('https://api.stripe.com')")]);
    git(&dir, &["init", "-q"]);
    for (key, value) in [("color.ui", "always"), ("color.grep", "always"), ("grep.lineNumber", "true"), ("grep.column", "true"), ("submodule.recurse", "true")] {
        git(&dir, &["config", key, value]);
        assert_eq!(words(&scan(&dir).unwrap().features), ["payments: src/pay.ts: api.stripe.com"], "{key}");
        git(&dir, &["config", "--unset", key]);
    }
}

#[cfg(unix)]
#[test]
fn a_repository_hidden_in_a_folder_cannot_start_a_program() {
    let dir = tree(&[]);
    let (sub, ran) = (dir.join("sub"), dir.join("ran"));
    git(&dir, &["init", "-q", "--bare", "sub"]);
    // Files a clone can carry: a repository of its own, whose settings name a program git starts.
    for (key, value) in [("core.bare", "false"), ("core.worktree", "."), ("core.fsmonitor", &format!("touch {}; false", ran.display()))] {
        assert!(Command::new("git").arg("config").arg("--file").arg(sub.join("config")).args([key, value]).status().unwrap().success());
    }
    scan(&sub);
    assert!(!ran.exists());
}
