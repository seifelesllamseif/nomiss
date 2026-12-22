use nomiss::install::release::{is_newer, newest};
use nomiss::install::{Channel, Update};
use std::path::{Path, PathBuf};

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
    assert_eq!(run(Channel::Pnpm), "pnpm add -g nomiss@latest");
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
