use nomiss::helpers::text::{base64, cut, slug};

#[test]
fn encodes_base64() {
    assert_eq!(base64(b""), "");
    assert_eq!(base64(b"f"), "Zg==");
    assert_eq!(base64(b"fo"), "Zm8=");
    assert_eq!(base64(b"foo"), "Zm9v");
    assert_eq!(base64(b"foobar"), "Zm9vYmFy");
}

#[test]
fn makes_slugs() {
    assert_eq!(slug("Data Migration!"), "data-migration");
    assert!(slug("سلام").starts_with("x-"));
}

#[test]
fn cuts_after_a_word_so_a_path_stays_whole() {
    assert_eq!(cut("Rotate the key in app/api/orders/route.ts", 30), "Rotate the key in...");
    assert_eq!(cut("short", 30), "short");
    assert_eq!(cut(&"字".repeat(40), 30), format!("{}...", "字".repeat(30)));
}

#[cfg(windows)]
#[test]
fn a_junction_reads_like_the_folder_it_points_at() {
    let root = std::env::temp_dir().join(format!("nomiss junction {}", std::process::id()));
    let _ = std::fs::remove_dir_all(&root);
    std::fs::create_dir_all(root.join("the skill")).unwrap();
    std::fs::write(root.join("the skill/SKILL.md"), "x").unwrap();
    nomiss::helpers::fs::junction(&root.join("the skill"), &root.join("linked skill")).unwrap();
    assert_eq!(std::fs::read_to_string(root.join("linked skill/SKILL.md")).unwrap(), "x");
    assert!(nomiss::helpers::fs::junction(&root.join("the skill"), &root.join("linked skill")).is_err());
}
