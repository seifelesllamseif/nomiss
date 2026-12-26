//! Other people at this map over the internet, let in by the person who serves it. One link leads to it: whoever has it
//! says who they are, and looks, or works on the phases the person then gives them. They come in by a door of their own,
//! a second listener that only a tunnel leads to, so nothing a guest sends can pass for the person at this computer. The
//! link ends with the server.
use super::actions::{Action, Target};
use super::http::{MAX_BODY, Request, respond_with};
use super::programs::{find, leash};
use super::routes::{gone, live};
use super::{undo, watch};
use crate::assets;
use crate::helpers::clock::now_ms;
use crate::helpers::fs::{names, own_temp};
use crate::helpers::text::collapse;
use crate::page::{called, for_others, render};
use crate::store::{Blueprint, Project, phase_of, project::is_person};
use serde_json::{Value, json};
use std::fs;
use std::hash::{BuildHasher, RandomState};
use std::io::{self, BufRead, BufReader, Write};
use std::net::{Shutdown, TcpListener, TcpStream, UdpSocket};
use std::path::{Path, PathBuf};
use std::process::{ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::mpsc::channel;
use std::sync::{Mutex, OnceLock};
use std::thread;
use std::time::{Duration, Instant};

#[derive(Clone)]
struct Guest {
    name: String,
    /// What their cookie holds.
    token: String,
    /// On the phases `who` in MAP.md gives this name. Otherwise they only look.
    works: bool,
    /// Their picture: an address `face` knows, or the picture itself.
    face: Option<String>,
    seen: u64,
    /// The step or phase they have open.
    at: Option<String>,
}

/// The way in from the internet: a program that carries what comes to `url` to our door. It ends once this is dropped.
struct Tunnel {
    url: String,
    id: u32,
    /// When it closes by itself, if it said so.
    until: Option<u64>,
    _leash: Option<ChildStdin>,
}

/// The word the link ends in, and whether the person has yet to be given it.
struct Link {
    word: String,
    fresh: bool,
}

static GUESTS: Mutex<Vec<Guest>> = Mutex::new(vec![]);
static LINK: Mutex<Option<Link>> = Mutex::new(None);
static TUNNEL: Mutex<Option<Tunnel>> = Mutex::new(None);
static DOOR: OnceLock<u16> = OnceLock::new();
/// Who is at the door: the how-manieth they are, their connection, and the word of the guest whose own place it is.
static INSIDE: Mutex<Vec<(usize, TcpStream, Option<String>)>> = Mutex::new(vec![]);
/// One at a time: who is let in or put out, whose phases are whose, and what a guest writes.
static ONE: Mutex<()> = Mutex::new(());

/// A page asks every few seconds: with this many at once someone is only holding the door.
const AT_ONCE: usize = 64;
/// Until this computer may have a connection to spare again.
pub const FULL_FOR: Duration = Duration::from_millis(200);
/// More than this is not a team.
const MOST: usize = 50;
/// A step file a guest still adds to, and the files of a phase a guest still adds a step to.
const FULL: u64 = 256 << 10;
const STEPS: usize = 100;
const PATIENCE: Duration = Duration::from_secs(20);
/// A new name is there after half a minute, or after two and a half.
const NAMED_BY: Duration = Duration::from_secs(180);
/// Where nobody can be asked whether it is.
const UNHEARD: Duration = Duration::from_secs(60);
/// A page that has not asked for this long is closed, or asleep.
const HERE_FOR: u64 = 15_000;
/// A page that is looked at has asked again by then.
const HEARS: Duration = Duration::from_secs(8);

/// The link to the map, for whoever has it: the same one for as long as it lets someone in.
pub fn invite(project: &Path) -> Result<String, String> {
    let url = tunnel(project)?;
    let mut link = LINK.lock().unwrap();
    let link = link.get_or_insert_with(|| Link { word: secret(), fresh: true });
    link.fresh = false;
    // No server gets to see what comes after a #. Pinggy shows a page of its own first, whose button does nothing at an
    // address with one.
    let mark = if url.ends_with("pinggy.net") { '?' } else { '#' };
    Ok(format!("{url}/{mark}i={}", link.word))
}

/// What someone who came may do from now on: work on these phases and no others, or only look.
pub fn allow(project: &Path, body: &Value) -> Result<(), String> {
    let _one = ONE.lock().unwrap();
    let guest = GUESTS.lock().unwrap().iter().find(|guest| body["name"] == guest.name.as_str()).cloned().ok_or("They are not here any more.")?;
    let phases: Vec<&str> = body["phases"].as_array().into_iter().flatten().filter_map(Value::as_str).collect();
    // Someone who only looks may have the name of a person whose phases stay theirs.
    if guest.works || !phases.is_empty() { hand_over(project, &guest.name, &phases)? }
    GUESTS.lock().unwrap().iter_mut().filter(|other| other.token == guest.token).for_each(|guest| guest.works = !phases.is_empty());
    watch::changed();
    Ok(())
}

/// A picture from GitHub or Gravatar, or a small one somebody chose, as the page makes it: every page of this map loads
/// it, and a file of another kind can be small and still a picture of a size no page can hold.
fn face(body: &Value) -> Option<String> {
    let known = re!(r"^(https://avatars\.githubusercontent\.com/[A-Za-z0-9-]{1,39}\?s=64|https://gravatar\.com/avatar/[0-9a-f]{64}\?s=64&d=404|data:image/jpeg;base64,[A-Za-z0-9+/=]{1,16000})$");
    body["face"].as_str().filter(|face| known.is_match(face)).map(String::from)
}

fn secret() -> String {
    (0..2).map(|_| format!("{:016x}", RandomState::new().hash_one(0))).collect()
}

/// Puts someone out at once, and their phases are nobody's. The link ends with that, or they would be back by it: the
/// others stay in by their cookie. For `anyone` everybody is out, and what they had stays theirs in MAP.md, as when the
/// server ends.
pub fn remove(project: &Path, body: &Value) -> Result<(), String> {
    let _one = ONE.lock().unwrap();
    let out = {
        let mut link = LINK.lock().unwrap();
        let mut guests = GUESTS.lock().unwrap();
        let out = if body["anyone"] == true {
            guests.clear();
            None
        } else {
            let at = guests.iter().position(|guest| body["name"] == guest.name.as_str()).ok_or("They are not here any more.")?;
            Some(guests.remove(at))
        };
        *link = (!guests.is_empty()).then(|| Link { word: secret(), fresh: true });
        out
    };
    shut_if_empty();
    // They are out. A map that cannot be read now keeps their phases until someone gives them away.
    match out {
        Some(guest) if guest.works && gone(project).is_none() => hand_over(project, &guest.name, &[]),
        _ => Ok(()),
    }
}

/// The way in closes behind the last one, once their page could hear that it is over: until then it still shows the map.
fn shut_if_empty() {
    static TURN: AtomicUsize = AtomicUsize::new(0);
    if LINK.lock().unwrap().is_some() { return }
    let turn = TURN.fetch_add(1, Ordering::Relaxed) + 1;
    thread::spawn(move || {
        thread::sleep(HEARS);
        let mut tunnel = TUNNEL.lock().unwrap();
        if LINK.lock().unwrap().is_none() && TURN.load(Ordering::Relaxed) == turn { tunnel.take(); }
    });
}

/// Writes in MAP.md that these phases, and no others, are this person's.
fn hand_over(project: &Path, name: &str, phases: &[&str]) -> Result<(), String> {
    let had = Project::load(project).who();
    let given: Vec<(String, String)> = phases.iter().map(|phase| (phase.to_string(), name.to_string())).collect();
    let taken = had.iter().filter(|(phase, who)| who == name && !phases.contains(&phase.as_str())).map(|(phase, _)| (phase.clone(), String::new()));
    let change: serde_json::Map<String, Value> = given.iter().filter(|pair| !had.contains(pair)).cloned().chain(taken).map(|(phase, who)| (phase, who.into())).collect();
    if change.is_empty() { return Ok(()) }
    undo::apply(Action::parse("who", &json!({ "who": change }), &target(project))?, &project.join("map"), None)
}

fn target(project: &Path) -> Target {
    Target { map: project.join("map"), blueprint: assets::home().join("blueprint") }
}

/// For the page of the person who serves the map: who came in, and who is here.
pub fn people() -> Value {
    GUESTS.lock().unwrap().iter().map(|guest| json!({
        "name": guest.name, "face": guest.face, "works": guest.works, "seen": guest.seen, "here": here(guest), "at": guest.at.as_ref().filter(|_| here(guest)),
    })).collect::<Vec<_>>().into()
}

/// Whether there is a link, whether the person has yet to be given it, whether it leads here and until when. Never the
/// link: any program on this computer can read this.
pub fn link() -> Value {
    // Held while a way in is being opened: then none is open.
    let until = TUNNEL.try_lock().ok().and_then(|tunnel| tunnel.as_ref().map(|open| open.until));
    LINK.lock().unwrap().as_ref().map_or(Value::Null, |link| json!({ "open": until.is_some(), "until": until.flatten(), "fresh": link.fresh }))
}

fn here(guest: &Guest) -> bool {
    now_ms().saturating_sub(guest.seen) < HERE_FOR
}

pub fn is_watched() -> bool {
    GUESTS.lock().unwrap().iter().any(here)
}

/// The address the internet reaches our door at. Made for the first link, and again when it closed by itself.
fn tunnel(project: &Path) -> Result<String, String> {
    let mut tunnel = TUNNEL.lock().unwrap();
    if let Some(open) = &*tunnel { return Ok(open.url.clone()) }
    let port = door(project).map_err(|error| format!("Could not open a way in: {error}."))?;
    let mut said = String::new();
    for (program, args) in ways(port).map_err(|error| error.to_string())? {
        let Some(file) = find(program) else { continue };
        match dig(&file, &args) {
            Ok(dug) => {
                let url = dug.url.clone();
                *tunnel = Some(dug);
                // A cookie is of the address it was given at: whoever came by one before this comes in anew, under the same name.
                GUESTS.lock().unwrap().clear();
                return Ok(url);
            }
            Err(why) => said = format!(" {program} said: {why}"),
        }
    }
    Err(format!("No way in from the internet could be opened. Check the connection and try again. If it stays like this, install cloudflared, a free program that opens one.{said}"))
}

/// The programs that open one, the best first. Neither needs an account, and neither is given anything of the person's:
/// no settings, no keys. ssh is on nearly every computer, but its way in closes after an hour.
fn ways(port: u16) -> io::Result<[(&'static str, Vec<String>); 2]> {
    // Their files go in a folder of the person's own, or nothing is opened.
    let ours = own_temp("nomiss-share")?;
    let none = ours.join("none.yml");
    fs::write(&none, "")?;
    let words = |line: &str| line.split(' ').map(String::from).collect::<Vec<_>>();
    let mut cloudflared = words("tunnel --no-autoupdate --config");
    cloudflared.extend([none.display().to_string(), "--url".into(), format!("http://127.0.0.1:{port}")]);
    let nothing = if cfg!(windows) { "NUL" } else { "/dev/null" };
    let mut ssh = words(&format!("-T -F {nothing} -o BatchMode=yes -o IdentitiesOnly=yes -o IdentityFile={nothing} -o StrictHostKeyChecking=accept-new -o ExitOnForwardFailure=yes -o ConnectTimeout=15 -o ServerAliveInterval=30"));
    // One argument, with the quotes ssh asks for around a path with a space in it.
    ssh.extend(["-o".into(), format!("UserKnownHostsFile=\"{}\"", ours.join("known_hosts").display())]);
    // A name that is nobody's: ssh would send the account's.
    ssh.extend(words(&format!("-p 443 -l nomiss -R 0:127.0.0.1:{port} a.pinggy.io")));
    Ok([("cloudflared", cloudflared), ("ssh", ssh)])
}

/// Starts one, and waits until it says its address.
fn dig(file: &Path, args: &[String]) -> Result<Tunnel, String> {
    let failed = |error: io::Error| error.to_string();
    let (reader, writer) = io::pipe().map_err(failed)?;
    let mut command = Command::new(file);
    #[cfg(unix)]
    std::os::unix::process::CommandExt::process_group(&mut command, 0);
    // What it reads from stays open, or ssh takes the end of it for a goodbye.
    let mut program = command.args(args).stdin(Stdio::piped()).stdout(writer.try_clone().map_err(failed)?).stderr(writer).spawn().map_err(failed)?;
    drop(command);
    let mut leash = leash(&mut program).map_err(failed)?;
    let (id, held, (send, lines)) = (program.id(), leash.stdin.take(), channel());
    thread::spawn(move || {
        // To the end, so that the program never waits for room to write.
        let mut reader = BufReader::new(reader);
        let mut line = vec![];
        while reader.read_until(b'\n', &mut line).is_ok_and(|read| read > 0) {
            let _ = send.send(String::from_utf8_lossy(&line).trim().to_string());
            line.clear();
        }
        drop(send);
        let _ = program.wait();
        // It ended by itself: the next link gets a new address.
        TUNNEL.lock().unwrap().take_if(|open| open.id == id);
        let _ = leash.wait();
    });
    let (since, mut url, mut until, mut last) = (Instant::now(), None, None, String::new());
    while let Ok(line) = lines.recv_timeout(PATIENCE.saturating_sub(since.elapsed())) {
        until = until.or_else(|| re!(r"expire in (\d{1,4}) minutes").captures(&line)?[1].parse::<u64>().ok().map(|minutes| now_ms() + minutes * 60_000));
        url = url.or_else(|| address(&line));
        // cloudflared has its address before anything answers there.
        if let Some(url) = url.take_if(|url| !url.ends_with("trycloudflare.com") || line.contains("Registered tunnel connection")) {
            if url.ends_with("trycloudflare.com") && !named(&url, ("kevin.ns.cloudflare.com", 53)) { return Err("its new address did not come to be known".into()) }
            return Ok(Tunnel { url, id, until, _leash: held });
        }
        if !line.is_empty() { last = line }
    }
    Err(crate::helpers::text::cut(&last, 200))
}

fn address(line: &str) -> Option<String> {
    re!(r"https://[a-z0-9-]+(\.trycloudflare\.com|\.free\.pinggy\.net)").find(line).map(|found| found.as_str().to_string()).filter(|url| !url.contains("//api."))
}

/// Waits until the new name is known, and says whether it is. Whoever asks for it before that is told for a minute that
/// there is no such place, so a link must not be opened too early: the name's own server is asked, which nobody else hears of.
fn named(url: &str, server: (&str, u16)) -> bool {
    let name = url.trim_start_matches("https://");
    // One question for its address, as RFC 1035 has it.
    let mut question = vec![7, 7, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0];
    for part in name.split('.') {
        question.push(part.len() as u8);
        question.extend(part.bytes());
    }
    question.extend([0, 0, 1, 0, 1]);
    let is_there = || -> io::Result<bool> {
        let socket = UdpSocket::bind(("0.0.0.0", 0))?;
        socket.set_read_timeout(Some(Duration::from_secs(1)))?;
        socket.connect(server)?;
        socket.send(&question)?;
        let mut answer = [0; 512];
        // The seventh and eighth byte count the answers.
        Ok(socket.recv(&mut answer)? > 12 && answer[6..8] != [0, 0])
    };
    let (since, mut heard) = (Instant::now(), false);
    loop {
        let there = is_there();
        if matches!(there, Ok(true)) { return true }
        heard |= there.is_ok();
        if since.elapsed() > if heard { NAMED_BY } else { UNHEARD } { return !heard }
        thread::sleep(Duration::from_millis(500));
    }
}

/// Our side of the way in, opened once.
fn door(project: &Path) -> io::Result<u16> {
    if let Some(port) = DOOR.get() { return Ok(*port) }
    let listener = TcpListener::bind(("127.0.0.1", 0))?;
    let port = listener.local_addr()?.port();
    let project: PathBuf = project.into();
    thread::spawn(move || {
        for (from, stream) in listener.incoming().enumerate() {
            let Ok((stream, held)) = stream.and_then(|stream| Ok((stream.try_clone()?, stream))) else { thread::sleep(FULL_FOR); continue };
            let mut inside = INSIDE.lock().unwrap();
            if inside.len() >= AT_ONCE {
                // A page sends its request at once, with its cookie. Whoever showed none yet only holds the door: the one
                // who has done so longest gives way.
                let at = inside.iter().position(|place| place.2.is_none()).unwrap_or(0);
                let _ = inside.remove(at).1.shutdown(Shutdown::Both);
            }
            inside.push((from, held, None));
            drop(inside);
            let project = project.clone();
            let left = move || INSIDE.lock().unwrap().retain(|(other, ..)| *other != from);
            let answer = move || {
                let _ = std::panic::catch_unwind(|| handle(stream, &project, from));
                left()
            };
            if thread::Builder::new().spawn(answer).is_err() { left() }
        }
    });
    Ok(*DOOR.get_or_init(|| port))
}

const COOKIE: &str = "nomiss-guest";
/// Why it cannot names a folder of this computer, and a command for the person there.
const GONE: &str = "The map cannot be shown right now.";
/// A browser that was here comes back by https only. Said at this door alone: on localhost it would hold for every
/// program there.
const SAFE: &str = "Strict-Transport-Security: max-age=31536000\r\n";

fn respond(stream: &mut TcpStream, code: u16, content_type: Option<&str>, body: &str) -> io::Result<()> {
    respond_with(stream, SAFE, code, content_type, body)
}

/// Everything a guest can ask for. What is not here does not exist for them: no agents, no settings, no undo, no other
/// project, no path on this computer.
fn handle(mut stream: TcpStream, project: &Path, from: usize) -> io::Result<()> {
    let Some(request) = Request::read(&mut stream)? else { return Ok(()) };
    // The tunnel says how a request came to it. One in the clear is sent to the safe address, and nothing of it is read.
    if request.header("x-forwarded-proto") == Some("http") {
        return write!(stream, "HTTP/1.1 301 Moved\r\nLocation: https://{}{}\r\nContent-Length: 0\r\nConnection: close\r\n\r\n", request.header("host").unwrap_or(""), request.url);
    }
    let (path, query) = request.url.split_once('?').unwrap_or((&request.url, ""));
    if request.method == "POST" {
        if !request.is_from_this_page() { return respond(&mut stream, 403, None, "") }
        // Who sends it comes first: nobody waits for what a stranger has to say, but for the word of a link.
        let known = guest(&request, None, from);
        if known.is_none() && path != "/join" { return respond(&mut stream, 403, Some("text/plain"), "This link is over.") }
        let Some(body) = request.body(&mut stream, MAX_BODY)? else { return Ok(()) };
        let body: Value = serde_json::from_slice(&body).unwrap_or_default();
        if path == "/join" {
            let token = match join(project, &body) {
                Ok(token) => token,
                Err((code, why)) => return respond(&mut stream, code, Some("text/plain"), &why),
            };
            // Lax: a link in a chat is another site's, and has to open the map the second time too.
            return respond_with(&mut stream, &format!("{SAFE}Set-Cookie: {COOKIE}={token}; Path=/; HttpOnly; Secure; SameSite=Lax\r\n"), 204, None, "");
        }
        let Some(me) = known else { return Ok(()) };
        if path == "/api/face" {
            let Some(face) = face(&body) else { return respond(&mut stream, 400, Some("text/plain"), "Choose a picture.") };
            GUESTS.lock().unwrap().iter_mut().filter(|guest| guest.token == me.token).for_each(|guest| guest.face = Some(face.clone()));
            watch::changed();
            return respond(&mut stream, 204, None, "");
        }
        return match change(project, &me, path, &body) {
            Ok(()) => respond(&mut stream, 204, None, ""),
            Err(why) => respond(&mut stream, 400, Some("text/plain"), &why),
        };
    }
    let at = query.strip_prefix("at=").filter(|at| re!(r"^[A-Za-z0-9._/-]{1,120}$").is_match(at));
    let Some(me) = guest(&request, (path == "/activity").then_some(at), from) else {
        return if path == "/" { respond(&mut stream, 200, Some("text/html; charset=utf-8"), &assets::door().replace("__NONCE__", &secret())) } else { respond(&mut stream, 403, None, "") };
    };
    if gone(project).is_some() && ["/", "/data"].contains(&path) {
        return respond(&mut stream, 404, Some("text/plain"), GONE);
    }
    match path {
        "/" => {
            // The change this page has the map of: it asks for those after it.
            let changes = watch::CHANGES.load(Ordering::SeqCst);
            let mut data = data(project, &me);
            data["guest"]["map"] = changes.into();
            match render(&data, "") {
                Ok(html) => respond(&mut stream, 200, Some("text/html; charset=utf-8"), &html),
                Err(_) => respond(&mut stream, 500, Some("text/plain"), "The map could not be shown."),
            }
        }
        "/data" => respond(&mut stream, 200, Some("application/json"), &data(project, &me).to_string()),
        "/activity" => {
            let mut live = live(project, json!({ "map": watch::CHANGES.load(Ordering::SeqCst) }));
            // Where each agent is, as the page draws it. What it was asked to do is the person's own.
            for agent in live["agents"].as_array_mut().into_iter().flatten().filter_map(Value::as_object_mut) {
                agent.retain(|key, _| ["agent", "step", "state", "at"].contains(&key.as_str()));
            }
            respond(&mut stream, 200, Some("application/json"), &live.to_string())
        }
        _ => respond(&mut stream, 404, None, ""),
    }
}

/// The word their cookie gets. Whoever comes by the link is told what the map is called, and says who they are before they
/// see it: a name nobody else here has, the person at this computer among them. It proves nothing, so someone a phase is
/// given to only looks as well, until the person says it is theirs.
fn join(project: &Path, body: &Value) -> Result<String, (u16, String)> {
    let link = LINK.lock().unwrap();
    if link.as_ref().is_none_or(|link| body["token"] != link.word.as_str()) { return Err((403, String::new())) }
    let map = Project::load(project);
    let Some(name) = body["name"].as_str().map(str::trim) else { return Err((200, map.head.as_ref().map_or_else(String::new, |_| called(&map)))) };
    let no = |why: &str| Err((400, why.into()));
    // What joins letters or picks how one looks is in names as people type them, and shows nothing: with it, one could look like someone else's.
    let name = name.replace(|c| matches!(c, '\u{200c}' | '\u{200d}' | '\u{34f}' | '\u{17b4}' | '\u{17b5}' | '\u{180b}'..='\u{180f}' | '\u{fe00}'..='\u{fe0f}' | '\u{fff0}'..='\u{ffff}' | '\u{1bca0}'..='\u{1bca3}' | '\u{1d173}'..='\u{1d17a}' | '\u{e0100}'..='\u{e01ef}'), "");
    if !is_person(name.trim()) { return no("Up to 40 letters, no comma or bracket") }
    // Two spaces are one on the page, and "the user" is what the map calls the person themselves.
    let name = collapse(&name);
    let mut guests = GUESTS.lock().unwrap();
    if guests.iter().any(|guest| guest.name.to_lowercase() == name.to_lowercase()) || map.is_me()(&name) || name.eq_ignore_ascii_case("the user") { return no("Someone here has that name") }
    if guests.len() >= MOST { return no("There is no more room here") }
    let token = secret();
    guests.push(Guest { name, token: token.clone(), works: false, face: face(body), seen: now_ms(), at: None });
    drop(guests);
    watch::changed();
    Ok(token)
}

/// Who sent this, by the cookie the link got them. A page that says what it shows marks them as here.
fn guest(request: &Request, at: Option<Option<&str>>, from: usize) -> Option<Guest> {
    let token = request.header("cookie")?.split(';').find_map(|pair| pair.trim().strip_prefix(COOKIE)?.strip_prefix('='))?;
    let mut guests = GUESTS.lock().unwrap();
    let guest = guests.iter_mut().find(|guest| guest.token == token)?;
    // One place at the door is theirs from now on. What they take beyond it is held like a stranger's: there is always one
    // of those to give way, since all guests together are fewer than there are places.
    let mut inside = INSIDE.lock().unwrap();
    if !inside.iter().any(|(.., whose)| whose.as_deref() == Some(token)) { inside.iter_mut().filter(|(other, ..)| *other == from).for_each(|place| place.2 = Some(token.into())) }
    drop(inside);
    if let Some(at) = at {
        guest.seen = now_ms();
        guest.at = at.map(String::from);
    }
    Some(guest.clone())
}

/// The phases this guest may write in: those MAP.md gives them now, so that taking one back works at once.
fn phases(project: &Project, guest: &Guest) -> Vec<String> {
    project.who().into_iter().filter(|(_, who)| guest.works && *who == guest.name).map(|(phase, _)| phase).collect()
}

/// The map as guests get it, built once for each change: every page of theirs asks again and again.
static BUILT: Mutex<(u64, u64, Value)> = Mutex::new((0, 0, Value::Null));

/// The map as a guest gets it: as it is now, without its past, the code's address or what other maps decided.
fn data(project: &Path, guest: &Guest) -> Value {
    // Counted before it is read: a map is never older than the change it is kept under.
    let changes = watch::CHANGES.load(Ordering::SeqCst);
    let map = Project::load(project);
    let mut built = BUILT.lock().unwrap();
    // Two seconds at most, since nothing counts the changes while nobody has the map open. They begin once it is built:
    // whoever waited for it takes it too.
    if built.0 < changes || now_ms().saturating_sub(built.1) > 2000 {
        let whole = for_others(&Blueprint::installed(), Some(&map));
        *built = (changes, now_ms(), whole);
    }
    let mut data = built.2.clone();
    drop(built);
    data["guest"] = json!({ "name": guest.name, "phases": phases(&map, guest), "face": guest.face });
    data
}

/// Ticks a task, adds a note or adds a step, in a phase of their own.
fn change(project: &Path, me: &Guest, path: &str, body: &Value) -> Result<(), String> {
    let kind = path.strip_prefix("/api/").filter(|kind| ["task", "note", "step"].contains(kind)).ok_or("bad request")?;
    let phase = body[if kind == "step" { "phase" } else { "id" }].as_str().map(phase_of).ok_or("bad request")?;
    // Whoever was put out while this waited writes nothing more.
    let _one = ONE.lock().unwrap();
    if !GUESTS.lock().unwrap().iter().any(|guest| guest.token == me.token) || !phases(&Project::load(project), me).iter().any(|own| own == phase) {
        return Err("This phase is not yours to change.".into());
    }
    if gone(project).is_some() { return Err(GONE.into()) }
    let mut body = body.clone();
    // The commit is by whoever keeps the map, and agents read the file: the note says first whose words these are, where
    // nothing the guest writes can stand before it.
    // The day the page puts in front stays in front, where the page reads it.
    if let Some(note) = body["note"].as_str() {
        let day = re!(r"^\d{4}-\d\d-\d\d: ").find(note).map_or("", |day| day.as_str());
        body["note"] = format!("{day}{}, a guest: {}", me.name, &note[day.len()..]).into()
    }
    let target = target(project);
    let action = Action::parse(kind, &body, &target)?;
    // Every page is sent every step whole, and what can be taken back holds it twice.
    if fs::metadata(action.file(&target.map)).is_ok_and(|file| file.len() > FULL) || kind == "step" && names(&target.map.join(phase)).len() >= STEPS {
        return Err("There is no more room here. Ask whoever sent you the link to make some.".into());
    }
    undo::apply(action, &target.map, Some(&me.name))?;
    // Their page asks for the map at once, and is to find what they wrote in it.
    watch::changed();
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_new_name_is_asked_for_until_it_is_there() {
        let server = UdpSocket::bind("127.0.0.1:0").unwrap();
        let port = server.local_addr().unwrap().port();
        let answers = thread::spawn(move || {
            let mut packet = [0; 512];
            for known in [0, 1] {
                let (read, from) = server.recv_from(&mut packet).unwrap();
                assert_eq!(&packet[12..read], b"\x0aquiet-tree\x07example\0\0\x01\0\x01");
                packet[7] = known;
                server.send_to(&packet[..read], from).unwrap();
            }
        });
        assert!(named("https://quiet-tree.example", ("127.0.0.1", port)));
        answers.join().unwrap();
    }
}
