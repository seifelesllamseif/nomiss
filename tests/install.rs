mod common;

use nomiss::install::release::{is_newer, newest};
use nomiss::install::{Channel, Update};
use std::path::{Path, PathBuf};

#[cfg(unix)]
use common::tree;

#[test]
fn finds_how_it_was_installed_from_where_it_runs() {
    let detect = |path: &str| Channel::detect(Path::new(path), None);
    assert_eq!(detect("/opt/homebrew/Cellar/nomiss/0.2.1/bin/nomiss"), Channel::Homebrew);
    assert_eq!(detect("/home/linuxbrew/.linuxbrew/Cellar/nomiss/0.2.1/bin/nomiss"), Channel::Homebrew);
    assert_eq!(detect("/usr/local/lib/node_modules/nomiss-darwin-arm64/bin/nomiss"), Channel::Npm);
    assert_eq!(detect("/Users/a/Library/pnpm/global/5/.pnpm/nomiss-darwin-arm64@0.2.1/node_modules/nomiss-darwin-arm64/bin/nomiss"), Channel::Pnpm);
    assert_eq!(detect("/Users/a/.bun/install/global/node_modules/nomiss-darwin-arm64/bin/nomiss"), Channel::Bun);
    assert_eq!(detect("/Users/a/.config/yarn/global/node_modules/nomiss-linux-x64/bin/nomiss"), Channel::Yarn);
    assert_eq!(detect("/Users/a/.npm/_npx/1a2b/node_modules/nomiss-darwin-arm64/bin/nomiss"), Channel::Npx);
    assert_eq!(detect("/nix/store/abc-nomiss-0.2.1/bin/nomiss"), Channel::Nix);
    assert_eq!(detect("/Users/a/.cargo/bin/nomiss"), Channel::Cargo);
    assert_eq!(detect("C:\\Users\\a\\AppData\\Local\\nomiss\\bin\\nomiss.exe"), Channel::Installer(PathBuf::from("C:\\Users\\a\\AppData\\Local\\nomiss\\bin\\nomiss.exe").parent().unwrap().to_path_buf()));
    assert_eq!(detect("/Users/a/.local/bin/nomiss"), Channel::Installer(PathBuf::from("/Users/a/.local/bin")));
    assert_eq!(Channel::detect(Path::new("/r/target/release/nomiss"), Some(PathBuf::from("/r"))), Channel::Checkout(PathBuf::from("/r")));
}

#[test]
fn each_channel_updates_its_own_way() {
    let run = |channel: Channel| match channel.update("0.3.0") {
        Update::Run(words) => words.join(" "),
        Update::Tell(how) => format!("tell: {how}"),
    };
    assert_eq!(run(Channel::Homebrew), "brew upgrade seifelesllamseif/tap/nomiss");
    assert_eq!(run(Channel::Pnpm), "pnpm add -g nomiss@^0.3.0");
    assert!(run(Channel::Cargo).contains("--tag v0.3.0"));
    assert!(run(Channel::Npx).starts_with("tell: nothing to update"));
    assert!(run(Channel::Nix).starts_with("tell: "));
    // The script of that release: a change on main reaches nobody before it is released.
    assert!(run(Channel::Installer(PathBuf::from("/x"))).contains("/v0.3.0/packaging/install."));
}

#[test]
fn the_newest_release_tag_wins_by_number() {
    let tags = "a1\trefs/tags/v0.2.1\nb2\trefs/tags/v0.10.0\nc3\trefs/tags/v0.9.9\nd4\trefs/tags/v1.0.0-rc.1\ne5\trefs/tags/latest\n";
    assert_eq!(newest(tags).as_deref(), Some("0.10.0"));
    assert!(is_newer("0.10.0", "0.9.9") && !is_newer("0.2.1", "0.2.1") && !is_newer("0.2.0", "0.2.1"));
    assert_eq!(newest(""), None);
}

/// A git of the test's own answers the look-up, once it is told to, so nothing goes online.
#[cfg(unix)]
#[test]
fn a_newer_release_is_looked_up_once_a_day_and_said_by_the_next_command() {
    use std::os::unix::fs::PermissionsExt;
    let fake = tree(&[("git", "#!/bin/sh\ncase \"$*\" in\n  *ls-remote*) echo x >> \"$HOME/looks\"; for _ in $(seq 200); do [ -e \"$HOME/answer\" ] && break; sleep 0.05; done; printf 'a1\\trefs/tags/v99.0.0\\n' ;;\n  *) PATH=\"$REAL\" exec git \"$@\" ;;\nesac\n")]);
    std::fs::set_permissions(fake.join("git"), std::fs::Permissions::from_mode(0o755)).unwrap();
    common::copy_program(&fake.join("nomiss"));
    let (home, project) = (tree(&[]), tree(&[("map/MAP.md", "---\nstage: 1\ntypes: [web]\nfeatures: []\nsituation: []\n---\n\n# demo\n\nA demo.\n")]));
    let real = std::env::var("PATH").unwrap();
    let run = |args: &[&str], switch: Option<&str>| {
        let mut nomiss = std::process::Command::new(fake.join("nomiss"));
        nomiss.args(args).arg(&project).env("HOME", &home).env("REAL", &real).env("PATH", format!("{}:{real}", fake.display())).env_remove("CI").env_remove("NO_UPDATE_NOTIFIER").envs(switch.map(|name| (name, "1")));
        let out = nomiss.output().unwrap();
        (out.status.code(), String::from_utf8(out.stdout).unwrap(), String::from_utf8(out.stderr).unwrap())
    };

    assert!(run(&["check"], Some("CI")).2.is_empty() && run(&["check"], Some("NO_UPDATE_NOTIFIER")).2.is_empty());
    assert!(!home.join(".nomiss/.latest").exists());

    // The command ends while the look still has no answer.
    let first = run(&["check"], None);
    assert_eq!((first.2.as_str(), std::fs::read_to_string(home.join(".nomiss/.latest")).unwrap().as_str()), ("", ""));
    std::fs::write(home.join("answer"), "").unwrap();
    let done = (0..200).any(|_| {
        std::thread::sleep(std::time::Duration::from_millis(50));
        std::fs::read_to_string(home.join(".nomiss/.latest")).unwrap().contains("v99.0.0")
    });
    let next = run(&["check"], None);
    assert!(done && next.2.contains("nomiss 99.0.0 is out") && next.2.contains("run nomiss update"), "{}", next.2);
    assert_eq!((next.0, next.1), (first.0, first.1));
    let json: serde_json::Value = serde_json::from_str(&run(&["check", "--json"], None).1).unwrap();
    assert!(json["update"].as_str().unwrap().contains("nomiss 99.0.0 is out"));
    assert!(run(&["check"], Some("NO_UPDATE_NOTIFIER")).2.is_empty() && run(&["path"], None).2.is_empty());
    assert_eq!(std::fs::read_to_string(home.join("looks")).unwrap(), "x\n");
}

/// The install script with a curl of the test's own, and an mv that ends halfway where it would copy from another disk.
#[cfg(unix)]
#[test]
fn an_install_that_ends_halfway_leaves_the_nomiss_that_was_there() {
    use std::os::unix::fs::PermissionsExt;
    use std::{env, fs, process::Command};
    let run = |mv: &str| {
        let dir = tree(&[
            ("bin/curl", "#!/bin/sh\nfor last; do :; done\ncase \"$last\" in\n  *checksums.txt) cp \"$SERVED/checksums.txt\" \"$last\" ;;\n  *) cp \"$SERVED/archive\" \"$last\"; name=${last##*/}; echo \"$( (sha256sum \"$last\" 2>/dev/null || shasum -a 256 \"$last\") | cut -d' ' -f1)  $name\" > \"$SERVED/checksums.txt\" ;;\nesac\n"),
            ("bin/mv", mv),
            ("served/nomiss", "#!/bin/sh\necho nomiss new\n"),
            ("home/nomiss", "#!/bin/sh\necho nomiss old\n"),
        ]);
        for file in ["bin/curl", "bin/mv", "served/nomiss", "home/nomiss"] { fs::set_permissions(dir.join(file), fs::Permissions::from_mode(0o755)).unwrap() }
        assert!(Command::new("tar").arg("-czf").arg(dir.join("served/archive")).arg("-C").arg(dir.join("served")).arg("nomiss").status().unwrap().success());
        let path = format!("{}:{}", dir.join("bin").display(), env::var("PATH").unwrap());
        let out = Command::new("sh").arg(Path::new(env!("CARGO_MANIFEST_DIR")).join("packaging/install.sh"))
            .env("PATH", path).env("SERVED", dir.join("served")).env("NOMISS_INSTALL_DIR", dir.join("home")).output().unwrap();
        let there = String::from_utf8(Command::new(dir.join("home/nomiss")).output().unwrap().stdout).unwrap();
        (out.status.success(), there, fs::read_dir(dir.join("home")).unwrap().count())
    };
    assert_eq!(run("#!/bin/sh\nexec /bin/mv \"$@\"\n"), (true, "nomiss new\n".into(), 1));
    let halfway = "#!/bin/sh\n[ \"$1\" != -f ] || exec /bin/mv \"$@\"\nprintf '#!/bin/sh' > \"$2\"\nexit 1\n";
    assert_eq!(run(halfway), (false, "nomiss old\n".into(), 1));
}
