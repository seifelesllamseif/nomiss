use std::path::{Path, PathBuf};

const REPO: &str = "https://github.com/seifelesllamseif/nomiss";
const RAW: &str = "https://raw.githubusercontent.com/seifelesllamseif/nomiss";

#[derive(Debug, PartialEq)]
pub enum Channel {
    Checkout(PathBuf),
    Homebrew,
    Npm,
    Pnpm,
    Bun,
    Yarn,
    Cargo,
    Nix,
    Npx,
    Installer(PathBuf),
}

pub enum Update {
    Run(Vec<String>),
    Tell(String),
}

impl Channel {
    pub fn detect(exe: &Path, checkout: Option<PathBuf>) -> Channel {
        if let Some(repo) = checkout {
            return Channel::Checkout(repo);
        }
        let path = exe.to_string_lossy().replace('\\', "/").to_lowercase();
        let has = |part: &str| path.contains(part);
        if has("/_npx/") || has("/bunx-") || has("/dlx-") || has("/dlx/") {
            Channel::Npx
        } else if has("/nix/store/") {
            Channel::Nix
        } else if has("/cellar/") || has("/homebrew/") || has("/linuxbrew/") {
            Channel::Homebrew
        } else if has("/.bun/") {
            Channel::Bun
        } else if has("/pnpm/") || has("/.pnpm/") {
            Channel::Pnpm
        } else if has("/yarn/") {
            Channel::Yarn
        } else if has("/node_modules/") {
            Channel::Npm
        } else if has("/.cargo/bin/") {
            Channel::Cargo
        } else {
            Channel::Installer(exe.parent().map(Path::to_path_buf).unwrap_or_default())
        }
    }

    pub fn name(&self) -> &'static str {
        match self {
            Channel::Checkout(_) => "a checkout",
            Channel::Homebrew => "Homebrew",
            Channel::Npm => "npm",
            Channel::Pnpm => "pnpm",
            Channel::Bun => "bun",
            Channel::Yarn => "Yarn",
            Channel::Cargo => "Cargo",
            Channel::Nix => "Nix",
            Channel::Npx => "npx, bunx or pnpm dlx",
            Channel::Installer(_) => "the install script",
        }
    }

    pub fn update(&self, latest: &str) -> Update {
        let run = |words: &[&str]| Update::Run(words.iter().map(|w| w.to_string()).collect());
        match self {
            Channel::Checkout(repo) => Update::Tell(format!("in {}: git pull, then cargo build --release", repo.display())),
            Channel::Homebrew => run(&["brew", "upgrade", "seifelesllamseif/tap/nomiss"]),
            Channel::Npm => run(&["npm", "install", "-g", "nomiss@latest"]),
            // For a day pnpm takes `latest` to be an older release, and would go back to it; one asked for by number it installs.
            Channel::Pnpm => run(&["pnpm", "add", "-g", &format!("nomiss@^{latest}")]),
            Channel::Bun => run(&["bun", "add", "-g", "nomiss@latest"]),
            Channel::Yarn => run(&["yarn", "global", "add", "nomiss@latest"]),
            Channel::Cargo => run(&["cargo", "install", "--git", REPO, "--tag", &format!("v{latest}"), "--locked", "--force"]),
            Channel::Nix => Update::Tell("nix profile upgrade --all, or update the flake input that pins nomiss".into()),
            Channel::Npx => Update::Tell("nothing to update: npx nomiss@latest and bunx nomiss@latest fetch the newest each time, pnpm dlx nomiss@latest the newest that is a day old".into()),
            Channel::Installer(dir) if cfg!(windows) => Update::Tell(format!(
                "in PowerShell: $env:NOMISS_INSTALL_DIR = \"{}\"; irm {RAW}/v{latest}/packaging/install.ps1 | iex",
                dir.display()
            )),
            Channel::Installer(dir) => Update::Run(vec![
                "sh".into(),
                "-c".into(),
                format!("curl -fsSL --connect-timeout 15 --max-time 60 {RAW}/v{latest}/packaging/install.sh | NOMISS_INSTALL_DIR=\"$0\" sh"),
                dir.display().to_string(),
            ]),
        }
    }
}
