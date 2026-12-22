use super::Value;
use super::value::{split_outside_quotes, unquote};
use crate::helpers::fs::read;
use std::collections::BTreeMap;
use std::path::Path;

pub type Meta = BTreeMap<String, Value>;

#[derive(Debug, Default)]
pub struct Document {
    pub meta: Meta,
    pub sections: BTreeMap<String, String>,
    pub problem: Option<String>,
}

impl Document {
    pub fn load(path: &Path) -> Self {
        Self::parse(&read(path))
    }

    pub fn parse(text: &str) -> Self {
        let text = text.strip_prefix('\u{feff}').unwrap_or(text).replace("\r\n", "\n").replace('\r', "\n");
        let marked = |mark: &str| text.split('\n').any(|line| line.strip_prefix(mark).is_some_and(|rest| rest.is_empty() || rest.starts_with(' ')));
        if marked("<<<<<<<") && marked(">>>>>>>") {
            return Document { problem: Some("an unresolved merge conflict: keep the right text and delete the <<<<<<<, ======= and >>>>>>> lines".into()), ..Default::default() };
        }
        let Some((meta, body)) = split_meta(&text) else {
            return Document { problem: Some("no frontmatter (the file must start with a --- block)".into()), ..Default::default() };
        };
        Document { meta: parse_meta(meta), sections: parse_sections(body), problem: None }
    }

    pub fn get(&self, key: &str) -> Option<&Value> {
        self.meta.get(key)
    }

    pub fn text(&self, key: &str) -> Option<String> {
        self.get(key).map(Value::text)
    }

    pub fn is(&self, key: &str, text: &str) -> bool {
        self.get(key).is_some_and(|v| v.is(text))
    }

    pub fn has(&self, key: &str) -> bool {
        self.get(key).is_some_and(Value::truthy)
    }

    pub fn list(&self, key: &str) -> Vec<String> {
        self.get(key).map(Value::list).unwrap_or_default()
    }

    pub fn json(&self, key: &str) -> Option<serde_json::Value> {
        self.get(key).map(Value::json)
    }

    pub fn section(&self, name: &str) -> &str {
        self.sections.get(name).map_or("", String::as_str)
    }
}

/// Where the frontmatter holds a key's value: a list, a word or a number, without the note after it.
fn value_at(text: &str, key: &str) -> Option<std::ops::Range<usize>> {
    let value = regex::Regex::new(&format!(r"(?m)^{key}:[ \t]*(\[[^\]\r\n]*\]|[\w-]*)")).ok()?.captures(text)?.get(1)?.range();
    (re!(r"(?m)^---").find_iter(&text[..value.start]).count() == 1).then_some(value)
}

/// Puts a word in a frontmatter list or takes it out, and leaves every other character as it was. None when the
/// frontmatter has no such line.
pub fn set_in_list(text: &str, key: &str, word: &str, on: bool) -> Option<String> {
    let at = value_at(text, key)?;
    let value = &text[at.clone()];
    let mut words = if value.starts_with('[') { Value::parse(value).list() } else { vec![] };
    words.retain(|have| have != word);
    if on {
        words.push(word.to_string());
    }
    Some(format!("{}[{}]{}", &text[..at.start], words.join(", "), &text[at.end..]))
}

/// Sets a frontmatter line, or adds it as the last one, and leaves every other character as it was. None without a
/// frontmatter.
pub fn set_line(text: &str, key: &str, value: &str) -> Option<String> {
    if let Some(at) = value_at(text, key) {
        return Some(format!("{}{value}{}", &text[..at.start], &text[at.end..]));
    }
    let (meta, _) = split_meta(text)?;
    let end = meta.as_ptr() as usize - text.as_ptr() as usize + meta.len();
    let eol = if meta.contains("\r\n") { "\r\n" } else { "\n" };
    Some(format!("{}{key}: {value}{eol}{}", &text[..end], &text[end..]))
}

pub fn body(text: &str) -> String {
    without_comments(split_meta(text).map_or(text, |(_, body)| body))
}

/// The frontmatter and what follows it: the lines between a first line of `---` and the next one.
fn split_meta(text: &str) -> Option<(&str, &str)> {
    let fence = |line: &str| line.strip_prefix("---").is_some_and(|rest| rest.trim_end_matches(['\r', '\n']).chars().all(|c| c == ' ' || c == '\t'));
    let mut lines = text.split_inclusive('\n');
    let start = lines.next().filter(|line| fence(line) && line.ends_with('\n'))?.len();
    let mut end = start;
    for line in lines {
        if fence(line) {
            return Some((&text[start..end], &text[end + line.len()..]));
        }
        end += line.len();
    }
    None
}

fn without_comments(text: &str) -> String {
    let (mut out, mut rest) = (String::with_capacity(text.len()), text);
    while let Some((before, comment)) = rest.split_once("<!--") && let Some((_, after)) = comment.split_once("-->") {
        out.push_str(before);
        rest = after;
    }
    out + rest
}

fn parse_meta(block: &str) -> Meta {
    let mut meta = Meta::new();
    for line in block.split('\n') {
        let Some((key, value)) = line.split_once(':').filter(|(key, _)| !key.is_empty() && key.chars().all(|c| c.is_ascii_alphanumeric() || c == '_')) else { continue };
        let value = split_outside_quotes(value.trim_start(), |previous, c| c == '#' && previous.is_whitespace())[0];
        meta.insert(key.to_string(), Value::parse(unquote(value.trim())));
    }
    meta
}

fn parse_sections(body: &str) -> BTreeMap<String, String> {
    let mut sections = BTreeMap::new();
    for part in format!("\n{body}").split("\n## ").skip(1) {
        let (head, rest) = part.split_once('\n').unwrap_or((part, ""));
        sections.insert(head.trim().to_string(), without_comments(rest).trim().to_string());
    }
    sections
}
