use crate::assets;
use crate::install::{Channel, Update, release};
use std::env;
use std::process::Command;

const VERSION: &str = env!("CARGO_PKG_VERSION");

pub fn run() -> i32 {
    let exe = env::current_exe().and_then(|e| e.canonicalize()).unwrap_or_default();
    let channel = Channel::detect(&exe, assets::checkout());
    let latest = match release::latest() {
        Ok(latest) => latest,
        Err(problem) => {
            eprintln!("nomiss: {problem}");
            return 1;
        }
    };
    if !release::is_newer(&latest, VERSION) {
        println!("nomiss {VERSION} is the latest release");
        return 0;
    }
    println!("nomiss {latest} is out, this is {VERSION}, installed with {}", channel.name());
    let words = match channel.update(&latest) {
        Update::Tell(how) => {
            println!("update it with: {how}");
            return 0;
        }
        Update::Run(words) if cfg!(windows) => {
            println!("Windows keeps a running nomiss locked, so run this after it exits: {}", words.join(" "));
            return 0;
        }
        Update::Run(words) => words,
    };
    println!("running: {}", words.join(" "));
    match Command::new(&words[0]).args(&words[1..]).status() {
        Ok(status) if status.success() => match on_path() {
            Some(now) if now == latest => {
                println!("updated to {latest}; the blueprint and skill follow on the next run. Check with: nomiss self check");
                0
            }
            now => {
                let now = now.unwrap_or_else(|| "not found".into());
                eprintln!("nomiss: the update ran, but nomiss on PATH is {now}, not {latest}; a release takes a few minutes to build after it is tagged, so try again soon, and run nomiss self check for other copies");
                1
            }
        },
        Ok(status) => {
            eprintln!("nomiss: the update command failed ({status}); nothing else was changed");
            1
        }
        Err(error) => {
            eprintln!("nomiss: could not run {}: {error}", words[0]);
            1
        }
    }
}

fn on_path() -> Option<String> {
    let out = Command::new("nomiss").arg("--version").output().ok()?;
    String::from_utf8_lossy(&out.stdout).split_whitespace().nth(1).map(String::from)
}
