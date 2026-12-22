/// A pattern compiled once. The engine is the small one: `\w`, `\s`, `\b` and `(?i)` know ASCII only, since the tables for every
/// script weigh more than nomiss's own code. Where a pattern reads what people wrote, use `space!()` for `\s` and
/// `text::runs` for `\w`.
macro_rules! re {
    ($pattern:expr) => {{
        static REGEX: std::sync::LazyLock<::regex::Regex> = std::sync::LazyLock::new(|| ::regex::Regex::new($pattern).unwrap());
        &*REGEX
    }};
}

/// Inside a `[...]`: the blanks of every script, such as the no-break space and the ideographic one.
macro_rules! space {
    () => {
        r"\s\u{85}\u{a0}\u{1680}\u{2000}-\u{200a}\u{2028}\u{2029}\u{202f}\u{205f}\u{3000}"
    };
}
