/// A pattern compiled once. The engine is the small one: `\w`, `\s`, `\b` and `(?i)` know ASCII only, since the tables for every
/// script weigh more than nomiss's own code. Where a pattern reads what people wrote, use `space!()` for `\s` and
/// `text::runs` for `\w`.
macro_rules! re {
    ($pattern:expr) => {{
        static MADE: std::sync::OnceLock<regex::Regex> = std::sync::OnceLock::new();
        $crate::helpers::pattern::ready(&MADE, $pattern)
    }};
}

/// One function for all of them: a LazyLock each would carry a copy of it for every pattern.
#[inline(never)]
pub fn ready(made: &'static std::sync::OnceLock<regex::Regex>, pattern: &str) -> &'static regex::Regex {
    made.get_or_init(|| regex::Regex::new(pattern).unwrap())
}

/// Inside a `[...]`: the blanks of every script, such as the no-break space and the ideographic one.
macro_rules! space {
    () => {
        r"\s\u{85}\u{a0}\u{1680}\u{2000}-\u{200a}\u{2028}\u{2029}\u{202f}\u{205f}\u{3000}"
    };
}
