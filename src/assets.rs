use crate::helpers::path::user_home;
use include_dir::{Dir, include_dir};
use std::borrow::Cow;
use std::env;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::sync::OnceLock;

static FOLDERS: [(&str, Dir); 4] = [
    ("blueprint", include_dir!("$CARGO_MANIFEST_DIR/blueprint")),
    ("catalog", include_dir!("$CARGO_MANIFEST_DIR/catalog")),
    ("skills", include_dir!("$CARGO_MANIFEST_DIR/skills")),
    ("examples", include_dir!("$CARGO_MANIFEST_DIR/examples")),
];
static FILES: [(&str, &[u8]); 3] = [
    ("AGENTS.md", include_bytes!("../AGENTS.md")),
    ("README.md", include_bytes!("../README.md")),
    ("LICENSE", include_bytes!("../LICENSE")),
];
const PAGE: &str = include_str!("../ui/dist/view.html");
const FONT: &[u8] = include_bytes!("../ui/fonts/inter-latin-wght-normal.woff2");

pub fn home() -> PathBuf {
    static HOME: OnceLock<PathBuf> = OnceLock::new();
    HOME.get_or_init(|| checkout().unwrap_or_else(installed)).clone()
}

pub fn page() -> io::Result<Cow<'static, str>> {
    match checkout() {
        Some(repo) => fs::read_to_string(repo.join("ui/dist/view.html")).map(Cow::Owned),
        None => Ok(Cow::Borrowed(PAGE)),
    }
}

pub fn font() -> io::Result<Cow<'static, [u8]>> {
    match checkout() {
        Some(repo) => fs::read(repo.join("ui/fonts/inter-latin-wght-normal.woff2")).map(Cow::Owned),
        None => Ok(Cow::Borrowed(FONT)),
    }
}

fn checkout() -> Option<PathBuf> {
    let exe = env::current_exe().ok()?.canonicalize().ok()?;
    exe.ancestors().find(|dir| is_checkout(dir)).map(Path::to_path_buf)
}

fn is_checkout(dir: &Path) -> bool {
    dir.join("Cargo.toml").exists() && dir.join("blueprint/_types.md").exists()
}

fn installed() -> PathBuf {
    let dir = user_home().join(".nomiss");
    if let Err(error) = unpack(&dir) {
        eprintln!("could not write {}: {error}", dir.display());
        std::process::exit(1);
    }
    dir
}

fn unpack(dir: &Path) -> io::Result<()> {
    let stamp = format!("{} {:016x}\n", env!("CARGO_PKG_VERSION"), fingerprint());
    if fs::read_to_string(dir.join(".stamp")).is_ok_and(|current| current == stamp) {
        return Ok(());
    }
    let fresh = dir.join(format!(".unpack-{}", std::process::id()));
    let old = dir.join(format!(".old-{}", std::process::id()));
    let result = swap_in(dir, &fresh, &old, &stamp);
    let _ = fs::remove_dir_all(&fresh);
    let _ = fs::remove_dir_all(&old);
    result
}

fn swap_in(dir: &Path, fresh: &Path, old: &Path, stamp: &str) -> io::Result<()> {
    let _ = fs::remove_dir_all(fresh);
    fs::create_dir_all(old)?;
    for (name, folder) in &FOLDERS {
        fs::create_dir_all(fresh.join(name))?;
        folder.extract(fresh.join(name))?;
    }
    for (name, bytes) in &FILES {
        fs::write(fresh.join(name), bytes)?;
    }
    fs::write(fresh.join(".stamp"), stamp)?;
    for (name, _) in &FOLDERS {
        let target = dir.join(name);
        match fs::rename(&target, old.join(name)) {
            Err(error) if error.kind() != io::ErrorKind::NotFound => return Err(error),
            _ => {}
        }
        if let Err(error) = fs::rename(fresh.join(name), &target)
            && !target.exists()
        {
            return Err(error);
        }
    }
    for name in FILES.iter().map(|(name, _)| *name).chain([".stamp"]) {
        fs::rename(fresh.join(name), dir.join(name))?;
    }
    Ok(())
}

fn fingerprint() -> u64 {
    let mut hash = 0xcbf29ce484222325;
    for (name, folder) in &FOLDERS {
        mix(&mut hash, name.as_bytes());
        mix_folder(&mut hash, folder);
    }
    for (name, bytes) in &FILES {
        mix(&mut hash, name.as_bytes());
        mix(&mut hash, bytes);
    }
    hash
}

fn mix_folder(hash: &mut u64, folder: &Dir) {
    for file in folder.files() {
        mix(hash, file.path().to_string_lossy().as_bytes());
        mix(hash, file.contents());
    }
    for sub in folder.dirs() {
        mix_folder(hash, sub);
    }
}

fn mix(hash: &mut u64, bytes: &[u8]) {
    for &byte in bytes {
        *hash = (*hash ^ byte as u64).wrapping_mul(0x100000001b3);
    }
}
