use nomiss::model::Task;
use nomiss::model::step_file::{add_note, set_task, tasks};

const FILE: &str = "---\nstatus: in-progress\n---\n\n## Decision\n\n- not a task\n\n## Tasks\n\n- Add CI\n  on every PR\n- [x] Pick a host\n* [ ] Rate limits\n\n## Evidence\n\n- a.ts\n";

fn task(text: &str, done: bool) -> Task {
    Task { text: text.into(), done }
}

#[test]
fn reads_tasks_with_and_without_boxes() {
    let section = FILE.split("## Tasks").nth(1).unwrap().split("## Evidence").next().unwrap();
    assert_eq!(tasks(section), [task("Add CI on every PR", false), task("Pick a host", true), task("Rate limits", false)]);
}

#[test]
fn ticks_and_unticks_in_place() {
    let ticked = set_task(FILE, 0, "Add CI on every PR", true).unwrap();
    assert_eq!(ticked, FILE.replace("- Add CI", "- [x] Add CI"));
    assert_eq!(set_task(&ticked, 1, "Pick a host", false).unwrap(), ticked.replace("- [x] Pick", "- [ ] Pick"));
    assert_eq!(set_task(FILE, 2, "Rate limits", true).unwrap(), FILE.replace("* [ ] Rate", "* [x] Rate"));
    // Someone put a task above it, or took it away, since the page showed the list.
    let grown = FILE.replace("- Add CI", "- New\r\n- Add CI");
    assert_eq!(set_task(&grown, 2, "Rate limits", true).unwrap(), grown.replace("* [ ] Rate", "* [x] Rate"));
    assert!(set_task(FILE, 0, "Gone", true).is_err());
    let twice = "## Tasks\n\n- Test\n- Ship\n- Test\n";
    assert_eq!(set_task(twice, 2, "Test", true).unwrap(), "## Tasks\n\n- Test\n- Ship\n- [x] Test\n");
}

#[test]
fn puts_notes_under_notes() {
    let base = "---\nstatus: done\n---\n\n## Decision\n\nX.\n\n## Evidence\n\n- a.ts\n";
    let one = add_note(base, "first  thought\n");
    assert_eq!(one, "---\nstatus: done\n---\n\n## Decision\n\nX.\n\n## Notes\n\n- first thought\n\n## Evidence\n\n- a.ts\n");
    assert_eq!(add_note(&one, "second"), one.replace("- first thought\n", "- first thought\n- second\n"));
    assert_eq!(add_note("---\nstatus: done\n---\n\n## Decision\n\nX.\n", "n"), "---\nstatus: done\n---\n\n## Decision\n\nX.\n\n## Notes\n\n- n\n");
}

#[test]
fn notes_keep_crlf_line_endings() {
    let crlf = |s: &str| s.replace('\n', "\r\n");
    let base = crlf("---\nstatus: done\n---\n\n## Decision\n\nX.\n\n## Evidence\n\n- a.ts\n");
    let one = add_note(&base, "first");
    assert_eq!(one, crlf("---\nstatus: done\n---\n\n## Decision\n\nX.\n\n## Notes\n\n- first\n\n## Evidence\n\n- a.ts\n"));
    assert_eq!(add_note(&one, "second"), one.replace("- first\r\n", "- first\r\n- second\r\n"));
    assert_eq!(add_note(&crlf("## Decision\n\nX."), "n"), crlf("## Decision\n\nX.\n\n## Notes\n\n- n\n"));
}
