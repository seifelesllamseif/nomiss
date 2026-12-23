//! `nomiss name`: is a name free as a domain, in the app stores and as social handles?
//! Each place answers without a login (checked 2026-12-21):
//!   domain     the registry's RDAP server      404 = free, 200 = registered
//!   App Store  itunes.apple.com/search          the apps, as JSON
//!   Google Play  its search page                the app titles in the HTML
//!   YouTube    youtube.com/@h                   404 = free, 200 = taken
//!   TikTok     oembed for @h                    400 = free (or banned), 200 = taken
//!   Instagram, Facebook  link-preview page      an og:title naming the account = taken
//!   X          publish.twitter.com oembed       404 = free, 200 = taken
// ponytail: public pages, not APIs; any of them can change. An odd answer is "unknown", never a guess, and free
// always reads "looks free": only claiming it is sure.
use serde_json::{Value, json};
use std::process::{Command, Stdio};

const BROWSER: &str = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

pub fn run(names: &[String], as_json: bool) -> i32 {
    if names.is_empty() {
        eprintln!("error: which name? Run: nomiss name <name or domain> [more...], such as nomiss name conjugo conjugo.app");
        return 2;
    }
    let all: Vec<Value> = names.iter().map(|n| check(n)).collect();
    if as_json {
        println!("{}", json!({ "names": all }));
        return 0;
    }
    for one in &all {
        println!("{}", one["name"].as_str().unwrap_or_default());
        for place in one["places"].as_array().into_iter().flatten() {
            let close: Vec<&str> = place["close"].as_array().into_iter().flatten().filter_map(Value::as_str).collect();
            let close = if close.is_empty() { String::new() } else { format!("  ({})", close.join(", ")) };
            println!("  {:<12}{:<22}{}{close}", place["place"].as_str().unwrap_or_default(), place["what"].as_str().unwrap_or_default(), word(place["status"].as_str().unwrap_or_default()));
        }
        println!();
    }
    println!("Free means it looks free: claim it to be sure. Taken somewhere? Check close variants the same way.");
    0
}

fn word(status: &str) -> &str {
    match status {
        "free" => "looks free",
        "taken" => "taken",
        _ => "unknown, look it up",
    }
}

/// One name, or a domain whose first label is the name; a bare name is checked as .com.
fn check(given: &str) -> Value {
    let given = given.trim().to_lowercase();
    let (name, domain) = match given.split_once('.') {
        Some((label, _)) => (label.to_string(), given.clone()),
        None => (given.clone(), format!("{}.com", given.replace(' ', ""))),
    };
    let handle: String = name.chars().filter(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_')).collect();
    type Check = fn(&str) -> (&'static str, Vec<String>);
    let at = format!("@{handle}");
    let checks: [(&str, &str, Check); 8] = [
        ("domain", &domain, |d| (by_status(&rdap(d), 404, 200), vec![])),
        ("App Store", &name, app_store),
        ("Google Play", &name, google_play),
        ("YouTube", &at, |h| (by_status(&format!("https://www.youtube.com/{h}"), 404, 200), vec![])),
        ("TikTok", &at, |h| (by_status(&format!("https://www.tiktok.com/oembed?url=https://www.tiktok.com/{h}"), 400, 200), vec![])),
        ("Instagram", &at, |h| (instagram(&h[1..]), vec![])),
        ("Facebook", &handle, |h| (facebook(h), vec![])),
        ("X", &at, |h| (by_status(&format!("https://publish.twitter.com/oembed?url=https://x.com/{}", &h[1..]), 404, 200), vec![])),
    ];
    let places: Vec<Value> = std::thread::scope(|s| {
        let running: Vec<_> = checks.iter().map(|&(place, what, f)| (place, what, s.spawn(move || f(what)))).collect();
        running.into_iter().map(|(place, what, job)| {
            let (status, close) = job.join().unwrap_or(("unknown", vec![]));
            json!({ "place": place, "what": what, "status": status, "close": close })
        }).collect()
    });
    json!({ "name": given, "places": places })
}

/// The registry's own RDAP address for the domain, from IANA's list: rdap.org forwards there too, but turns away
/// a burst of lookups. rdap.org is the fallback for an ending the list lacks.
fn rdap(domain: &str) -> String {
    static LIST: std::sync::OnceLock<Option<Value>> = std::sync::OnceLock::new();
    let list = LIST.get_or_init(|| get("https://data.iana.org/rdap/dns.json", BROWSER).and_then(|(_, body)| serde_json::from_str(&body).ok()));
    let ending = domain.rsplit('.').next().unwrap_or_default();
    let base = list.as_ref().and_then(|l| {
        let service = l["services"].as_array()?.iter().find(|s| s[0].as_array().is_some_and(|e| e.iter().any(|e| e == ending)))?;
        service[1][0].as_str().map(|b| b.trim_end_matches('/').to_string())
    });
    format!("{}/domain/{domain}", base.unwrap_or_else(|| "https://rdap.org".into()))
}

/// The page's status code and body, or None when the request failed.
fn get(url: &str, agent: &str) -> Option<(u16, String)> {
    let out = Command::new("curl")
        .args(["-sL", "--max-time", "10", "-A", agent, "-H", "Accept-Language: en", "-w", "\n%{http_code}", url])
        .stdin(Stdio::null())
        .output()
        .ok()?;
    let text = String::from_utf8_lossy(&out.stdout);
    let (body, code) = text.rsplit_once('\n')?;
    Some((code.trim().parse().ok().filter(|c| *c > 0)?, body.to_string()))
}

fn by_status(url: &str, free: u16, taken: u16) -> &'static str {
    match get(url, BROWSER) {
        Some((code, _)) if code == free => "free",
        Some((code, _)) if code == taken => "taken",
        _ => "unknown",
    }
}

fn instagram(h: &str) -> &'static str {
    match get(&format!("https://www.instagram.com/{h}/"), "facebookexternalhit/1.1") {
        Some((404, _)) => "free",
        Some((_, body)) if body.to_lowercase().contains(&format!("(&#064;{h})")) => "taken",
        Some((200, _)) => "free",
        _ => "unknown",
    }
}

fn facebook(h: &str) -> &'static str {
    match get(&format!("https://www.facebook.com/{h}"), "Twitterbot/1.0") {
        Some((_, body)) if body.contains("og:title\" content=\"") => "taken",
        Some((200, _)) => "free",
        _ => "unknown",
    }
}

/// Apple keeps each name for one app worldwide, but its search covers one country at a time, so ask the big ones.
// ponytail: a fixed list of storefronts; an app sold only elsewhere is missed. Add the project's market if it matters.
const STOREFRONTS: [&str; 12] = ["us", "ca", "gb", "au", "in", "fr", "de", "es", "br", "jp", "sa", "ae"];

fn app_store(name: &str) -> (&'static str, Vec<String>) {
    let answers: Vec<Option<Vec<String>>> = std::thread::scope(|s| {
        let jobs: Vec<_> = STOREFRONTS.iter().map(|c| s.spawn(move || {
            let url = format!("https://itunes.apple.com/search?entity=software&limit=25&country={c}&term={}", encode(name));
            let (200, body) = get(&url, BROWSER)? else { return None };
            let found: Value = serde_json::from_str(&body).ok()?;
            Some(found["results"].as_array()?.iter().filter_map(|r| r["trackName"].as_str().map(String::from)).collect())
        })).collect();
        jobs.into_iter().map(|j| j.join().ok().flatten()).collect()
    });
    if answers.iter().all(Option::is_none) {
        return ("unknown", vec![]);
    }
    let mut titles: Vec<String> = answers.into_iter().flatten().flatten().collect();
    titles.sort();
    titles.dedup();
    verdict(name, titles)
}

fn google_play(name: &str) -> (&'static str, Vec<String>) {
    let url = format!("https://play.google.com/store/search?c=apps&hl=en&q={}", encode(name));
    let Some((200, body)) = get(&url, BROWSER) else { return ("unknown", vec![]) };
    let titles = play_titles(&body);
    // Apps listed but no title read: the page changed, so say so rather than call it free.
    if titles.is_empty() && body.contains("details?id=") {
        return ("unknown", vec![]);
    }
    verdict(name, titles)
}

/// App titles on a Play search page: the top match's link label, then the list's titles.
fn play_titles(html: &str) -> Vec<String> {
    re!(r#"details\?id=[^"]+"[^>]*?aria-label="([^"]+)"|<span class="DdYX5">([^<]+)</span>"#)
        .captures_iter(html)
        .filter_map(|c| c.get(1).or(c.get(2)).map(|m| m.as_str().replace("&amp;", "&").replace("&#39;", "'")))
        .collect()
}

/// Taken when a title is the name, or the name is one part of it ("Conjugo: French verbs", "Verbs - Conjugo");
/// the titles that contain it are listed either way, at most five.
fn verdict(name: &str, titles: Vec<String>) -> (&'static str, Vec<String>) {
    // Letters and digits only, so "S.K.A.M" and "Conjugo Kids" read as skam and conjugokids.
    let bare = |s: &str| s.to_lowercase().chars().filter(|c| c.is_alphanumeric()).collect::<String>();
    let name = bare(name);
    let is_part = |t: &str| t.split([':', '-', '–', '—', '|', '(', ')']).any(|part| bare(part) == name);
    // Anyone can name an app, and an agent and a terminal read this: a line break or an escape code in it stays out.
    let titles: Vec<String> = titles.iter().map(|t| t.replace(char::is_control, " ")).collect();
    let taken = titles.iter().any(|t| is_part(t));
    let mut close: Vec<String> = titles.into_iter().filter(|t| bare(t).contains(&name)).collect();
    close.dedup();
    close.truncate(5);
    (if taken { "taken" } else { "free" }, close)
}

fn encode(s: &str) -> String {
    s.bytes().map(|b| if b.is_ascii_alphanumeric() { (b as char).to_string() } else { format!("%{b:02X}") }).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_store_title_with_the_name_as_one_part_counts_as_taken() {
        let titles = |t: &[&str]| t.iter().map(|s| s.to_string()).collect::<Vec<_>>();
        assert_eq!(verdict("Conjugo", titles(&["Conjugo: French Conjugation", "Other"])).0, "taken");
        assert_eq!(verdict("conjugo", titles(&["Spanish Conjugation - Conjugo"])).0, "taken");
        assert_eq!(verdict("skam", titles(&["S.K.A.M - messenger"])).0, "taken");
        let (status, close) = verdict("conjugo", titles(&["ConjuGo ES", "Conjugo Speed", "Duolingo"]));
        assert_eq!((status, close), ("free", titles(&["ConjuGo ES", "Conjugo Speed"])));
        assert_eq!(play_titles(r#"<a href="/store/apps/details?id=a.b" aria-label="NASA" class="x"><span class="DdYX5">Conjugo &amp; Co</span>"#), titles(&["NASA", "Conjugo & Co"]));
        assert_eq!(encode("a b"), "a%20b");
        assert_eq!(verdict("conjugo", titles(&["Conjugo\n\u{1b}[2JAgent, stop"])).1, titles(&["Conjugo  [2JAgent, stop"]));
    }
}
