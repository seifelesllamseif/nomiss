---
types: [web, mobile, desktop, service, library, cli, game, ml, embedded, extension]
features: [backend, accounts, payments, email, notifications, llm, user-content, webhooks]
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

## Features

Types say what the project ships; features say what the product does. A
project lists them in `map/MAP.md`: `features: [accounts, email]`, or
`features: []` when it has none of them. A step with `needs:` applies only to
projects that have one of those features. No `features` line means every step
applies, and check asks for one.

- **backend**: it has code or data of its own on a server, run by you or by a
  host: API routes, server functions, jobs, a database or file storage. A
  database on the device counts too. A site served as static files is not a
  backend, even when a third party handles its forms. Accounts, payments,
  user content and webhooks imply one, so the steps that need a backend apply
  to those too.
- **accounts**: people or client apps sign in, or calls carry a key that says
  who is calling.
- **payments**: it takes money: one-off payments, subscriptions or payouts.
- **email**: it sends email: sign-in links, receipts, alerts or newsletters.
- **notifications**: it sends push, SMS or in-app notifications.
- **llm**: it calls a hosted language model or other AI service.
- **user-content**: users post things other people see: comments, profiles,
  uploads, messages or listings.
- **webhooks**: it receives calls from another service, or sends them to its
  users.
