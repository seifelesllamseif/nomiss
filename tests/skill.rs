use nomiss::assets;

/// Whoever uses nomiss pays for these texts on every task, so a new line has to earn its place. Raise a limit only on
/// purpose; what is needed now and then belongs in the file its job reads.
#[test]
fn what_agents_read_stays_small() {
    let skill = assets::home().join("skills/nomiss");
    for (file, most) in [("SKILL.md", 4_500), ("work.md", 2_000), ("review.md", 1_800), ("more.md", 3_500), ("fill.md", 9_800), ("stack.md", 2_800), ("system.md", 2_000), ("kept.md", 1_000)] {
        // Windows checks files out with line endings a byte longer.
        let size = std::fs::read_to_string(skill.join(file)).unwrap().replace('\r', "").len();
        assert!(size <= most, "{file} is {size} bytes, over its {most}");
    }
}

/// nomiss's own folder lies outside the project: many agents ask before they read there, and one nobody watches stops.
#[test]
fn every_text_an_agent_is_sent_to_comes_out_of_a_command() {
    let nomiss = |args: &[&str]| {
        let out = std::process::Command::new(env!("CARGO_BIN_EXE_nomiss")).args(args).output().unwrap();
        (out.status.success(), String::from_utf8(out.stdout).unwrap())
    };
    let mut named = vec!["catalog/08-implementation/payments".to_string()];
    for text in ["SKILL", "work", "fill", "review", "more"] {
        let (ok, said) = nomiss(&["skill", text]);
        assert!(ok && said.starts_with("# ") && !said.contains("nomiss path") && !said.contains(".md)"), "{text}: {said}");
        named.extend(said.split("`nomiss skill ").skip(1).map(|rest| rest.split('`').next().unwrap().to_string()).filter(|name| !name.contains('<')));
    }
    assert!(named.len() > 3, "{named:?}");
    named.iter().for_each(|name| assert!(nomiss(&["skill", name]).0, "nomiss skill {name}"));
    assert!(nomiss(&["skill"]).1.starts_with("# nomiss") && !nomiss(&["skill", "nope"]).0);
}

/// A repository's own `.npmrc` can name a registry, and an agent runs these lines in a folder nobody has looked at yet.
#[test]
fn every_npx_line_an_agent_is_given_names_the_registry() {
    let home = assets::home();
    let mut lines = 0;
    for folder in ["skills", "packaging/plugin/skills"] {
        for file in nomiss::helpers::fs::files(&home.join(folder)) {
            let text = std::fs::read_to_string(home.join(folder).join(&file)).unwrap_or_default();
            for line in text.lines().filter(|line| line.contains("npx ")) {
                lines += 1;
                assert!(line.matches("npx ").count() == line.matches("npx -y --registry=https://registry.npmjs.org ").count(), "{folder}/{file}: {line}");
            }
        }
    }
    assert!(lines > 0);
}

/// Programs that hand out skills read the head as YAML, where `: ` inside a value and ` #` have a meaning of their own: they leave the whole skill out.
#[test]
fn the_head_of_each_skill_is_plain_yaml() {
    for file in ["skills/nomiss/SKILL.md", "packaging/plugin/skills/forgot/SKILL.md"] {
        let text = std::fs::read_to_string(assets::home().join(file)).unwrap();
        for line in text.split("---").nth(1).unwrap().trim().lines() {
            assert!(line.matches(": ").count() == 1 && !line.contains(" #"), "{file}: {line}");
        }
    }
}
