//! Other people at this map over the internet, let in by the person who serves it: to look, or to work on their own
//! phases. They come in by a door of their own, a second listener that only a tunnel leads to, so nothing a guest sends
//! can pass for the person at this computer. Links end with the server.
use super::actions::{Action, Target};
use super::http::{Request, respond};
use super::programs::{find, leash};
use super::routes::{gone, live};
use super::{undo, watch};
use crate::assets;
use crate::helpers::clock::now_ms;
use crate::helpers::fs::{names, own_temp};
use crate::page::{for_others, render};
use crate::store::{Blueprint, Project, phase_of, project::is_person};
use serde_json::{Value, json};
use std::fs;
use std::hash::{BuildHasher, RandomState};
use std::io::{self, BufRead, BufReader, Write};
use std::net::{Shutdown, TcpListener, TcpStream, UdpSocket};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::Ordering;
use std::sync::mpsc::channel;
use std::sync::{Mutex, OnceLock};
use std::thread;
use std::time::{Duration, Instant};

struct Guest {
    name: String,
    token: String,
    /// On the phases `who` in MAP.md gives this name. Otherwise they only look.
    works: bool,
    /// Came by the link for anyone.
    walked_in: bool,
    /// Their picture: an address `is_face` knows, or the picture itself.
    face: Option<String>,
    seen: u64,
    /// The step or phase they have open.
    at: Option<String>,
}

/// The way in from the internet: a program that carries what comes to `url` to our door. It ends with its leash.
struct Tunnel {
    url: String,
    _program: Child,
    _leash: Child,
}

static GUESTS: Mutex<Vec<Guest>> = Mutex::new(vec![]);
/// The word in the link for anyone, while there is one. Whoever comes by it says a name, and only looks.
static ANYONE: Mutex<Option<String>> = Mutex::new(None);
static TUNNEL: Mutex<Option<Tunnel>> = Mutex::new(None);
static DOOR: OnceLock<u16> = OnceLock::new();
/// Who is at the door: the how-manieth they are, their connection, and whose cookie they showed, if one that works.
static INSIDE: Mutex<Vec<(usize, TcpStream, Option<String>)>> = Mutex::new(vec![]);
/// One at a time: who is let in or put out, whose phases are whose, and what a guest writes.
static ONE: Mutex<()> = Mutex::new(());

/// A page asks every few seconds: with this many at once someone is only holding the door.
const AT_ONCE: usize = 64;
/// By the link for anyone: more than this is not a team.
const MOST: usize = 50;
/// A step file a guest still adds to, and the files of a phase a guest still adds a step to.
const FULL: u64 = 256 << 10;
const STEPS: usize = 100;
const PATIENCE: Duration = Duration::from_secs(20);
/// Where that server cannot be asked, this long is enough.
const NAMED_BY: Duration = Duration::from_secs(40);
/// A page that has not asked for this long is closed, or asleep.
const HERE_FOR: u64 = 15_000;

/// Lets someone in, or changes what they may do, and gives the link to send them: the same one as long as it leads here.
/// Or lets in whoever has the link.
pub fn invite(project: &Path, body: &Value) -> Result<String, String> {
    if body["anyone"] == true {
        let url = tunnel(project)?;
        let word = ANYONE.lock().unwrap().get_or_insert_with(secret).clone();
        return Ok(format!("{url}/#i={word}"));
    }
    let name = body["name"].as_str().map(str::trim).filter(|name| is_person(name)).ok_or("Give a name of up to 40 letters, without a comma or a bracket.")?;
    let phases: Option<Vec<&str>> = body["phases"].as_array().map(|list| list.iter().filter_map(Value::as_str).collect());
    if phases.as_ref().is_some_and(Vec::is_empty) {
        return Err("Pick at least one phase for them to work on.".into());
    }
    let url = tunnel(project)?;
    let _one = ONE.lock().unwrap();
    hand_over(project, name, phases.as_deref().unwrap_or_default()).inspect_err(|_| shut_if_empty())?;
    let mut guests = GUESTS.lock().unwrap();
    // Whoever came by the link for anyone only said this name: the person asked in gets a link nobody else holds.
    guests.retain(|guest| !guest.walked_in || guest.name != name);
    let at = guests.iter().position(|guest| guest.name == name).unwrap_or_else(|| {
        guests.push(Guest { name: name.into(), token: secret(), works: false, walked_in: false, face: None, seen: 0, at: None });
        guests.len() - 1
    });
    guests[at].works = phases.is_some();
    if let Some(face) = face(body) { guests[at].face = Some(face) }
    watch::changed();
    Ok(format!("{url}/#i={}", guests[at].token))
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

/// Their link stops working at once, and their phases are nobody's. The way in closes behind the last one. The link for
/// anyone takes along those who came by it.
pub fn remove(project: &Path, body: &Value) -> Result<(), String> {
    let _one = ONE.lock().unwrap();
    let name = {
        let mut anyone = ANYONE.lock().unwrap();
        let mut guests = GUESTS.lock().unwrap();
        if body["anyone"] == true {
            *anyone = None;
            guests.retain(|guest| !guest.walked_in);
            None
        } else {
            let at = guests.iter().position(|guest| body["name"] == guest.name.as_str()).ok_or("bad request")?;
            Some(guests.remove(at).name)
        }
    };
    shut_if_empty();
    // They are out. A map that cannot be read now keeps their phases until someone gives them away.
    match name {
        Some(name) if gone(project).is_none() => hand_over(project, &name, &[]),
        _ => Ok(()),
    }
}

/// The way in closes behind the last one.
fn shut_if_empty() {
    let empty = ANYONE.lock().unwrap().is_none() && GUESTS.lock().unwrap().is_empty();
    if empty { TUNNEL.lock().unwrap().take(); }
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

/// For the page of the person who serves the map: who may come in, and who is here. Never a link: any program on this
/// computer can read this.
pub fn people() -> Value {
    let open = is_open();
    GUESTS.lock().unwrap().iter().map(|guest| json!({
        "name": guest.name, "face": guest.face, "works": guest.works, "seen": guest.seen, "here": here(guest), "at": guest.at.as_ref().filter(|_| here(guest)), "open": open,
    })).collect::<Vec<_>>().into()
}

/// Whether there is a link for anyone, and whether it leads here.
pub fn anyone() -> Value {
    if ANYONE.lock().unwrap().is_some() { json!({ "open": is_open() }) } else { Value::Null }
}

fn is_open() -> bool {
    // Held while one is being opened: then none is open.
    TUNNEL.try_lock().is_ok_and(|tunnel| tunnel.is_some())
}

fn here(guest: &Guest) -> bool {
    now_ms().saturating_sub(guest.seen) < HERE_FOR
}

pub fn is_watched() -> bool {
    GUESTS.lock().unwrap().iter().any(here)
}

/// The address the internet reaches our door at. Made for the first guest, and again when it closed by itself.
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
    let leash = leash(&mut program).map_err(failed)?;
    let (send, lines) = channel();
    thread::spawn(move || {
        // To the end, so that the program never waits for room to write.
        let mut reader = BufReader::new(reader);
        let mut line = vec![];
        let mut ours = None;
        while reader.read_until(b'\n', &mut line).is_ok_and(|read| read > 0) {
            let said = String::from_utf8_lossy(&line).trim().to_string();
            ours = ours.or_else(|| address(&said));
            let _ = send.send(said);
            line.clear();
        }
        drop(send);
        // It ended by itself: the next link gets a new address.
        TUNNEL.lock().unwrap().take_if(|open| Some(&open.url) == ours.as_ref());
    });
    let (since, mut url, mut last) = (Instant::now(), None, String::new());
    while let Ok(line) = lines.recv_timeout(PATIENCE.saturating_sub(since.elapsed())) {
        url = url.or_else(|| address(&line));
        // cloudflared has its address before anything answers there.
        if let Some(url) = url.take_if(|url| !url.ends_with("trycloudflare.com") || line.contains("Registered tunnel connection")) {
            if url.ends_with("trycloudflare.com") { wait_for_name(&url) }
            return Ok(Tunnel { url, _program: program, _leash: leash });
        }
        if !line.is_empty() { last = line }
    }
    Err(crate::helpers::text::cut(&last, 200))
}

fn address(line: &str) -> Option<String> {
    re!(r"https://[a-z0-9-]+(\.trycloudflare\.com|\.free\.pinggy\.net)").find(line).map(|found| found.as_str().to_string()).filter(|url| !url.contains("//api."))
}

/// Until the new name is known. Whoever asks for it before that is told for a minute that there is no such place, so a
/// link must not be opened too early: the name's own server is asked, which nobody else hears of.
fn wait_for_name(url: &str) {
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
        socket.connect(("kevin.ns.cloudflare.com", 53))?;
        socket.send(&question)?;
        let mut answer = [0; 512];
        // The seventh and eighth byte count the answers.
        Ok(socket.recv(&mut answer)? > 12 && answer[6..8] != [0, 0])
    };
    let since = Instant::now();
    while since.elapsed() < NAMED_BY && !is_there().unwrap_or(false) {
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
        for (from, stream) in listener.incoming().flatten().enumerate() {
            let Ok(held) = stream.try_clone() else { continue };
            let mut inside = INSIDE.lock().unwrap();
            if inside.len() >= AT_ONCE {
                // A page sends its request at once, with its cookie. Whoever showed none yet only holds the door: the one
                // who has done so longest gives way. With none of those, the guest with the most places gives up one.
                let most = |at: &usize| inside.iter().filter(|other| other.2 == inside[*at].2).count();
                let at = inside.iter().position(|place| place.2.is_none()).or((0..inside.len()).rev().max_by_key(most)).unwrap_or(0);
                let _ = inside.remove(at).1.shutdown(Shutdown::Both);
            }
            inside.push((from, held, None));
            drop(inside);
            let project = project.clone();
            thread::spawn(move || {
                let _ = std::panic::catch_unwind(|| handle(stream, &project, from));
                INSIDE.lock().unwrap().retain(|(other, ..)| *other != from);
            });
        }
    });
    Ok(*DOOR.get_or_init(|| port))
}

const COOKIE: &str = "nomiss-guest";
/// Why it cannot names a folder of this computer, and a command for the person there.
const GONE: &str = "The map cannot be shown right now.";
/// All anyone sees without a link that works. It says nothing of the map.
const JOIN: &str = r#"<!doctype html><html lang="en"><title>nomiss</title><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><meta name="color-scheme" content="light dark"><style>body{font:16px/1.6 system-ui;max-width:40rem;margin:20vh auto;padding:0 1.25rem}h1{font:inherit}form{display:flex;gap:.5rem}form[hidden]{display:none}input,button{font:inherit;min-width:0;padding:.4rem .75rem;border:1px solid #8888;border-radius:.6rem}input{flex:1}button{cursor:pointer}</style><main><h1 id="p" aria-live="polite">Opening the map…</h1><form id="f" hidden><input id="n" aria-label="Your name" placeholder="Name or @github" maxlength="40" dir="auto" autocomplete="name" required><button>Open the map</button></form></main><script>
const token = location.hash.match(/^#i=([0-9a-f]+)$/)?.[1]
const no = "This invitation does not work any more. Ask for a new one."
const join = (name, face) => fetch("/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, name, face }) }).then(async (r) => {
  if (r.status === 204) return location.replace("/")
  p.textContent = r.status === 403 ? no : await r.text()
  f.hidden = r.status === 403
  if (!f.hidden) n.focus()
}, () => p.textContent = "The map did not answer. Open the link again.")
f.onsubmit = (e) => {
  e.preventDefault()
  const at = n.value.trim().match(/^@([A-Za-z0-9-]{1,39})$/)?.[1]
  join(at ?? n.value, at && `https://avatars.githubusercontent.com/${at}?s=64`)
}
token ? join() : p.textContent = no
</script>"#;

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
        if known.is_none() && path != "/join" { return respond(&mut stream, 403, Some("text/plain"), "This invitation does not work any more.") }
        let Some(body) = request.body(&mut stream)? else { return Ok(()) };
        let body: Value = serde_json::from_slice(&body).unwrap_or_default();
        if path == "/join" {
            let token = match join(project, &body) {
                Ok(token) => token,
                Err((code, why)) => return respond(&mut stream, code, Some("text/plain"), why),
            };
            // Lax: a link in a chat is another site's, and has to open the map the second time too.
            return write!(stream, "HTTP/1.1 204 No Content\r\nSet-Cookie: {COOKIE}={token}; Path=/; HttpOnly; Secure; SameSite=Lax\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
        }
        let Some((name, works)) = known else { return Ok(()) };
        if path == "/api/face" {
            let Some(face) = face(&body) else { return respond(&mut stream, 400, Some("text/plain"), "Choose a picture.") };
            GUESTS.lock().unwrap().iter_mut().filter(|guest| guest.name == name).for_each(|guest| guest.face = Some(face.clone()));
            watch::changed();
            return respond(&mut stream, 204, None, "");
        }
        return match change(project, &name, works, path, &body) {
            Ok(()) => respond(&mut stream, 204, None, ""),
            Err(why) => respond(&mut stream, 400, Some("text/plain"), &why),
        };
    }
    let at = query.strip_prefix("at=").filter(|at| re!(r"^[A-Za-z0-9._/-]{1,120}$").is_match(at));
    let Some((name, works)) = guest(&request, (path == "/activity").then_some(at), from) else {
        return if path == "/" { respond(&mut stream, 200, Some("text/html; charset=utf-8"), JOIN) } else { respond(&mut stream, 403, None, "") };
    };
    if gone(project).is_some() && ["/", "/data"].contains(&path) {
        return respond(&mut stream, 404, Some("text/plain"), GONE);
    }
    match path {
        "/" => match render(&data(project, &name, works), "") {
            Ok(html) => respond(&mut stream, 200, Some("text/html; charset=utf-8"), &html),
            Err(_) => respond(&mut stream, 500, Some("text/plain"), "The map could not be shown."),
        },
        "/data" => respond(&mut stream, 200, Some("application/json"), &data(project, &name, works).to_string()),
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

/// The word their cookie gets. By the link for anyone, a name is asked first: one nobody else here has, nor anyone the
/// map names. A name proves nothing, so it must not read as someone else's.
fn join(project: &Path, body: &Value) -> Result<String, (u16, &'static str)> {
    let token = body["token"].as_str().ok_or((403, ""))?;
    let anyone = ANYONE.lock().unwrap();
    let mut guests = GUESTS.lock().unwrap();
    if guests.iter().any(|guest| guest.token == token) { return Ok(token.into()) }
    if anyone.as_deref() != Some(token) { return Err((403, "")) }
    let Some(name) = body["name"].as_str().map(str::trim) else { return Err((400, "What is your name?")) };
    // The two that join letters show nothing either: in a name a stranger gives, they make it look like someone else's.
    if !is_person(name) || name.contains(['\u{200c}', '\u{200d}']) { return Err((400, "Use a name of up to 40 letters, without a comma or a bracket.")) }
    if guests.iter().any(|guest| guest.name.to_lowercase() == name.to_lowercase()) || Project::load(project).knows(name) { return Err((400, "Someone here has that name. Add a letter of your last name.")) }
    if guests.len() >= MOST { return Err((400, "The map is full. Ask who sent you the link.")) }
    let token = secret();
    guests.push(Guest { name: name.into(), token: token.clone(), works: false, walked_in: true, face: face(body), seen: now_ms(), at: None });
    drop(guests);
    watch::changed();
    Ok(token)
}

/// Who sent this, by the cookie their link got them, and whether they may work. A page that says what it shows marks them as
/// here. Their connection keeps its place at the door from now on.
fn guest(request: &Request, at: Option<Option<&str>>, from: usize) -> Option<(String, bool)> {
    let token = request.header("cookie")?.split(';').find_map(|pair| pair.trim().strip_prefix(COOKIE)?.strip_prefix('='))?;
    let mut guests = GUESTS.lock().unwrap();
    let guest = guests.iter_mut().find(|guest| guest.token == token)?;
    INSIDE.lock().unwrap().iter_mut().filter(|(other, ..)| *other == from).for_each(|place| place.2 = Some(guest.name.clone()));
    if let Some(at) = at {
        guest.seen = now_ms();
        guest.at = at.map(String::from);
    }
    Some((guest.name.clone(), guest.works))
}

/// The phases this guest may write in: those MAP.md gives them now, so that taking one back works at once.
fn phases(project: &Project, name: &str, works: bool) -> Vec<String> {
    project.who().into_iter().filter(|(_, who)| works && who == name).map(|(phase, _)| phase).collect()
}

/// The map as guests get it, built once for each change: every page of theirs asks again and again.
static BUILT: Mutex<(u64, u64, Value)> = Mutex::new((0, 0, Value::Null));

/// The map as a guest gets it: as it is now, without its past, the code's address or what other maps decided.
fn data(project: &Path, name: &str, works: bool) -> Value {
    let map = Project::load(project);
    let mut built = BUILT.lock().unwrap();
    // A second or two at most, since nothing counts the changes while nobody has the map open.
    let (now, changes) = (now_ms(), watch::CHANGES.load(Ordering::SeqCst) + 1);
    if built.0 != changes || now.saturating_sub(built.1) > 2000 {
        *built = (changes, now, for_others(&Blueprint::installed(), Some(&map)));
    }
    let mut data = built.2.clone();
    drop(built);
    let face = GUESTS.lock().unwrap().iter().find(|guest| guest.name == name).and_then(|guest| guest.face.clone());
    data["me"] = Value::Null;
    data["guest"] = json!({ "name": name, "phases": phases(&map, name, works), "face": face });
    data
}

/// Ticks a task, adds a note or adds a step, in a phase of their own.
fn change(project: &Path, name: &str, works: bool, path: &str, body: &Value) -> Result<(), String> {
    let kind = path.strip_prefix("/api/").filter(|kind| ["task", "note", "step"].contains(kind)).ok_or("bad request")?;
    let phase = body[if kind == "step" { "phase" } else { "id" }].as_str().map(phase_of).ok_or("bad request")?;
    // Whoever was put out while this waited writes nothing more.
    let _one = ONE.lock().unwrap();
    if !GUESTS.lock().unwrap().iter().any(|guest| guest.name == name) || !phases(&Project::load(project), name, works).iter().any(|own| own == phase) {
        return Err("This phase is not yours to change.".into());
    }
    if gone(project).is_some() { return Err(GONE.into()) }
    let mut body = body.clone();
    // The commit is by whoever keeps the map, and agents read the file: the note says first whose words these are, where
    // nothing the guest writes can stand before it.
    // The day the page puts in front stays in front, where the page reads it.
    if let Some(note) = body["note"].as_str() {
        let day = re!(r"^\d{4}-\d\d-\d\d: ").find(note).map_or("", |day| day.as_str());
        body["note"] = format!("{day}{name}, a guest: {}", &note[day.len()..]).into()
    }
    let target = target(project);
    let action = Action::parse(kind, &body, &target)?;
    // Every page is sent every step whole, and what can be taken back holds it twice.
    if fs::metadata(action.file(&target.map)).is_ok_and(|file| file.len() > FULL) || kind == "step" && names(&target.map.join(phase)).len() >= STEPS {
        return Err("There is no more room here. Ask whoever sent you the link to make some.".into());
    }
    undo::apply(action, &target.map, Some(name))?;
    // Their page asks for the map at once, and is to find what they wrote in it.
    watch::changed();
    Ok(())
}
