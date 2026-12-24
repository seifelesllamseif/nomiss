---
status: deferred
guidance: 1
---

## Decision

The program, the page, the guidance and the skill are in English only. What a person writes in a map may be in any language, read left to right or right to left. An export speaks the language the person picks, or two side by side, said by an agent program on their computer (src/server/words.rs, ui/src/words.ts); what is code in it, and the shape of the text, stays as it is (ui/src/lib/text.ts). Revisit the page itself when a user asks for it in another language.

## For now

- An export of a map written in English offers other languages and asks nothing; one of a map in another language asks which one, once, and the browser remembers it for that map. Could be: ask at each export; set it in map/MAP.md, for everyone on the project
- Each line is said once and kept in the clone's git folder, and a changed line is said anew by itself. Could be: say the whole export anew each time, which reads more evenly and costs all of it again; keep the words in map/, for everyone on the project

## Rationale

Turned down:

- Guidance in more languages: it would have to be kept true in each.
- Fixed headings in a few languages, shipped with the program: the names of 200 steps in each would fill the size limit, and the person's own words would stay as they are.
- A translation service: it needs an account or a key, and the person's agent does it already.

What would reopen this: a user who cannot work with the page in English.

## Evidence

- src/server/words.rs
- ui/src/words.ts
- ui/src/lib/text.ts
- ui/src/export.tsx
- ui/check.mjs
- docs/usage.md
