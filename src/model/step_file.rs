use crate::helpers::text::collapse;

const CHECKBOX: &str = r"^([-*]) (?:\[([ xX])\] )?";

#[derive(Debug, PartialEq)]
pub struct Task {
    pub text: String,
    pub done: bool,
}

pub fn tasks(section: &str) -> Vec<Task> {
    let mut out: Vec<Task> = vec![];
    for line in section.split('\n') {
        if let Some(found) = re!(CHECKBOX).captures(line) {
            let done = found.get(2).is_some_and(|mark| mark.as_str().eq_ignore_ascii_case("x"));
            out.push(Task { text: line[found[0].len()..].trim().to_string(), done });
        } else if let Some(last) = out.last_mut().filter(|_| re!(r"^\s+\S").is_match(line)) {
            last.text.push(' ');
            last.text.push_str(line.trim());
        }
    }
    out
}

pub fn set_task(text: &str, index: i64, done: bool) -> Result<String, String> {
    let mut lines: Vec<String> = text.split('\n').map(String::from).collect();
    let mut in_tasks = false;
    let mut seen = -1;
    for line in lines.iter_mut() {
        if line.starts_with("## ") {
            in_tasks = re!(r"^## Tasks\s*$").is_match(line);
            continue;
        }
        if in_tasks && re!(CHECKBOX).is_match(line) {
            seen += 1;
            if seen == index {
                let mark = if done { "x" } else { " " };
                *line = re!(CHECKBOX).replace(line, format!("${{1}} [{mark}] ")).into_owned();
                return Ok(lines.join("\n"));
            }
        }
    }
    Err(format!("no task {index}"))
}

pub fn add_note(text: &str, note: &str) -> String {
    // Lines keep their own endings; added lines take CRLF when the file has any.
    let cr = if text.contains("\r\n") { "\r" } else { "" };
    let line = |s: &str| format!("{s}{cr}");
    let bullet = line(&format!("- {}", collapse(note)));
    let mut lines: Vec<String> = text.trim_end_matches('\n').split('\n').map(String::from).collect();
    if let Some(last) = lines.last_mut().filter(|l| !l.ends_with('\r')) {
        last.push_str(cr);
    }
    let heading = |pattern: &regex::Regex| lines.iter().position(|l| pattern.is_match(l));
    if let Some(at) = heading(re!(r"^## Notes\s*$")) {
        let mut end = lines.iter().enumerate().skip(at + 1).find(|(_, l)| l.starts_with("## ")).map_or(lines.len(), |(i, _)| i);
        while end > at + 1 && lines[end - 1].trim().is_empty() {
            end -= 1;
        }
        let added = if end == at + 1 { vec![line(""), bullet] } else { vec![bullet] };
        lines.splice(end..end, added);
    } else if let Some(at) = heading(re!(r"^## (Evidence|For the blueprint)\s*$")) {
        lines.splice(at..at, [line("## Notes"), line(""), bullet, line("")]);
    } else {
        lines.extend([line(""), line("## Notes"), line(""), bullet]);
    }
    lines.join("\n") + "\n"
}
