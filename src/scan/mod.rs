//! What a codebase shows about its project: what it ships, what it does, and whether more than one person builds it.
//! Every finding names the file that shows it, so whoever reads it can look before believing it.
mod questions;

pub use questions::{QUESTIONS, Question};

use crate::helpers::fs::read;
use crate::helpers::{git, path::skills};
use regex::Regex;
use serde_json::Value;
use std::path::Path;
use std::sync::LazyLock;
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};

pub struct Found {
    pub word: &'static str,
    /// The file, and what in it: `package.json: stripe`.
    pub shown_by: String,
}

#[derive(Default)]
pub struct Scan {
    pub types: Vec<Found>,
    pub features: Vec<Found>,
    /// People with at least three, and a twentieth, of the last 200 commits: two or more is a team.
    pub people: usize,
}

#[derive(Default)]
struct Sign {
    is_type: bool,
    word: &'static str,
    dependencies: Vec<&'static str>,
    paths: Vec<&'static str>,
    code: Vec<&'static str>,
}

/// Samples, tests, docs, built files and other people's code: not what the project itself does.
fn is_aside(file: &str) -> bool {
    const FOLDERS: [&str; 25] = [
        "node_modules", "vendor", "third_party", "pods", "example", "examples", "sample", "samples", "fixtures", "__tests__", "__mocks__", "test", "tests",
        "e2e", "spec", "specs", "doc", "docs", "dist", "build", "out", "coverage", "target", "benchmark", "benchmarks",
    ];
    let file = file.to_ascii_lowercase();
    let mut folders = file.split('/');
    let stem = folders.next_back().and_then(|name| name.rsplit_once('.')).map_or("", |(stem, _)| stem);
    folders.any(|folder| folder.starts_with('.') || FOLDERS.contains(&folder)) || [".test", "_test", ".spec", ".stories", ".generated", ".gen", ".min"].iter().any(|end| stem.ends_with(end))
}

const SOURCE: [&str; 21] = ["*.ts", "*.tsx", "*.js", "*.jsx", "*.mjs", "*.vue", "*.svelte", "*.astro", "*.html", "*.py", "*.rb", "*.php", "*.go", "*.rs", "*.java", "*.kt", "*.swift", "*.dart", "*.cs", "*.ex", "*.exs"];

/// One of the two lists of what to look for. They ship beside nomiss's other files; where nomiss is built they are here.
fn list(name: &str) -> &'static str {
    let home = crate::assets::home();
    let text = read(&home.join("src/scan").join(name));
    Box::leak(if text.is_empty() { read(&home.join(name)) } else { text }.into_boxed_str())
}

static FORGOTTEN: LazyLock<&str> = LazyLock::new(|| list("forgotten.txt"));
static SIGNS: LazyLock<Vec<Sign>> = LazyLock::new(|| {
    let mut signs: Vec<Sign> = Vec::new();
    let mut from = 0;
    for line in list("signs.txt").lines() {
        if let Some((kind, words)) = line.strip_prefix('[').and_then(|l| l.strip_suffix(']')).and_then(|l| l.split_once(' ')) {
            from = signs.len();
            signs.extend(words.split(' ').map(|word| Sign { is_type: kind == "type", word, ..Sign::default() }));
        } else if let Some((by, what)) = line.split_once(' ') {
            for sign in &mut signs[from..] {
                match by {
                    "dependency" => sign.dependencies.extend(what.split(' ')),
                    "path" => sign.paths.push(what),
                    _ => sign.code.push(what),
                }
            }
        }
    }
    signs
});

impl Sign {
    fn uses(&self, name: &str) -> bool {
        self.dependencies.iter().any(|d| match (d.strip_prefix('*'), d.strip_suffix('*')) {
            (Some(_), Some(_)) => name.contains(d.trim_matches('*')),
            (None, Some(start)) => name.starts_with(start),
            _ => *d == name,
        })
    }
}

/// The longest text a path pattern cannot match without. It is looked for first: a repository can hold a great many files,
/// and the pattern engine reads letter by letter. Nothing in brackets counts, nor a letter that may be missing.
fn plain(pattern: &str) -> String {
    let (mut best, mut run, mut depth) = (String::new(), String::new(), 0);
    let mut letters = pattern.chars().peekable();
    while let Some(letter) = letters.next() {
        let text = match letter {
            '\\' => letters.next().filter(|l| !l.is_alphanumeric()),
            '|' if depth == 0 => return String::new(),
            '(' | '[' => { depth += 1; None }
            ')' | ']' => { depth -= 1; None }
            _ => Some(letter).filter(|l| l.is_alphanumeric() || "/-_".contains(*l)),
        };
        match text.filter(|_| depth == 0 && !matches!(letters.peek(), Some('?' | '*'))) {
            Some(letter) => run.push(letter),
            None => run.clear(),
        }
        if run.len() > best.len() {
            best.clone_from(&run);
        }
    }
    best
}

/// None outside git: its file list is what leaves out installed and generated code.
pub fn scan(dir: &Path) -> Option<Scan> {
    let list = git::output(dir, &["ls-files", "--cached", "--others", "--exclude-standard"])?;
    let skills = skills(&list);
    let aside = |file: &str| is_aside(file) || skills.iter().any(|folder| file.starts_with(folder));
    let own: Vec<&str> = list.lines().filter(|file| !aside(file)).collect();
    let mut out = Scan { people: people(dir, &skills), ..Scan::default() };
    let mut names: Vec<(String, &str)> = Vec::new();
    for file in &own {
        let Some(pattern) = manifest(base(file)) else { continue };
        let text = read(&dir.join(file));
        let used = dependencies(base(file), pattern, &text);
        for word in ships(file, &text, &used, &own) {
            out.add(true, word, file.to_string());
        }
        names.extend(used.into_iter().map(|name| (name, *file)));
    }
    // Each path from the root, in small letters: `/app/api/route.ts`.
    let paths: Vec<String> = own.iter().map(|file| format!("/{}", file.to_ascii_lowercase())).collect();
    let at_path = |sign: &Sign| {
        let tests: Vec<(String, Regex)> = sign.paths.iter().filter_map(|p| Some((plain(p), Regex::new(p).ok()?))).collect();
        paths.iter().position(|path| tests.iter().any(|(plain, whole)| path.contains(plain) && whole.is_match(path))).map(|i| own[i].to_string())
    };
    for sign in SIGNS.iter() {
        let by_name = names.iter().find(|(name, _)| sign.uses(name)).map(|(name, file)| format!("{file}: {name}"));
        if let Some(shown_by) = by_name.or_else(|| at_path(sign)) {
            out.add(sign.is_type, sign.word, shown_by);
        }
    }
    in_code(dir, &mut out, aside);
    if let Some(shown_by) = out.types.iter().find(|t| t.word == "service").map(|t| t.shown_by.clone()) {
        out.add(false, "backend", shown_by);
    }
    // A page library or a bare index.html is a site only when nothing else here would hold it, as an app or a game does.
    if out.types.iter().all(|t| t.word == "service") {
        let library = names.iter().find(|(name, _)| ["react-dom", "vue", "svelte", "@angular/core", "solid-js", "preact"].contains(&name.as_str())).map(|(name, file)| format!("{file}: {name}"));
        let page = || own.iter().find(|file| re!(r"^((public|site|website|landing|src|web|www)/)?index\.html$").is_match(file)).map(|file| file.to_string());
        if let Some(shown_by) = library.or_else(page) {
            out.add(true, "web", shown_by);
        }
    }
    Some(out)
}

impl Scan {
    fn list(&mut self, is_type: bool) -> &mut Vec<Found> {
        if is_type { &mut self.types } else { &mut self.features }
    }

    fn add(&mut self, is_type: bool, word: &'static str, shown_by: String) {
        let list = self.list(is_type);
        if !list.iter().any(|found| found.word == word) {
            list.push(Found { word, shown_by });
        }
    }
}

/// One search of the source for the text of every sign not found yet.
fn in_code(dir: &Path, out: &mut Scan, aside: impl Fn(&str) -> bool) {
    let left: Vec<&Sign> = SIGNS.iter().filter(|sign| !out.list(sign.is_type).iter().any(|found| found.word == sign.word)).collect();
    let mut args = vec!["grep", "--untracked", "-IFo"];
    args.extend(left.iter().flat_map(|sign| &sign.code).flat_map(|text| ["-e", text]));
    args.push("--");
    args.extend(SOURCE);
    for line in git::output(dir, &args).unwrap_or_default().lines() {
        let Some((file, text)) = line.split_once(':').filter(|(file, _)| !aside(file)) else { continue };
        for sign in left.iter().filter(|sign| sign.code.contains(&text)) {
            out.add(sign.is_type, sign.word, format!("{file}: {}", text.trim_matches(['(', '.'])));
        }
    }
}

/// Something a project like this one has, and nothing here shows.
pub struct Forgotten {
    pub step: &'static str,
    pub missing: &'static str,
    /// What says the project is of that kind, or the file that should not be there.
    pub shown_by: Vec<String>,
}

/// Bigger than this is data or built, not something a person wrote.
const WRITTEN: u64 = 256 << 10;

/// The worst first. None outside git.
pub fn forgotten(dir: &Path) -> Option<Vec<Forgotten>> {
    let list = git::output(dir, &["ls-files", "--cached", "--others", "--exclude-standard"])?;
    let tracked = git::output(dir, &["ls-files", "--cached"])?.lines().filter(|file| !is_aside(file)).collect::<Vec<_>>().join("\n");
    let here = scan(dir)?;
    let skills = skills(&list);
    let shown = |word: &str| word.split('|').find_map(|word| here.types.iter().chain(&here.features).find(|found| found.word == word)).map(|found| found.shown_by.clone());
    let at_path = |pattern: &str, files: &str| Regex::new(pattern).ok().and_then(|r| files.lines().find(|file| r.is_match(&file.to_ascii_lowercase())).map(String::from));
    // What is asked of this project and no path answers, each with the words that would.
    let mut open: Vec<(Forgotten, Vec<&str>)> = Vec::new();
    'block: for block in re!(r"\r?\n\r?\n").split(&FORGOTTEN) {
        let mut lines = block.lines();
        let Some(mut head) = lines.next().and_then(|line| line.strip_prefix('[')?.strip_suffix(']')).map(|head| head.split(' ')) else { continue };
        let step = head.next().unwrap_or_default();
        let Some(mut shown_by) = head.map(shown).collect::<Option<Vec<String>>>() else { continue };
        shown_by.dedup();
        let (mut missing, mut traces) = ("", vec![]);
        for (kind, what) in lines.filter_map(|line| line.split_once(' ')) {
            match kind {
                "missing" => missing = what,
                "trace" => traces.extend(what.split(' ')),
                "path" if at_path(what, &list).is_some() => continue 'block,
                "found" => match at_path(what, &tracked) {
                    Some(file) => shown_by.push(file),
                    None => continue 'block,
                },
                _ => {}
            }
        }
        open.push((Forgotten { step, missing, shown_by }, traces));
    }
    // What agents are told, and the map, name everything without having done it. The rest is of machines, or not theirs.
    let told = |file: &str| re!(r"(?i)^map/|(^|/)(agents|claude|gemini)\.md$|(^|/)\.(claude|agents|cursor|codex)/|(^|/)(node_modules|vendor|third_party|pods)/|lock|\.(sum|svg|csv|map|snap)$|\.min\.").is_match(file) || skills.iter().any(|folder| file.starts_with(folder));
    let files: Vec<&str> = list.lines().filter(|file| !told(file)).collect();
    let left: Vec<AtomicBool> = open.iter().map(|_| AtomicBool::new(true)).collect();
    let next = AtomicUsize::new(0);
    std::thread::scope(|scope| for _ in 0..std::thread::available_parallelism().map_or(2, |n| n.get().min(8)) {
        scope.spawn(|| while let Some(file) = files.get(next.fetch_add(1, Ordering::Relaxed)) {
            let path = dir.join(file);
            if !path.symlink_metadata().is_ok_and(|found| found.is_file() && found.len() <= WRITTEN) { continue }
            let text: String = read(&path).chars().filter(|c| !matches!(c, ' ' | '-' | '_')).map(|c| c.to_ascii_lowercase()).collect();
            for ((_, traces), left) in open.iter().zip(&left) {
                if left.load(Ordering::Relaxed) && traces.iter().any(|trace| text.contains(trace)) { left.store(false, Ordering::Relaxed) }
            }
        });
    });
    Some(open.into_iter().zip(left).filter(|(_, left)| left.load(Ordering::Relaxed)).map(|((one, _), _)| one).collect())
}

/// One person under several names and addresses counts once: a shared one joins them, and so does the login in
/// GitHub's private address (123+login@users.noreply.github.com). Bots and agents do not count, and neither do commits
/// to the skills kept here.
fn people(dir: &Path, skills: &[&str]) -> usize {
    let aside: Vec<String> = skills.iter().map(|folder| format!(":(exclude,literal){folder}")).collect();
    let args: Vec<&str> = ["log", "-200", "--no-merges", "--format=%aN%x00%aE", "--", "."].into_iter().chain(aside.iter().map(String::as_str)).collect();
    let log = git::output(dir, &args).unwrap_or_default().to_lowercase().replace(' ', "");
    let mut groups: Vec<(Vec<&str>, usize)> = Vec::new();
    for line in log.lines().filter(|line| !re!(r"\[bot\]|noreply@anthropic|cursoragent|copilot|github-actions").is_match(line)) {
        let (name, address) = line.split_once('\0').unwrap_or((line, line));
        let mut ids: Vec<&str> = match address.strip_suffix("@users.noreply.github.com") {
            Some(private) => private.split('+').chain([name]).collect(),
            None => vec![name, address],
        };
        let mut count = 1;
        groups.retain(|(known, n)| {
            let same = known.iter().any(|id| ids.contains(id));
            if same {
                ids.extend(known);
                count += n;
            }
            !same
        });
        groups.push((ids, count));
    }
    let all: usize = groups.iter().map(|(_, count)| count).sum();
    groups.iter().filter(|(_, count)| *count >= 3 && count * 20 >= all).count()
}

fn base(file: &str) -> &str {
    file.rsplit('/').next().unwrap_or(file)
}

/// The first word of each line and of each quoted text.
const PYTHON: &str = r#"(?m)(?:^\s*(?:-\s*)?|["'])([A-Za-z0-9][\w.-]*)"#;

/// How a manifest writes the names it depends on; empty for JSON.
fn manifest(base: &str) -> Option<&'static str> {
    Some(match base {
        "package.json" | "composer.json" | "manifest.json" => "",
        "Cargo.toml" => r"(?m)^(?:\[[\w.-]*dependencies\.)?([\w-]+)(?:\.workspace)?\s*(?:=|\])",
        "go.mod" => r"(?m)^\s*(?:require\s+)?([\w.-]+\.[\w.-]+/[\w./-]+)\s+v\S+$",
        "Gemfile" => r#"(?m)^\s*gem\s+["']([^"']+)"#,
        "pubspec.yaml" => r"(?m)^  ([a-z0-9_]+):",
        "build.gradle" | "build.gradle.kts" | "libs.versions.toml" => r#"["']([\w.-]+:[\w.-]+)"#,
        "pom.xml" => r"<artifactId>([^<]+)</artifactId>",
        "mix.exs" => r"\{:(\w+),",
        "Podfile" => r#"(?m)^\s*pod\s+["']([^"'/]+)"#,
        "Package.swift" | "project.pbxproj" => r#"(?:url:|repositoryURL =)\s*"[^"]*/([\w.-]+?)(?:\.git)?""#,
        "pyproject.toml" | "Pipfile" | "setup.py" | "setup.cfg" | "environment.yml" => PYTHON,
        _ if base.starts_with("requirements") && base.ends_with(".txt") => PYTHON,
        _ if base.ends_with(".csproj") || base.ends_with(".fsproj") => r#"(?:Include|Sdk)="([^"]+)""#,
        _ => return None,
    })
}

fn dependencies(base: &str, pattern: &str, text: &str) -> Vec<String> {
    if pattern.is_empty() {
        let json: Value = serde_json::from_str(text).unwrap_or_default();
        // What a published package only develops with is for its own tests and samples.
        let lists = if published(&json) { &["dependencies", "require"][..] } else { &["dependencies", "require", "devDependencies"] };
        return lists.iter().filter_map(|key| json[*key].as_object()).flat_map(|list| list.keys()).map(|name| name.to_lowercase()).collect();
    }
    let text = if base == "libs.versions.toml" { &text.replace("\", name = \"", ":") } else { text };
    Regex::new(pattern).map(|r| r.captures_iter(text).map(|c| c[1].to_lowercase()).collect()).unwrap_or_default()
}

fn published(json: &Value) -> bool {
    json["private"] != true && !(json["files"].is_null() && json["publishConfig"].is_null())
}

/// What a manifest itself says the project ships.
fn ships(file: &str, text: &str, used: &[String], own: &[&str]) -> Vec<&'static str> {
    let has = |part: &str| text.contains(part);
    // A program built on one of these is an app, a game or a server, not a command.
    let command = || !SIGNS.iter().any(|sign| ["desktop", "game", "service", "embedded"].contains(&sign.word) && used.iter().any(|name| sign.uses(name)));
    let folder = &file[..file.len() - base(file).len()];
    match base(file) {
        "package.json" => {
            let json: Value = serde_json::from_str(text).unwrap_or_default();
            match (!json["engines"]["vscode"].is_null(), published(&json), json["bin"].is_null()) {
                (true, ..) => vec!["extension"],
                (_, true, true) => vec!["library"],
                (_, true, false) => vec!["cli"],
                _ => vec![],
            }
        }
        "composer.json" if has("\"type\": \"library\"") => vec!["library"],
        "manifest.json" if has("\"manifest_version\"") => vec!["extension"],
        "Cargo.toml" if has("[[bin]]") || own.contains(&format!("{folder}src/main.rs").as_str()) => if command() { vec!["cli"] } else { vec![] },
        // crates.io takes no package without these two.
        "Cargo.toml" if has("\nlicense") && has("\ndescription") && !has("publish = false") => vec!["library"],
        "pyproject.toml" if has("[project.scripts]") || has("[tool.poetry.scripts]") => if command() { vec!["cli"] } else { vec![] },
        "pyproject.toml" | "setup.py" if has("classifiers") => vec!["library"],
        "Package.swift" if folder.is_empty() && !has(".executableTarget(") => vec!["library"],
        // Flutter makes a macOS project whether or not the app ships there.
        "project.pbxproj" if has("IPHONEOS_DEPLOYMENT_TARGET") => vec!["mobile"],
        "project.pbxproj" if has("SDKROOT = macosx") && !folder.contains("macos/Runner.") => vec!["desktop"],
        name if name.ends_with(".csproj") && (has("<UseWPF>true") || has("<UseWindowsForms>true")) => vec!["desktop"],
        _ => vec![],
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_path_pattern_names_text_to_look_for_first() {
        for pattern in SIGNS.iter().flat_map(|sign| &sign.paths) {
            assert!(Regex::new(pattern).is_ok() && plain(pattern).len() >= 3, "{pattern}: {:?}", plain(pattern));
        }
        assert_eq!(plain(r"/(app|pages)/(.*/)?log[-_]?(in|up)s?\.\w+$"), "log");
        assert_eq!(plain("/one|/two"), "");
    }
}
