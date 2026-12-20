use nomiss::assets;

#[test]
fn every_skill_fits_what_claude_code_keeps_after_compaction() {
    let skills = assets::home().join("skills");
    let mut too_big = vec![];
    for dir in std::fs::read_dir(&skills).unwrap().flatten() {
        let file = dir.path().join("SKILL.md");
        let size = std::fs::metadata(&file).map(|m| m.len()).unwrap_or(0);
        if size >= 20_000 {
            too_big.push(format!("{}: {size} bytes; move what it needs only sometimes into a file it reads at that step", file.display()));
        }
    }
    assert!(too_big.is_empty(), "{too_big:#?}");
}
