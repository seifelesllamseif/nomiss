//! docs/architecture.md draws every part. What the code names and the drawing does not is a part someone added without it.
use nomiss::helpers::fs::files;
use regex::Regex;
use std::collections::BTreeSet;
use std::fs;
use std::path::Path;

#[test]
fn every_host_and_every_release_job_in_the_code_is_in_the_drawing() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR"));
    let read = |path: &str| fs::read_to_string(root.join(path)).unwrap_or_default().replace("\r\n", "\n");
    let drawn = read("docs/architecture.md");
    let host = Regex::new(r"\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|net|io|dev|app)\b").unwrap();
    let mut named = BTreeSet::new();
    for folder in ["src", "ui/src", "packaging", ".github/workflows"] {
        // What src/scan names is looked for in other people's code, and stack.tsx has the websites a person can open: neither is ever asked.
        for path in files(&root.join(folder)).into_iter().map(|path| format!("{folder}/{path}")).filter(|path| !path.starts_with("src/scan/") && path != "ui/src/stack.tsx") {
            named.extend(host.find_iter(&read(&path)).map(|found| found.as_str().to_string()));
        }
    }
    named.extend(host.find_iter(&(read("action.yml") + &read("flake.nix"))).map(|found| found.as_str().to_string()));
    // The name of a picture format, an address nobody writes to, and names inside tests.
    for not_asked in ["www.w3.org", "users.noreply.github.com", "example.com", "conjugo.app"] { named.remove(not_asked); }
    let jobs = Regex::new(r"(?m)^  ([a-z-]+):$").unwrap();
    let release = read(".github/workflows/release.yml");
    named.extend(jobs.captures_iter(release.split("\njobs:\n").nth(1).unwrap()).map(|found| format!("`{}`", &found[1])));
    assert!(named.len() > 20, "the search finds nothing any more: {named:?}");
    let missing: Vec<_> = named.iter().filter(|name| !drawn.contains(name.as_str())).collect();
    assert!(missing.is_empty(), "docs/architecture.md does not have {missing:?}: draw it there, with what happens when it is slow or down");
}
