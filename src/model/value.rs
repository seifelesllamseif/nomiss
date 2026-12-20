#[derive(Clone, Debug, PartialEq)]
pub enum Value {
    Number(f64),
    Text(String),
    List(Vec<String>),
}

impl Value {
    pub fn parse(raw: &str) -> Self {
        if raw.starts_with('[') {
            let mut chars = raw.chars();
            chars.next();
            chars.next_back();
            Value::List(chars.as_str().split(',').map(str::trim).filter(|s| !s.is_empty()).map(String::from).collect())
        } else if !raw.is_empty() && raw.bytes().all(|b| b.is_ascii_digit()) {
            Value::Number(raw.parse().unwrap_or(f64::NAN))
        } else {
            Value::Text(raw.to_string())
        }
    }

    pub fn text(&self) -> String {
        match self {
            Value::Number(n) => number_text(*n),
            Value::Text(s) => s.clone(),
            Value::List(items) => items.join(","),
        }
    }

    pub fn list(&self) -> Vec<String> {
        match self {
            Value::List(items) => items.clone(),
            single => vec![single.text()],
        }
    }

    pub fn is(&self, text: &str) -> bool {
        matches!(self, Value::Text(s) if s == text)
    }

    pub fn number(&self) -> f64 {
        match self {
            Value::Number(n) => *n,
            Value::Text(s) => text_number(s),
            Value::List(items) => match items.as_slice() {
                [] => 0.0,
                [one] => text_number(one),
                _ => f64::NAN,
            },
        }
    }

    pub fn truthy(&self) -> bool {
        match self {
            Value::Number(n) => *n != 0.0 && !n.is_nan(),
            Value::Text(s) => !s.is_empty(),
            Value::List(_) => true,
        }
    }

    pub fn json(&self) -> serde_json::Value {
        match self {
            Value::Number(n) => number_json(*n),
            Value::Text(s) => s.as_str().into(),
            Value::List(items) => items.clone().into(),
        }
    }
}

pub fn number_text(n: f64) -> String {
    if n.fract() == 0.0 && n.abs() < 1e21 { format!("{}", n as i64) } else { format!("{n}") }
}

pub fn number_json(n: f64) -> serde_json::Value {
    if n.fract() == 0.0 && n.abs() < 9e15 {
        (n as i64).into()
    } else {
        serde_json::Number::from_f64(n).map_or(serde_json::Value::Null, Into::into)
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

fn text_number(text: &str) -> f64 {
    let text = text.trim();
    if text.is_empty() { 0.0 } else { text.parse().unwrap_or(f64::NAN) }
}
