use crate::helpers::{git, path::inside};
use std::path::Path;

pub fn has_evidence(text: &str, project: &Path) -> bool {
    if names_link(text) {
        return true;
    }
    if re!(r"([\w./-]+):([\w@./\[\]()+-]+)").captures_iter(text).any(|c| on_branch(&c[1], &c[2], project)) {
        return true;
    }
    let exists = |token: &str| names_a_file(token, project);
    for raw in re!(r"[0-9A-Za-z_@./\[\]()+-]+").find_iter(text) {
        let token = re!(r"^[(]+|[.,;:)]+$").replace_all(raw.as_str(), "");
        if is_commit(&token, project) {
            return true;
        }
        let looks_like_path = token.contains(['/', '.']) && token.bytes().any(|b| b.is_ascii_alphanumeric() || b == b'_');
        if looks_like_path && exists(&token) {
            return true;
        }
    }
    re!(r"`([^`\s]+)`").captures_iter(text).any(|quoted| exists(&quoted[1]))
}

fn names_link(text: &str) -> bool {
    re!(r"https?://[^\s)]+\.[^\s)]+").is_match(text) || re!(r"(?i)(^|[\s(])(PR\s*)?#[0-9]+(?-u:\b)").is_match(text)
}

fn is_commit(token: &str, project: &Path) -> bool {
    re!(r"^[0-9a-f]{7,40}$").is_match(token) && git_has(project, &format!("{token}^{{commit}}"))
}

fn on_branch(branch: &str, file: &str, project: &Path) -> bool {
    !file.bytes().all(|b| b.is_ascii_digit()) && [branch.to_string(), format!("origin/{branch}")].iter().any(|b| git_has(project, &format!("{b}:{file}")))
}

fn git_has(project: &Path, object: &str) -> bool {
    git::output(project, &["cat-file", "-e", object]).is_some()
}

fn names_a_file(token: &str, project: &Path) -> bool {
    let clean = token.strip_prefix("./").unwrap_or(token);
    let clean = re!(r"(:[0-9]+)+$").replace(clean, "");
    clean.chars().count() > 1 && !clean.starts_with("..") && !clean.starts_with("map/") && inside(project, &clean).is_file()
}
