---
status: n/a
guidance: 2
---

## Decision

nomiss stores and sends no personal data of its own; names typed into `nomiss name` go to the registries, stores and social sites being checked, and the map page asks GitHub for the pictures of commit authors by their username, never an email: `serve` learns the usernames from GitHub's own list of the map's commits (src/server/faces.rs), and commit addresses stay on this computer. An email a guest signs with stays in their browser: it goes to Gravatar as a fingerprint, for their picture, and what stands before the `@` is their name. A guest's name and picture are kept in memory until the map stops. What an export says in another language goes to the agent program the person picked, as their other work with it does.

## Rationale

What is never collected needs no consent, retention or deletion.

Turned down:

- Finding people's pictures by their commit email: the page did so from feb93b0 on, which sent the addresses to GitHub. Since 5ac536d no address reaches the page, and pictures go by username.
- Accounts for the people a map is shared with: a link and a name are enough, and end with the server (weighed later).
- Initials for everyone, asking nobody: the most private, but a team knows itself by its faces (weighed later).

What would reopen this: anything that keeps a person's data after nomiss ends, or sends it to the maintainer.
