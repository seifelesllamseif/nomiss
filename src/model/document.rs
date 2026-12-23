use super::Value;
use super::step_file::heads;
use super::value::{split_outside_quotes, unquote};
use crate::helpers::fs::read;
use crate::store::ASK;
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

/// The text around the value of a frontmatter key, and the value: whatever is read as it, without the note after it.
fn around<'a>(text: &'a str, key: &str) -> Option<(&'a str, &'a str, &'a str)> {
    let (meta, _) = split_meta(text)?;
    let value = value_in(meta.split('\n').filter_map(|line| line.strip_prefix(key)?.strip_prefix(':')).next_back()?.trim_end_matches('\r'));
    let start = value.as_ptr() as usize - text.as_ptr() as usize;
    Some((&text[..start], value, &text[start + value.len()..]))
}

/// What follows a key's colon, without the note after it.
fn value_in(rest: &str) -> &str {
    split_outside_quotes(rest.trim_start(), |previous, c| c == '#' && previous.is_whitespace())[0].trim()
}

/// A value in the place of `old`. One that was empty may have had no space around it.
fn put((before, old, after): (&str, &str, &str), value: &str) -> String {
    let gap = |missing: bool| if old.is_empty() && missing { " " } else { "" };
    format!("{before}{}{value}{}{after}", gap(before.ends_with(':')), gap(after.starts_with('#')))
}

/// A title as frontmatter keeps it: in quotes where it would be read as less than it says.
pub fn title_line(title: &str) -> String {
    if !title.contains('#') && !title.starts_with(['"', '\'']) {
        return format!("title: {title}");
    }
    let quote = if title.contains('"') && !title.contains('\'') { '\'' } else { '"' };
    format!("title: {quote}{}{quote}", title.replace(quote, "'"))
}

/// Puts a word in a frontmatter list or takes it out, and leaves every other character as it was. None when the
/// frontmatter has no such line.
pub fn set_in_list(text: &str, key: &str, word: &str, on: bool) -> Option<String> {
    let around = around(text, key)?;
    let mut words = Value::parse(unquote(around.1)).list();
    words.retain(|have| have != word && have != ASK);
    if on {
        words.push(word.to_string());
    }
    Some(put(around, &format!("[{}]", words.join(", "))))
}

/// Sets a frontmatter line, or adds it as the last one, and leaves every other character as it was. None without a
/// frontmatter.
pub fn set_line(text: &str, key: &str, value: &str) -> Option<String> {
    if let Some(around) = around(text, key) {
        return Some(put(around, value));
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
    let text = text.strip_prefix('\u{feff}').unwrap_or(text);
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

/// Which lines are code between two fences: a heading or a task in there is neither. A fence nobody closed is none.
pub fn code(lines: &[&str]) -> Vec<bool> {
    let mut out = vec![false; lines.len()];
    let mut open: Option<(usize, &str)> = None;
    for (at, line) in lines.iter().map(|line| line.trim()).enumerate() {
        let Some(mark) = ["```", "~~~"].into_iter().find(|mark| line.starts_with(mark)) else { continue };
        match open {
            None => open = Some((at, mark)),
            Some((from, same)) if same == mark && line.trim_start_matches(&mark[..1]).is_empty() => { out[from..=at].fill(true); open = None }
            _ => {}
        }
    }
    out
}

pub fn without_comments(text: &str) -> String {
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
        let value = unquote(value_in(value));
        // A title is words, also one that reads as a number or a list.
        meta.insert(key.to_string(), if key == "title" { Value::Text(value.to_string()) } else { Value::parse(value) });
    }
    meta
}

fn parse_sections(body: &str) -> BTreeMap<String, String> {
    let mut sections = BTreeMap::new();
    let lines: Vec<&str> = body.split('\n').collect();
    let heads = [heads(&lines), vec![lines.len()]].concat();
    for part in heads.windows(2) {
        sections.insert(lines[part[0]][3..].trim().to_string(), without_comments(&lines[part[0] + 1..part[1]].join("\n")).trim().to_string());
    }
    sections
}
