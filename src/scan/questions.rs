//! What the code cannot answer: a few broad questions, and what each answer says about the project. `nomiss scan` prints
//! them for an agent to ask, and the map page asks them itself.

pub struct Question {
    pub ask: &'static str,
    /// More than one answer can be true.
    pub many: bool,
    pub choices: &'static [Choice],
}

/// An answer, the stage it means (0 for none) and the words it sets in `situation`.
pub type Choice = (&'static str, i64, &'static [&'static str]);

pub const QUESTIONS: [Question; 5] = [
    Question { ask: "How far along is it?", many: false, choices: &[
        ("Only an idea, nothing built yet", 1, &[]),
        ("Being built, nobody uses it yet", 8, &[]),
        ("Built, and about to go live", 10, &[]),
        ("Live, and some people use it", 11, &[]),
        ("Live, and many people use it every day", 11, &["scale"]),
    ] },
    Question { ask: "Who uses it, or will?", many: false, choices: &[
        ("Only the people who build it", 0, &[]),
        ("People we know, such as colleagues or testers", 0, &["users"]),
        ("Anyone who finds it", 0, &["users", "public"]),
    ] },
    Question { ask: "What is it for?", many: true, choices: &[
        ("To use, learn from or enjoy", 0, &[]),
        ("To earn money, or a business runs on it", 0, &["money"]),
        ("A client ordered it", 0, &["client"]),
    ] },
    Question { ask: "What if it is down for a day, or loses a day of data?", many: false, choices: &[
        ("Nobody minds much", 0, &[]),
        ("People are stuck, or it costs money or trust", 0, &["critical"]),
    ] },
    // The history answers this one when it has a team in it; a new repository says nothing about who is coming.
    Question { ask: "Who builds it?", many: false, choices: &[
        ("One person", 0, &[]),
        ("More than one", 0, &["team"]),
    ] },
];
