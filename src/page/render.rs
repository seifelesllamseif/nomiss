use super::markdown::escape;
use crate::assets;
use crate::helpers::text::base64;
use serde_json::Value;
use std::hash::{BuildHasher, Hasher, RandomState};

/// The page with its data in it, then `extra`. Its own scripts carry a word that is new each time, `__NONCE__` until
/// here, and the policy in view.html runs no others: a map from someone else's repository cannot know it.
pub fn render(data: &Value, extra: &str) -> std::io::Result<String> {
    let nonce = format!("{:016x}", RandomState::new().build_hasher().finish());
    let title = data["project"]["name"].as_str().map_or("nomiss".to_string(), |name| format!("{name}: nomiss"));
    let json = serde_json::to_string(data)?.replace('<', "\\u003c");
    let html = assets::page()?
        .replace("__NONCE__", &nonce)
        .replacen("/*FONT*/", &format!("data:font/woff2;base64,{}", base64(&assets::font()?)), 1)
        .replacen("/*DATA*/null", &json, 1)
        .replacen("<title>nomiss</title>", &format!("<title>{}</title>", escape(&title)), 1);
    let end = html.rfind("</body>").unwrap_or(html.len());
    Ok(format!("{}{}{}", &html[..end], extra.replace("__NONCE__", &nonce), &html[end..]))
}
