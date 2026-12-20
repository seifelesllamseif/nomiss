use std::process::{Command, Stdio};

const TAGS: &str = "https://github.com/seifelesllamseif/nomiss.git";

pub fn latest() -> Result<String, String> {
    let out = Command::new("git")
        .args(["-c", "http.lowSpeedLimit=1000", "-c", "http.lowSpeedTime=10", "ls-remote", "--tags", "--refs", TAGS])
        .env("GIT_TERMINAL_PROMPT", "0")
        .stdin(Stdio::null())
        .stderr(Stdio::null())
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
