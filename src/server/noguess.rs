//! noguess, where an idea is thought over: it opens on the one behind this project, as its map says it.
use super::programs::{find, leash};
use std::io::{self, BufRead, BufReader, Read};
use std::os::unix::process::CommandExt;
use std::path::Path;
use std::process::{Command, Stdio};
use std::sync::mpsc::channel;
use std::thread;
use std::time::{Duration, Instant};

const PATIENCE: Duration = Duration::from_secs(10);
const MOST_IT_SAYS: u64 = 1 << 16;

/// Its address, or none where it is not installed. It goes on without us, and its own page stops it.
pub fn open(project: &Path) -> Result<Option<String>, String> {
    let Some(file) = find("noguess") else { return Ok(None) };
    let failed = |error: io::Error| format!("noguess: {error}");
    let (reader, writer) = io::pipe().map_err(failed)?;
    let mut command = Command::new(file);
    command.arg(project).process_group(0).stdin(Stdio::null()).stdout(writer.try_clone().map_err(failed)?).stderr(writer);
    let mut program = command.spawn().map_err(failed)?;
    drop(command);
    let (send, lines) = channel();
    thread::spawn(move || {
        // Until it said where it is, or that it cannot. What it says after that nobody reads, and it does not mind.
        for line in BufReader::new(reader.take(MOST_IT_SAYS)).lines().map_while(Result::ok) {
            if send.send(line).is_err() { break }
        }
    });
    let (since, mut url, mut last) = (Instant::now(), None, String::new());
    while url.is_none() && let Ok(line) = lines.recv_timeout(PATIENCE.saturating_sub(since.elapsed())) {
        url = re!(r"http://127\.0\.0\.1:\d+/\S*").find(&line).map(|found| found.as_str().to_string());
        if !line.trim().is_empty() { last = line }
    }
    // One that did not come to its page is of no use to anyone: nobody holds its leash, so it ends.
    let ends = if url.is_some() { None } else { leash(&mut program).ok().map(|mut leash| { leash.stdin = None; leash }) };
    thread::spawn(move || {
        let _ = program.wait();
        ends.map(|mut leash| leash.wait());
    });
    url.map(Some).ok_or_else(|| if last.is_empty() { "noguess did not open its page.".into() } else { crate::helpers::text::cut(&last, 200) })
}
