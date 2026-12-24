pub mod actions;
mod faces;
mod http;
#[cfg(unix)]
mod noguess;
mod programs;
mod routes;
mod run;
mod share;
mod undo;
mod update;
mod watch;
mod words;

pub use programs::{FROM_THE_MAP, find, run_by_an_agent};

use crate::assets;
use crate::helpers::path::basename;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::time::Duration;
use std::sync::Arc;
use watch::Clients;

pub fn serve(project: PathBuf, port: u16) -> ! {
    let listener = bind(port, &project);
    let address = listener.local_addr().map_or(port, |a| a.port());
    say(&format!("nomiss map for {}: {}  (live)", basename(&project), link(address, run::new_key(&project, address))));
    let clients: Clients = Arc::default();
    let watched = watch::Watched { map: project.join("map"), blueprint: assets::home().join("blueprint"), activity: crate::activity::file(&project).unwrap_or_default() };
    watch::start(watched, clients.clone());
    std::thread::spawn({
        let (project, clients) = (project.clone(), clients.clone());
        move || if faces::look_up(&project) { watch::notify(&clients, "change") }
    });
    for stream in listener.incoming() {
        let Ok(stream) = stream else { std::thread::sleep(share::FULL_FOR); continue };
        let (project, clients) = (project.clone(), clients.clone());
        // Where no more can be answered at once, this one is not.
        let _ = std::thread::Builder::new().spawn(move || routes::handle(stream, &project, &clients));
    }
    std::process::exit(1)
}

/// For whoever started this to read. They may be gone, as an agent is that left it running: then nobody hears it, and the
/// map goes on.
fn say(line: &str) {
    let _ = writeln!(std::io::stdout(), "{line}");
}

/// The map's address, with the key that lets a page start an agent.
fn link(port: u16, key: &str) -> String {
    format!("http://127.0.0.1:{port}/#k={key}")
}

/// The first free port from `port` on. A port already showing this project ends here with its link, so one map
/// gets one server; a port held by another map or program is named, so nobody opens the wrong page.
fn bind(port: u16, project: &Path) -> TcpListener {
    for p in port..=port.saturating_add(20) {
        if let Ok(listener) = TcpListener::bind(("127.0.0.1", p)) {
            return listener;
        }
        match served_project(p) {
            // Anyone can say it is this map: only a server of this account has left a key for the port.
            Some(other) if Path::new(&other).canonicalize().ok() == project.canonicalize().ok() && let Some(key) = run::key_on(project, p) => {
                say(&format!("nomiss map for {} is already served: {}  (live)", basename(project), link(p, &key)));
                std::process::exit(0)
            }
            Some(other) => say(&format!("port {p} shows the nomiss map for {}, trying the next one", basename(Path::new(&other)))),
            None => say(&format!("port {p} is in use (another program, or a map served by an older nomiss), trying the next one")),
        }
    }
    TcpListener::bind(("127.0.0.1", 0)).unwrap_or_else(|_| {
        eprintln!("could not listen on 127.0.0.1");
        std::process::exit(1)
    })
}

/// The folder a nomiss server on `port` shows, or None when something else holds it.
fn served_project(port: u16) -> Option<String> {
    let mut stream = TcpStream::connect_timeout(&([127, 0, 0, 1], port).into(), Duration::from_millis(300)).ok()?;
    stream.set_read_timeout(Some(Duration::from_millis(500))).ok()?;
    stream.write_all(b"GET /project HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n").ok()?;
    let mut reply = String::new();
    let _ = stream.read_to_string(&mut reply);
    let (head, body) = reply.split_once("\r\n\r\n")?;
    (head.starts_with("HTTP/1.1 200") && !body.is_empty()).then(|| body.to_string())
}
