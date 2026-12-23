# Catalog

Tools and services worth considering for a step, kept apart from the blueprint
so the steps stay generic. One file per step, at the step's path:
`catalog/12-analytics-feedback/event-tracking.md` lists options for
`blueprint/12-analytics-feedback/event-tracking.md`.

Each entry is one line:

```markdown
- **Name** (web, mobile): what it is. Fits when: the case it suits. https://link
```

The types in brackets are optional: the entry only suits projects of those
types. No types means any project.

It is a list to choose from, not a recommendation to use everything on it.
Agents read the latest version from GitHub, so a change here reaches every
project without a release:

    https://raw.githubusercontent.com/seifelesllamseif/nomiss/main/catalog/<step>.md

`skills.md` is different: the few agent skills that agents open and follow by
themselves at the steps it names. `nomiss working` hands them out, `nomiss use
<name>` opens one and fetches it when it is missing, at the commit the list names, and
the map shows who opened which and what it did.

Keep entries to what a tool is and when it fits. No prices, limits or version
numbers: they change faster than this file.
