---
title: Agent readiness
version: 1
for: [web, service]
when: [public]
changeability: moderate
ongoing: true
depends_on: [13-growth/answer-engines, 08-implementation/api, 06-architecture/authentication]
feeds: [08-implementation/api, 08-implementation/abuse-prevention, 08-implementation/payments]
concerns: [security, privacy, risk]
---

## What breaks

An agent sent to use the product finds nothing it can read or call, so it
scrapes pages, signs in as the user with their password, or sends the user
somewhere else.

## Purpose

More visits come from agents working for a person: reading, comparing, signing
in, buying. A product they can find, read and call on purpose, with the user's
consent, gets used; one they must scrape breaks and gets blocked. Being cited
in answers is 13-growth/answer-engines.

## Guidance

- Decide what agents may do: read, act for a signed-in user, or buy. Each step
  up needs its own permissions, limits and abuse checks.
- Make the machine-readable resources findable where agents look first:
  crawler rules, the sitemap, response headers that link to them, and DNS
  records where an agent discovery convention uses them.
- Serve a plain-text or Markdown version of a page when the client asks for
  one, with the same content as the page.
- If the site has search, let agents call it directly, not only through the
  page.
- State the allowed uses (search, answers, training) in the machine-readable
  signals crawlers read, alongside the per-crawler rules.
- Recognise agents by the signatures they send where they sign requests, not
  by user agent, which anyone can fake.
- List the public APIs and their descriptions at the well-known location, and
  publish the sign-in server and protected-resource metadata, so an agent gets
  the user's consent instead of their password. Say in a file agents read how
  an agent signs in and what it may do.
- If agents will act on it, offer the interfaces they use, each described where
  its convention expects it: a tool server, a card saying what your own agent
  offers other agents, skills that teach an agent the product, tools exposed
  from the page itself. Start with the ones your users' agents support.
- If agents may buy, decide which agent checkout and payment conventions to
  accept, under the same pricing, fraud and refund rules as people (see
  08-implementation/payments).
- Agents that drive a browser read the page's accessibility tree: labelled
  controls and real buttons and links serve them as they serve screen readers
  (see 09-quality/accessibility-testing).
- ==Run a real agent through the main task== and record where it got stuck; run
  an agent-readiness checker on each release.

## Risks

- Agents acting with no limit per user or key, so one runaway agent spends real
  money or reaches real data.
- An agent interface that skips the permission checks the app has.
- Discovery files that point at endpoints that no longer exist.
- An app that answers every unknown path, the well-known ones included, with
  its page and a success code, so agents find a broken file, not a missing one.
- A Markdown version that says something different from the page.

## Deliverables

- A decision on what agents may do, discovery linked from headers, Markdown
  versions of the key pages, published API and sign-in metadata, and the agent
  interfaces chosen, each tried with a real agent.

## Done when

- An agent given only the domain finds the API description, how to sign in,
  and the agent interfaces.
- An agent completes the main task with the user's consent and within its
  limits, or the gap is recorded.
- The agent-readiness checker's failures are fixed or deferred with a reason.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
