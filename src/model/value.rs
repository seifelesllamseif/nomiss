#[derive(Clone, Debug, PartialEq)]
pub enum Value {
    Number(u64),
    Text(String),
    List(Vec<String>),
}

impl Value {
    pub fn parse(raw: &str) -> Self {
        if let Some(inner) = raw.strip_prefix('[') {
            let inner = inner.strip_suffix(']').unwrap_or(inner);
            let items = split_outside_quotes(inner, |_, c| c == ',');
            Value::List(items.into_iter().map(|item| unquote(item.trim())).filter(|s| !s.is_empty()).map(String::from).collect())
        } else if let (false, Ok(number)) = (raw.starts_with('+'), raw.parse()) {
            Value::Number(number)
        } else {
            Value::Text(raw.to_string())
        }
    }

    pub fn text(&self) -> String {
        match self {
            Value::Number(n) => n.to_string(),
            Value::Text(s) => s.clone(),
            Value::List(items) => items.join(","),
        }
    }

    pub fn list(&self) -> Vec<String> {
        match self {
            Value::List(items) => items.clone(),
            single => Some(single.text()).filter(|text| !text.is_empty()).into_iter().collect(),
        }
    }

    pub fn is(&self, text: &str) -> bool {
        matches!(self, Value::Text(s) if s == text)
    }

    /// A whole number, however it is written; nothing is 0.
    pub fn number(&self) -> Option<u64> {
        match self {
            Value::Number(n) => Some(*n),
            Value::Text(s) => match s.trim() { "" => Some(0), s => s.parse().ok() },
            Value::List(_) => None,
        }
    }

    pub fn truthy(&self) -> bool {
        match self {
            Value::Number(n) => *n != 0,
            Value::Text(s) => !s.is_empty(),
            Value::List(_) => true,
        }
    }

    pub fn json(&self) -> serde_json::Value {
        match self {
            Value::Number(n) => (*n).into(),
            Value::Text(s) => s.as_str().into(),
            Value::List(items) => items.clone().into(),
        }
    }
}

pub fn leading_int(text: &str) -> Option<i64> {
    let text = text.trim_start();
    let (sign, rest) = match text.strip_prefix('-') {
        Some(rest) => (-1, rest),
        None => (1, text.strip_prefix('+').unwrap_or(text)),
    };
    let digits: String = rest.chars().take_while(char::is_ascii_digit).collect();
    digits.parse::<i64>().ok().map(|n| sign * n)
}

pub fn unquote(raw: &str) -> &str {
    for quote in ['"', '\''] {
        if raw.len() >= 2 && raw.starts_with(quote) && raw.ends_with(quote) {
            return &raw[1..raw.len() - 1];
        }
    }
    raw
}

pub fn split_outside_quotes(text: &str, is_split: impl Fn(char, char) -> bool) -> Vec<&str> {
    let (mut parts, mut from, mut quote, mut item_start, mut previous) = (Vec::new(), 0, None, true, ' ');
    for (at, c) in text.char_indices() {
        if let Some(open) = quote {
            if c == open {
                quote = None;
            }
        } else if item_start && matches!(c, '"' | '\'') {
            quote = Some(c);
        } else if is_split(previous, c) {
            parts.push(&text[from..at]);
            from = at + c.len_utf8();
        }
        item_start = quote.is_none() && (matches!(c, '[' | ',') || (item_start && c.is_whitespace()));
        previous = c;
    }
    parts.push(&text[from..]);
    parts
}
