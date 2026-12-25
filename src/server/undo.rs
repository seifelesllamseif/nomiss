//! What the page changed in the map since this server started, so that it can be taken back and done again.

use super::actions::Action;
use super::watch::mark_own_write;
use crate::helpers::clock::now_ms;
use crate::helpers::fs::{whole, write_in};
use serde_json::{Value, json};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::{fs, io};

/// One change to one file: what it held before and after, or that there was none.
struct Edit {
    what: &'static str,
    at: String,
    file: PathBuf,
    before: Option<String>,
    after: Option<String>,
}

struct Edits {
    done: Vec<Edit>,
    undone: Vec<Edit>,
}

/// As many changes as can be taken back.
const KEPT: usize = 50;

static EDITS: Mutex<Edits> = Mutex::new(Edits { done: vec![], undone: vec![] });

fn held(file: &Path) -> io::Result<Option<String>> {
    match whole(file) {
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(None),
        text => text.map(Some),
    }
}

/// Does what the page asks, and remembers it. `by` is a guest, or None for the person who serves the map.
pub fn apply(action: Action, map: &Path, by: Option<&str>) -> Result<(), String> {
    let mut edits = EDITS.lock().unwrap();
    let ((what, at), file) = (action.name(), action.file(map));
    let before = held(&file);
    action.apply(map, by)?;
    if let (Ok(before), Ok(after)) = (before, held(&file)) && before != after {
        log(map, json!({ "what": what, "step": at, "at": now_ms(), "by": by }));
        edits.done.push(Edit { what, at, file, before, after });
        edits.undone.clear();
        // Each holds its file twice, and a guest can change one as often as they like.
        if edits.done.len() > KEPT { edits.done.remove(0); }
    }
    Ok(())
}

/// Takes the last change back, or with `again` does the last one taken back once more. A file someone changed since is
/// left as it is.
pub fn back(map: &Path, again: bool) -> Result<(), String> {
    let mut edits = EDITS.lock().unwrap();
    let edit = if again { edits.undone.pop() } else { edits.done.pop() }.ok_or("Nothing to take back.")?;
    let (now, then) = if again { (&edit.before, &edit.after) } else { (&edit.after, &edit.before) };
    if held(&edit.file).ok().as_ref() != Some(now) {
        let name = edit.file.strip_prefix(map).unwrap_or(&edit.file).display();
        return Err(format!("map/{name} was changed after that, so it stays as it is."));
    }
    mark_own_write();
    let moved = match then {
        Some(text) => write_in(map, &edit.file, text),
        None => fs::remove_file(&edit.file),
    };
    if let Err(error) = moved {
        // Still there to take back, once it can be.
        if again { edits.undone.push(edit) } else { edits.done.push(edit) }
        return Err(error.to_string());
    }
    log(map, json!({ "what": edit.what, "step": edit.at, "at": now_ms(), "taken": if again { "again" } else { "back" } }));
    if again { edits.done.push(edit) } else { edits.undone.push(edit) }
    Ok(())
}

/// For the history of the map. What was done stands without it, so a failure is no reason to stop.
fn log(map: &Path, record: Value) {
    let _ = crate::log::add(map.parent().unwrap_or(map), &[record.to_string()]);
}

/// What each of the two would do now, for the page to say.
pub fn next() -> [Value; 2] {
    let edits = EDITS.lock().unwrap();
    [&edits.done, &edits.undone].map(|list| list.last().map_or(Value::Null, |edit| json!([edit.what, edit.at])))
}
