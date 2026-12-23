use super::check::say;
use crate::check::fitting;
use crate::helpers::git;
use crate::model::Document;
use crate::scan::{Found, QUESTIONS, scan};
use crate::skills::wanted;
use crate::store::{Blueprint, Project};
use std::fmt::Write;
use std::path::Path;

pub fn run(dir: &Path) -> i32 {
    say(&text(dir))
}

pub fn text(dir: &Path) -> String {
    let (blueprint, project) = (Blueprint::installed(), Project::load(dir));
    let read = scan(dir);
    let in_git = read.is_some();
    let found = read.unwrap_or_default();
    let team = found.people > 1;
    let words = |list: &[Found]| list.iter().map(|f| f.word).collect::<Vec<_>>().join(", ");
    let shown = |word: &str| found.features.iter().any(|f| f.word == word);
    let mut out = String::new();
    if in_git {
        out += "THE CODE SHOWS: check each against its file before you write it down\n";
        for (label, list) in [("types", &found.types), ("features", &found.features)].into_iter().filter(|(_, list)| !list.is_empty()) {
            let _ = writeln!(out, "  {label}");
            list.iter().for_each(|f| { let _ = writeln!(out, "    {}: {}", f.word, f.shown_by); });
        }
        if team { let _ = writeln!(out, "  team: {} people commit here", found.people); }
        out += "  Not seen, which is not proof. Look for yourself for:\n";
        for (label, list) in [("types", blueprint.known_types.iter().flatten().filter(|_| found.types.is_empty()).collect()), ("features", blueprint.known_features.iter().flatten().filter(|word| !shown(word)).collect::<Vec<_>>())] {
            if !list.is_empty() { let _ = writeln!(out, "  {label}"); }
            list.iter().for_each(|word| { let _ = writeln!(out, "    {word}: {}", blueprint.means(word)); });
        }
    } else {
        let why = if git::unreadable(dir) { "git cannot read this repository (git status here says why)" } else { "this folder is not in a git repository" };
        let _ = writeln!(out, "THE CODE: not read, {why}. Look for yourself what it ships and does.");
    }
    let answered = project.head.as_ref().filter(|head| head.get("situation").is_some() && !project.is_unanswered());
    out += "\n";
    out += &match answered {
        Some(head) => format!("ANSWERED already in map/MAP.md: {}. Ask again only what the user says has changed; these are the questions\n", ["stage", "steps", "situation"].iter().filter_map(|key| head.text(key).map(|value| format!("{key}: {}", if value.is_empty() { "none" } else { &value }))).collect::<Vec<_>>().join(", ")),
        None => "ASK THE USER now what they have not told you yet, before you write any step. One at a time, with the choices as they are. No question prompt? Send them all as your reply and stop there, unless you were told that nobody will answer: then every step stays\n".into(),
    };
    let everything: Vec<&str> = blueprint.situations.iter().map(|(word, _)| word.as_str()).collect();
    let fits = |situation: &str| fitting(&blueprint, &Project { head: Some(Document::parse(&format!("---\ntypes: [{}]\nfeatures: [{}]\nsituation: [{situation}]\n---\n", words(&found.types), words(&found.features)))), ..Project::load(dir) }).len();
    let last = QUESTIONS.len() + usize::from(!team);
    let _ = writeln!(out, "  1. The map holds all {} steps. Keep them all, or only those that fit this project? By what the code shows, {} to {} do, depending on the next answers; the others wait and join as it grows.
     - Only those that fit (suggested) -> steps: fit
     - All of them -> steps: all; then ask 2 and leave out 3 to {last}", blueprint.ids().count(), fits(if team { "team" } else { "" }), fits(&everything.join(", ")));
    for (at, question) in QUESTIONS.iter().take(last - 1).enumerate() {
        let _ = writeln!(out, "  {}. {}{}", at + 2, question.ask, if question.many { " More than one can be true." } else { "" });
        for (answer, stage, words) in question.choices {
            let sets: Vec<String> = (*stage > 0).then(|| format!("stage: {stage}")).into_iter().chain((!words.is_empty()).then(|| format!("situation: {}", words.join(", ")))).collect();
            let _ = writeln!(out, "     - {answer}{}", if sets.is_empty() { String::new() } else { format!(" -> {}", sets.join(", ")) });
        }
    }
    let missing: Vec<_> = wanted(&blueprint, &project).into_iter().filter(|skill| !skill.is_here(dir)).collect();
    if project.head.as_ref().is_none_or(|head| !head.has("skills")) && !missing.is_empty() {
        let _ = writeln!(out, "\n  Then: which of these skills may your agent use here? Each is a text it follows at the right moment, by itself, and the map shows when it did. More than one can be true.");
        missing.iter().for_each(|skill| { let _ = writeln!(out, "     - {}: {} {}", skill.name, skill.what, skill.link); });
        out += "     - None\n     Run nomiss use <name> --on for each they take, and with --off for one they turn down. Suggest the ones the next steps need, not all\n";
    }
    out += "\nWRITE the answers into the head of map/MAP.md, then run nomiss check\n  stage: <from the second answer>\n  steps: <from the first; all until the user says otherwise>\n";
    let _ = writeln!(out, "  types: [{}]\n  features: [{}]", words(&found.types), words(&found.features));
    if shown("backend") && !["database", "accounts", "payments"].iter().any(|word| shown(word)) {
        out += "  without: [database]   # only if it keeps no data of its own in a database, a file store or on the device; else add database to features\n";
    }
    let _ = writeln!(out, "  situation: [{}]   # every word an answer set; [] when none did; no such line when the user keeps every step", if team { "team" } else { "" });
    out + "  began: [<stage>, <every word of types, features and situation>]   # only with steps: fit, for a project already under way: earlier phases then ask for their key steps, and for what comes with whatever it grows into later\n"
}
