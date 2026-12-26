use super::check::say;
use crate::helpers::git;
use crate::model::Document;
use crate::scan::forgotten;
use crate::store::{Blueprint, Project};
use std::fmt::Write;
use std::path::Path;

/// More than this is a list to put away, not one to act on.
const MOST: usize = 5;

/// What a project of its kind has and this one shows no trace of. It needs no map: it is the first thing nomiss can say.
pub fn run(dir: &Path) -> i32 {
    let Some(all) = forgotten(dir) else {
        eprintln!("error: {}", if git::unreadable(dir) { "git cannot read this repository (git status here says why)" } else { "this folder is not in a git repository, whose list of files says which are yours" });
        return 2;
    };
    let blueprint = Blueprint::installed();
    let mut out = String::new();
    if all.is_empty() {
        out += "NOTHING FORGOTTEN that shows from outside: each thing looked for left a trace. A trace is not proof that it works.\n";
    } else {
        out += "PROBABLY FORGOTTEN: nothing in this repository shows these. Kept somewhere else? Then that is the answer\n";
    }
    for (at, one) in all.iter().take(MOST).enumerate() {
        let step = Document::load(&blueprint.dir.join(format!("{}.md", one.step)));
        let _ = write!(out, "\n{}. {}{}\n", at + 1, one.missing[..1].to_uppercase(), &one.missing[1..]);
        if !one.shown_by.is_empty() { let _ = writeln!(out, "   seen in {}", one.shown_by.join(", ")); }
        let _ = writeln!(out, "   {}", step.section("What breaks").split_whitespace().collect::<Vec<_>>().join(" "));
    }
    if all.len() > MOST {
        let _ = write!(out, "\nThen: {}\n", all[MOST..].iter().map(|one| one.missing.as_str()).collect::<Vec<_>>().join("; "));
    }
    out += if Project::has_map(dir) { "\nThis project has a map: nomiss check knows what was decided about each.\n" } else { "\nThis is what shows from outside. To go through all of it with your agent, and keep the answers in the repository: nomiss init\n" };
    say(&out)
}
