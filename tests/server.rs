mod common;

use common::{fm, tree};
use std::io::{BufRead, BufReader, Read, Write};
use std::net::TcpStream;
use std::process::{Child, Command, Stdio};

struct Server(Child);

impl Drop for Server {
    fn drop(&mut self) {
        let _ = self.0.kill();
        let _ = self.0.wait();
    }
}

#[test]
fn only_a_page_opened_on_this_computer_reads_or_changes_the_map() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 8\nsituation: [users]", "\n# shop\n"))]);
    let mut server = Server(Command::new(env!("CARGO_BIN_EXE_nomiss")).args(["serve", "--port", "0"]).arg(&dir).stdout(Stdio::piped()).spawn().unwrap());
    let mut line = String::new();
    BufReader::new(server.0.stdout.as_mut().unwrap()).read_line(&mut line).unwrap();
    let ours = line.split("http://").nth(1).and_then(|rest| rest.split_whitespace().next()).unwrap_or_else(|| panic!("{line}"));
    let reply = |first: &str, headers: &[&str], body: &str| {
        let mut stream = TcpStream::connect(ours).unwrap();
        let head = [&[first], headers].concat().join("\r\n");
        stream.write_all(format!("{head}\r\nContent-Length: {}\r\n\r\n{body}", body.len()).as_bytes()).unwrap();
        let mut reply = String::new();
        stream.read_to_string(&mut reply).unwrap();
        reply
    };
    let ask = |first: &str, headers: &[&str], body: &str| reply(first, headers, body).split(' ').nth(1).and_then(|code| code.parse().ok()).unwrap_or(0);
    let host = format!("Host: {ours}");
    let origin = format!("Origin: http://{ours}");
    let json = "Content-Type: application/json";

    for path in ["/", "/project", "/activity", "/events", "/update"] {
        // A website that points its own name at 127.0.0.1 sends that name.
        assert_eq!(ask(&format!("GET {path} HTTP/1.1"), &["Host: site.test:6420"], ""), 403, "{path}");
    }
    for path in ["/", "/project", "/activity"] {
        assert_eq!(ask(&format!("GET {path} HTTP/1.1"), &[&host], ""), 200, "{path}");
    }

    let lost = reply("GET /nowhere HTTP/1.1", &[&host], "");
    assert!(lost.starts_with("HTTP/1.1 404 ") && lost.contains(r#"<a href="/">"#), "{lost}");

    // A website that shows the map in a frame could lay its own button over one of the map's.
    assert!(reply("GET / HTTP/1.1", &[&host], "").split("\r\n\r\n").next().unwrap().contains("Content-Security-Policy: frame-ancestors 'self' "));

    let grow = |headers: &[&str]| ask("POST /api/situation HTTP/1.1", headers, r#"{"word": "team", "on": true}"#);
    let head = || std::fs::read_to_string(dir.join("map/MAP.md")).unwrap();
    for wrong in [&["Host: site.test", json][..], &[&host, "Origin: http://site.test", json], &[&host, &origin, "Content-Type: text/plain"]] {
        assert_eq!(grow(wrong), 403, "{wrong:?}");
    }
    assert!(head().contains("situation: [users]\n"));
    assert_eq!(grow(&[&host, &origin, json]), 204);
    assert!(head().contains("situation: [users, team]\n"));
}
