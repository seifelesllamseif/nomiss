---
types: [web, mobile, desktop, service, library, cli, game, ml, embedded, extension]
features: [backend, database, accounts, payments, email, notifications, llm, user-content, webhooks]
situations: [users, public, money, client, team, critical, scale]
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

- **backend**: it has code of its own on a server, run by you or by a host: API
  routes, server functions or jobs. A site served as static files is not a
  backend, even when a third party handles its forms. Accounts, payments, user
  content and webhooks imply one, so the steps that need a backend apply to
  those too.
- **database**: it keeps data of its own: in a database, a content system or
  file storage, run by you or by a host, or on the device. Accounts, payments
  and user content imply one.
- **accounts**: people or client apps sign in, or calls carry a key that says
  who is calling.
- **payments**: it takes money, pays it out or keeps count of it: one-off
  payments, subscriptions, payouts, credit or invoices.
- **email**: it sends email: sign-in links, receipts, alerts or newsletters.
- **notifications**: it sends push, SMS or in-app notifications.
- **llm**: it calls a hosted language model or other AI service.
- **user-content**: users post things other people see: comments, profiles,
  messages or listings; or they upload files, even ones only they can open.
- **webhooks**: it receives calls from another service, or sends them to its
  users.

## Situation

Types and features say what the project is; its situation says who uses it and
what hangs on it. A step with `when:` waits until one of its words is true, so
a small project starts with the steps that can hurt it now and gets the others
as it grows. A project lists what is true in `map/MAP.md`:
`situation: [users, public]`, or `situation: []` when nothing is yet. No
`situation` line means every step counts, and so does `steps: all`.

- **users**: people besides its makers use it, or will.
- **public**: strangers can find it and use it.
- **money**: it has to earn, or a business runs on it.
- **client**: someone ordered it and has to accept it.
- **team**: more than one person builds it.
- **critical**: a day down, or a day of lost data, does real harm.
- **scale**: many people use it every day.

`public`, `client` and `scale` count as `users` too.

A step waits only while the damage it prevents cannot happen, or costs nobody
but the maker some time. One that can lose a lone maker's data, keys or money
has no `when:`.
