use std::process::{Command, Stdio};

const TAGS: &str = "https://github.com/seifelesllamseif/nomiss.git";

/// Lists the release tags. People have git turn GitHub's addresses into SSH ones, which would ask for a key to read
/// public tags: git takes the longest match, so this one keeps the address as it is. Not run in the project, whose own
/// git settings would count for it.
pub fn look_up() -> Command {
    let mut git = Command::new("git");
    git.args(["-c", "http.lowSpeedLimit=1000", "-c", "http.lowSpeedTime=10", "-c", &format!("url.{TAGS}.insteadOf={TAGS}"), "ls-remote", "--tags", "--refs", TAGS])
        .env("GIT_TERMINAL_PROMPT", "0")
        .current_dir(std::env::temp_dir())
        .stdin(Stdio::null())
        .stderr(Stdio::null());
    git
}

pub fn latest() -> Result<String, String> {
    let out = look_up()
        .output()
        .map_err(|_| "git is not installed, so the latest release cannot be looked up".to_string())?;
    if !out.status.success() {
        return Err("could not reach GitHub to look up the latest release".into());
    }
    newest(&String::from_utf8_lossy(&out.stdout)).ok_or_else(|| "GitHub listed no release tags".into())
}

pub fn newest(ls_remote: &str) -> Option<String> {
    ls_remote
        .lines()
        .filter_map(|line| line.rsplit_once("refs/tags/v").map(|(_, version)| version.trim()))
        .filter(|version| parts(version).is_some())
        .max_by_key(|version| parts(version))
        .map(String::from)
}

pub fn is_newer(candidate: &str, current: &str) -> bool {
    parts(candidate) > parts(current)
}

fn parts(version: &str) -> Option<Vec<u64>> {
    version.split('.').map(|part| part.parse().ok()).collect::<Option<Vec<u64>>>().filter(|p| p.len() == 3)
}
