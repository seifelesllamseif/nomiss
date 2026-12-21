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

pub fn mark_own_write() {
    LAST_OWN_WRITE.store(now_ms(), Ordering::SeqCst);
}

pub struct Watched {
    pub map: PathBuf,
    pub blueprint: PathBuf,
    pub activity: PathBuf,
}

type Snapshot = BTreeMap<PathBuf, (u64, Option<SystemTime>)>;

pub fn start(watched: Watched, clients: Clients) {
    std::thread::spawn(move || {
        let mut last = snapshot(&watched);
        loop {
            std::thread::sleep(POLL);
            let now = snapshot(&watched);
            if now == last {
                continue;
            }
            let changed: Vec<&PathBuf> = now.keys().chain(last.keys()).filter(|p| now.get(*p) != last.get(*p)).collect();
            let own = now_ms().saturating_sub(LAST_OWN_WRITE.load(Ordering::SeqCst)) < QUIET_AFTER_OWN_WRITE_MS;
            let steps: Vec<String> = changed.iter().filter_map(|p| p.strip_prefix(&watched.map).ok()?.to_str()?.strip_suffix(".md").map(String::from)).collect();
            if !own {
                WRITTEN.lock().unwrap().extend(steps.into_iter().map(|id| (id, now_ms())));
            }
            let message = if changed.iter().all(|p| **p == watched.activity) { "activity" } else if own { "" } else { "change" };
            last = now;
            if !message.is_empty() {
                notify(&clients, message);
            }
        }
    });
}

fn notify(clients: &Clients, message: &str) {
    clients.lock().unwrap().retain_mut(|client| client.write_all(format!("data: {message}\n\n").as_bytes()).is_ok());
}

fn snapshot(watched: &Watched) -> Snapshot {
    let paths = [&watched.map, &watched.blueprint].into_iter().flat_map(|dir| files(dir).into_iter().map(move |f| dir.join(f)));
    paths.chain([watched.activity.clone()]).filter_map(|path| {
        let meta = fs::metadata(&path).ok()?;
        Some((path, (meta.len(), meta.modified().ok())))
    }).collect()
}
