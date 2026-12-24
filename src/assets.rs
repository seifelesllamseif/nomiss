use crate::helpers::fs::own_temp;
use crate::helpers::path::user_home;
use lzma_rust2::LzmaReader;
use std::borrow::Cow;
use std::env;
use std::fs;
use std::io::{self, Read};
use std::path::{Path, PathBuf};
use std::sync::OnceLock;

const FOLDERS: [&str; 3] = ["blueprint", "catalog", "skills"];
/// Packed by build.rs, each a compressed stream.
static FILES: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/files"));
static PAGE: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/page"));
static DOOR: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/door"));
const FONT: &[u8] = include_bytes!("../ui/fonts/inter-latin-wght-normal.woff2");

fn unpacked(stream: &[u8]) -> io::Result<Vec<u8>> {
    let mut bytes = Vec::new();
    let read = LzmaReader::new_mem_limit(stream, u32::MAX, None).and_then(|mut reader| reader.read_to_end(&mut bytes));
    read.map(|_| bytes).map_err(|error| io::Error::other(format!("this nomiss is damaged: {error}; install it again")))
}

/// What nomiss puts beside itself: each file's path and bytes, as build.rs packed them.
fn files(pack: &[u8]) -> Vec<(&str, &[u8])> {
    let end = pack.windows(2).position(|two| two == b"\n\n").map_or(0, |at| at + 1);
    let (index, mut rest) = (std::str::from_utf8(&pack[..end]).unwrap_or_default(), &pack[end + 1..]);
    index.lines().filter_map(|line| line.split_once('\t')).map(|(length, path)| {
        let (bytes, after) = rest.split_at(length.parse().unwrap_or(0));
        rest = after;
        (path, bytes)
    }).collect()
}

pub fn home() -> PathBuf {
    static HOME: OnceLock<PathBuf> = OnceLock::new();
    HOME.get_or_init(|| checkout().unwrap_or_else(installed)).clone()
}

pub fn page() -> io::Result<String> {
    match checkout() {
        Some(repo) => fs::read_to_string(repo.join("ui/dist/view.html")),
        None => unpacked(PAGE).and_then(|page| String::from_utf8(page).map_err(io::Error::other)),
    }
}

/// All anyone sees who was not let in yet. Strangers can ask for it again and again, so it is unpacked once.
pub fn door() -> &'static str {
    static DOOR_PAGE: OnceLock<String> = OnceLock::new();
    DOOR_PAGE.get_or_init(|| unpacked(DOOR).map_or_else(|error| error.to_string(), |page| String::from_utf8_lossy(&page).into_owned()))
}

pub fn font() -> io::Result<Cow<'static, [u8]>> {
    match checkout() {
        Some(repo) => fs::read(repo.join("ui/fonts/inter-latin-wght-normal.woff2")).map(Cow::Owned),
        None => Ok(Cow::Borrowed(FONT)),
    }
}

pub fn checkout() -> Option<PathBuf> {
    let exe = env::current_exe().ok()?.canonicalize().ok()?;
    // Only where it was built: a repository that has nomiss among its packages is not its source.
    exe.ancestors().find(|dir| is_checkout(dir) && exe.starts_with(dir.join("target"))).map(Path::to_path_buf)
}

fn is_checkout(dir: &Path) -> bool {
    dir.join("Cargo.toml").exists() && dir.join("blueprint/_types.md").exists()
}

pub fn edited(dir: &Path) -> Vec<String> {
    let record = fs::read_to_string(dir.join(".files")).unwrap_or_default();
    record
        .lines()
        .filter_map(|line| line.split_once('\t'))
        .filter_map(|(hash, path)| match fs::read(dir.join(path)) {
            Ok(bytes) if format!("{:016x}", hash_of(&bytes)) == hash => None,
            Ok(_) => Some(path.to_string()),
            Err(_) => Some(format!("{path} (deleted)")),
        })
        .collect()
}

fn installed() -> PathBuf {
    let dir = user_home().join(".nomiss");
    let Err(error) = unpack(&dir) else { return dir };
    // An agent's sandbox lets nothing be written in the home folder, and after an update there is something to write.
    if let Ok(temp) = own_temp("nomiss-files") && unpack(&temp).is_ok() { return temp }
    eprintln!("could not write {}: {error}", dir.display());
    std::process::exit(1);
}

fn unpack(dir: &Path) -> io::Result<()> {
    let stamp = concat!(env!("CARGO_PKG_VERSION"), " ", env!("NOMISS_FILES"), "\n");
    let current = || fs::read_to_string(dir.join(".stamp")).is_ok_and(|have| have == stamp);
    if current() {
        return Ok(());
    }
    fs::create_dir_all(dir)?;
    let lock = dir.join(".lock");
    for _ in 0..400 {
        match fs::OpenOptions::new().write(true).create_new(true).open(&lock) {
            Ok(_) => {
                let result = keep_edits(dir).and_then(|()| swap_in(dir, stamp));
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

fn keep_edits(dir: &Path) -> io::Result<()> {
    // And what someone put among them: the folders are replaced whole.
    let listed = fs::read_to_string(dir.join(".files")).unwrap_or_default();
    let added = FOLDERS.iter().flat_map(|name| crate::helpers::fs::files(&dir.join(name)).into_iter().map(move |path| format!("{name}/{path}"))).filter(|path| !listed.is_empty() && !listed.contains(&format!("\t{path}\n")));
    let kept: Vec<String> = edited(dir).into_iter().filter(|path| !path.ends_with(" (deleted)")).chain(added).collect();
    for path in &kept {
        let copy = dir.join("edits").join(path);
        fs::create_dir_all(copy.parent().unwrap_or(dir))?;
        fs::copy(dir.join(path), copy)?;
    }
    if !kept.is_empty() {
        eprintln!("nomiss: kept your edits to {} file(s) in {} before updating", kept.len(), dir.join("edits").display());
    }
    Ok(())
}

pub fn hash_of(bytes: &[u8]) -> u64 {
    bytes.iter().fold(0xcbf29ce484222325, |hash, &byte| (hash ^ byte as u64).wrapping_mul(0x100000001b3))
}

fn swap_in(dir: &Path, stamp: &str) -> io::Result<()> {
    let (fresh, old) = (dir.join(".unpack"), dir.join(".old"));
    let _ = fs::remove_dir_all(&fresh);
    let _ = fs::remove_dir_all(&old);
    fs::create_dir_all(&old)?;
    let pack = unpacked(FILES)?;
    let files = files(&pack);
    for (path, bytes) in &files {
        let file = fresh.join(path);
        fs::create_dir_all(file.parent().unwrap_or(&fresh))?;
        fs::write(file, bytes)?;
    }
    // What was unpacked, so an edit someone makes to it is seen and kept.
    fs::write(fresh.join(".files"), files.iter().map(|(path, bytes)| format!("{:016x}\t{path}\n", hash_of(bytes))).collect::<String>())?;
    fs::write(fresh.join(".stamp"), stamp)?;
    // The edits are kept by now. Ended from here on, the next run would take the new files for more of them, by the old
    // record, and write those over the edits.
    let _ = fs::remove_file(dir.join(".files"));
    for name in FOLDERS {
        match fs::rename(dir.join(name), old.join(name)) {
            Err(error) if error.kind() != io::ErrorKind::NotFound => return Err(error),
            _ => fs::rename(fresh.join(name), dir.join(name))?,
        }
    }
    for name in files.iter().map(|(path, _)| *path).filter(|path| !path.contains('/')).chain([".files", ".stamp"]) {
        fs::rename(fresh.join(name), dir.join(name))?;
    }
    Ok(())
}
