use super::actions::{Action, Answers, Target};
use super::http::{MAX_BODY, MAX_WORDS, Request, open_event_stream, respond};
use super::watch::Clients;
use super::programs;
use super::run::{self, Job};
use super::{share, undo, words};
use crate::activity;
use crate::assets;
use crate::helpers::clock::now_ms;
use crate::log;
use crate::model::Document;
use crate::page::markdown::escape;
use crate::page::{build, render};
use crate::scan::{Found, QUESTIONS, scan};
use crate::store::{Blueprint, Project, phase_of};
use serde_json::{Value, json};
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
    // The map as it is now, for a page that is open: it takes this in without loading anew.
    if request.url == "/data" {
        return match gone(project) {
            Some((code, why)) => respond(&mut stream, code, Some("text/plain"), &why),
            None => respond(&mut stream, 200, Some("application/json"), &data(project).to_string()),
        };
    }
    // And as the page puts it into a copy to send to someone.
    if request.url == "/data?others" {
        return respond(&mut stream, 200, Some("application/json"), &crate::page::for_others(&Blueprint::installed(), Some(&Project::load(project))).to_string());
    }
    if request.url == "/history" {
        return respond(&mut stream, 200, Some("application/json"), &json!(log::all(project)).to_string());
    }
    if request.url == "/words" {
        return respond(&mut stream, 200, Some("text/plain"), &words::all(project));
    }
    if request.url == "/scan" {
        return respond(&mut stream, 200, Some("application/json"), &questions(project).to_string());
    }
    if let Some(kind) = api_kind(&request) {
        return write(stream, &request, &kind, project, clients);
    }
    if request.url != "/" && !request.url.starts_with("/?") {
        return apology(&mut stream, 404, "nomiss has no page here.", "Open the map");
    }
    page(stream, project)
}

/// The map, and what the page can take back of what it changed.
fn data(project: &Path) -> Value {
    let mut data = build(&Blueprint::installed(), Some(&Project::load(project)));
    [data["undo"], data["redo"]] = undo::next();
    // Who serves the map, so what they did shows with their picture.
    data["me"] = crate::helpers::git::output(project, &["config", "user.name"]).map(|n| n.trim().to_string()).filter(|n| !n.is_empty()).into();
    data
}

const RECENT_MS: u64 = 10 * 60 * 1000;

/// The agents' last reports and the step files changed lately, with the server's clock to compare against, and the agent
/// started from the page.
fn activity(mut stream: TcpStream, project: &Path) -> io::Result<()> {
    let programs: Vec<Value> = programs::found().map(|p| json!({ "id": p.command, "name": p.name, "fits": p.fits, "translates": p.translates.is_some() })).collect();
    let body = live(project, json!({ "run": run::current(), "programs": programs, "recommended": programs::recommended(project), "people": share::people(), "link": share::link() }));
    respond(&mut stream, 200, Some("application/json"), &body.to_string())
}

/// What any page on this map may know, with what only this one may.
pub fn live(project: &Path, mut more: Value) -> Value {
    let now = now_ms();
    let written: serde_json::Map<String, Value> = super::watch::WRITTEN.lock().unwrap().iter().filter(|(_, at)| now.saturating_sub(**at) < RECENT_MS).map(|(id, at)| (id.clone(), (*at).into())).collect();
    more["now"] = now.into();
    more["agents"] = activity::current(project).into();
    more["written"] = written.into();
    more
}

/// What the code shows, the questions it cannot answer, and what the map says already: what the page asks to find the
/// steps that fit.
fn questions(project: &Path) -> Value {
    let (blueprint, map) = (Blueprint::installed(), Project::load(project));
    let found = scan(project).unwrap_or_default();
    let words = |known: &Option<Vec<String>>, shown: &[Found]| known.iter().flatten().map(|word| json!({
        "word": word, "means": blueprint.means(word), "shown": shown.iter().find(|f| f.word == word).map(|f| &f.shown_by),
    })).collect::<Vec<_>>();
    json!({
        "types": words(&blueprint.known_types, &found.types),
        "features": words(&blueprint.known_features, &found.features),
        "questions": QUESTIONS.iter().map(|q| json!({ "ask": q.ask, "many": q.many, "choices": q.choices })).collect::<Vec<_>>(),
        "team": found.people > 1,
        "said": { "stage": map.head.as_ref().and_then(|head| head.json("stage")), "types": map.types(), "features": map.features(), "situation": map.situation() },
    })
}

fn api_kind(request: &Request) -> Option<String> {
    if request.method != "POST" {
        return None;
    }
    re!(r"^/api/(task|note|settle|close|reopen|skip|phase|step|situation|skill|scope|who|fit|undo|redo|key|run|auto|reply|halt|translate|invite|noguess|allow|uninvite|stop|update)$").captures(&request.url).map(|c| c[1].to_string())
}

fn write(mut stream: TcpStream, request: &Request, kind: &str, project: &Path, clients: &Clients) -> io::Result<()> {
    if !request.is_from_this_page() {
        return respond(&mut stream, 403, None, "");
    }
    let Some(body) = request.body(&mut stream, if kind == "translate" { MAX_WORDS } else { MAX_BODY })? else { return Ok(()) };
    let json = serde_json::from_slice::<Value>(&body).map_err(|e| e.to_string());
    // Any program on this computer can ask, and only the person's own page has the key. Without it: what changes a step
    // of the map, which a page left open from an earlier `serve` still does and Undo or git takes back, and what only
    // works out which steps would fit. All else needs it: agents, who is let in and what they may write, taking a
    // change back, stopping, a new nomiss.
    if !["task", "note", "skip", "phase", "step", "situation", "skill", "scope", "fit"].contains(&kind) && !json.as_ref().is_ok_and(run::has_key) {
        return respond(&mut stream, 400, Some("text/plain"), OLD_LINK);
    }
    if kind == "stop" {
        return stop(stream);
    }
    if kind == "update" {
        return super::update::run(stream);
    }
    // Someone can be put out whatever state the map is in.
    if kind != "uninvite" && let Some((_, why)) = gone(project) {
        return respond(&mut stream, 409, Some("text/plain"), &why);
    }
    let target = Target { map: project.join("map"), blueprint: assets::home().join("blueprint") };
    if kind == "fit" {
        let blueprint = Blueprint::installed();
        let fit = json.and_then(|json| Answers::parse(&json, &blueprint, &target.map)).ok().and_then(|answers| answers.fitting(&blueprint, project));
        return respond(&mut stream, if fit.is_some() { 200 } else { 400 }, Some("application/json"), &json!(fit).to_string());
    }
    if kind == "translate" {
        return match json.and_then(|json| words::Asked::parse(&json)) {
            Ok(asked) => asked.say(project, &mut stream),
            Err(why) => respond(&mut stream, 400, Some("text/plain"), &why),
        };
    }
    if kind == "invite" {
        let (code, said) = share::invite(project).map_or_else(|why| (400, why), |said| (200, said));
        return respond(&mut stream, code, Some("text/plain"), &said);
    }
    #[cfg(unix)]
    if kind == "noguess" {
        let (code, said) = super::noguess::open(project).map_or_else(|why| (400, why), |url| (200, url.unwrap_or_default()));
        return respond(&mut stream, code, Some("text/plain"), &said);
    }
    let result = json.and_then(|json| match kind {
        "key" | "run" | "reply" | "halt" => command(kind, &json, project, clients),
        "allow" => share::allow(project, &json),
        "uninvite" => share::remove(project, &json),
        "undo" | "redo" => undo::back(&target.map, kind == "redo"),
        _ => {
            undo::apply(Action::parse(kind, &json, &target)?, &target.map, None)?;
            if kind == "auto" && json["on"] == true { run::decide(project, clients) }
            Ok(())
        }
    });
    match result {
        Ok(()) => respond(&mut stream, 204, None, ""),
        Err(message) => respond(&mut stream, 400, Some("text/plain"), &message),
    }
}

const OLD_LINK: &str = "This link is an old one and cannot do that. Run nomiss serve in the project again and open the link it prints.";

/// Starts an agent, answers it or stops it: a program that acts for the person. The page asks whether its key is good
/// before it asks the person anything.
fn command(kind: &str, body: &Value, project: &Path, clients: &Clients) -> Result<(), String> {
    if kind == "halt" {
        run::halt(project, clients);
        return Ok(());
    }
    if kind == "key" {
        return Ok(());
    }
    if kind == "reply" {
        let words = body["text"].as_str().filter(|text| !text.trim().is_empty()).ok_or("bad request")?;
        return run::reply(project, clients, words.into());
    }
    let job = match body["job"].as_str() {
        Some("map") => Job::Map,
        Some("questions") => Job::Questions,
        _ => {
            let (blueprint, map) = (Blueprint::installed(), Project::load(project));
            let ids = |key: &str| -> Vec<String> { body[key].as_array().into_iter().flatten().filter_map(Value::as_str).map(String::from).collect() };
            let (steps, mut then) = (ids("steps"), ids("then"));
            if steps.iter().chain(&then).any(|id| !blueprint.knows(id) && !map.steps.contains_key(id)) {
                return Err("bad request".into());
            }
            // Nobody asked for the steps of others by name.
            let theirs = map.theirs();
            then.retain(|id| !theirs.contains_key(phase_of(id)));
            Job::Steps(steps, then)
        }
    };
    let models = [programs::model(&body["models"][0])?, programs::model(&body["models"][1])?];
    run::start(project, clients, body["agent"].as_str().unwrap_or(""), models, job)
}

fn stop(mut stream: TcpStream) -> io::Result<()> {
    respond(&mut stream, 204, None, "")?;
    stream.flush()?;
    super::say("stopped from the page");
    std::process::exit(0)
}

/// Why there is no map to show or write to, and what brings it back: someone deleted or moved it, or left MAP.md in a
/// state nobody can read, while this ran.
pub fn gone(project: &Path) -> Option<(u16, String)> {
    if !Project::has_map(project) {
        return Some((404, crate::check::lost::no_map(project).0));
    }
    let problem = Document::load(&project.join("map/MAP.md")).problem?;
    let last = crate::check::lost::readable(project, "map/MAP.md").map(|show| format!(". The last version in git that reads: {show}"));
    Some((409, format!("map/MAP.md has {problem}{}", last.unwrap_or_default())))
}

fn page(mut stream: TcpStream, project: &Path) -> io::Result<()> {
    if let Some((code, why)) = gone(project) {
        // Asks again until the map is back.
        return apology(&mut stream, code, &format!(r#"<meta http-equiv="refresh" content="3">{}"#, escape(&why)), "Open the map");
    }
    match render(&data(project), LIVE) {
        Ok(html) => respond(&mut stream, 200, Some("text/html; charset=utf-8"), &html),
        Err(error) => apology(&mut stream, 500, &format!("The map could not be shown: {}.", escape(&error.to_string())), "Try again"),
    }
}

/// A page of our own where there is no map to show, with a way back to it.
fn apology(stream: &mut TcpStream, code: u16, why: &str, back: &str) -> io::Result<()> {
    respond(stream, code, Some("text/html; charset=utf-8"), &format!(r#"<title>nomiss</title><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light dark"><style>body{{font:16px/1.6 system-ui;max-width:40rem;margin:20vh auto;padding:0 1.25rem;overflow-wrap:anywhere}}</style><p>{why} <a href="/">{back}</a></p>"#))
}
