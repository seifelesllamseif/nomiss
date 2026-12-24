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
    let dir = std::env::temp_dir().join(format!("nomiss-test-read-{}", std::process::id()));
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

/// Only a remote at GitHub itself names a repository there: its name is sent to GitHub for the pictures.
#[test]
fn only_a_remote_at_github_names_a_repository_there() {
    let dir = std::env::temp_dir().join(format!("nomiss-test-remote-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    let git = |args: &[&str]| assert!(std::process::Command::new("git").arg("-C").arg(&dir).args(args).output().unwrap().status.success());
    git(&["init", "-q"]);
    git(&["remote", "add", "origin", "x"]);
    for (remote, found) in [("git@github.com:acme/shop.git", true), ("https://github.com/acme/shop", true), ("https://me:word@github.com/acme/shop.git/", true),
        ("https://git.inside.example/github.com/team/secret.git", false), ("https://notgithub.com/team/secret.git", false), ("git@inside.example:github.com/team/secret", false)] {
        git(&["remote", "set-url", "origin", remote]);
        assert_eq!(nomiss::helpers::git::github(&dir).as_deref(), found.then_some("https://github.com/acme/shop"), "{remote}");
    }
}

/// Each project has a file of its own for what its agents report, whatever letters its folders are named in and however
/// long its path is.
#[test]
fn every_project_has_its_own_file_for_reports() {
    let file = |path: &str| nomiss::activity::file(std::path::Path::new(path)).unwrap();
    assert_ne!(file("/work/متجر"), file("/work/مدونة"));
    assert_ne!(file("/work/متجر"), file("/work"));
    assert_ne!(file("/work/a-b"), file("/work/a/b"));
    assert!(file(&format!("/{}", "long/".repeat(120))).file_name().unwrap().len() < 200);
}
