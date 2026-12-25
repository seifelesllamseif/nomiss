use std::collections::BTreeSet;
use std::io::Write;
use std::path::Path;
use std::process::{Command, Stdio};

pub fn output(dir: &Path, args: &[&str]) -> Option<String> {
    run(dir, args, None).map(|bytes| String::from_utf8_lossy(&bytes).into_owned())
}

pub fn has(dir: &Path, object: &str) -> bool {
    output(dir, &["cat-file", "-e", object]).is_some()
}

/// Those of these it has, asked for in one go: starting git takes longer than its answers.
pub fn had(dir: &Path, objects: BTreeSet<String>) -> BTreeSet<String> {
    let asked = objects.iter().map(|object| format!("{object}\n")).collect();
    match run(dir, &["cat-file", "--batch-check=%(objecttype)"], Some(asked)) {
        // What is missing, or could be several, is answered in more than one word.
        Some(said) => objects.into_iter().zip(String::from_utf8_lossy(&said).lines()).filter(|(_, line)| !line.contains(' ')).map(|(object, _)| object).collect(),
        // One that points out of the repository ended it: then each by itself.
        None => objects.into_iter().filter(|object| has(dir, object)).collect(),
    }
}

/// In a repository git cannot read: it is not installed, or it refuses a folder that belongs to someone else.
pub fn unreadable(dir: &Path) -> bool {
    dir.ancestors().any(|d| d.join(".git").exists()) && output(dir, &["rev-parse", "--git-dir"]).is_none()
}

pub fn github(dir: &Path) -> Option<String> {
    let url = output(dir, &["remote", "get-url", "origin"])?;
    // At GitHub itself: an address that only has its name in it is some other server's, and its repository nobody's business.
    let path = re!(r"(^|//|@)github\.com[:/]([^/\s]+/[^/\s]+?)(\.git)?/?\s*$").captures(&url)?[2].to_string();
    Some(format!("https://github.com/{path}"))
}

/// Git's settings are the reader's, and a copied folder brings its own. These would start a program, or change what
/// git prints, which is read below. A clean filter still runs, as in any git command there: Git LFS needs them.
const SETTINGS: [&str; 13] = [
    "safe.bareRepository=explicit", "core.fsmonitor=false", "core.quotePath=false", "submodule.recurse=false",
    "color.ui=false", "color.diff=false", "color.grep=false", "grep.lineNumber=false", "grep.column=false",
    "diff.noprefix=false", "diff.mnemonicPrefix=false", "diff.renames=true", "log.showSignature=false",
];

pub fn run(dir: &Path, args: &[&str], input: Option<String>) -> Option<Vec<u8>> {
    let mut child = Command::new("git").args(SETTINGS.iter().flat_map(|setting| ["-c", setting])).arg("-C").arg(dir).args(args).env("GIT_TERMINAL_PROMPT", "0")
        .stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null())
        .spawn().ok()?;
    let mut stdin = child.stdin.take()?;
    let feeder = std::thread::spawn(move || {
        if let Some(input) = input {
            let _ = stdin.write_all(input.as_bytes());
        }
    });
    let out = child.wait_with_output().ok()?;
    let _ = feeder.join();
    out.status.success().then_some(out.stdout)
}
