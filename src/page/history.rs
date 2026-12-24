use crate::helpers::fs::read;
use crate::helpers::git;
use crate::store::Project;
use serde_json::{Value, json};
use std::collections::BTreeMap;
use std::sync::Mutex;

pub type History = BTreeMap<String, Vec<Value>>;

/// GitHub usernames by commit address, as far as a served map has looked them up.
pub static LOGINS: Mutex<BTreeMap<String, String>> = Mutex::new(BTreeMap::new());

struct Version {
    rev: String,
    date: String,
    subject: String,
    author: String,
    email: String,
    path: String,
    text: Option<String>,
}

pub fn history(project: &Project) -> History {
    let mut versions = committed(project);
    fill_texts(project, &mut versions);
    let mut out: History = versions.into_iter().map(|(id, list)| (id, list.into_iter().filter_map(to_json).collect())).collect();
    for id in project.steps.keys() {
        let current = lines(&read(&project.map_dir().join(format!("{id}.md"))));
        let list = out.entry(id.clone()).or_default();
        if list.first().and_then(|v| v["text"].as_str()) != Some(current.as_str()) {
            list.insert(0, json!({ "rev": null, "date": null, "subject": "Not committed yet", "text": current }));
        }
    }
    out
}

/// Its lines as git keeps them: on Windows a file can end them in its own way, and is no other version for that.
fn lines(text: &str) -> String {
    text.replace("\r\n", "\n")
}

fn committed(project: &Project) -> BTreeMap<String, Vec<Version>> {
    let log = git::output(&project.dir, &["log", "--relative", "--format=%x01%H%x00%aI%x00%s%x00%an%x00%ae", "--name-only", "--", "map"]).unwrap_or_default();
    let mut versions: BTreeMap<String, Vec<Version>> = BTreeMap::new();
    for entry in log.split('\x01').skip(1) {
        let mut lines = entry.split('\n');
        let head: Vec<&str> = lines.next().unwrap_or("").split('\0').collect();
        let field = |i: usize| head.get(i).copied().unwrap_or("").to_string();
        for path in lines {
            if let Some(id) = re!(r"^map/([^/]+/[^/_][^/]*)\.md$").captures(path) {
                let version = Version { rev: field(0), date: field(1), subject: field(2), author: field(3), email: field(4), path: path.to_string(), text: None };
                versions.entry(id[1].to_string()).or_default().push(version);
            }
        }
    }
    versions
}

fn fill_texts(project: &Project, versions: &mut BTreeMap<String, Vec<Version>>) {
    let request: String = versions.values().flatten().map(|v| format!("{}:./{}\n", v.rev, v.path)).collect();
    if request.is_empty() {
        return;
    }
    let out = git::run(&project.dir, &["cat-file", "--batch"], Some(request)).unwrap_or_default();
    let mut at = 0;
    for version in versions.values_mut().flatten() {
        let Some(newline) = out.get(at..).and_then(|rest| rest.iter().position(|&b| b == b'\n')).map(|i| at + i) else { break };
        let header = String::from_utf8_lossy(&out[at..newline]).into_owned();
        let fields: Vec<&str> = header.split(' ').collect();
        at = newline + 1;
        if fields.get(1) != Some(&"blob") {
            continue;
        }
        let size: usize = fields.get(2).and_then(|s| s.parse().ok()).unwrap_or(0);
        let end = (at + size).min(out.len());
        version.text = Some(lines(&String::from_utf8_lossy(&out[at..end])));
        at = end + 1;
    }
}

fn to_json(version: Version) -> Option<Value> {
    let rev = version.rev.get(..7).unwrap_or(&version.rev).to_string();
    // Never the email: only a GitHub username, for the picture.
    let login = re!(r"(?i)^(?:\d+\+)?([a-z\d-]+)@users\.noreply\.github\.com$").captures(&version.email).map(|c| c[1].to_string())
        .or_else(|| LOGINS.lock().unwrap().get(&version.email.to_lowercase()).cloned());
    version.text.map(|text| json!({ "rev": rev, "date": version.date, "subject": version.subject, "author": version.author, "login": login, "text": text }))
}
