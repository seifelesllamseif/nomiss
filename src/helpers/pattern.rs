macro_rules! re {
    ($pattern:expr) => {{
        static REGEX: std::sync::LazyLock<::regex::Regex> = std::sync::LazyLock::new(|| ::regex::Regex::new($pattern).unwrap());
        &*REGEX
    }};
}
