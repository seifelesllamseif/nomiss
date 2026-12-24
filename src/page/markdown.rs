use crate::helpers::text::first_sentence;
use regex::{Captures, Regex, Replacer};

pub fn escape(text: &str) -> String {
    text.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('"', "&quot;").replace('\'', "&#39;")
}

fn unescape(html: &str) -> String {
    html.replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", "\"").replace("&#39;", "'").replace("&amp;", "&")
}

/// What agents write, in one plain line: the first sentence of its first paragraph or list, or of the two together where
/// the one leads to the other. A heading, a table and code say little alone.
pub fn gist(text: &str) -> String {
    let html = to_html(text);
    let html = re!(r"(?s)<(?:h3|pre|table)>.*?</(?:h3|pre|table)>").replace_all(&html, "");
    let plain = |part: &str| {
        let part = re!(r"(?:</?(?:p|li|[uo]l|small|div)\b[^>]*>)+").replace_all(part, ", ");
        let part = re!(r"<[^>]*>").replace_all(&part, "");
        unescape(re!(r"([.:;!?]), ").replace_all(&part, "${1} ").trim_matches([',', ' ']))
    };
    html.split("<p>").map(|part| {
        let said = plain(part.split("</p>").next().unwrap_or_default());
        first_sentence(&if said.ends_with(':') { plain(part) } else { said })
    }).find(|said| !said.is_empty()).unwrap_or_default()
}

/// What agents write, a block at a time: headings, lists with lists in them, tables, code and paragraphs.
pub fn to_html(text: &str) -> String {
    let (all, mut html, mut at): (Vec<&str>, _, _) = (text.trim().split('\n').collect(), String::new(), 0);
    while let Some(line) = all.get(at) {
        let rest = &all[at..];
        let mut take = 1;
        if line.trim().is_empty() {
        } else if let Some(mark) = fence(line) {
            take = rest[1..].iter().position(|line| fence(line) == Some(mark)).map_or(rest.len(), |end| end + 2);
            let end = if take > 1 && fence(rest[take - 1]) == Some(mark) { take - 1 } else { take };
            html += &format!("<pre>{}</pre>", escape(&rest[1..end].join("\n")));
        } else if let Some(title) = re!(r"^#{1,6} +(.+)").captures(line) {
            html += &format!("<h3>{}</h3>", inline(&title[1]));
        } else if is_table(rest) {
            take = rest.iter().take_while(|line| line.trim_start().starts_with('|')).count();
            html += &table(&rest[..take]);
        } else if is_bullet(line) {
            // An empty line between two of its lines does not end a list.
            let of_it = |line: &str| is_bullet(line) || re!(r"^\s{2,}\S").is_match(line);
            while rest.get(take).is_some_and(|line| of_it(line) || line.trim().is_empty() && rest.get(take + 1).is_some_and(|line| of_it(line))) { take += 1 }
            html += &list(&rest[..take]);
        } else {
            while rest.get(take).is_some_and(|line| !line.trim().is_empty() && fence(line).is_none() && !re!(r"^(#{1,6}|[-*]|1\.) ").is_match(line) && !is_table(&rest[take..])) { take += 1 }
            html += &format!("<p>{}</p>", inline(rest[..take].join(" ").trim()));
        }
        at += take;
    }
    html
}

fn fence(line: &str) -> Option<&'static str> {
    ["```", "~~~"].into_iter().find(|mark| line.trim_start().starts_with(mark))
}

fn is_table(lines: &[&str]) -> bool {
    matches!(lines, [head, under, ..] if head.trim_start().starts_with('|') && re!(r"^\s*\|[\s:|-]*-[\s:|-]*$").is_match(under))
}

fn table(lines: &[&str]) -> String {
    let row = |line: &str, cell: &str| {
        let cells = line.trim().trim_start_matches('|').replace(r"\|", "\0");
        let cells: String = cells.strip_suffix('|').unwrap_or(&cells).split('|').map(|text| format!("<{cell}>{}</{cell}>", inline(text.replace('\0', "|").trim()))).collect();
        format!("<tr>{cells}</tr>")
    };
    let rows: String = lines[2..].iter().map(|line| row(line, "td")).collect();
    format!(r#"<div class="wide"><table><thead>{}</thead><tbody>{rows}</tbody></table></div>"#, row(lines[0], "th"))
}

fn is_bullet(line: &str) -> bool {
    re!(r"^\s*([-*]|[0-9]+\.)\s").is_match(line)
}

fn list(lines: &[&str]) -> String {
    let deep = |line: &str| line.len() - line.trim_start().len();
    // Each item's words, and the lines of a list in it.
    let mut items: Vec<(String, Vec<&str>)> = vec![];
    for line in lines.iter().filter(|line| !line.trim().is_empty()) {
        match items.last_mut() {
            Some((_, within)) if is_bullet(line) && deep(line) > deep(lines[0]) + 1 || !within.is_empty() && !is_bullet(line) => within.push(line),
            Some((words, _)) if !is_bullet(line) => { words.push(' '); words.push_str(line.trim()) }
            _ => items.push((re!(r"^\s*([-*]|[0-9]+\.)\s+").replace(line, "").into_owned(), vec![])),
        }
    }
    let tag = if re!(r"^\s*[0-9]").is_match(lines[0]) { "ol" } else { "ul" };
    let items: String = items.iter().map(|(words, within)| {
        let within = if within.is_empty() { String::new() } else { list(within) };
        match re!(r"(?s)^Holds: (.+?)\s+Checked: (.+)$").captures(words) {
            Some(proof) => format!(r#"<li class="holds">{}<small>{}</small>{within}</li>"#, inline(&proof[1]), inline(&proof[2])),
            None => format!("<li>{}{within}</li>", inline(words)),
        }
    }).collect();
    format!("<{tag}>{items}</{tag}>")
}

fn inline(text: &str) -> String {
    let html = swap(escape(text), "`", re!(r"`([^`]+)`"), "<code>${1}</code>");
    let html = swap(html, "**", re!(r"\*\*([^*]+)\*\*"), "<b>${1}</b>");
    let html = swap(html, "==", re!(r"==([^=]+)=="), "<mark>${1}</mark>");
    // A link to a file leads nowhere from the page: its name says enough. A picture is a link to it.
    let html = swap(html, "](", re!(r"!?\[([^\[\]]+)\]\((?:/|\.|file:|[A-Za-z]:[/\\]|[\w-]+[/.])[^)\s]*\)"), "${1}");
    let address = re!(concat!(r"!?\[([^\[\]]+)\]\((https?://[^<)", space!(), r"]+)\)|https?://[^<", space!(), "]*[^<.,;:)", space!(), "]"));
    let html = swap(html, "://", address, |c: &Captures| match (c.get(1), c.get(2)) {
        (Some(words), Some(to)) => format!(r#"<a href="{0}" title="{0}">{1}</a>"#, to.as_str(), words.as_str()),
        _ => format!(r#"<a href="{0}" title="{0}">{1}</a>"#, &c[0], label(&c[0])),
    });
    // A step id in the text (08-implementation/payments) links to that step; the page shows its title. Not inside a link or code.
    // A step id inside a path (map/10-deployment/dns.md) is part of the path: groups 1 and 3 catch the slash and the extension.
    let step = re!(r"<a [^>]*>.*?</a>|<code>[^<]*</code>|(/)?\b(\d{2}-[a-z]+(?:-[a-z]+)*/[a-z\d]+(?:-[a-z\d]+)*)\b(\.\w)?");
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
        return format!("{} ({})", c[2].rsplit('/').next().unwrap_or(&c[2]), &c[1]);
    }
    if let Some(c) = re!(r"^github\.com/[^/]+/[^/]+/commit/([0-9a-f]{7})").captures(bare) {
        return c[1].to_string();
    }
    if let Some(c) = re!(r"^github\.com/[^/]+/[^/]+/(?:pull|issues)/([0-9]+)").captures(bare) {
        return format!("#{}", &c[1]);
    }
    bare.to_string()
}
