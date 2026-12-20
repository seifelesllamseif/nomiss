use super::markdown::escape;
use crate::assets;
use crate::helpers::text::base64;
use serde_json::Value;

pub fn render(data: &Value, extra: &str) -> std::io::Result<String> {
    let title = data["project"]["name"].as_str().map_or("nomiss".to_string(), |name| format!("{name}: nomiss"));
    let json = serde_json::to_string(data)?.replace('<', "\\u003c");
    let html = assets::page()?
        .replacen("/*FONT*/", &format!("data:font/woff2;base64,{}", base64(&assets::font()?)), 1)
        .replacen("/*DATA*/null", &json, 1)
        .replacen("<title>nomiss</title>", &format!("<title>{}</title>", escape(&title)), 1);
    let end = html.rfind("</body>").unwrap_or(html.len());
    Ok(format!("{}{extra}{}", &html[..end], &html[end..]))
}
