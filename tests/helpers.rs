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

/// A link in a cloned repository can lead to a device that never ends, and a file can be larger than memory. The device
/// here ends at once, so that a reader that opens it fails this and takes nothing down.
#[cfg(unix)]
#[test]
fn only_a_file_of_a_size_is_read() {
    use nomiss::helpers::fs::{read, whole};
    let dir = std::env::temp_dir().join(format!("nomiss-read-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    std::fs::write(dir.join("plain"), "words").unwrap();
    std::fs::File::create(dir.join("huge")).unwrap().set_len(17 << 20).unwrap();
    std::os::unix::fs::symlink("/dev/null", dir.join("device")).unwrap();
    assert_eq!((read(&dir.join("plain")), whole(&dir.join("plain")).unwrap()), ("words".into(), "words".into()));
    for name in ["huge", "device"] {
        assert!(read(&dir.join(name)).is_empty() && whole(&dir.join(name)).is_err(), "{name}");
    }
    assert_eq!(whole(&dir.join("none")).unwrap_err().kind(), std::io::ErrorKind::NotFound);
}
