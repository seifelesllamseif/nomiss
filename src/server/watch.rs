use crate::helpers::clock::now_ms;
use crate::helpers::fs::files;
use std::collections::BTreeMap;
use std::fs;
use std::io::Write;
use std::net::TcpStream;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, SystemTime};

pub type Clients = Arc<Mutex<Vec<TcpStream>>>;

const POLL: Duration = Duration::from_millis(300);
const QUIET_AFTER_OWN_WRITE_MS: u64 = 1000;
static LAST_OWN_WRITE: AtomicU64 = AtomicU64::new(0);
/// Step id to when its map file last changed, by anyone but this page.
pub static WRITTEN: Mutex<BTreeMap<String, u64>> = Mutex::new(BTreeMap::new());

/// Goes up with every change: a guest's page has no line to this server, and asks.
pub static CHANGES: AtomicU64 = AtomicU64::new(0);

pub fn changed() {
    CHANGES.fetch_add(1, Ordering::SeqCst);
}

/// A change made in the page is not an agent's.
pub fn mark_own_write() {
    LAST_OWN_WRITE.store(now_ms(), Ordering::SeqCst);
}

pub struct Watched {
    pub map: PathBuf,
    pub blueprint: PathBuf,
    pub activity: PathBuf,
}

type Snapshot = BTreeMap<PathBuf, (u64, Option<SystemTime>)>;

/// The blueprint only changes when nomiss is updated, so it is checked less often than the map.
const BLUEPRINT_EVERY: u32 = 10;
/// How often an idle server pings its pages, which drops the ones that closed.
const PING_EVERY: u32 = 30;

pub fn start(watched: Watched, clients: Clients) {
    std::thread::spawn(move || {
        let fast = |w: &Watched| snapshot(&[&w.map], Some(&w.activity));
        let (mut last, mut book) = (fast(&watched), snapshot(&[&watched.blueprint], None));
        let (mut idle, mut tick) = (false, 0u32);
        loop {
            std::thread::sleep(POLL);
            tick = tick.wrapping_add(1);
            if tick % PING_EVERY == 0 {
                notify(&clients, ":");
            }
            // ponytail: no page open, no watching. Edits made meanwhile are not listed as edited lately.
            if clients.lock().unwrap().is_empty() && !super::share::is_watched() {
                idle = true;
                continue;
            }
            if idle {
                // A page just opened: what was written or reported while it connected would be lost.
                (last, book, idle) = (fast(&watched), snapshot(&[&watched.blueprint], None), false);
                notify(&clients, "activity");
                notify(&clients, "change");
                changed();
                continue;
            }
            let now = fast(&watched);
            let book_changed = tick % BLUEPRINT_EVERY == 0 && {
                let next = snapshot(&[&watched.blueprint], None);
                next != std::mem::replace(&mut book, next.clone())
            };
            if now == last && !book_changed {
                continue;
            }
            let differ: Vec<&PathBuf> = now.keys().chain(last.keys()).filter(|p| now.get(*p) != last.get(*p)).collect();
            let steps: Vec<String> = differ.iter().filter_map(|p| p.strip_prefix(&watched.map).ok()?.to_str()?.strip_suffix(".md").map(String::from)).collect();
            if now_ms().saturating_sub(LAST_OWN_WRITE.load(Ordering::SeqCst)) >= QUIET_AFTER_OWN_WRITE_MS {
                WRITTEN.lock().unwrap().extend(steps.into_iter().map(|id| (id, now_ms())));
            }
            let only_activity = !book_changed && differ.iter().all(|p| **p == watched.activity);
            last = now;
            if !only_activity { changed() }
            notify(&clients, if only_activity { "activity" } else { "change" });
        }
    });
}

/// A message starting with ":" is an SSE comment: the page ignores it, and a closed page fails the write.
pub fn notify(clients: &Clients, message: &str) {
    let frame = if message.starts_with(':') { format!("{message}\n\n") } else { format!("data: {message}\n\n") };
    clients.lock().unwrap().retain_mut(|client| client.write_all(frame.as_bytes()).is_ok());
}

fn snapshot(dirs: &[&PathBuf], file: Option<&PathBuf>) -> Snapshot {
    let paths = dirs.iter().flat_map(|dir| files(dir).into_iter().map(move |f| dir.join(f)));
    paths.chain(file.cloned()).filter_map(|path| {
        let meta = fs::metadata(&path).ok()?;
        Some((path, (meta.len(), meta.modified().ok())))
    }).collect()
}
