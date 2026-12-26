use nomiss::model::Task;
use nomiss::model::step_file::{add_note, close, for_now, reopen, set_task, settle, tasks, tick};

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
fn the_last_task_closes_a_step_and_an_open_one_opens_it_again() {
    let step = |status: &str, marks: &str| format!("---\nstatus: {status}\n---\n\n## For now\n\n- Euros. Could be: dollars\n\n## Tasks\n\n- [{}] A\n- [{}] B\n", &marks[..1], &marks[1..]);
    assert_eq!(tick(&step("in-progress", "  "), 0, "A", true).unwrap(), step("in-progress", "x "), "one is left");
    // What was decided for now stays, to look over.
    for open in ["in-progress", "not-started", "blocked"] { assert_eq!(tick(&step(open, "x "), 1, "B", true).unwrap(), step("done", "xx")) }
    assert_eq!(tick(&step("done", "xx"), 0, "A", false).unwrap(), step("in-progress", " x"));
    assert_eq!(tick(&step("done", "  "), 0, "A", true).unwrap(), step("done", "x "), "a done step with work left in it is not opened by doing some of it");
    for settled in ["deferred", "n/a"] { assert_eq!(tick(&step(settled, "x "), 1, "B", true).unwrap(), step(settled, "xx")) }
    // Work the page does not list as a task is work left too, and a box in an example is none.
    for (more, b) in [("  - [ ] Part of B\n", "B - [ ] Part of B"), ("1. [ ] C\n", "B"), ("\n## Later\n\n- [ ] C\n", "B")] {
        assert_eq!(tick(&(step("in-progress", "x ") + more), 1, b, true).unwrap(), step("in-progress", "xx") + more);
    }
    let example = "\n```\n- [ ] an example\n```\n";
    assert_eq!(tick(&(step("in-progress", "x ") + example), 1, "B", true).unwrap(), step("done", "xx") + example);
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

/// Two things an agent decided without the person, one of them over two lines.
const AUTO: &str = "---\nstatus: done\n---\n\n## Decision\n\nEuros.\n\n## For now\n\n- Prices are in euros. Could be: dollars; pounds.\n- Cards only,\n  no transfers\n\n## Tasks\n\n- [ ] Try it\n\n## Evidence\n\n- a.rs\n";

#[test]
fn what_was_decided_for_now_is_read_kept_and_changed() {
    let read = for_now("- Prices are in euros. Could be: dollars; pounds.\n- Cards only,\n  no transfers");
    assert_eq!(read[0], ("Prices are in euros. Could be: dollars; pounds.".into(), "Prices are in euros.".into(), vec!["dollars".into(), "pounds".into()]));
    assert_eq!(read[1], ("Cards only, no transfers".into(), "Cards only, no transfers".into(), vec![]));

    let kept = settle(AUTO, "Cards only, no transfers", "2026-12-23: Kept: cards", None).unwrap();
    assert_eq!(kept, AUTO.replace("- Cards only,\n  no transfers\n", "").replace("## Evidence", "## Notes\n\n- 2026-12-23: Kept: cards\n\n## Evidence"));
    // The last one takes the heading along, and another answer opens the step again.
    let changed = settle(&kept, &read[0].0, "2026-12-23: dollars", Some("dollars")).unwrap();
    assert!(!changed.contains("For now") && changed.contains("status: in-progress\n") && changed.contains("- [ ] Try it\n- [ ] Change to: dollars (for now: Prices are in euros.)\n\n## Notes"), "{changed}");
    assert!(settle(&changed, &read[0].0, "n", None).is_err());

    let crlf = AUTO.replace('\n', "\r\n");
    let changed = settle(&crlf, &read[1].0, "n", Some("both")).unwrap();
    assert_eq!(changed.matches('\n').count(), changed.matches("\r\n").count(), "{changed:?}");
    assert!(settle("## For now\n\n- A\n", "A", "n", Some("B")).is_err() && settle("---\nstatus: done\n---\n\n## For now\n\n- A\n", "A", "n", None).unwrap().ends_with("---\n\n## Notes\n\n- n\n"));
}

#[test]
fn a_step_the_person_says_is_done_is_closed_whole() {
    let closed = close(&AUTO.replace("done", "in-progress"), "2026-12-23: done").unwrap();
    assert_eq!(closed, "---\nstatus: done\n---\n\n## Decision\n\nEuros.\n\n## Tasks\n\n- [x] Try it\n\n## Notes\n\n- 2026-12-23: done\n\n## Evidence\n\n- a.rs\n");
    assert_eq!(close("---\nstatus: blocked\n---\n\n- [ ] loose\n", "n").unwrap(), "---\nstatus: done\n---\n\n- [ ] loose\n\n## Notes\n\n- n\n");
    assert!(close("no head", "n").is_err());
}

#[test]
fn only_what_is_meant_goes_out_of_a_step_whatever_else_is_written_there() {
    let step = |body: &str| format!("---\nstatus: done\n---\n\n{body}");
    // Code is no task and no heading.
    let code = "```\n- flag one\n- [ ] sample\n## heading in code\n```\n";
    let closed = close(&step(&format!("## Tasks\n\n- [ ] a\n\n{code}- [ ] after\n")), "n").unwrap();
    assert_eq!(closed, step(&format!("## Tasks\n\n- [x] a\n\n{code}- [x] after\n\n## Notes\n\n- n\n")));
    let shown = "## Decision\n\n```md\n## Tasks\n\n- [ ] example\n```\n\n## Tasks\n\n- [ ] real\n";
    assert_eq!(reopen(&step(shown), "wrong").unwrap(), step(&format!("{shown}- [ ] wrong\n")).replace("done", "in-progress"));
    let once = reopen(&step(shown), "wrong").unwrap();
    assert_eq!(reopen(&once, "wrong").unwrap(), once);
    assert_eq!(tasks(nomiss::model::Document::parse(&step(shown)).section("Tasks")).len(), 1);
    assert_eq!(tasks("- [ ] a\n\n```\n- [ ] never closed").len(), 2);
    // An item goes with its second paragraph, and what the person wrote between them stays.
    let kept = |body: &str, line: &str| settle(&step(&format!("## For now\n\n{body}")), line, "n", None).unwrap();
    assert_eq!(kept("- First\n- Second\n\n  and more\n", "Second and more"), step("## For now\n\n- First\n\n## Notes\n\n- n\n"));
    assert_eq!(kept("- Euros <!-- later -->. Could be: yen\n- B\n", "Euros . Could be: yen"), step("## For now\n\n- B\n\n## Notes\n\n- n\n"));
    assert_eq!(kept("- Same\n- Same\n", "Same"), step("## Notes\n\n- n\n"));
    assert_eq!(close(&step("## For now\n\nMine.\n\n- P. Could be: q\n"), "n").unwrap(), step("## For now\n\nMine.\n\n## Notes\n\n- n\n"));
    assert_eq!(for_now("- It reads Could be: x. Could be: a; b")[0], ("It reads Could be: x. Could be: a; b".into(), "It reads Could be: x.".into(), vec!["a".into(), "b".into()]));
}
