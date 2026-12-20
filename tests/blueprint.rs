use nomiss::store::Blueprint;

#[test]
fn every_link_type_and_listed_step_is_real() {
    let blueprint = Blueprint::installed();
    let known = blueprint.known_types.clone().unwrap_or_default();
    let later = blueprint.later_phases();
    let mut problems = vec![];
    for id in &blueprint.planned {
        let phase = id.split('/').next().unwrap();
        if !blueprint.steps.contains_key(id) && !later.contains(phase) {
            problems.push(format!("{id}: listed, no file"));
        }
    }
    for (id, step) in &blueprint.steps {
        for name in step.list("for").iter().filter(|t| !known.contains(t)) {
            problems.push(format!("{id}: for \"{name}\""));
        }
        for link in step.list("depends_on").iter().chain(&step.list("feeds")).filter(|l| !blueprint.knows(l)) {
            problems.push(format!("{id}: links to {link}"));
        }
        if !blueprint.has_phase(id.split('/').next().unwrap()) {
            problems.push(format!("{id}: no phase"));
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
