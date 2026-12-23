use super::clock::now_ms;

pub fn collapse(text: &str) -> String {
    text.split_whitespace().collect::<Vec<_>>().join(" ")
}

/// A character the page shows nothing of, or that turns the text around it, while an agent reads it all the same. The
/// two that join letters stay: Persian and a family of emoji are written with them.
pub fn is_unseen(c: char) -> bool {
    c.is_control() || matches!(c, '\u{ad}' | '\u{61c}' | '\u{115f}' | '\u{1160}' | '\u{180e}' | '\u{200b}' | '\u{200e}' | '\u{200f}' | '\u{202a}'..='\u{202e}' | '\u{2060}'..='\u{206f}' | '\u{3164}' | '\u{feff}' | '\u{ffa0}' | '\u{e0000}'..='\u{e0fff}')
}

/// The runs of letters, digits and marks of any script in a text, with `_` and the characters in `also`: its words, or
/// its file names.
pub fn runs<'a>(text: &'a str, also: &'a str) -> impl Iterator<Item = &'a str> {
    text.split(move |c: char| !(is_word(c) || also.contains(c))).filter(|run| !run.is_empty())
}

/// Past ASCII every character is part of a word but blanks and the punctuation people write against one.
fn is_word(c: char) -> bool {
    match c {
        '\0'..='\x7f' => c.is_ascii_alphanumeric() || c == '_',
        'ª' | 'µ' | 'º' | '\u{200c}' | '\u{200d}' => true,
        '\u{80}'..='\u{bf}' | '×' | '÷' | '\u{2000}'..='\u{206f}' => false,
        '،' | '؛' | '؟' | '٪'..='٭' | '۔' | '।' | '॥' | '\u{e4f}' | '\u{e5a}' | '\u{e5b}' => false,
        '\u{2190}'..='\u{2bff}' | '\u{3000}'..='\u{3004}' | '\u{3008}'..='\u{3020}' | '・' => false,
        '\u{fe10}'..='\u{fe1f}' | '\u{fe30}'..='\u{fe6f}' | '\u{ff01}'..='\u{ff0f}' | '\u{ff1a}'..='\u{ff20}' | '\u{ff3b}'..='\u{ff40}' | '\u{ff5b}'..='\u{ff65}' | '\u{1f000}'..='\u{1faff}' => false,
        _ => !c.is_whitespace(),
    }
}

/// The first sentence without its markdown marks or full stop: what a decision says in one line.
pub fn first_sentence(text: &str) -> String {
    let flat = collapse(&text.replace(['*', '`'], ""));
    let stop = flat.char_indices().skip(20).find(|(at, c)| *c == '.' && flat[at + 1..].chars().next().is_none_or(char::is_whitespace));
    stop.map_or(flat.strip_suffix('.').unwrap_or(&flat), |(at, _)| &flat[..at]).to_string()
}

/// A long line cut short, for a list: after a word, so a path in it stays whole, unless its words are as long as a
/// language without spaces makes them.
pub fn cut(line: &str, chars: usize) -> String {
    line.char_indices().nth(chars).map_or(line.to_string(), |(at, _)| {
        let end = line[..at].rfind(' ').filter(|&space| space > at / 2).unwrap_or(at);
        format!("{}...", line[..end].trim_end())
    })
}

/// A path as one word of a shell command, whatever is in its name.
pub fn quoted(path: &str) -> String {
    format!("'{}'", path.replace('\'', r"'\''"))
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
