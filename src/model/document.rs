use super::Value;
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
        let Some(parts) = re!(r"(?s)\A---\n(.*?)\n---\n?(.*)\z").captures(&text) else {
            return Document { problem: Some("no frontmatter (the file must start with a --- block)".into()), ..Default::default() };
        };
        Document { meta: parse_meta(&parts[1]), sections: parse_sections(&parts[2]), problem: None }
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

pub fn body(text: &str) -> String {
    let without_meta = re!(r"(?s)\A---.*?\n---\n?").replace(text, "");
    re!(r"(?s)<!--.*?-->").replace_all(&without_meta, "").into_owned()
}

fn parse_meta(block: &str) -> Meta {
    let mut meta = Meta::new();
    for line in block.split('\n') {
        let line = re!(r"\s+#.*$").replace(line, "");
        let Some(pair) = re!(r"^([0-9A-Za-z_]+):\s*(.*)$").captures(&line) else { continue };
        meta.insert(pair[1].to_string(), Value::parse(unquote(pair[2].trim())));
    }
    meta
}

fn unquote(raw: &str) -> &str {
    for quote in ['"', '\''] {
        if raw.len() >= 2 && raw.starts_with(quote) && raw.ends_with(quote) {
            return &raw[1..raw.len() - 1];
        }
    }
    raw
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
