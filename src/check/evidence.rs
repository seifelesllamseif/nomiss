use crate::helpers::{git, path::inside, text::runs};
use std::path::Path;

/// What a file name holds besides letters and digits, such as `app/(shop)/[id]/page@2x.tsx`.
const PATH: &str = "@./[]()+-";

/// A word without the bracket before it and the punctuation after it.
fn bare(word: &str) -> &str {
    word.trim_start_matches('(').trim_end_matches(['.', ',', ';', ':', ')'])
}

pub fn has_evidence(text: &str, project: &Path) -> bool {
    let text = &unlink(text);
    if names_link(text) {
        return true;
    }
    // `<branch>:<file>`, the file as it is on a branch that is not checked out.
    let branches = |run: &str| run.split(':').collect::<Vec<_>>().windows(2).any(|two| in_git(&format!("{}:{}", two[0].rsplit(['@', '[', ']', '(', ')', '+']).next().unwrap_or(""), two[1]), project));
    // The same paths the changed check follows, so what counts as proof is what gets watched. A file that is here first: for the rest git is started.
    paths(text).iter().any(|path| names_a_file(path, project))
        || runs(text, PATH).any(|word| in_git(bare(word), project))
        || runs(text, "@./[]()+-:").any(branches)
}

/// The files and folders an Evidence section names, as written (`./`, `:12` line numbers and links left out).
/// Whether each one exists is the caller's to decide: a file deleted since counts as a change.
pub fn paths(text: &str) -> Vec<String> {
    let text = unlink(text);
    let text = re!(concat!("https?://[^", space!(), "]+")).replace_all(&text, " ");
    let mut out: Vec<String> = Vec::new();
    let quoted = re!(r"`([^`\s]+)`").captures_iter(&text).map(|c| c[1].to_string());
    let words = runs(&text, PATH).map(|word| bare(word).to_string());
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
    re!(r"https?://[^\s)]+\.[^\s)]+").is_match(text) || re!(concat!("(?i)(^|[(", space!(), "])(PR[", space!(), r"]*)?#[0-9]+\b")).is_match(text)
}

/// What git may have a word as: a commit, or `<branch>:<file>`, on a branch here or where this was cloned from. An address is neither.
pub fn objects(word: &str) -> Vec<String> {
    if re!(r"^[0-9a-f]{7,40}$").is_match(word) {
        return vec![format!("{word}^{{commit}}")];
    }
    match word.split_once(':') {
        Some((branch, file)) if !branch.is_empty() && !file.starts_with("//") && !file.bytes().all(|b| b.is_ascii_digit()) => vec![word.to_string(), format!("origin/{word}")],
        _ => vec![],
    }
}

fn in_git(word: &str, project: &Path) -> bool {
    objects(word).iter().any(|object| git::has(project, object))
}

fn names_a_file(token: &str, project: &Path) -> bool {
    let clean = token.strip_prefix("./").unwrap_or(token);
    let clean = re!(r"(:[0-9]+)+$").replace(clean, "");
    clean.chars().count() > 1 && !clean.starts_with("..") && !clean.starts_with("map/") && inside(project, &clean).is_file()
}
