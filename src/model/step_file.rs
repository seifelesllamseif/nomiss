use crate::helpers::text::collapse;

const CHECKBOX: &str = r"^([-*]) (?:\[([ xX])\] )?";

#[derive(Debug, PartialEq)]
pub struct Task {
    pub text: String,
    pub done: bool,
}

pub fn tasks(section: &str) -> Vec<Task> {
    listed(section.split('\n')).into_iter().map(|(_, task)| task).collect()
}

/// Each task and the line it starts on.
fn listed<'a>(lines: impl Iterator<Item = &'a str>) -> Vec<(usize, Task)> {
    let mut out: Vec<(usize, Task)> = vec![];
    for (at, line) in lines.enumerate() {
        if let Some(found) = re!(CHECKBOX).captures(line) {
            let done = found.get(2).is_some_and(|mark| mark.as_str().eq_ignore_ascii_case("x"));
            out.push((at, Task { text: line[found[0].len()..].trim().to_string(), done }));
        } else if let Some((_, last)) = out.last_mut().filter(|_| re!(r"^\s+\S").is_match(line)) {
            last.text.push(' ');
            last.text.push_str(line.trim());
        }
    }
    out
}

/// Ticks the task that says `task`, wherever the list has it by now; of two that say the same, the one nearest `index`.
pub fn set_task(text: &str, index: usize, task: &str, done: bool) -> Result<String, String> {
    let mut lines: Vec<&str> = text.split('\n').collect();
    let start = lines.iter().rposition(|line| re!(r"^## Tasks\s*$").is_match(line)).map_or(lines.len(), |at| at + 1);
    let section = lines[start..].iter().copied().take_while(|line| !line.starts_with("## "));
    let same = listed(section).into_iter().enumerate().filter(|(_, (_, have))| have.text == task);
    let at = start + same.min_by_key(|(i, _)| i.abs_diff(index)).ok_or("this task is not in the map any more")?.1.0;
    let mark = if done { "x" } else { " " };
    let ticked = re!(CHECKBOX).replace(lines[at], format!("${{1}} [{mark}] "));
    lines[at] = &ticked;
    Ok(lines.join("\n"))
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
