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
        if re!(r"(?m)^<{7}( |$)").is_match(&text) && re!(r"(?m)^>{7}( |$)").is_match(&text) {
            return Document { problem: Some("an unresolved merge conflict: keep the right text and delete the <<<<<<<, ======= and >>>>>>> lines".into()), ..Default::default() };
        }
        let Some(parts) = re!(r"(?s)\A---[ \t]*\n(?:(.*?)\n)?---[ \t]*(?:\n(.*))?\z").captures(&text) else {
            return Document { problem: Some("no frontmatter (the file must start with a --- block)".into()), ..Default::default() };
        };
        Document { meta: parse_meta(parts.get(1).map_or("", |m| m.as_str())), sections: parse_sections(parts.get(2).map_or("", |m| m.as_str())), problem: None }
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

/// Puts a word in a frontmatter list or takes it out, and leaves every other character as it was. None when the
/// frontmatter has no such line.
pub fn set_in_list(text: &str, key: &str, word: &str, on: bool) -> Option<String> {
    let line = regex::Regex::new(&format!(r"(?m)^{key}:[ \t]*(\[[^\]\r\n]*\]|[\w-]*)")).ok()?;
    let value = line.captures(text)?.get(1)?;
    if re!(r"(?m)^---").find_iter(&text[..value.start()]).count() != 1 {
        return None;
    }
    let mut words = if value.as_str().starts_with('[') { Value::parse(value.as_str()).list() } else { vec![] };
    words.retain(|have| have != word);
    if on {
        words.push(word.to_string());
    }
    Some(format!("{}[{}]{}", &text[..value.start()], words.join(", "), &text[value.end()..]))
}

pub fn body(text: &str) -> String {
    let without_meta = re!(r"(?s)\A---[ \t]*\r?\n(?:.*?\r?\n)?---[ \t]*(?:\r?\n|\z)").replace(text, "");
    re!(r"(?s)<!--.*?-->").replace_all(&without_meta, "").into_owned()
}

fn parse_meta(block: &str) -> Meta {
    let mut meta = Meta::new();
    for line in block.split('\n') {
        let Some(pair) = re!(r"^([0-9A-Za-z_]+):\s*(.*)$").captures(line) else { continue };
        let value = split_outside_quotes(&pair[2], |previous, c| c == '#' && previous.is_whitespace())[0];
        meta.insert(pair[1].to_string(), Value::parse(unquote(value.trim())));
    }
    meta
}

fn parse_sections(body: &str) -> BTreeMap<String, String> {
    let mut sections = BTreeMap::new();
    for part in re!(r"(?m)^## ").split(body).skip(1) {
        let (head, rest) = part.split_once('\n').unwrap_or((part, ""));
        let rest = re!(r"(?s)<!--.*?-->").replace_all(rest, "");
        sections.insert(head.trim().to_string(), rest.trim().to_string());
    }
    sections
}
