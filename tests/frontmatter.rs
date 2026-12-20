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
