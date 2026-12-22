use crate::assets;
use crate::install::{Channel, Update, release};
use std::env;
use std::fs;
use std::process::Command;
use std::time::Duration;

const VERSION: &str = env!("CARGO_PKG_VERSION");
const DAY: Duration = Duration::from_secs(24 * 3600);

/// What to say when a newer release is out, as the last look found it. Once a day this starts another look in the
/// background, which the next run reads: no command waits for the network.
pub fn notice() -> Option<String> {
    // A checkout updates with git, CI runs the version it names, and NO_UPDATE_NOTIFIER is the switch other tools read.
    if assets::checkout().is_some() || ["CI", "NO_UPDATE_NOTIFIER"].iter().any(|name| env::var_os(name).is_some()) {
        return None;
    }
    let kept = assets::home().join(".latest");
    let tags = fs::read_to_string(&kept).unwrap_or_default();
    let looked = fs::metadata(&kept).and_then(|file| file.modified()).is_ok_and(|at| at.elapsed().is_ok_and(|age| age < DAY));
    if !looked && let Ok(file) = fs::File::create(&kept) {
        let _ = release::look_up().stdout(file).spawn();
    }
    release::newest(&tags).filter(|latest| release::is_newer(latest, VERSION)).map(|latest| is_out(&latest))
}

pub fn is_out(latest: &str) -> String {
    format!("nomiss {latest} is out, this is {VERSION}: run nomiss update. What is new: https://github.com/seifelesllamseif/nomiss/releases/tag/v{latest}")
}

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
    let status = match Command::new(&words[0]).args(&words[1..]).status() {
        Ok(status) => status,
        Err(error) => {
            eprintln!("nomiss: could not run {}: {error}", words[0]);
            return 1;
        }
    };
    match on_path() {
        Some(now) if now == latest => {
            if !status.success() {
                println!("{} reported an error above, but not in nomiss", words[0]);
            }
            println!("updated to {latest}; the blueprint and skill follow on the next run. Check with: nomiss self check");
            0
        }
        _ if !status.success() => {
            eprintln!("nomiss: the update command failed ({status}); nothing else was changed");
            1
        }
        now => {
            let now = now.unwrap_or_else(|| "not found".into());
            eprintln!("nomiss: the update ran, but nomiss on PATH is {now}, not {latest}; a release takes a few minutes to build after it is tagged, so try again soon, and run nomiss self check for other copies");
            1
        }
    }
}

fn on_path() -> Option<String> {
    let out = Command::new("nomiss").arg("--version").output().ok()?;
    String::from_utf8_lossy(&out.stdout).split_whitespace().nth(1).map(String::from)
}
