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
    let current = || fs::read_to_string(dir.join(".stamp")).is_ok_and(|have| have == stamp);
    if current() {
        return Ok(());
    }
    fs::create_dir_all(dir)?;
    let lock = dir.join(".lock");
    for _ in 0..400 {
        match fs::OpenOptions::new().write(true).create_new(true).open(&lock) {
            Ok(_) => {
                let result = swap_in(dir, &stamp);
                let _ = fs::remove_dir_all(dir.join(".unpack"));
                let _ = fs::remove_dir_all(dir.join(".old"));
                let _ = fs::remove_file(&lock);
                return result;
            }
            Err(error) if error.kind() == io::ErrorKind::AlreadyExists => {
                if current() {
                    return Ok(());
                }
                let age = fs::metadata(&lock).and_then(|m| m.modified()).ok().and_then(|t| t.elapsed().ok());
                if age.is_some_and(|age| age.as_secs() > 30) {
                    let _ = fs::remove_file(&lock);
                }
                std::thread::sleep(std::time::Duration::from_millis(50));
            }
            Err(error) => return Err(error),
        }
    }
    Err(io::Error::other("another nomiss is still updating it"))
}

fn swap_in(dir: &Path, stamp: &str) -> io::Result<()> {
    let (fresh, old) = (dir.join(".unpack"), dir.join(".old"));
    let _ = fs::remove_dir_all(&fresh);
    let _ = fs::remove_dir_all(&old);
    fs::create_dir_all(&old)?;
    for (name, folder) in &FOLDERS {
        fs::create_dir_all(fresh.join(name))?;
        folder.extract(fresh.join(name))?;
    }
    for (name, bytes) in &FILES {
        fs::write(fresh.join(name), bytes)?;
    }
    fs::write(fresh.join(".stamp"), stamp)?;
    for (name, _) in &FOLDERS {
        match fs::rename(dir.join(name), old.join(name)) {
            Err(error) if error.kind() != io::ErrorKind::NotFound => return Err(error),
            _ => fs::rename(fresh.join(name), dir.join(name))?,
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
