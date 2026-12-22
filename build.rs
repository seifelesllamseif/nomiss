//! Packs what nomiss ships beside its code into two compressed files: what it unpacks next to itself (the blueprint, the
//! catalog, the skills and the documents) and the map page. As plain text they are most of the program's size.
use std::path::{Path, PathBuf};
use std::{env, fs};

fn main() {
    let root = PathBuf::from(env::var_os("CARGO_MANIFEST_DIR").unwrap());
    let out = PathBuf::from(env::var_os("OUT_DIR").unwrap());
    let read = |path: &str| {
        println!("cargo:rerun-if-changed={path}");
        fs::read(root.join(path)).unwrap_or_else(|error| panic!("{path}: {error}"))
    };
    let mut files: Vec<(String, Vec<u8>)> = ["AGENTS.md", "README.md", "FORMAT.md", "LICENSE"].map(|name| (name.to_string(), read(name))).into();
    files.push(("THIRD-PARTY.md".into(), [read("THIRD-PARTY.md"), read("ui/dist/licenses.md")].join(&b"\n"[..])));
    for folder in ["blueprint", "catalog", "skills"] {
        println!("cargo:rerun-if-changed={folder}");
        add(&root, folder, &mut files);
    }
    files.sort();
    // A line per file with its length and path, an empty line, then the files themselves in that order.
    let index: String = files.iter().map(|(path, bytes)| format!("{}\t{path}\n", bytes.len())).collect();
    let pack = [index.into_bytes(), b"\n".to_vec(), files.into_iter().flat_map(|(_, bytes)| bytes).collect()].concat();
    // FNV-1a: tells one build's files from another's, so an update unpacks them again.
    let hash = pack.iter().fold(0xcbf29ce484222325u64, |hash, &byte| (hash ^ byte as u64).wrapping_mul(0x100000001b3));
    println!("cargo:rustc-env=NOMISS_FILES={hash:016x}");
    fs::write(out.join("files"), miniz_oxide::deflate::compress_to_vec(&pack, 10)).unwrap();
    fs::write(out.join("page"), miniz_oxide::deflate::compress_to_vec(&read("ui/dist/view.html"), 10)).unwrap();
}

fn add(root: &Path, folder: &str, files: &mut Vec<(String, Vec<u8>)>) {
    for entry in fs::read_dir(root.join(folder)).unwrap().flatten() {
        let path = format!("{folder}/{}", entry.file_name().to_str().unwrap());
        if entry.path().is_dir() { add(root, &path, files) } else if !path.ends_with(".DS_Store") { files.push((path, fs::read(entry.path()).unwrap())) }
    }
}
