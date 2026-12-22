use super::actions::{Action, Target};
use super::http::{Request, open_event_stream, respond};
use super::watch::Clients;
use crate::activity;
use crate::assets;
use crate::helpers::clock::now_ms;
use crate::page::markdown::escape;
use crate::page::{build, render};
use crate::store::{Blueprint, Project};
use serde_json::Value;
use std::io::{self, Write};
use std::net::TcpStream;
use std::path::Path;

/// The page's line to this server: it hears that the map changed, and that the server is gone.
const LIVE: &str = r#"<script nonce="__NONCE__">window.NOMISS_LIVE = new EventSource("/events")</script>"#;

pub fn handle(mut stream: TcpStream, project: &Path, clients: &Clients) -> io::Result<()> {
    let Some(request) = Request::read(&mut stream)? else { return Ok(()) };
    // A website can point its own name at this computer and read whatever answers to it: answer only to ours.
    if !request.is_local() {
        return respond(&mut stream, 403, Some("text/plain"), "nomiss answers only at 127.0.0.1 and localhost");
    }
    if request.url == "/events" {
        open_event_stream(&mut stream)?;
        clients.lock().unwrap().push(stream);
        return Ok(());
    }
    // Which folder this server shows, so a second `nomiss serve` can tell what holds the port.
    if request.url == "/project" {
        return respond(&mut stream, 200, Some("text/plain"), &project.to_string_lossy());
    }
    if request.url == "/activity" {
        return activity(stream, project);
    }
    if request.url == "/update" || request.url == "/update?fresh" {
        return super::update::status(stream, request.url.ends_with("fresh"));
    }
    if let Some(kind) = api_kind(&request) {
        return write(stream, &request, &kind, project);
    }
    if request.url != "/" && !request.url.starts_with("/?") {
        return apology(&mut stream, 404, "nomiss has no page here.", "Open the map");
    }
    page(stream, project)
}

const RECENT_MS: u64 = 10 * 60 * 1000;

/// The agents' last reports and the step files changed lately, with the server's clock to compare against.
fn activity(mut stream: TcpStream, project: &Path) -> io::Result<()> {
    let now = now_ms();
    let written: serde_json::Map<String, Value> = super::watch::WRITTEN.lock().unwrap().iter().filter(|(_, at)| now.saturating_sub(**at) < RECENT_MS).map(|(id, at)| (id.clone(), (*at).into())).collect();
    let body = serde_json::json!({ "now": now, "agents": activity::current(project), "written": written });
    respond(&mut stream, 200, Some("application/json"), &body.to_string())
}

fn api_kind(request: &Request) -> Option<String> {
    if request.method != "POST" {
        return None;
    }
    re!(r"^/api/(task|note|skip|phase|step|situation|stop|update)$").captures(&request.url).map(|c| c[1].to_string())
}

fn write(mut stream: TcpStream, request: &Request, kind: &str, project: &Path) -> io::Result<()> {
    if !request.is_from_this_page() {
        return respond(&mut stream, 403, None, "");
    }
    let Some(body) = request.body(&mut stream)? else { return Ok(()) };
    if kind == "stop" {
        return stop(stream);
    }
    if kind == "update" {
        return super::update::run(stream);
    }
    let target = Target { map: project.join("map"), blueprint: assets::home().join("blueprint") };
    let result = serde_json::from_slice::<Value>(&body)
        .map_err(|e| e.to_string())
        .and_then(|json| Action::parse(kind, &json, &target))
        .and_then(|action| action.apply(&target.map));
    match result {
        Ok(()) => respond(&mut stream, 204, None, ""),
        Err(message) => respond(&mut stream, 400, Some("text/plain"), &message),
    }
}

fn stop(mut stream: TcpStream) -> io::Result<()> {
    respond(&mut stream, 204, None, "")?;
    stream.flush()?;
    println!("stopped from the page");
    std::process::exit(0)
}

fn page(mut stream: TcpStream, project: &Path) -> io::Result<()> {
    let data = build(&Blueprint::installed(), Some(&Project::load(project)));
    match render(&data, LIVE) {
        Ok(html) => respond(&mut stream, 200, Some("text/html; charset=utf-8"), &html),
        Err(error) => apology(&mut stream, 500, &format!("The map could not be shown: {}.", escape(&error.to_string())), "Try again"),
    }
}

/// A page of our own where there is no map to show, with a way back to it.
fn apology(stream: &mut TcpStream, code: u16, why: &str, back: &str) -> io::Result<()> {
    respond(stream, code, Some("text/html; charset=utf-8"), &format!(r#"<title>nomiss</title><meta name="color-scheme" content="light dark"><p>{why} <a href="/">{back}</a></p>"#))
}
