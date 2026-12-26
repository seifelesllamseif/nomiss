use super::document::{Document, body, code, set_line, without_comments};
use crate::helpers::text::collapse;
use std::ops::Range;

const CHECKBOX: &str = r"^([-*]) (?:\[([ xX])\] )?";

#[derive(Debug, PartialEq)]
pub struct Task {
    pub text: String,
    pub done: bool,
}

pub fn tasks(section: &str) -> Vec<Task> {
    listed(&section.split('\n').collect::<Vec<_>>()).into_iter().map(|(_, task)| task).collect()
}

/// Each task and its lines, read as the page has them: without comments, and none out of code.
fn listed(lines: &[&str]) -> Vec<(Range<usize>, Task)> {
    let (mut out, mut open): (Vec<(Range<usize>, Task)>, _) = (vec![], false);
    for (at, (line, code)) in lines.iter().zip(code(lines)).enumerate() {
        let line = without_comments(line);
        if let Some(found) = re!(CHECKBOX).captures(&line).filter(|_| !code) {
            let done = found.get(2).is_some_and(|mark| mark.as_str().eq_ignore_ascii_case("x"));
            out.push((at..at + 1, Task { text: line[found[0].len()..].trim().to_string(), done }));
            open = true;
        } else if let Some((lines, last)) = out.last_mut().filter(|_| open && re!(r"^\s+\S").is_match(&line)) {
            last.text.push(' ');
            last.text.push_str(line.trim());
            lines.end = at + 1;
        } else if !line.trim().is_empty() {
            open = false;
        }
    }
    out
}

/// What was decided without the person, under For now: the whole line, what was decided, and what it could be instead.
pub fn for_now(section: &str) -> Vec<(String, String, Vec<String>)> {
    tasks(section).into_iter().map(|line| {
        let (what, could) = re!(r"\s*\bCould be:").find_iter(&line.text).last().map_or((&line.text[..], ""), |at| (&line.text[..at.start()], &line.text[at.end()..]));
        let could = could.split(';').map(|other| other.trim().trim_end_matches('.').to_string()).filter(|other| !other.is_empty()).collect();
        (line.text.clone(), what.to_string(), could)
    }).collect()
}

/// Takes a line out of For now once the person kept what it says, or, with `to`, chose something else: that is work, and
/// the step is open again.
pub fn settle(text: &str, line: &str, note: &str, to: Option<&str>) -> Result<String, String> {
    let text = add_note(&settled(text, |have| have == line).ok_or("this is not in the map any more")?, note);
    let Some(to) = to else { return Ok(text) };
    reopen(&text, &format!("Change to: {to} (for now: {})", for_now(&format!("- {line}"))[0].1))
}

/// The file without the lines of For now that `goes` names, and without that heading once nothing is under it. None where
/// there is no such line.
fn settled(text: &str, goes: impl Fn(&str) -> bool) -> Option<String> {
    let mut lines: Vec<&str> = text.split('\n').collect();
    let (start, mut end) = part(&lines, "For now");
    let gone: Vec<Range<usize>> = listed(&lines[start..end]).into_iter().filter(|(_, have)| goes(&have.text)).map(|(at, _)| at).collect();
    for at in gone.iter().rev() {
        lines.drain(start + at.start..start + at.end);
        end -= at.len();
    }
    if !gone.is_empty() && lines[start..end].iter().all(|line| line.trim().is_empty()) { lines.drain(start - 1..end); }
    (!gone.is_empty()).then(|| lines.join("\n"))
}

/// Gives a step, a settled one too, something to do.
pub fn reopen(text: &str, task: &str) -> Result<String, String> {
    let line = format!("[ ] {task}");
    if text.lines().any(|had| had.trim_start().strip_prefix("- ") == Some(&line)) { return Ok(text.into()) } // said twice
    set_line(&add_line(text, "Tasks", &["Evidence", "Notes", "For the blueprint"], &line), "status", "in-progress").ok_or("this step has no head".into())
}

/// A step the person says is done: every task ticked and nothing for now any more. What proves it stays to be written,
/// and `check` asks for that.
pub fn close(text: &str, note: &str) -> Result<String, String> {
    let text = settled(text, |_| true).unwrap_or(text.into());
    let mut lines: Vec<String> = text.split('\n').map(String::from).collect();
    let borrowed: Vec<&str> = text.split('\n').collect();
    let (start, end) = part(&borrowed, "Tasks");
    for (at, _) in listed(&borrowed[start..end]) {
        lines[start + at.start] = re!(CHECKBOX).replace(borrowed[start + at.start], "${1} [x] ").into_owned();
    }
    set_line(&add_note(&lines.join("\n"), note), "status", "done").ok_or("this step has no head".into())
}

/// Where the lines of a section start and end; both are the end of the file where there is none.
fn part(lines: &[&str], name: &str) -> (usize, usize) {
    let heads = heads(lines);
    let at = heads.iter().rposition(|&at| lines[at][3..].trim() == name);
    let next = at.and_then(|at| heads.get(at + 1)).copied().unwrap_or(lines.len());
    (at.map_or(lines.len(), |at| heads[at] + 1), next)
}

/// The lines that begin a section.
pub fn heads(lines: &[&str]) -> Vec<usize> {
    lines.iter().zip(code(lines)).enumerate().filter(|(_, (line, code))| !code && line.starts_with("## ")).map(|(at, _)| at).collect()
}

/// Ticks the task that says `task`, wherever the list has it by now; of two that say the same, the one nearest `index`.
pub fn set_task(text: &str, index: usize, task: &str, done: bool) -> Result<String, String> {
    let mut lines: Vec<&str> = text.split('\n').collect();
    let (start, end) = part(&lines, "Tasks");
    let same = listed(&lines[start..end]).into_iter().enumerate().filter(|(_, (_, have))| have.text == task);
    let at = start + same.min_by_key(|(i, _)| i.abs_diff(index)).ok_or("this task is not in the map any more")?.1.0.start;
    let mark = if done { "x" } else { " " };
    let ticked = re!(CHECKBOX).replace(lines[at], format!("${{1}} [{mark}] "));
    lines[at] = &ticked;
    Ok(lines.join("\n"))
}

/// The same by the person whose map it is: with its last task a step is done, and with one that is open again so is the
/// step. A guest and an agent only tick.
pub fn tick(text: &str, index: usize, task: &str, done: bool) -> Result<String, String> {
    let text = set_task(text, index, task, done)?;
    let step = Document::parse(&text);
    let (status, left) = (step.text("status").unwrap_or_default(), tasks(step.section("Tasks")).iter().any(|task| !task.done) || has_open_box(&text));
    let to = match status.as_str() {
        "" | "not-started" | "in-progress" | "blocked" if done && !left => "done",
        "done" if !done => "in-progress",
        _ => return Ok(text),
    };
    set_line(&text, "status", to).ok_or("this step has no head".into())
}

/// Whether any box is open, one the page does not list as a task too: under another task, numbered, or in another section.
fn has_open_box(text: &str) -> bool {
    let body = body(text);
    let lines: Vec<&str> = body.split('\n').collect();
    lines.iter().zip(code(&lines)).any(|(line, code)| !code && re!(r"^\s*(?:[-*+]|\d+[.)])\s+\[ \](?:\s|$)").is_match(line))
}

pub fn add_note(text: &str, note: &str) -> String {
    add_line(text, "Notes", &["Evidence", "For the blueprint"], note)
}

/// Adds a line at the end of a section, which is made where there is none: before the first of `later`, or last.
fn add_line(text: &str, name: &str, later: &[&str], says: &str) -> String {
    // Lines keep their own endings; added lines take CRLF when the file has any.
    let cr = if text.contains("\r\n") { "\r" } else { "" };
    let line = |s: &str| format!("{s}{cr}");
    let bullet = line(&format!("- {}", collapse(says)));
    let mut lines: Vec<String> = text.trim_end_matches('\n').split('\n').map(String::from).collect();
    if let Some(last) = lines.last_mut().filter(|l| !l.ends_with('\r')) {
        last.push_str(cr);
    }
    let title = line(&format!("## {name}"));
    let have: Vec<&str> = lines.iter().map(String::as_str).collect();
    let (start, mut end) = part(&have, name);
    if start < have.len() || have.last().is_some_and(|last| last.starts_with("## ") && last[3..].trim() == name) {
        while end > start && lines[end - 1].trim().is_empty() {
            end -= 1;
        }
        let added = if end == start { vec![line(""), bullet] } else { vec![bullet] };
        lines.splice(end..end, added);
    } else if let Some(at) = heads(&have).into_iter().find(|&at| later.contains(&have[at][3..].trim())) {
        lines.splice(at..at, [title, line(""), bullet, line("")]);
    } else {
        lines.extend([line(""), title, line(""), bullet]);
    }
    lines.join("\n") + "\n"
}
