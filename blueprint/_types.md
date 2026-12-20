---
types: [web, mobile, desktop, service, library, cli, game, ml, embedded, extension]
---

# Project types

Not a step. A project lists what it ships in `map/MAP.md`, as many types as
apply: `types: [web, service]` for a web app with its own backend. A step with
`for:` only applies to projects of one of those types; every other step
applies to all. No types means every step applies.

- **web**: a site or web app people open in a browser.
- **mobile**: an app installed on phones or tablets.
- **desktop**: an app installed on a computer.
- **service**: a backend or API that runs on servers, for its own apps or for
  others to call.
- **library**: code other developers install: a package, SDK or framework.
- **cli**: a command-line tool.
- **game**: a game, on any platform. Add the platform types too.
- **ml**: trains or serves its own models. Calling a hosted model is not this
  type; see 08-implementation/ai-features.
- **embedded**: firmware, devices or other hardware.
- **extension**: an extension or plug-in for a browser, editor or other host app.

A step that does not apply to a type can still be `n/a` by hand; types only
save marking the obvious ones.
