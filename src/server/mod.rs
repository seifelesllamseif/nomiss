pub mod actions;
mod http;
mod routes;
mod update;
mod watch;

use crate::assets;
use crate::helpers::path::basename;
use std::net::TcpListener;
use std::path::PathBuf;
use std::sync::Arc;
use watch::Clients;

pub fn serve(project: PathBuf, port: u16) -> ! {
    let listener = bind(port);
    let address = listener.local_addr().map_or(port, |a| a.port());
    println!("nomiss map for {}: http://127.0.0.1:{address}  (live)", basename(&project));
    let clients: Clients = Arc::default();
    let watched = watch::Watched { map: project.join("map"), blueprint: assets::home().join("blueprint"), activity: crate::activity::file(&project) };
    watch::start(watched, clients.clone());
    for stream in listener.incoming().flatten() {
        let (project, clients) = (project.clone(), clients.clone());
        std::thread::spawn(move || {
            let _ = routes::handle(stream, &project, &clients);
        });
    }
    std::process::exit(1)
}

fn bind(port: u16) -> TcpListener {
    (port..=port.saturating_add(20))
        .find_map(|p| TcpListener::bind(("127.0.0.1", p)).ok())
        .or_else(|| TcpListener::bind(("127.0.0.1", 0)).ok())
        .unwrap_or_else(|| {
            eprintln!("could not listen on 127.0.0.1");
            std::process::exit(1)
        })
}
