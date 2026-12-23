use nomiss::store::Blueprint;

#[test]
fn every_link_type_and_listed_step_is_real() {
    let blueprint = Blueprint::installed();
    let known = blueprint.known_types.clone().unwrap_or_default();
    let features = blueprint.known_features.clone().unwrap_or_default();
    let situations: Vec<String> = blueprint.situations.iter().map(|(word, _)| word.clone()).collect();
    let mut problems = vec![];
    problems.extend(blueprint.situations.iter().filter(|(word, means)| word == means).map(|(word, _)| format!("situation {word}: _types.md does not say what it means")));
    for sign in include_str!("../src/scan/signs.txt").lines().filter_map(|line| line.strip_prefix('[')?.strip_suffix(']')) {
        let (kind, words) = sign.split_once(' ').unwrap_or_default();
        let known = if kind == "type" { &known } else { &features };
        if !words.split(' ').all(|word| known.iter().any(|name| name == word)) {
            problems.push(format!("signs.txt: [{sign}]"));
        }
    }
    for id in &blueprint.planned {
        if !blueprint.steps.contains_key(id) {
            problems.push(format!("{id}: listed, no file"));
        }
    }
    for (id, step) in &blueprint.steps {
        for (key, known) in [("for", &known), ("needs", &features), ("when", &situations)] {
            problems.extend(step.list(key).iter().filter(|word| !known.contains(word)).map(|word| format!("{id}: {key} \"{word}\"")));
        }
        for link in step.list("depends_on").iter().chain(&step.list("feeds")).filter(|l| !blueprint.knows(l)) {
            problems.push(format!("{id}: links to {link}"));
        }
        if !blueprint.has_phase(id.split('/').next().unwrap()) {
            problems.push(format!("{id}: no phase"));
        }
        if step.get("key").is_some_and(|key| !key.is("true") && !key.is("first")) {
            problems.push(format!("{id}: key is neither true nor first"));
        }
    }
    assert!(problems.is_empty(), "{problems:#?}");
}

#[test]
fn every_step_has_one_highlight_on_one_line() {
    let blueprint = Blueprint::installed();
    let mut problems = vec![];
    for id in blueprint.steps.keys().filter(|id| id.contains('/')) {
        let text = std::fs::read_to_string(blueprint.dir.join(format!("{id}.md"))).unwrap();
        let count = text.lines().map(|l| l.matches("==").count()).sum::<usize>();
        let split = text.lines().any(|l| l.matches("==").count() % 2 == 1);
        if count != 2 || split {
            problems.push(id.clone());
        }
    }
    assert!(problems.is_empty(), "{problems:#?}");
}

#[test]
fn every_skill_is_at_a_phase_or_step_that_exists() {
    let blueprint = Blueprint::installed();
    let text = std::fs::read_to_string(blueprint.dir.with_file_name("catalog").join("skills.md")).unwrap();
    let entry = regex::Regex::new(r"^- \*\*[\w-]+\*\* \(([^)]+)\): .+: .+\. https://github\.com/[\w.-]+/[\w.-]+/tree/[0-9a-f]{40}/[\w./-]+$").unwrap();
    let lines: Vec<&str> = text.lines().filter(|line| line.starts_with("- ")).collect();
    assert!(lines.len() > 5);
    for line in lines {
        let found = entry.captures(line).unwrap_or_else(|| panic!("{line}"));
        for at in found[1].split(", ") { assert!(blueprint.has_phase(at) || blueprint.knows(at), "{line}: no {at}") }
    }
}

#[test]
fn every_catalog_file_is_a_step_and_every_entry_reads_the_same() {
    let blueprint = Blueprint::installed();
    let known = blueprint.known_types.clone().unwrap_or_default();
    let root = blueprint.dir.parent().unwrap().join("catalog");
    let entry = regex::Regex::new(r"^- \*\*[^*]+\*\*(?: \(([a-z, ]+)\))?: .+ Fits when: .+ https://\S+$").unwrap();
    let mut problems = vec![];
    for phase in std::fs::read_dir(&root).unwrap().flatten().filter(|e| e.path().is_dir()) {
        for file in std::fs::read_dir(phase.path()).unwrap().flatten() {
            let id = format!("{}/{}", phase.file_name().to_string_lossy(), file.file_name().to_string_lossy().trim_end_matches(".md"));
            if !blueprint.steps.contains_key(&id) {
                problems.push(format!("catalog/{id}.md: no such step"));
            }
            for line in std::fs::read_to_string(file.path()).unwrap().lines().filter(|l| l.starts_with("- ")) {
                match entry.captures(line) {
                    None => problems.push(format!("catalog/{id}.md: {line}")),
                    Some(c) => problems.extend(c.get(1).into_iter().flat_map(|t| t.as_str().split(", ")).filter(|t| !known.iter().any(|k| k == t)).map(|t| format!("catalog/{id}.md: type {t}"))),
                }
            }
        }
    }
    assert!(problems.is_empty(), "{problems:#?}");
}
