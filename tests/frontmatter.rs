use nomiss::model::document::{set_in_list, set_line};
use nomiss::model::{Document, Value};

fn meta(block: &str) -> Document {
    Document::parse(&format!("---\n{block}\n---\n"))
}

#[test]
fn comments_end_only_outside_quotes() {
    let doc = meta("status: done # decided in review\nreason: \"blocked by #42\" # upstream\nnote: 'a # b'\nplain: it's fine # rank");
    assert_eq!(doc.text("status").unwrap(), "done");
    assert_eq!(doc.text("reason").unwrap(), "blocked by #42");
    assert_eq!(doc.text("note").unwrap(), "a # b");
    assert_eq!(doc.text("plain").unwrap(), "it's fine");
}

#[test]
fn list_items_keep_quoted_commas_and_lose_their_quotes() {
    let doc = meta("types: [web, \"api, internal\", 'mobile'] # what it ships");
    assert_eq!(doc.get("types"), Some(&Value::List(vec!["web".into(), "api, internal".into(), "mobile".into()])));
}

#[test]
fn a_number_is_a_whole_one_and_a_text_of_digits_stays_as_written() {
    let number = |value: &str| meta(&format!("stage: {value}")).get("stage").and_then(Value::number);
    assert_eq!(["8", "\"8\"", "08", "+8", ""].map(number), [Some(8), Some(8), Some(8), Some(8), Some(0)]);
    assert_eq!(["6.5", "-3", "12-analytics", "[8]", "NaN"].map(number), [None; 5]);
    assert_eq!(meta("title: 20241224123456789012345").text("title").unwrap(), "20241224123456789012345");
}

#[test]
fn fences_may_carry_trailing_spaces_and_the_block_may_be_empty() {
    let doc = Document::parse("--- \nstatus: done\n---\t\n## Decision\nx\n");
    assert!(doc.problem.is_none());
    assert_eq!(doc.text("status").unwrap(), "done");
    assert_eq!(doc.section("Decision"), "x");

    let empty = Document::parse("---\n---\n## Decision\ny\n");
    assert!(empty.problem.is_none());
    assert_eq!(empty.section("Decision"), "y");

    assert!(Document::parse("---\nstatus: done\nx---\n").problem.is_some());
}

#[test]
fn body_drops_frontmatter_with_crlf_line_endings() {
    let text = "---\r\nstage: 1\r\n---\r\n\r\n# Shop\r\n\r\nA small shop.\r\n";
    assert_eq!(nomiss::model::document::body(text).trim(), "# Shop\r\n\r\nA small shop.");
}

#[test]
fn a_value_is_changed_whole_and_its_note_stays() {
    for (line, after) in [
        ("types: \"cli\"  # ours", "types: [web]  # ours"),
        ("types: cli, web", "types: [web]"),
        ("types: # none yet", "types: [web] # none yet"),
        ("types:", "types: [web]"),
        ("types: ['a # b']   # ours", "types: [web]   # ours"),
        ("types: [cli]\ntypes: [game]", "types: [cli]\ntypes: [web]"),
    ] {
        for eol in ["\n", "\r\n"] {
            let file = |lines: &str| format!("---\nstage: \"3\"\n{lines}\n---\n\ntypes: in the text\n").replace('\n', eol);
            assert_eq!(set_line(&file(line), "types", "[web]").unwrap(), file(after), "{line}");
        }
    }
    let situation = |value: &str| set_in_list(&format!("---\nsituation: {value}\n---\n"), "situation", "team", true).unwrap();
    for (value, after) in [("ask   # who", "[team]   # who"), ("users", "[users, team]"), ("[users, team]", "[users, team]")] {
        assert_eq!(situation(value), format!("---\nsituation: {after}\n---\n"));
    }
}

/// A file that starts with a byte order mark is written to like any other, and keeps the mark.
#[test]
fn a_head_after_a_byte_order_mark_is_written_to() {
    let text = "\u{feff}---\nstage: 1\n---\n\n# shop\n";
    assert_eq!(set_line(text, "who", "[05-design Sara]").as_deref(), Some("\u{feff}---\nstage: 1\nwho: [05-design Sara]\n---\n\n# shop\n"));
    assert_eq!(nomiss::model::document::body(text).trim(), "# shop");
}
