//! Checking for a new release and updating from the page, the way `nomiss update` does.

use super::http::respond;
use super::programs::find;
use crate::assets;
use crate::install::{Channel, Update, release};
use crate::page::markdown::to_html;
use serde_json::{Value, json};
use std::env;
use std::io::{self, Write};
use std::net::TcpStream;
use std::path::PathBuf;
use std::process::Command;
use std::sync::Mutex;
use std::time::{Duration, Instant};

const VERSION: &str = env!("CARGO_PKG_VERSION");
const CHANGELOG_URL: &str = "https://raw.githubusercontent.com/seifelesllamseif/nomiss/main/CHANGELOG.md";
// Look the release up once an hour, not on every load of the page.
const KEEP: Duration = Duration::from_secs(3600);
type Found = (Result<String, String>, String);
static LOOKED_UP: Mutex<Option<(Instant, Found)>> = Mutex::new(None);
/// Two at once, from two pages, would write over each other, and the first to end would end the other half way.
static UPDATE: Mutex<()> = Mutex::new(());

/// The changelog nomiss came with: packed with its other files, where it is a third of its size.
fn changelog() -> String {
    crate::helpers::fs::read(&assets::home().join("CHANGELOG.md"))
}

/// The latest release, and the changelog from GitHub so it lists releases newer than this one (the built-in copy offline).
fn look_up(fresh: bool) -> Found {
    let mut kept = LOOKED_UP.lock().unwrap();
    // A page that asks to look again now gets that once a minute: any website can have a browser ask, as often as it likes.
    if let Some((_, found)) = kept.as_ref().filter(|(at, _)| at.elapsed() < if fresh { Duration::from_secs(60) } else { KEEP }) {
        return found.clone();
    }
    // Git waits a minute or more for a network that is not there, so curl finds out first.
    let found = match Command::new("curl").args(["-fsSL", "--connect-timeout", "4", "--max-time", "8", CHANGELOG_URL]).output() {
        Ok(out) if !out.status.success() => (Err("GitHub could not be reached.".into()), changelog()),
        Ok(out) => (release::latest(), String::from_utf8_lossy(&out.stdout).into_owned()),
        Err(_) => (release::latest(), changelog()),
    };
    *kept = Some((Instant::now(), found.clone()));
    found
}

/// The releases a changelog lists, newest first, leaving out any written ahead of the latest release.
fn releases(changelog: &str, latest: &str) -> Vec<Value> {
    changelog
        .split("\n## ")
        .skip(1)
        .filter_map(|part| {
            let (head, body) = part.split_once('\n').unwrap_or((part, ""));
            let found = re!(r"^(\d+\.\d+\.\d+)(?: \((\d{4}-\d{2}-\d{2})\))?").captures(head)?;
            (!release::is_newer(&found[1], latest)).then(|| json!({ "version": &found[1], "date": found.get(2).map(|d| d.as_str()), "html": to_html(body.trim()) }))
        })
        .collect()
}

/// Linux names the file this one started from, which is gone once an update replaced it: then the new one is on PATH.
fn program() -> PathBuf {
    env::current_exe().ok().filter(|exe| exe.exists()).or_else(|| find("nomiss")).unwrap_or_else(|| "nomiss".into())
}

/// GET /update: this version, the latest release and how to update to it; /update?fresh looks again now.
pub fn status(mut stream: TcpStream, fresh: bool) -> io::Result<()> {
    let (latest, changelog) = look_up(fresh);
    let body = match latest {
        Err(problem) => json!({ "version": VERSION, "problem": problem, "releases": releases(&changelog, VERSION) }),
        Ok(latest) => {
            let exe = program().canonicalize().unwrap_or_default();
            let (run, how) = match Channel::detect(&exe, assets::checkout()).update(&latest) {
                Update::Run(words) => (!cfg!(windows), words.join(" ")),
                Update::Tell(how) => (false, how),
            };
            json!({ "version": VERSION, "latest": latest, "newer": release::is_newer(&latest, VERSION), "run": run, "how": how, "releases": releases(&changelog, &latest) })
        }
    };
    respond(&mut stream, 200, Some("application/json"), &body.to_string())
}

/// POST /api/update: runs `nomiss update`, then starts the new nomiss in this one's place with the same arguments.
pub fn run(mut stream: TcpStream) -> io::Result<()> {
    let _one = UPDATE.lock().unwrap();
    if super::run::is_working() {
        return respond(&mut stream, 500, Some("application/json"), &json!({ "output": "An agent is at work on the map. Update once it is done, or stop it first." }).to_string());
    }
    let out = Command::new(program()).arg("update").output()?;
    let text = format!("{}{}", String::from_utf8_lossy(&out.stdout), String::from_utf8_lossy(&out.stderr));
    if !out.status.success() {
        return respond(&mut stream, 500, Some("application/json"), &json!({ "output": text }).to_string());
    }
    respond(&mut stream, 200, Some("application/json"), &json!({ "output": text }).to_string())?;
    stream.flush()?;
    drop(stream);
    restart();
    Ok(())
}

#[cfg(unix)]
fn restart() {
    use std::os::unix::process::CommandExt;
    super::say("updated from the page; restarting");
    // The listening socket closes on exec, so the new nomiss can take the same port.
    let error = Command::new("nomiss").args(env::args_os().skip(1)).exec();
    super::say(&format!("nomiss: could not restart ({error}); run nomiss serve again"));
    std::process::exit(1)
}

#[cfg(not(unix))]
fn restart() {
    super::say("updated from the page; run nomiss serve again to use it");
    std::process::exit(0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_changelog_lists_this_version_and_hides_releases_not_out_yet() {
        let listed = releases(&changelog(), VERSION);
        assert_eq!(listed[0]["version"], VERSION, "CHANGELOG.md needs a section for {VERSION} before it is released");
        assert!(listed[0]["date"].is_string() && listed[0]["html"].as_str().unwrap().contains("<li>"));
        let ahead = "# Changelog\n\n## 9.9.9 (2099-01-01)\n\n- **Later.** Not out.\n\n## 0.1.0\n\n- First.\n";
        let shown: Vec<_> = releases(ahead, "0.2.0").iter().map(|r| r["version"].clone()).collect();
        assert_eq!(shown, ["0.1.0"]);
    }
}
