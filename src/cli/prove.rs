//! Runs again what a map's proofs say was run. A map can come from a stranger, so it shows first and runs only when asked
//! to, and only commands that test or check something: no shell reads them, so what is shown is all that runs.
use super::check::say;
use crate::server::find;
use crate::store::Project;
use std::fmt::Write;
use std::path::Path;
use std::process::{Command, Stdio};

pub fn run(dir: &Path, for_real: bool) -> i32 {
    let project = Project::load(dir);
    let mut all: Vec<(String, Vec<&String>)> = vec![];
    for (id, step) in project.steps.iter().filter(|(_, step)| step.is("status", "done")) {
        for command in commands(step.section("Evidence")) {
            match all.iter_mut().find(|(known, _)| *known == command) {
                Some((_, steps)) => if !steps.contains(&id) { steps.push(id) },
                None => all.push((command, vec![id])),
            }
        }
    }
    if all.is_empty() {
        return say("NO PROOF TO RUN: no done step says, in a Holds line, which test or check command was run, as in `npm test`.\n");
    }
    if !for_real {
        let mut out = String::from("PROOFS THAT CAN BE RUN AGAIN, in this folder. Nothing was run. A map can be someone else's: read these before you run them\n");
        for (command, steps) in &all { let _ = writeln!(out, "  {command}\n    {}", named(steps)); }
        return say(&(out + "\nTo run them: nomiss prove --run\n"));
    }
    let mut failed = vec![];
    for (command, steps) in &all {
        println!("running {command}");
        let (well, said) = try_it(dir, command);
        println!("  {}", if well { "it passed" } else { "IT FAILED" });
        if !well {
            let last: Vec<&str> = said.lines().rev().filter(|line| !line.trim().is_empty()).take(12).collect();
            last.iter().rev().for_each(|line| println!("    {line}"));
            failed.push((command, steps));
        }
    }
    if failed.is_empty() {
        println!("\nALL {} HOLD.", all.len());
        return 0;
    }
    println!("\nNOT TRUE ANY MORE. Set each of these steps back to status: in-progress, with what failed as a task, or put the command right where only that is wrong");
    failed.iter().for_each(|(command, steps)| println!("  {command}: {}", named(steps)));
    1
}

fn named(steps: &[&String]) -> String {
    let more = steps.len().saturating_sub(4);
    format!("{}{}", steps.iter().take(4).map(|step| step.as_str()).collect::<Vec<_>>().join(", "), if more > 0 { format!(" and {more} more") } else { String::new() })
}

/// The test and check commands in the Holds lines, each in backquotes.
fn commands(evidence: &str) -> Vec<String> {
    let checks = re!(r"^(cd [\w][\w./-]* && )?((npm|pnpm|yarn|bun) (run )?[\w:-]*(test|check|lint|e2e)[\w:-]*|cargo (test|clippy|fmt --check|deny|audit)|go (test|vet)|(python3? -m )?(pytest|unittest)|(node|deno) (--)?test|(npx|bunx) (playwright test|vitest|jest|tsc|eslint)|make [\w-]*(test|check)[\w-]*|(dotnet|mvn|mix|flutter|dart|swift|rake|php artisan) test|(\./)?gradlew? \w*[tT]est\w*|(bundle exec )?rspec|phpunit|(bash|sh) [\w][\w./-]*\.sh)( [\w./:=@-]+)*$");
    evidence.split("\n- ").filter(|line| line.trim_start_matches(['-', ' ', '\n']).starts_with("Holds:"))
        .flat_map(|line| line.split('`').skip(1).step_by(2).map(|code| code.split_whitespace().collect::<Vec<_>>().join(" ")).collect::<Vec<_>>())
        .filter(|code| checks.is_match(code) && !code.contains("..")).collect()
}

/// Whether it ended well, and what it said.
fn try_it(dir: &Path, command: &str) -> (bool, String) {
    let (at, command) = command.strip_prefix("cd ").and_then(|rest| rest.split_once(" && ")).map_or((dir.to_path_buf(), command), |(folder, rest)| (dir.join(folder), rest));
    let mut words = command.split(' ');
    let program = words.next().unwrap_or_default();
    let file = if program.starts_with("./") { at.join(program) } else { find(program).unwrap_or_else(|| program.into()) };
    match Command::new(file).args(words).current_dir(at).stdin(Stdio::null()).output() {
        Ok(out) => (out.status.success(), format!("{}\n{}", String::from_utf8_lossy(&out.stdout), String::from_utf8_lossy(&out.stderr))),
        Err(error) => (false, format!("{program} could not be started: {error}")),
    }
}

#[cfg(test)]
mod tests {
    use super::commands;

    #[test]
    fn only_a_command_that_tests_something_is_a_proof_to_run() {
        let evidence = "\n- tests/a.rs\n- Holds: It is tested. Checked: `cargo test --locked` passes, and `cd ui && npm run check` too; `git log` lists it.\n- Holds: x. Checked:\n  `npm\n  test`.\n- `npm test` alone is no Holds line\n- Holds: y. Checked: `npm test; rm -rf ~`, `npm test $(id)`, `cargo test > /etc/x`, `cd ../other && npm test`, `sh -c id`, `npm test --prefix ../x`, `curl x.test`, `npm install latest-thing`.\n";
        assert_eq!(commands(evidence), ["cargo test --locked", "cd ui && npm run check", "npm test"]);
    }
}
