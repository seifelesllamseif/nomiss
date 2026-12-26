//! Which steps a task touches, from the task in its own words. A plain word search over what the project wrote at each step
//! and what the blueprint asks there: an agent knows its task long before it knows the name of a step.
use crate::helpers::text::runs;
use crate::store::{Blueprint, Project, phase_of};
use std::collections::{BTreeMap, BTreeSet};

/// Words that say nothing about which step a task is about.
const FILLER: &str = " about add adds after all also and any are bad before broken but can cannot could did does doing done each every fix for from get gets give good got had has have here how into its just let like look make makes makes may more must need needs new not now off one only our out over page pages please running set should show shows some than that the their them then there these they this those too two under until use used uses using very want was way were what when where which while who whole why will with without work working would yet you your ";
/// The words of two letters that do say it. The others are little words, in every language.
const SHORT: &str = " ai cd ci db pr qa ui ux ";
/// What the steps call it, and what people say.
const MEANT: [(&str, &str); 7] = [
    ("backup", "back up|back ups|backed up|backing up"),
    ("rollback", "roll back|rolled back|rolling back"),
    ("backend", "back end"),
    ("frontend", "front end"),
    ("backoffice", "back office"),
    ("error tracking", "stack trace|stack traces"),
    ("sign in", "log in|login|log out|logout|logged out"),
];

/// Of the steps given, those the task's words point at, the closest first.
pub fn find(task: &str, steps: &BTreeSet<String>, blueprint: &Blueprint, project: &Project) -> Vec<String> {
    let steps: Vec<(&String, BTreeMap<String, f64>)> = steps.iter().map(|id| {
        let guide = blueprint.steps.get(id);
        let name = format!("{} {}", id.rsplit('/').next().unwrap_or(id).replace('-', " "), guide.and_then(|guide| guide.text("title")).unwrap_or_default());
        let mut words_of: BTreeMap<String, f64> = BTreeMap::new();
        for word in words(&name) { words_of.insert(word, 3.0); } // in both, it counts once
        let mut add = |text: &str, weight: f64| for word in words(text) { *words_of.entry(word).or_default() += weight };
        if let Some(guide) = guide {
            for part in [guide.section("Guidance"), guide.section("Done when")] { add(part, 0.6) }
        }
        if let Some(step) = project.steps.get(id) {
            for (part, weight) in [("Decision", 2.0), ("Tasks", 1.5), ("Rationale", 0.7), ("Evidence", 0.7)] { add(step.section(part), weight) }
        }
        (id, words_of)
    }).collect();
    // BM25: a rare word counts more than a common one, a word said often counts a little more, a long step no more than a short one.
    let length = |words: &BTreeMap<String, f64>| words.values().sum::<f64>();
    let usual = steps.iter().map(|(_, words)| length(words)).sum::<f64>() / steps.len().max(1) as f64;
    let rare = |word: &String| { let with = steps.iter().filter(|(_, words)| words.contains_key(word)).count() as f64; (1.0 + (steps.len() as f64 - with + 0.5) / (with + 0.5)).ln() };
    let asked: Vec<(String, f64)> = words(task).collect::<BTreeSet<_>>().into_iter().map(|word| { let rare = rare(&word); (word, rare) }).collect();
    let mut found: Vec<(f64, &String)> = steps.iter().map(|(id, words)| {
        let score: f64 = asked.iter().filter_map(|(word, rare)| words.get(word).map(|said| rare * said * 2.2 / (said + 1.2 * (0.4 + 0.6 * length(words) / usual)))).sum();
        // A change to the code touches how the thing is built more often than what it is for.
        (score * match phase_of(id) { "01-idea" | "02-discovery" => 0.5, "03-product-definition" | "04-planning" | "12-analytics-feedback" | "13-growth" | "14-maintenance" => 0.7, _ => 1.0 }, *id)
    }).filter(|(score, _)| *score > 0.0).collect();
    found.sort_by(|a, b| b.0.total_cmp(&a.0));
    let least = found.first().map_or(0.0, |(best, _)| best * 0.35);
    found.into_iter().take_while(|(score, _)| *score >= least).map(|(_, id)| id.clone()).collect()
}

fn words(text: &str) -> impl Iterator<Item = String> {
    let text = text.to_lowercase();
    let one_of = |list: &str, word: &str| list.contains(&format!(" {word} "));
    // The ai of j'ai and the ci of celle-ci are no words of their own.
    let joined = |word: &str| text[..word.as_ptr() as usize - text.as_ptr() as usize].ends_with(['\'', '’', '-']);
    let mut said = String::from(" ");
    for word in runs(&text, "").filter(|word| !one_of(SHORT, word) || !joined(word)) { said.extend([word, " "]) }
    for (step, people) in MEANT {
        for words in people.split('|') { said = said.replace(&format!(" {words} "), &format!(" {step} ")) }
    }
    said.split(' ').filter(|word| if word.chars().count() > 2 { !one_of(FILLER, word) } else { one_of(SHORT, word) }).map(|word| stem(word).to_string()).collect::<Vec<_>>().into_iter()
}

/// A word without its ending, so that expires, expiry and expired are one. What is left has four letters or more.
fn stem(word: &str) -> &str {
    ["ations", "ation", "ments", "ment", "ings", "ing", "ions", "ion", "ies", "ied", "ers", "er", "ed", "es", "s", "e", "y"].iter()
        .find_map(|end| word.strip_suffix(end).filter(|left| left.len() >= 4)).unwrap_or(word)
}
