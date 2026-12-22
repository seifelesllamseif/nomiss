use crate::helpers::fs::read;
use crate::helpers::git;
use crate::helpers::text::first_sentence;
use crate::scan::{Found, scan};
use crate::store::Blueprint;
use std::path::Path;

/// What the code cannot answer: each question, and what each answer sets in MAP.md.
const QUESTIONS: &str = "  1. How far along is it?
     - Only an idea, nothing built yet -> stage: 1
     - Being built, nobody uses it yet -> stage: 8
     - Built, and about to go live -> stage: 10
     - Live, and some people use it -> stage: 11
     - Live, and many people use it every day -> stage: 11, situation: scale
  2. Who uses it, or will?
     - Only the people who build it
     - People we know, such as colleagues or testers -> situation: users
     - Anyone who finds it -> situation: users, public
  3. What is it for? More than one can be true.
     - To use, learn from or enjoy
     - To earn money, or a business runs on it -> situation: money
     - A client ordered it -> situation: client
  4. What if it is down for a day, or loses a day of data?
     - Nobody minds much
     - People are stuck, or it costs money or trust -> situation: critical";

/// Asked only when the history has no team in it: a new repository says nothing about who is coming.
const TEAM: &str = "  5. Who builds it?
     - One person
     - More than one -> situation: team";

pub fn run(dir: &Path) -> i32 {
    let read = scan(dir);
    let in_git = read.is_some();
    let found = read.unwrap_or_default();
    let team = found.people > 1;
    let words = |list: &[Found]| list.iter().map(|f| f.word).collect::<Vec<_>>().join(", ");
    let shown = |word: &str| found.features.iter().any(|f| f.word == word);
    if in_git {
        println!("THE CODE SHOWS: check each against its file before you write it down");
        for (label, list) in [("types", &found.types), ("features", &found.features)].into_iter().filter(|(_, list)| !list.is_empty()) {
            println!("  {label}");
            list.iter().for_each(|f| println!("    {}: {}", f.word, f.shown_by));
        }
        if team { println!("  team: {} people commit here", found.people) }
        let blueprint = Blueprint::installed();
        println!("  Not seen, which is not proof. Look for yourself for:");
        for (label, list) in [("types", blueprint.known_types.iter().flatten().filter(|_| found.types.is_empty()).collect()), ("features", blueprint.known_features.iter().flatten().filter(|word| !shown(word)).collect::<Vec<_>>())] {
            if !list.is_empty() { println!("  {label}") }
            list.iter().for_each(|word| println!("    {word}: {}", means(&blueprint, word)));
        }
    } else {
        let why = if git::unreadable(dir) { "git cannot read this repository (git status here says why)" } else { "this folder is not in a git repository" };
        println!("THE CODE: not read, {why}. Look for yourself what it ships and does.");
    }
    println!("\nASK THE USER now what they have not told you yet, before you write any step: the answers decide which steps count. One at a time, with the choices as they are. No question prompt? Send them all as your reply and stop there, unless you were told that nobody will answer\n{QUESTIONS}");
    if !team { println!("{TEAM}") }
    println!("\nWRITE the answers into the head of map/MAP.md, then run nomiss check: only the steps that fit count, and NOT YET says what the others wait for");
    println!("  stage: <from the first answer>");
    println!("  types: [{}]", words(&found.types));
    println!("  features: [{}]", words(&found.features));
    if shown("backend") && !["database", "accounts", "payments"].iter().any(|word| shown(word)) {
        println!("  without: [database]   # only if it keeps no data of its own in a database, a file store or on the device; else add database to features");
    }
    println!("  situation: [{}]   # every word an answer set; [] when none did", if team { "team" } else { "" });
    println!("  began: [<stage>, <every word of types, features and situation>]   # only for a project already under way: earlier phases then ask for their key steps, and for what comes with whatever it grows into later");
    0
}

/// What a type or a feature is, in the sentence _types.md opens with, so that nobody has to go and read the file.
fn means(blueprint: &Blueprint, word: &str) -> String {
    let types = read(&blueprint.dir.join("_types.md"));
    let said = types.split_once(&format!("- **{word}**: ")).map_or("", |(_, rest)| rest);
    first_sentence(said.split("\n- **").next().unwrap_or(said))
}
