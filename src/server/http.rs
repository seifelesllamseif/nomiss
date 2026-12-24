use std::collections::HashMap;
use std::io::{self, Read, Write};
use std::net::TcpStream;
use std::time::{Duration, Instant};

const MAX_HEAD: usize = 64 << 10;
pub const MAX_BODY: usize = 64 << 10;
/// All that a map says, to be put into another language.
pub const MAX_WORDS: usize = 16 << 20;
/// For a whole request to come, and for each piece of its answer to go: whoever sends a byte now and then, or reads
/// none, holds a place for nothing.
const PATIENCE: Duration = Duration::from_secs(10);

pub struct Request {
    pub method: String,
    pub url: String,
    headers: HashMap<String, String>,
    body_start: Vec<u8>,
    until: Instant,
}

/// The next piece of a request, or nothing once its time is up.
fn some(stream: &mut TcpStream, until: Instant, chunk: &mut [u8]) -> io::Result<usize> {
    let left = until.saturating_duration_since(Instant::now());
    if left.is_zero() { return Ok(0) }
    stream.set_read_timeout(Some(left))?;
    stream.read(chunk)
}

impl Request {
    pub fn read(stream: &mut TcpStream) -> io::Result<Option<Request>> {
        stream.set_write_timeout(Some(PATIENCE))?;
        let until = Instant::now() + PATIENCE;
        let mut buffer = vec![];
        let mut chunk = [0u8; 4096];
        let end = loop {
            let n = some(stream, until, &mut chunk)?;
            if n == 0 || buffer.len() > MAX_HEAD {
                return Ok(None);
            }
            buffer.extend_from_slice(&chunk[..n]);
            if let Some(i) = buffer.windows(4).position(|w| w == b"\r\n\r\n") {
                break i;
            }
        };
        let head = String::from_utf8_lossy(&buffer[..end]).into_owned();
        let mut lines = head.split("\r\n");
        let mut first = lines.next().unwrap_or("").split(' ');
        let method = first.next().unwrap_or("").to_string();
        let url = first.next().unwrap_or("").to_string();
        let headers = lines.filter_map(|l| l.split_once(':')).map(|(k, v)| (k.trim().to_ascii_lowercase(), v.trim().to_string())).collect();
        Ok(Some(Request { method, url, headers, body_start: buffer[end + 4..].to_vec(), until }))
    }

    pub fn header(&self, name: &str) -> Option<&str> {
        self.headers.get(name).map(String::as_str)
    }

    pub fn body(&self, stream: &mut TcpStream, most: usize) -> io::Result<Option<Vec<u8>>> {
        let length: usize = self.header("content-length").and_then(|l| l.parse().ok()).unwrap_or(0);
        if length > most {
            return Ok(None);
        }
        let mut body = self.body_start.clone();
        let mut chunk = [0u8; 4096];
        while body.len() < length {
            let n = some(stream, self.until, &mut chunk)?;
            if n == 0 {
                break;
            }
            body.extend_from_slice(&chunk[..n]);
        }
        body.truncate(length); // what comes after it is no part of it
        Ok(Some(body))
    }

    pub fn is_local(&self) -> bool {
        re!(r"^(127\.0\.0\.1|localhost)(:[0-9]+)?$").is_match(self.header("host").unwrap_or(""))
    }

    pub fn is_from_this_page(&self) -> bool {
        let same_origin = self.header("origin").is_none_or(|origin| origin.split_once("://").map(|(_, host)| host) == self.header("host"));
        same_origin && self.header("content-type").is_some_and(|c| c.starts_with("application/json"))
    }
}

/// Who may show the map in a frame: a page on this computer, or an editor's own browser. A website could lay a button
/// of its own over one of the map's.
const FRAMED_BY: &str = "frame-ancestors 'self' http://localhost:* http://127.0.0.1:* vscode-file: vscode-webview:";

pub fn respond(stream: &mut TcpStream, code: u16, content_type: Option<&str>, body: &str) -> io::Result<()> {
    respond_with(stream, "", code, content_type, body)
}

/// With more headers, each ending its line.
pub fn respond_with(stream: &mut TcpStream, more: &str, code: u16, content_type: Option<&str>, body: &str) -> io::Result<()> {
    write!(stream, "{}{more}Content-Length: {}\r\n\r\n{body}", head(code, content_type), body.len())
}

/// The start of an answer that comes bit by bit, and is over when the connection is.
pub fn begin(stream: &mut TcpStream) -> io::Result<()> {
    write!(stream, "{}\r\n", head(200, Some("text/plain")))
}

fn head(code: u16, content_type: Option<&str>) -> String {
    let reason = match code {
        200 => "OK",
        204 => "No Content",
        400 => "Bad Request",
        403 => "Forbidden",
        404 => "Not Found",
        409 => "Conflict",
        _ => "Internal Server Error",
    };
    // It is what it says it is, and no other site loads it as a picture or a script of its own.
    let typed = content_type.map_or(String::new(), |t| format!("Content-Type: {t}\r\nX-Content-Type-Options: nosniff\r\nCross-Origin-Resource-Policy: same-origin\r\nCache-Control: no-store\r\nContent-Security-Policy: {FRAMED_BY}\r\n"));
    format!("HTTP/1.1 {code} {reason}\r\n{typed}Connection: close\r\n")
}

pub fn open_event_stream(stream: &mut TcpStream) -> io::Result<()> {
    // A page that stopped reading must not hold up the others: it is dropped, and asks again when it wakes.
    stream.set_write_timeout(Some(Duration::from_secs(1)))?;
    stream.write_all(b"HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nCache-Control: no-store\r\nConnection: keep-alive\r\n\r\n: connected\n\n")
}
