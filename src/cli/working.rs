//! What an agent needs around a piece of work, in one go: before it, what the project decided at the steps it touches and
//! what they ask; after it, what the map still lacks. An agent pays for every turn with the whole conversation so far, so
//! this takes the place of opening the rules, the check, the steps and their guidance one by one.
use super::args::Args;
use super::check::say;
use super::find::find;
use crate::activity::{self, State};
use crate::check::{Report, behind_on, check, done_when, is_key, step_of, unsaid};
use crate::helpers::fs::read;
use crate::helpers::text::{cut, first_sentence};
use crate::model::Document;
use crate::skills;
use crate::model::document::body;
use crate::store::{Blueprint, Project, phase_of};
use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Write;
use std::path::Path;

/// Of the steps a task in words points at, how many are shown whole, and how many more in a line each.
const WHOLE: usize = 3;
const NEAR: usize = 5;

/// What an agent is told in place of asking, where the person would rather not be asked: `auto: true` in MAP.md.
pub const DECIDE: &str = "- The person wants you to decide: ask them nothing, whatever else says to ask or to confirm with them, and never stop to wait. Take the answer you would suggest first, and of two as good the one easiest to change later.
- Close the step: a task that says `Confirm with the user` is yours to confirm now, once you checked that it is still so, and leaves the tasks. Go over its Done when lines, do what is missing, and set it `done`, with the proof under Evidence, as soon as they hold.
- Each thing you decided or confirmed for them gets a line under `## For now`, right after Decision: `- <what you decided, in one plain sentence>. Could be: <another real answer>; <another>`. They go over these later and keep or change each, so put nothing there that the code or an earlier answer settles, and never take one out yourself.
- A fact only they know, what cannot be undone, and what reaches other people are not yours to decide: leave each as a task, `Ask the user: <what>`, and go on with the rest. Never say someone tested, used or approved what nobody did.
- In your last message, name the one or two of your decisions that matter most.
";

/// How much of a map to write is printed in one go.
const ROOM: usize = 16_000;

/// The step that picks the stack: while nothing is built, its brief says how to suggest one (skills/nomiss/stack.md).
const STACK: &str = "06-architecture/technology-selection";
/// The steps an agent goes to for the lines the map's System page draws, and the heading they begin with: until a step
/// of the project has it, their brief says how the lines are written.
const DRAWN: [(&[&str], &str, &str); 2] = [
    (&["06-architecture/architecture-pattern", "06-architecture/system-design"], "Parts", "system.md"),
    (&["06-architecture/database-design", "06-architecture/data-relationships"], "Remembers", "kept.md"),
];

pub fn run(args: &Args) -> i32 {
    if args.agent.as_deref().is_some_and(|a| a.trim().is_empty()) {
        eprintln!("error: --as needs a name, such as --as main");
        return 2;
    }
    if args.steps.is_empty() && !args.done {
        eprintln!("error: on what? Run: nomiss working \"<the task in a few words>\", nomiss working <phase>/<step>..., nomiss working all, or nomiss working --done");
        return 2;
    }
    let agent = args.agent.as_deref().unwrap_or("agent");
    let (blueprint, project) = (Blueprint::installed(), Project::load(&args.dir));
    // `all`: what is due, everywhere or in the phases named after it. A phase by itself: every step of it that counts.
    let all = args.steps.first().is_some_and(|step| step == "all");
    // Whoever is done is done, whatever step it names.
    let (named, task) = match split(if args.done { &[] } else { &args.steps[usize::from(all)..] }, &blueprint, &project) {
        Ok(split) => split,
        Err(problem) => {
            eprintln!("error: {problem}");
            return 2;
        }
    };
    let report = check(&blueprint, &project);
    let due = |phase: &str| report.missed.iter().chain(&report.behind).chain(if all { &[] } else { &report.not_started[..] }).filter(|id| phase_of(id) == phase).cloned().collect::<Vec<_>>();
    let (mut phases, mut steps): (Vec<_>, Vec<_>) = named.into_iter().partition(|name| !name.contains('/'));
    if all && phases.is_empty() { phases = report.missed.iter().chain(&report.behind).map(|id| phase_of(id).to_string()).filter(|phase| !report.theirs.contains_key(phase)).collect::<BTreeSet<_>>().into_iter().collect() }
    let here: BTreeSet<String> = project.steps.keys().chain(&report.missed).chain(&report.behind).chain(&report.not_started).cloned()
        .chain(report.not_yet.iter().map(|entry| step_of(entry).to_string())).filter(|id| !project.is_skipped(phase_of(id))).collect();
    let mut found = if task.is_empty() { vec![] } else { find(&task, &here, &blueprint, &project) };
    found.retain(|id| !steps.contains(id));
    let near = found.split_off(found.len().min(WHOLE.saturating_sub(steps.len())));
    steps.extend(found);
    let on = steps.first().cloned().or_else(|| phases.first().map(|phase| due(phase).first().cloned().unwrap_or(phase.clone()))).or_else(|| project.phase(&blueprint).cloned()).unwrap_or("08-implementation".into());
    // A task in words is most often code, whatever step it is nearest to.
    let about: Vec<String> = steps.iter().cloned().chain((!task.is_empty()).then(|| "08-implementation".into())).collect();
    let given = skills::given(&args.dir, &about);
    let (unused, unjudged) = if args.done { skills::left(&args.dir, agent) } else { Default::default() };
    // An agent that reads "is done" stops there, so it is not done before it said what each skill it used did.
    if !unjudged.is_empty() {
        let say_each: String = unjudged.iter().map(|name| format!("- {}\n", skills::judge(name, agent))).collect();
        println!("{agent} is not done: say what each skill you used changed in this work, by what you see and not by what it promises, then run this again:\n{say_each}");
        return 1;
    }
    if let Err(error) = activity::report(&args.dir, agent, if args.done { State::Done(0) } else { State::On(&on, &task, &given) }) {
        eprintln!("could not record the activity: {error}");
        return 1;
    }
    let mut out = String::new();
    if args.done {
        let mut left = behind_on(&project, &report, activity::began(&args.dir, agent));
        if !unused.is_empty() {
            left.push(format!("- Skills for this work that nothing shows you opened: {}. One whose moment came: open it with `nomiss use <name> --as {agent}` and go over what you did. One you followed: add --done. Leave the others.", unused.join(", ")));
        }
        let _ = writeln!(out, "{agent} is done; the live map shows it");
        let _ = match left.is_empty() {
            true => writeln!(out, "\nThe map has caught up with this work; there is nothing more to run or read for it."),
            false => writeln!(out, "\nThe map still lacks, for this work:\n{}", left.join("\n")),
        };
        out += &elsewhere(&report);
        if !super::init::is_set_up(&args.dir) {
            out += "\nThis clone was not set up for the map, or by an older nomiss: run nomiss init once. It adds the commit reminder and renews the line that points agents here.\n";
        }
        return say(&out);
    }
    let _ = writeln!(out, "{agent} is on {on}; the live map shows it");
    out += &taken(&report, phases.iter().chain(&steps));
    // First, not last: an agent in a hurry reads the top of an answer and cuts the rest.
    if !task.is_empty() {
        out += &how_to_record(&blueprint, agent);
    }
    if project.decides() {
        let _ = write!(out, "\n# Decide, do not ask\n{DECIDE}");
    }
    if (all && phases.is_empty() || here.is_empty()) && let Some(next) = report.next(&blueprint) {
        let _ = writeln!(out, "\n{} {}", if all { "Nothing to write now. First:" } else { "This map has no steps yet. Say so when you report, with what it needs first:" }, next.action);
    }
    for (at, phase) in phases.iter().enumerate() {
        // Agents' tools cut a long answer in the middle, without a word on what is gone.
        if out.len() > ROOM {
            let _ = writeln!(out, "\nWith these written: nomiss working {}{}", if all { "all " } else { "" }, phases[at..].join(" "));
            break;
        }
        out += &to_write(&blueprint, &project, phase, &due(phase));
    }
    if !task.is_empty() {
        out += &rules(&project);
    }
    out += &skills::brief(&blueprint, &project, &about, agent);
    let mut told = Vec::new();
    for id in &steps {
        out += &brief(&blueprint, &project, &report, id, &mut told);
    }
    if let Some(id) = steps.iter().find(|id| !project.steps.contains_key(*id)) {
        let _ = writeln!(out, "\n# A step file, if the work needs one that is not there\n{}", template(&version_of(blueprint.steps.get(id))));
    }
    if !task.is_empty() {
        out += &others(&blueprint, &project, &here, &steps, &near);
    } else if !steps.is_empty() {
        out += "\nHow to write the map while you work, if you have not read it yet: nomiss skill work\n";
    }
    say(&out)
}

/// All an agent needs to finish one step: how to write the map, the project's rules, and the step with what it asks.
pub fn step_brief(dir: &Path, id: &str, agent: &str) -> String {
    let (blueprint, project) = (Blueprint::installed(), Project::load(dir));
    let form = if project.steps.contains_key(id) { String::new() } else { format!("\n# The step file\n{}\n", template(&version_of(blueprint.steps.get(id)))) };
    how_to_record(&blueprint, agent) + &rules(&project) + &skills::brief(&blueprint, &project, &[id.to_string()], agent) + &brief(&blueprint, &project, &check(&blueprint, &project), id, &mut Vec::new()) + &form
}

/// All an agent needs to take on the whole map: how to fill it while steps are missing, with what the code shows, and
/// how to bring the rest up to date.
pub fn map_brief(dir: &Path, agent: &str) -> String {
    let (blueprint, project) = (Blueprint::installed(), Project::load(dir));
    let mut out = String::new();
    if project.is_unanswered() || !check(&blueprint, &project).missed.is_empty() {
        let _ = writeln!(out, "Fill this project's nomiss map, as this says:\n\n{}\n\n# What `nomiss scan` says, run just now\n{}", read(&skill(&blueprint, "fill.md")).trim_end(), super::scan::text(dir));
    }
    if !project.is_unanswered() {
        out += "# Bring the map up to date\nRun `nomiss check` and work through every list it prints, the worst first, each as it says, until nothing is left that you can settle.\n";
        out += &how_to_record(&blueprint, agent);
        out += &rules(&project);
    }
    out
}

fn how_to_record(blueprint: &Blueprint, agent: &str) -> String {
    format!("\n{}\n", read(&skill(blueprint, "work.md")).trim_end().replace("<your name>", agent))
}

/// What binds every task, as the project's head has it.
fn rules(project: &Project) -> String {
    let list = |name: &str| project.head.as_ref().map(|head| head.section(name)).filter(|lines| !lines.is_empty()).map(|lines| format!("\n# {name} for all work\n{lines}\n"));
    ["Rules", "Pitfalls"].into_iter().filter_map(list).collect()
}

/// What was asked for: steps and phases by id, and the rest as the task in words. A bare step name counts as a step only when
/// nothing but steps is named, since most of them are everyday words.
fn split(given: &[String], blueprint: &Blueprint, project: &Project) -> Result<(Vec<String>, String), String> {
    let words: Vec<String> = given.iter().flat_map(|part| part.split([' ', ',', '\n'])).filter(|word| !word.is_empty()).map(String::from).collect();
    let named = resolve(&words, blueprint, project);
    // `auth/session`, alone, is a mistyped step, not a task.
    if named.is_ok() || matches!(words.as_slice(), [only] if only.contains('/')) { return named.map(|named| (named, String::new())) }
    let (ids, words): (Vec<String>, Vec<String>) = words.into_iter().partition(|word| re!(r"^(\./)?(map/)?[0-9][0-9]-[a-z]").is_match(word));
    Ok((resolve(&ids, blueprint, project)?, words.join(" ")))
}

/// How to suggest a whole stack, where that is the job: no stack is picked, nothing is built, and the map says what the
/// project is and that it is not being built yet. None otherwise, and where the text did not come with this nomiss.
pub fn stack(blueprint: &Blueprint, project: &Project) -> Option<String> {
    let open = project.steps.get(STACK).and_then(|step| step.text("status")).is_none_or(|status| status == "not-started");
    let fits = open && !project.is_unanswered() && project.phase(blueprint).is_some_and(|phase| phase.as_str() < "08") && !crate::scan::built(&project.dir);
    fits.then(|| read(&skill(blueprint, "stack.md"))).filter(|text| !text.trim().is_empty())
}

/// A file of the skill, which ships beside the blueprint.
pub fn skill(blueprint: &Blueprint, file: &str) -> std::path::PathBuf {
    blueprint.dir.with_file_name("skills").join("nomiss").join(file)
}

/// Step ids and phase names as people and agents write them: `map/05-design/user-flows.md`, `user-flows`, `05-design`.
pub fn resolve(names: &[String], blueprint: &Blueprint, project: &Project) -> Result<Vec<String>, String> {
    let all: BTreeSet<&String> = blueprint.ids().chain(project.steps.keys()).collect();
    let mut found: Vec<String> = Vec::new();
    for name in names {
        let id = name.trim_start_matches("./").trim_start_matches("map/").trim_end_matches(".md").trim_end_matches('/');
        let last: Vec<&&String> = all.iter().filter(|step| step.rsplit('/').next() == Some(id)).collect();
        let id = match last.as_slice() {
            _ if all.iter().any(|step| *step == id) || blueprint.has_phase(id) || project.phases.contains_key(id) => id.to_string(),
            [only] => only.to_string(),
            [] => {
                let phase = phase_of(id);
                let here: Vec<&str> = all.iter().filter(|step| phase_of(step) == phase).filter_map(|step| step.rsplit('/').next()).collect();
                let phases: Vec<&str> = blueprint.phases.keys().map(String::as_str).collect();
                return Err(match here.is_empty() {
                    true => format!("no step '{id}'. Step ids look like 08-implementation/frontend; the phases: {}", phases.join(", ")),
                    false => format!("no step '{id}'. In {phase}: {}", here.join(", ")),
                });
            }
            several => return Err(format!("'{id}' is several steps: {}", several.iter().map(|step| step.as_str()).collect::<Vec<_>>().join(", "))),
        };
        if !found.contains(&id) {
            found.push(id);
        }
    }
    Ok(found)
}

/// One step the work touches: what the project wrote, and what its guidance asks. `told` holds what one answer says once.
fn brief(blueprint: &Blueprint, project: &Project, report: &Report, id: &str, told: &mut Vec<&'static str>) -> String {
    let mut out = String::new();
    let (step, guide) = (project.steps.get(id), blueprint.steps.get(id));
    let key = if is_key(blueprint, id, step) { ", key" } else { "" };
    let status = step.and_then(|step| step.text("status")).unwrap_or("not-started".into());
    match step {
        Some(_) => {
            let _ = writeln!(out, "\n# {id} ({status}{key}): map/{id}.md, word for word");
            for (what, list) in [("stale, weigh its Decision against the guidance below, then set its guidance number", &report.stale), ("changed", &report.changed), ("gap", &report.gaps), ("invalid", &report.invalid)] {
                for entry in list.iter().filter(|entry| step_of(entry) == id || entry.starts_with(&format!("map/{id}.md"))) {
                    let _ = writeln!(out, "! {what}: {entry}");
                }
            }
            // The worker needs what was decided and why; what a reviewer wrote about it is for the next reviewer.
            for (name, text) in sections(&read(&project.map_dir().join(format!("{id}.md")))).iter().filter(|(name, _)| !["Review", "Notes", "For the blueprint"].contains(&name.as_str())) {
                let _ = writeln!(out, "## {name}\n{}", clip(text));
            }
            // What is drawn goes stale without a word: no check reads a picture.
            let drawn: Vec<String> = ["Parts", "Needs", "Remembers", "Belongs"].iter().filter(|name| step.is_some_and(|step| !step.section(name).is_empty())).map(|name| format!("## {name}")).collect();
            if !drawn.is_empty() && project.steps.values().any(|step| !step.section("Parts").is_empty()) {
                let _ = writeln!(out, "The map's System page draws the lines under {}: keep each true to the code.", drawn.join(", "));
            }
        }
        None => {
            let _ = writeln!(out, "\n# {id} (not opened yet{key}): write map/{id}.md");
        }
    }
    if let Some(guide) = guide {
        let _ = writeln!(out, "Asks (guidance: {}):\n{}", version_of(Some(guide)), guide.section("Guidance"));
        let left = step.map_or_else(|| done_when(guide), |step| unsaid(&done_when(guide), step));
        if !left.is_empty() {
            let _ = writeln!(out, "Done when{}:\n{}", if step.is_some() { " (not in the step yet)" } else { "" }, left.join("\n"));
        }
        let how = if id == STACK { stack(blueprint, project) } else {
            // A step that was decided against has nothing to draw.
            DRAWN.iter().find(|(at, lines, file)| at.contains(&id) && !told.contains(file) && !["n/a", "deferred"].contains(&status.as_str()) && project.steps.values().all(|step| step.section(lines).is_empty()))
                .map(|(.., file)| { told.push(file); read(&skill(blueprint, file)) }).filter(|text| !text.trim().is_empty())
        };
        // A tool is named twice once the system is drawn: where it was picked, and on the part it runs.
        if id == STACK && let Some((at, _)) = project.steps.iter().find(|(_, step)| !step.section("Parts").is_empty()) {
            let _ = writeln!(out, "A tool that changes here is named under ## Parts in map/{at}.md too: the System page draws it from there.");
        }
        if status == "not-started" && blueprint.catalog_file(id).exists() && (id != STACK || how.is_none()) {
            out += "To pick a tool or service for it: nomiss skill more\n";
        }
        if let Some(how) = how {
            let _ = writeln!(out, "\n{}", how.trim_end().replacen("# ", "## ", 1));
        }
    }
    out
}

fn version_of(guide: Option<&Document>) -> String {
    guide.map_or("0".into(), |guide| guide.text("version").unwrap_or("1".into()))
}

/// A long section up to where it stops paying: whole lines, and where the rest is.
fn clip(text: &str) -> String {
    let mut room = 1400_usize;
    let kept: Vec<&str> = text.lines().take_while(|line| { let fits = room > 0; room = room.saturating_sub(line.len()); fits }).collect();
    let left = text.lines().count() - kept.len();
    kept.join("\n") + &if left > 0 { format!("\n({left} more lines in the file)") } else { String::new() }
}

/// The steps not shown whole: the closest with what they decided, the rest by name, for the agent to pick from.
fn others(blueprint: &Blueprint, project: &Project, here: &BTreeSet<String>, shown: &[String], near: &[String]) -> String {
    let mut out = String::new();
    let near: Vec<&String> = near.iter().take(NEAR).collect();
    if !near.is_empty() {
        out += "\n# Close to it\n";
        for id in &near {
            let step = project.steps.get(*id);
            let said = step.map(|step| [step.section("Decision"), step.section("Tasks")].into_iter().find(|text| !text.is_empty()).map(first_sentence).unwrap_or_default()).unwrap_or_default();
            let _ = writeln!(out, "- {id} ({}){}", step.and_then(|step| step.text("status")).unwrap_or("not opened".into()), if said.is_empty() { String::new() } else { format!(": {}", cut(said.trim_start_matches("- "), 130)) });
        }
    }
    let mut rest: BTreeMap<&str, BTreeSet<&str>> = BTreeMap::new();
    // From design to operations: what a change to the code can touch.
    for (phase, name) in here.iter().filter(|id| !shown.contains(id) && !near.contains(id)).filter_map(|id| id.split_once('/')).filter(|(phase, _)| ("05".."12").contains(phase)) {
        rest.entry(phase).or_default().insert(name);
    }
    if !rest.is_empty() {
        out += "\n# Others, by name\nIf the work touches one of these too, read it with your next command: nomiss working <phase>/<step>...\n";
        for (phase, names) in rest {
            let _ = writeln!(out, "{phase}: {}", names.into_iter().collect::<Vec<_>>().join(", "));
        }
    }
    let have = project.features().unwrap_or_default();
    let new: Vec<&str> = blueprint.known_features.iter().flatten().filter(|word| !have.contains(word)).map(String::as_str).collect();
    if project.limits().1.is_some() && !new.is_empty() {
        let _ = writeln!(out, "\nThis project has no {} yet. If the work brings one in, add the word to features in map/MAP.md first and run this again: its steps then count.", new.join(", "));
    }
    out
}

/// A phase whose map is being filled: each step that is due, where its answer usually sits, and what has to hold.
fn to_write(blueprint: &Blueprint, project: &Project, phase: &str, due: &[String]) -> String {
    let mut out = format!("\n# {phase}: {} to write\n", match due.len() { 1 => "1 step".into(), n => format!("{n} steps") });
    let hints = read(&skill(blueprint, &format!("phases/{phase}.md")));
    for id in due {
        let (name, guide) = (id.rsplit('/').next().unwrap_or(id), blueprint.steps.get(id));
        let key = if is_key(blueprint, id, project.steps.get(id)) { ", key" } else { "" };
        let version = guide.and_then(|guide| guide.text("version")).unwrap_or(if guide.is_some() { "1" } else { "0" }.into());
        let _ = writeln!(out, "\n## {id} (guidance: {version}{key})");
        if let Some(hint) = hints.lines().find_map(|line| line.strip_prefix(&format!("- **{name}**: "))) {
            let _ = writeln!(out, "{hint}");
        }
        if let Some(guide) = guide {
            let _ = writeln!(out, "Done when:\n{}", done_when(guide).join("\n"));
        }
    }
    out
}

fn template(version: &str) -> String {
    format!("---\nstatus: in-progress\nby: <your name>\nguidance: {version}\n---\n\n## Decision\n\n<what was decided, in one short sentence anyone can follow>\n\n- <a detail that matters, one to a line>\n\n## Tasks\n\n- <what is left, the worst first>")
}

/// The phases this work touches that someone else works on.
fn taken<'a>(report: &Report, touched: impl Iterator<Item = &'a String>) -> String {
    let phases: BTreeSet<&str> = touched.map(|id| phase_of(id)).collect();
    report.theirs.iter().filter(|(phase, _)| phases.contains(phase.as_str())).map(|(phase, name)| format!("\n! {name} works on {phase}, as map/MAP.md says under who. Leave its steps as they are, whatever is due there, and say in your report what they need to know; change one only if the user asks for that.\n")).collect()
}

/// What is due that this work does not touch, in a line: enough to say so, not to take it on.
fn elsewhere(report: &Report) -> String {
    let due: Vec<&str> = report.missed.iter().chain(&report.behind).map(String::as_str).collect();
    if due.is_empty() { return String::new() }
    let more = if due.len() > 6 { format!(" and {} more (nomiss check lists them)", due.len() - 6) } else { String::new() };
    format!("\nNever opened and due, the worst first: {}{more}. Say so in one line when you report.\n", due[..due.len().min(6)].join(", "))
}

/// A step file's sections in the order they are written, without its frontmatter.
pub fn sections(text: &str) -> Vec<(String, String)> {
    re!(r"(?m)^## ").split(&body(&text.replace("\r\n", "\n"))).skip(1)
        .map(|part| part.split_once('\n').unwrap_or((part, ""))).map(|(name, text)| (name.trim().to_string(), text.trim().to_string())).filter(|(_, text)| !text.is_empty()).collect()
}
