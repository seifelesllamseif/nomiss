use regex::{Captures, Regex, Replacer};

pub fn escape(text: &str) -> String {
    text.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('"', "&quot;").replace('\'', "&#39;")
}

pub fn to_html(text: &str) -> String {
    re!(r"\n{2,}").split(text.trim()).filter(|block| !block.is_empty()).map(block).collect()
}

fn block(text: &str) -> String {
    let lines: Vec<&str> = text.split('\n').collect();
    if lines.iter().all(|l| is_bullet(l) || re!(r"^\s{2,}\S").is_match(l)) {
        return list(&lines);
    }
    if re!(r"^#{1,3} ").is_match(lines[0]) {
        let rest = if lines.len() > 1 { to_html(&lines[1..].join("\n")) } else { String::new() };
        return format!("<h3>{}</h3>{rest}", inline(&re!(r"^#+ ").replace(lines[0], "")));
    }
    if lines[0].starts_with("```") {
        let code = &lines[1..lines.len().saturating_sub(1).max(1)];
        return format!("<pre>{}</pre>", escape(&code.join("\n")));
    }
    format!("<p>{}</p>", inline(&lines.join(" ")))
}

fn is_bullet(line: &str) -> bool {
    re!(r"^\s*(-|[0-9]+\.)\s").is_match(line)
}

fn list(lines: &[&str]) -> String {
    let mut items: Vec<String> = vec![];
    for line in lines {
        if is_bullet(line) {
            items.push(re!(r"^\s*(-|[0-9]+\.)\s").replace(line, "").into_owned());
        } else if let Some(last) = items.last_mut() {
            last.push(' ');
            last.push_str(line.trim());
        }
    }
    let tag = if re!(r"^\s*[0-9]").is_match(lines[0]) { "ol" } else { "ul" };
    let items: String = items.iter().map(|item| format!("<li>{}</li>", inline(item))).collect();
    format!("<{tag}>{items}</{tag}>")
}

fn inline(text: &str) -> String {
    let html = swap(escape(text), "`", re!(r"`([^`]+)`"), "<code>${1}</code>");
    let html = swap(html, "**", re!(r"\*\*([^*]+)\*\*"), "<b>${1}</b>");
    let html = swap(html, "==", re!(r"==([^=]+)=="), "<mark>${1}</mark>");
    let address = re!(concat!("https?://[^<", space!(), "]*[^<.,;:)", space!(), "]"));
    let html = swap(html, "://", address, |c: &Captures| format!(r#"<a href="{0}" title="{0}">{1}</a>"#, &c[0], label(&c[0])));
    // A step id in the text (08-implementation/payments) links to that step; the page shows its title. Not inside a link or code.
    // A step id inside a path (map/10-deployment/dns.md) is part of the path: groups 1 and 3 catch the slash and the extension.
    let step = re!(r"<a [^>]*>[^<]*</a>|<code>[^<]*</code>|(/)?\b(\d{2}-[a-z]+(?:-[a-z]+)*/[a-z\d]+(?:-[a-z\d]+)*)\b(\.\w)?");
    swap(html, "/", step, |c: &Captures| match (c.get(1), c.get(2), c.get(3)) {
        (None, Some(id), None) => format!(r##"<a href="#{0}" data-step="{0}">{0}</a>"##, id.as_str()),
        _ => c[0].to_string(),
    })
}

/// The pattern engine reads letter by letter, so it is only given a text that holds the pattern's `mark`.
fn swap(text: String, mark: &str, pattern: &Regex, with: impl Replacer) -> String {
    if text.contains(mark) { pattern.replace_all(&text, with).into_owned() } else { text }
}

fn label(url: &str) -> String {
    let bare = re!(r"^https?://(www\.)?").replace(url, "");
    let bare = bare.trim_end_matches('/');
    if let Some(c) = re!(r"^github\.com/[^/]+/[^/]+/(?:blob|tree)/([^/]+)/(.+)$").captures(bare) {
        return format!("{} · {}", c[2].rsplit('/').next().unwrap_or(&c[2]), &c[1]);
    }
    if let Some(c) = re!(r"^github\.com/[^/]+/[^/]+/commit/([0-9a-f]{7})").captures(bare) {
        return c[1].to_string();
    }
    if let Some(c) = re!(r"^github\.com/[^/]+/[^/]+/(?:pull|issues)/([0-9]+)").captures(bare) {
        return format!("#{}", &c[1]);
    }
    bare.to_string()
}
