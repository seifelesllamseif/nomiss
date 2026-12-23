---
status: n/a
guidance: 2
---

## Decision

nomiss stores and sends no personal data of its own; names typed into `nomiss name` go to the registries, stores and social sites being checked, and the map page asks GitHub for the pictures of commit authors by their username, never an email: `serve` learns the usernames from GitHub's own list of the map's commits (src/server/faces.rs), and commit addresses stay on this computer. An email somebody types to invite a person goes to Gravatar as a fingerprint, for their picture. A guest's name and picture are kept in memory until the map stops.
