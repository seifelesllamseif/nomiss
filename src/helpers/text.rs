use super::clock::now_ms;

pub fn collapse(text: &str) -> String {
    re!(r"\s+").replace_all(text, " ").trim().to_string()
}

/// The first sentence without its markdown marks or full stop: what a decision says in one line.
pub fn first_sentence(text: &str) -> String {
    let flat = collapse(&text.replace(['*', '`'], ""));
    let sentence = re!(r"^.{20,}?\.(\s|$)").find(&flat).map_or(flat.as_str(), |m| m.as_str());
    re!(r"\.\s*$").replace(sentence, "").into_owned()
}

/// A long line cut short, for a list: after a word, so a path in it stays whole, unless its words are as long as a
/// language without spaces makes them.
pub fn cut(line: &str, chars: usize) -> String {
    line.char_indices().nth(chars).map_or(line.to_string(), |(at, _)| {
        let end = line[..at].rfind(' ').filter(|&space| space > at / 2).unwrap_or(at);
        format!("{}...", line[..end].trim_end())
    })
}

pub fn utf16_len(text: &str) -> usize {
    text.encode_utf16().count()
}

pub fn slug(title: &str) -> String {
    let dashed = re!(r"[^a-z0-9]+").replace_all(&title.to_lowercase(), "-").into_owned();
    let trimmed = dashed.strip_prefix('-').unwrap_or(&dashed);
    let slug: String = trimmed.strip_suffix('-').unwrap_or(trimmed).chars().take(48).collect();
    if slug.is_empty() { format!("x-{}", base36(now_ms())) } else { slug }
}

pub fn base36(mut n: u64) -> String {
    const DIGITS: &[u8; 36] = b"0123456789abcdefghijklmnopqrstuvwxyz";
    let mut out = vec![];
    while n > 0 {
        out.push(DIGITS[(n % 36) as usize]);
        n /= 36;
    }
    out.reverse();
    String::from_utf8(out).unwrap_or_default()
}

pub fn base64(bytes: &[u8]) -> String {
    const ALPHABET: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let byte = |i: usize| *chunk.get(i).unwrap_or(&0) as u32;
        let n = byte(0) << 16 | byte(1) << 8 | byte(2);
        for i in 0..4 {
            out.push(if i <= chunk.len() { ALPHABET[(n >> (18 - 6 * i) & 63) as usize] as char } else { '=' });
        }
    }
    out
}
