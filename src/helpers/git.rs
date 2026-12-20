use std::io::Write;
use std::path::Path;
use std::process::{Command, Stdio};

pub fn output(dir: &Path, args: &[&str]) -> Option<String> {
    run(dir, args, None).map(|bytes| String::from_utf8_lossy(&bytes).into_owned())
}

pub fn run(dir: &Path, args: &[&str], input: Option<String>) -> Option<Vec<u8>> {
    let mut child = Command::new("git").arg("-C").arg(dir).args(args)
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
