//! Checking for a new release and updating from the page, the way `nomiss update` does.

use super::http::respond;
use crate::assets;
use crate::install::{Channel, Update, release};
use serde_json::json;
use std::env;
use std::io::{self, Write};
use std::net::TcpStream;
use std::process::Command;
use std::sync::Mutex;
use std::time::{Duration, Instant};

const VERSION: &str = env!("CARGO_PKG_VERSION");
// The page reloads on every map change: look the release up once an hour, not on every load.
const KEEP: Duration = Duration::from_secs(3600);
static LOOKED_UP: Mutex<Option<(Instant, Result<String, String>)>> = Mutex::new(None);

fn latest(fresh: bool) -> Result<String, String> {
    let mut kept = LOOKED_UP.lock().unwrap();
    if let Some((_, found)) = kept.as_ref().filter(|(at, _)| !fresh && at.elapsed() < KEEP) {
        return found.clone();
    }
    let found = release::latest();
    *kept = Some((Instant::now(), found.clone()));
    found
}

/// GET /update: this version, the latest release and how to update to it; /update?fresh looks again now.
pub fn status(mut stream: TcpStream, fresh: bool) -> io::Result<()> {
    let body = match latest(fresh) {
        Err(problem) => json!({ "version": VERSION, "problem": problem }),
        Ok(latest) => {
            let exe = env::current_exe().and_then(|e| e.canonicalize()).unwrap_or_default();
            let (run, how) = match Channel::detect(&exe, assets::checkout()).update(&latest) {
                Update::Run(words) => (!cfg!(windows), words.join(" ")),
                Update::Tell(how) => (false, how),
            };
            json!({ "version": VERSION, "latest": latest, "newer": release::is_newer(&latest, VERSION), "run": run, "how": how })
        }
    };
    respond(&mut stream, 200, Some("application/json"), &body.to_string())
}

/// POST /api/update: runs `nomiss update`, then starts the new nomiss in this one's place with the same arguments.
pub fn run(mut stream: TcpStream) -> io::Result<()> {
    let exe = env::current_exe()?;
    let out = Command::new(&exe).arg("update").output()?;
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
    println!("updated from the page; restarting");
    // The listening socket closes on exec, so the new nomiss can take the same port.
    let error = Command::new("nomiss").args(env::args_os().skip(1)).exec();
    eprintln!("nomiss: could not restart ({error}); run nomiss serve again");
    std::process::exit(1)
}

#[cfg(not(unix))]
fn restart() {
    println!("updated from the page; run nomiss serve again to use it");
    std::process::exit(0)
}
