use nomiss::helpers::text::{base64, slug};

#[test]
fn encodes_base64() {
    assert_eq!(base64(b""), "");
    assert_eq!(base64(b"f"), "Zg==");
    assert_eq!(base64(b"fo"), "Zm8=");
    assert_eq!(base64(b"foo"), "Zm9v");
    assert_eq!(base64(b"foobar"), "Zm9vYmFy");
}

#[test]
fn makes_slugs() {
    assert_eq!(slug("Data Migration!"), "data-migration");
    assert!(slug("سلام").starts_with("x-"));
}
