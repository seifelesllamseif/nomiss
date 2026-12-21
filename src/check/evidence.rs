use crate::helpers::{git, path::inside};
use std::path::Path;

pub fn has_evidence(text: &str, project: &Path) -> bool {
    let text = &unlink(text);
    if names_link(text) {
        return true;
    }
    if re!(r"([\w./-]+):([\w@./\[\]()+-]+)").captures_iter(text).any(|c| on_branch(&c[1], &c[2], project)) {
        return true;
    }
    // The same paths the changed check follows, so what counts as proof is what gets watched.
    re!(r"[\w@./\[\]()+-]+").find_iter(text).any(|raw| is_commit(&re!(r"^[(]+|[.,;:)]+$").replace_all(raw.as_str(), ""), project))
        || paths(text).iter().any(|path| names_a_file(path, project))
}

/// The files and folders an Evidence section names, as written (`./`, `:12` line numbers and links left out).
/// Whether each one exists is the caller's to decide: a file deleted since counts as a change.
pub fn paths(text: &str) -> Vec<String> {
    let text = unlink(text);
    let text = re!(r"https?://\S+").replace_all(&text, " ");
    let mut out: Vec<String> = Vec::new();
    let quoted = re!(r"`([^`\s]+)`").captures_iter(&text).map(|c| c[1].to_string());
    let words = re!(r"[\w@./\[\]()+-]+").find_iter(&text).map(|m| re!(r"^[(]+|[.,;:)]+$").replace_all(m.as_str(), "").into_owned());
    for token in quoted.chain(words) {
        let token = token.strip_prefix("./").unwrap_or(&token);
        let token = re!(r"(:[0-9]+)+$").replace(token, "").trim_end_matches('/').to_string();
        if looks_like_path(&token) && token.chars().count() > 1 && !token.starts_with("..") && !token.starts_with('/') && !token.starts_with("map/") && !out.contains(&token) {
            out.push(token);
        }
    }
    out
}

/// `src/a.ts`, `next.config.ts`, or a root file with no extension such as `LICENSE` or `Makefile`
/// (a capitalized word: it counts only if that file exists).
fn looks_like_path(token: &str) -> bool {
    (token.contains(['/', '.']) && token.chars().any(|c| c.is_alphanumeric() || c == '_')) || re!(r"^[A-Z][A-Za-z0-9_-]+$").is_match(token)
}

/// A markdown link `[route](app/api/route.ts "title")` names its target: keep the text and the target as words.
fn unlink(text: &str) -> String {
    re!(r#"\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)"#).replace_all(text, " $1 $2 ").into_owned()
}

fn names_link(text: &str) -> bool {
    re!(r"https?://[^\s)]+\.[^\s)]+").is_match(text) || re!(r"(?i)(^|[\s(])(PR\s*)?#[0-9]+(?-u:\b)").is_match(text)
}

fn is_commit(token: &str, project: &Path) -> bool {
    re!(r"^[0-9a-f]{7,40}$").is_match(token) && git::has(project, &format!("{token}^{{commit}}"))
}

pub fn on_branch(branch: &str, file: &str, project: &Path) -> bool {
    !file.bytes().all(|b| b.is_ascii_digit()) && [branch.to_string(), format!("origin/{branch}")].iter().any(|b| git::has(project, &format!("{b}:{file}")))
}

fn names_a_file(token: &str, project: &Path) -> bool {
    let clean = token.strip_prefix("./").unwrap_or(token);
    let clean = re!(r"(:[0-9]+)+$").replace(clean, "");
    clean.chars().count() > 1 && !clean.starts_with("..") && !clean.starts_with("map/") && inside(project, &clean).is_file()
}
