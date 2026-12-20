const ACRONYMS: [&str; 8] = ["api", "dns", "tls", "mvp", "ui", "e2e", "ci", "env"];

pub fn titleize(slug: &str) -> String {
    slug.split('-').enumerate().map(|(i, word)| {
        if ACRONYMS.contains(&word) {
            word.to_uppercase()
        } else if i > 0 {
            word.to_string()
        } else {
            let mut chars = word.chars();
            chars.next().map_or(String::new(), |first| first.to_uppercase().chain(chars).collect())
        }
    }).collect::<Vec<_>>().join(" ")
}

pub fn gist(decision: &str) -> String {
    let flat = re!(r"\s+").replace_all(decision, " ").replace(['*', '`'], "");
    let flat = flat.trim();
    let sentence = re!(r"^.{20,}?\.(\s|$)").find(flat).map_or(flat, |m| m.as_str());
    re!(r"\.\s*$").replace(sentence, "").into_owned()
}
