use std::fs;
use std::io::{self, Write};
use std::path::{Path, PathBuf};

/// Larger than any file nomiss has a use for.
const MOST: u64 = 16 << 20;

/// What a file holds, when it is one, and of a size. A cloned repository can have, under any name nomiss reads, a link
/// to a device that never ends, or a file larger than memory: neither is opened.
fn bytes(path: &Path) -> io::Result<Vec<u8>> {
    let about = fs::metadata(path)?;
    if about.is_file() && about.len() <= MOST { fs::read(path) } else { Err(io::Error::other("not a file nomiss reads: no file at all, or over 16 MB")) }
}

/// For showing: what cannot be read is empty.
pub fn read(path: &Path) -> String {
    bytes(path).map(|bytes| String::from_utf8_lossy(&bytes).into_owned()).unwrap_or_default()
}

/// For changing: what cannot be read whole and as text is an error, so that nothing is written over it.
pub fn whole(path: &Path) -> io::Result<String> {
    String::from_utf8(bytes(path)?).map_err(io::Error::other)
}

pub fn names(dir: &Path) -> Vec<String> {
    let mut names: Vec<String> = fs::read_dir(dir).into_iter().flatten().flatten().map(|e| e.file_name().to_string_lossy().into_owned()).collect();
    names.sort();
    names
}

pub fn files(root: &Path) -> Vec<String> {
    let mut out = vec![];
    collect(root, "", &mut out);
    out.sort();
    out
}

fn collect(root: &Path, rel: &str, out: &mut Vec<String>) {
    for entry in fs::read_dir(root.join(rel)).into_iter().flatten().flatten() {
        let name = entry.file_name().to_string_lossy().into_owned();
        let path = if rel.is_empty() { name } else { format!("{rel}/{name}") };
        let kind = entry.file_type().ok();
        if kind.is_some_and(|k| k.is_dir()) {
            collect(root, &path, out);
        } else if !kind.is_some_and(|k| k.is_symlink()) || stays_in(root, &entry.path()) {
            out.push(path);
        }
    }
}

/// Whether `path` exists and, links followed, lies in `root`. A cloned repository can hold a link to any file of yours.
pub fn stays_in(root: &Path, path: &Path) -> bool {
    let Ok(root) = root.canonicalize() else { return path.exists() }; // some Windows drives resolve no paths, and hold no links
    path.canonicalize().is_ok_and(|path| path.starts_with(root))
}

/// Writes a file that belongs in `root`, making its folders. Refused when a link leads it out of `root`.
pub fn write_in(root: &Path, file: &Path, text: impl AsRef<[u8]>) -> io::Result<()> {
    make_room(root, file)?;
    swap(file, text)
}

/// The new text goes beside the file first and then takes its place: a write that cannot finish, on a full disk or
/// when nomiss is ended, leaves what was there. A link stays one, and what it leads to is replaced.
pub fn swap(file: &Path, text: impl AsRef<[u8]>) -> io::Result<()> {
    let file = file.canonicalize().unwrap_or_else(|_| file.into());
    let new = file.with_file_name(format!(".{}.{}.new", file.file_name().unwrap_or_default().to_string_lossy(), std::process::id()));
    let done = fs::write(&new, text).and_then(|()| {
        if let Ok(about) = fs::metadata(&file) { fs::set_permissions(&new, about.permissions())? }
        fs::rename(&new, &file)
    });
    if done.is_err() { let _ = fs::remove_file(&new); }
    done
}

/// The same, at the end of the file: what others append at the same time stays.
pub fn append_in(root: &Path, file: &Path, text: &str) -> io::Result<()> {
    make_room(root, file)?;
    fs::OpenOptions::new().create(true).append(true).open(file)?.write_all(text.as_bytes())
}

fn make_room(root: &Path, file: &Path) -> io::Result<()> {
    fs::create_dir_all(root)?;
    let there = file.ancestors().find(|path| fs::symlink_metadata(path).is_ok()).unwrap_or(file);
    if !stays_in(root, there) {
        return Err(io::Error::other(format!("{} is a link to somewhere else; nomiss writes only in {}", there.display(), root.display())));
    }
    fs::create_dir_all(file.parent().unwrap_or(root))
}

/// A folder of this user's own in the system's temp folder, which other accounts may share: one of them could read what
/// is in it, or have made it first with a link in it to a file of yours. Then it is refused.
#[cfg(unix)]
pub fn own_temp(name: &str) -> io::Result<PathBuf> {
    use std::os::unix::fs::{DirBuilderExt, MetadataExt, PermissionsExt};
    // Linux shares /tmp and has /proc; macOS gives each user a temp folder.
    let me = fs::metadata("/proc/self").map(|m| m.uid()).ok();
    let dir = std::env::temp_dir().join(me.map_or(name.to_string(), |me| format!("{name}-{me}")));
    fs::DirBuilder::new().mode(0o700).create(&dir).or_else(|error| if error.kind() == io::ErrorKind::AlreadyExists { Ok(()) } else { Err(error) })?;
    let made = fs::symlink_metadata(&dir)?;
    if made.is_dir() && made.mode() & 0o022 == 0 && me.is_none_or(|me| me == made.uid()) {
        // One an older nomiss made can be read by everyone.
        fs::set_permissions(&dir, fs::Permissions::from_mode(0o700)).map(|()| dir)
    } else {
        Err(io::Error::other(format!("other accounts can write in {}; delete it and run this again", dir.display())))
    }
}

#[cfg(windows)]
pub fn own_temp(name: &str) -> io::Result<PathBuf> {
    let dir = std::env::temp_dir().join(name);
    fs::create_dir_all(&dir).map(|()| dir)
}

#[cfg(unix)]
pub fn link_dir(from: &Path, to: &Path) -> io::Result<()> {
    std::os::unix::fs::symlink(from, to)
}

#[cfg(windows)]
pub fn link_dir(from: &Path, to: &Path) -> io::Result<()> {
    std::os::windows::fs::symlink_dir(from, to).or_else(|_| junction(from, to))
}

#[cfg(windows)]
pub fn junction(from: &Path, to: &Path) -> io::Result<()> {
    use std::os::windows::process::CommandExt;
    let out = std::process::Command::new("cmd").raw_arg(format!("/C mklink /J \"{}\" \"{}\"", to.display(), from.display())).output()?;
    if out.status.success() {
        Ok(())
    } else {
        Err(io::Error::other(String::from_utf8_lossy(&out.stderr).trim().to_string()))
    }
}
