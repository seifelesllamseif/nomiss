use crate::helpers::path::inside;
use std::path::Path;

pub fn has_evidence(text: &str, project: &Path) -> bool {
    if names_link(text) {
        return true;
    }
    let exists = |token: &str| path_exists(token, project);
    for raw in re!(r"[0-9A-Za-z_@./\[\]()+-]+").find_iter(text) {
        let token = re!(r"^[(]+|[.,;:)]+$").replace_all(raw.as_str(), "");
        if is_commit(&token) {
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

fn is_commit(token: &str) -> bool {
    re!(r"^[0-9a-f]{7,40}$").is_match(token) && token.bytes().any(|b| b.is_ascii_digit()) && token.bytes().any(|b| (b'a'..=b'f').contains(&b))
}

fn path_exists(token: &str, project: &Path) -> bool {
    let clean = token.strip_prefix("./").unwrap_or(token);
    let clean = re!(r"(:[0-9]+)+$").replace(clean, "");
    let clean = clean.strip_suffix('/').unwrap_or(&clean);
    clean.chars().count() > 1 && !clean.starts_with("..") && inside(project, clean).exists()
}
