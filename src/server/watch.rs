use crate::helpers::clock::now_ms;
use crate::helpers::fs::files;
use std::fs;
use std::hash::{DefaultHasher, Hash, Hasher};
use std::io::Write;
use std::net::TcpStream;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

pub type Clients = Arc<Mutex<Vec<TcpStream>>>;

const POLL: Duration = Duration::from_millis(300);
const QUIET_AFTER_OWN_WRITE_MS: u64 = 1000;
static LAST_OWN_WRITE: AtomicU64 = AtomicU64::new(0);

pub fn mark_own_write() {
    LAST_OWN_WRITE.store(now_ms(), Ordering::SeqCst);
}

pub fn start(dirs: Vec<PathBuf>, clients: Clients) {
    std::thread::spawn(move || {
        let mut last = snapshot(&dirs);
        loop {
            std::thread::sleep(POLL);
            let now = snapshot(&dirs);
            if now == last {
                continue;
            }
            last = now;
            if now_ms().saturating_sub(LAST_OWN_WRITE.load(Ordering::SeqCst)) >= QUIET_AFTER_OWN_WRITE_MS {
                notify(&clients);
            }
        }
    });
}

fn notify(clients: &Clients) {
    clients.lock().unwrap().retain_mut(|client| client.write_all(b"data: change\n\n").is_ok());
}

fn snapshot(dirs: &[PathBuf]) -> u64 {
    let mut hash = DefaultHasher::new();
    for dir in dirs {
        for file in files(dir) {
            let meta = fs::metadata(dir.join(&file)).ok();
            (file, meta.as_ref().map(|m| m.len()), meta.and_then(|m| m.modified().ok())).hash(&mut hash);
        }
    }
    hash.finish()
}
