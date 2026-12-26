//! What an agent reads before and after its work, and what a reviewer reads: one command each, with the binary itself.
mod common;

use common::{fm, tree};
use std::fs;
use std::path::Path;
use std::process::Command;

fn nomiss(dir: &Path, args: &[&str]) -> (i32, String) {
    let out = Command::new(env!("CARGO_BIN_EXE_nomiss")).args(args).current_dir(dir).env("HOME", dir.join("home")).output().unwrap();
    (out.status.code().unwrap(), String::from_utf8(out.stdout).unwrap() + &String::from_utf8(out.stderr).unwrap())
}

fn git(dir: &Path, args: &[&str]) -> String {
    String::from_utf8(Command::new("git").arg("-C").arg(dir).args(["-c", "user.name=t", "-c", "user.email=t@t"]).args(args).output().unwrap().stdout).unwrap().trim().to_string()
}

const HEAD: &str = "stage: 8\ntypes: [web]\nfeatures: [backend, accounts]\nsituation: [users]\nreview: all";

#[test]
fn a_task_in_words_finds_the_steps_it_touches_and_what_was_decided_there() {
    let long = format!("Links live for 7 days.\n{}", format!("{}\n", "-".repeat(60)).repeat(40));
    let dir = tree(&[
        ("map/MAP.md", &fm(HEAD, "# shop\n\nA shop.\n\n## Rules\n\n- Money is whole cents.\n\n## Pitfalls\n\n- The mail queue drops long subjects.\n")),
        ("map/08-implementation/email-delivery.md", &fm("status: in-progress\nguidance: 1", &format!("## Decision\n\nEvery invitation link is sent once, by the queue.\n\n## Rationale\n\n{long}\n## Review\n\nBy someone."))),
        ("map/05-design/responsive-behavior.md", &fm("status: in-progress", "## Decision\n\nThe sidebar folds under 700 pixels.")),
    ]);
    let (code, said) = nomiss(&dir, &["working", "make invitation links expire", "--as", "main"]);
    assert_eq!(code, 0, "{said}");
    let at = |text: &str| said.find(text).unwrap_or_else(|| panic!("{text:?} is not in\n{said}"));
    // How to write the map first, since an answer is often cut short, then the rules of all work, then the closest step whole.
    assert!(at("nomiss working --done --as main") < at("Money is whole cents") && at("Money is whole cents") < at("# 08-implementation/email-delivery (in-progress"));
    assert!(at("Every invitation link is sent once, by the queue.") < at("Asks (guidance: "));
    assert!(said.contains("more lines in the file)") && !said.contains("By someone"), "long sections are cut, a review is for reviewers");
    assert!(said.contains("This project has no database") && !said.contains("The sidebar folds"), "{said}");
    assert!(said.len() < 16_000, "{} bytes for one task", said.len());

    // Steps by name print those steps, and nothing about the rest.
    let (_, named) = nomiss(&dir, &["working", "05-design/responsive-behavior", "--as", "main"]);
    assert!(named.contains("The sidebar folds") && !named.contains("Money is whole cents") && !named.contains("invitation"), "{named}");
    // A mistyped step is refused, with the ones it could be.
    let (code, said) = nomiss(&dir, &["working", "08-implementation/emails"]);
    assert!(code == 2 && said.contains("email-delivery"), "{said}");
    // The words a step opens with do not have to be the word the task uses.
    let (_, said) = nomiss(&dir, &["working", "stop password guessing on the sign-in page"]);
    assert!(said.contains("/authentication (") || said.contains("/auth (") || said.contains("/abuse-prevention ("), "{said}");
    // What someone new to a project asks is answered by the step it is about, first.
    for (asked, step) in [("do we have analytics", "12-analytics-feedback/event-tracking"), ("do we have CI?", "07-foundations/ci-foundations"), ("set up ci", "07-foundations/ci-foundations"), ("is the stack stable", "06-architecture/technology-selection"), ("do we have unit tests", "09-quality/unit-testing"), ("our MVP", "03-product-definition/mvp"), ("fix the sign in", "08-implementation/auth"), ("sign up", "08-implementation/auth"),
        ("tests are not running", "09-quality/"), ("back button does nothing", "08-implementation/frontend"), ("fix a stack trace", "11-production-operations/error-tracking"),
        ("back up the db", "/backups"), ("how do we roll back a bad release?", "10-deployment/rollback"), ("is the data backed up", "backups"), ("the login is broken", "08-implementation/auth"), ("users get logged out", "08-implementation/auth"), ("fix the back end", "08-implementation/backend"), ("add logging in the checkout", "/logging")] {
        let (_, said) = nomiss(&dir, &["working", asked]);
        let first = said.lines().next().unwrap_or_default();
        assert!(first.contains(step), "{asked}: {first}");
    }
    // The little words of other languages say as little as the English ones.
    let dir = tree(&[
        ("map/MAP.md", &fm("stage: 8\ntypes: [web]\nfeatures: [payments]\nsituation: [users]", "# shop\n\nA shop.\n")),
        ("map/08-implementation/payments.md", &fm("status: done", "## Decision\n\nالدفع بالبطاقة عبر مزود خارجي، ولا نحفظ رقم البطاقة.")),
        ("map/03-product-definition/vision.md", &fm("status: done", "## Decision\n\nتطبيق يساعد أصحاب المحلات. ما يميزه هو البساطة: لا حاجة إلى تدريب، وكل شيء يظهر في شاشة واحدة.")),
    ]);
    let (_, said) = nomiss(&dir, &["working", "ما هو الحل لو لا يعمل الدفع"]);
    assert!(said.lines().next().unwrap_or_default().contains("08-implementation/payments"), "{said}");
    let (_, said) = nomiss(&dir, &["working", "cette page-ci ne s'affiche pas"]);
    assert!(!said.lines().next().unwrap_or_default().contains("ci-foundations"), "{said}");
}

#[test]
fn a_map_to_fill_is_printed_in_answers_no_tool_cuts() {
    let dir = tree(&[("map/MAP.md", &fm("stage: 11\ntypes: [web, mobile]\nfeatures: [backend, accounts, database, payments]\nsituation: [users, public, money]", "# shop\n\nA shop.\n"))]);
    let (_, all) = nomiss(&dir, &["working", "all", "--as", "main"]);
    assert!(all.contains("Look: ") && all.contains("Done when:") && all.len() < 25_000, "{} bytes", all.len());
    let rest = all.lines().rev().find_map(|line| line.strip_prefix("With these written: nomiss working all ")).expect("more phases than fit in one answer");
    let (_, next) = nomiss(&dir, &[&["working", "all"][..], &rest.split(' ').collect::<Vec<_>>(), &["--as", "main"]].concat());
    assert!(next.contains(&format!("# {}: ", rest.split(' ').next().unwrap())) && next.contains("Look: "), "{next}");

    // A phase by itself is every step of it that counts, due or not: an idea is drafted before anything is due.
    let dir = tree(&[("map/MAP.md", &fm("stage: 1\ntypes: [mobile]\nfeatures: []\nsituation: [users]", "# shop\n\nA shop.\n"))]);
    let (_, phase) = nomiss(&dir, &["working", "01-idea", "02-discovery"]);
    assert!(phase.contains("## 01-idea/initial-concept") && phase.contains("## 02-discovery/user-needs") && !nomiss(&dir, &["working", "all"]).1.contains("initial-concept"), "{phase}");

    // Before the scan's questions are answered no step counts, and an empty answer would not say why.
    let dir = tree(&[("map/MAP.md", &fm("stage: 1\ntypes: [web]\nsituation: ask", "# shop\n\nA shop.\n"))]);
    assert!(nomiss(&dir, &["working", "all"]).1.contains("Nothing to write now. First: fix map/MAP.md"));
    assert!(nomiss(&dir, &["working", "add a contact page"]).1.contains("This map has no steps yet"));
}

#[test]
fn done_says_what_the_map_still_lacks_for_this_work_and_nothing_else() {
    let dir = tree(&[
        ("map/MAP.md", &fm(HEAD, "# shop\n\nA shop.\n")),
        ("map/08-implementation/routes.md", &fm("title: Routes\nstatus: done\nby: main", "## Decision\n\nEvery route checks its input.\n\n## Evidence\n\n- src/routes.js\n")),
        ("src/routes.js", "a"),
    ]);
    git(&dir, &["init", "-q", "-b", "main"]);
    assert!(nomiss(&dir, &["init"]).0 == 0);
    git(&dir, &["add", "-A"]);
    git(&dir, &["commit", "-q", "-m", "start"]);
    std::thread::sleep(std::time::Duration::from_millis(1100)); // git dates are whole seconds
    nomiss(&dir, &["working", "add a route", "--as", "main"]);
    let (_, said) = nomiss(&dir, &["working", "--done", "--as", "main"]);
    assert!(said.contains("The map has caught up with this work") && !said.contains("run nomiss init"), "{said}");
    fs::write(dir.join("src/routes.js"), "b").unwrap();
    let (_, said) = nomiss(&dir, &["working", "--done", "--as", "main"]);
    assert!(said.contains("08-implementation/routes: Every route checks its input"), "{said}");
    // A clone has no hooks: git does not copy them.
    fs::remove_file(dir.join(".git/hooks/pre-commit")).unwrap();
    assert!(nomiss(&dir, &["working", "--done", "--as", "main"]).1.contains("run nomiss init"));
    // A map written in one go lacks something at every step: the worst are told, the rest is counted.
    for n in 0..20 {
        fs::write(dir.join(format!("map/08-implementation/own-{n}.md")), fm("title: Own\nstatus: done", "## Decision\n\nIt works.\n")).unwrap();
    }
    let (_, said) = nomiss(&dir, &["working", "--done", "--as", "main"]);
    assert!(said.contains("more like these; nomiss check lists them all") && said.len() < 4_000, "{} bytes: {said}", said.len());
}

#[test]
fn a_reviewer_gets_the_steps_that_wait_and_what_changed_since_the_last_look() {
    let step = |decision: &str, review: &str| fm("title: Routes\nkey: true\nstatus: done\nby: main\nwatch: [src]", &format!("## Decision\n\n{decision}\n\n## Evidence\n\n- src/routes.js\n{review}"));
    let dir = tree(&[("map/MAP.md", &fm(HEAD, "# shop\n\nA shop.\n")), ("map/08-implementation/routes.md", &step("Every route checks the owner.", "")), ("src/routes.js", "one"), ("docs/a.md", "x")]);
    let file = dir.join("map/08-implementation/routes.md");
    git(&dir, &["init", "-q", "-b", "main"]);
    assert!(nomiss(&dir, &["review"]).1.contains("Not yet, their work is not committed"));
    git(&dir, &["add", "-A"]);
    git(&dir, &["commit", "-q", "-m", "work"]);
    let commit = git(&dir, &["rev-parse", "--short", "HEAD"]);
    let (_, said) = nomiss(&dir, &["review"]);
    assert!(said.starts_with("# Review these steps") && said.contains(&format!("By reviewer, on {commit}.")) && said.contains("Check every line: done with no review"), "{said}");
    let review = format!("\n## Review\n\nBy reviewer, on {commit}.\n\n- Holds: the Decision. Checked: src/routes.js.\n");
    fs::write(&file, step("Every route checks the owner.", &review)).unwrap();
    git(&dir, &["commit", "-qam", "review"]);
    assert!(nomiss(&dir, &["review"]).1.contains("No step waits for a review."));

    // Code changed, a file came, and so did a file no step follows: the reviewer starts from exactly that.
    fs::write(dir.join("src/new route.js"), "no owner check").unwrap();
    fs::write(dir.join("docs/a.md"), "y").unwrap();
    git(&dir, &["add", "-A"]);
    git(&dir, &["commit", "-q", "-m", "a route"]);
    let (_, said) = nomiss(&dir, &["review"]);
    assert!(said.contains(&format!("git diff {commit} HEAD -- 'src/new route.js'")) && said.contains("+no owner check"), "{said}");
    assert!(said.contains("in no list of these steps: docs/a.md") && !said.contains("Rewritten since"), "{said}");
    // The decision rewritten after its review: the old one is shown, and the old review does not speak for the new.
    fs::write(&file, step("Every route but one checks the owner.", &review)).unwrap();
    git(&dir, &["commit", "-qam", "another decision"]);
    let (_, said) = nomiss(&dir, &["review"]);
    assert!(said.contains("Rewritten since, so check it whole: Decision. The Decision was: Every route checks the owner."), "{said}");
}
