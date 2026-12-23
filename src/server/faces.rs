//! Whose GitHub account a commit is by, for the picture beside a name. GitHub knows it for every address a person has
//! confirmed there, so it is asked for the commits of the map, and is told no address.
use super::programs::find;
use crate::helpers::git;
use crate::page::history::LOGINS;
use serde_json::Value;
use std::path::Path;
use std::process::{Command, Stdio};

/// True when it knows someone it did not know before.
pub fn look_up(project: &Path) -> bool {
    let Some(repo) = git::github(project).and_then(|url| url.strip_prefix("https://github.com/").map(String::from)) else { return false };
    let folder = git::output(project, &["rev-parse", "--show-prefix"]).unwrap_or_default();
    // ponytail: the last hundred commits. Page through them when a map has authors older than that.
    let path = format!("repos/{repo}/commits?per_page=100&path={}map", folder.trim());
    let url = format!("https://api.github.com/{path}");
    // Without an account first; a private repository answers only to the person's own `gh`.
    // -g: a folder's name is no pattern for several addresses.
    let commits = ask("curl", &["-gfsSL", "--compressed", "--connect-timeout", "4", "--max-time", "10", &url]).or_else(|| ask("gh", &["api", &path]));
    let mut logins = LOGINS.lock().unwrap();
    let before = logins.len();
    for commit in commits.iter().filter_map(Value::as_array).flatten() {
        if let (Some(email), Some(login)) = (commit["commit"]["author"]["email"].as_str(), commit["author"]["login"].as_str()) {
            logins.insert(email.to_lowercase(), login.into());
        }
    }
    logins.len() > before
}

fn ask(program: &str, args: &[&str]) -> Option<Value> {
    let out = Command::new(find(program)?).args(args).env("GH_PROMPT_DISABLED", "1").stdin(Stdio::null()).stderr(Stdio::null()).output().ok()?;
    serde_json::from_slice(&out.stdout).ok().filter(Value::is_array)
}
