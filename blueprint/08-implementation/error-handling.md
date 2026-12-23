---
title: Error handling
version: 2
changeability: moderate
ongoing: true
depends_on: [08-implementation/frontend, 08-implementation/backend, 07-foundations/logging]
feeds: [11-production-operations/error-tracking, 09-quality/e2e-testing]
concerns: [risk, security]
---

## What breaks

A swallowed or unhandled error turns a failure into a blank screen or a fake
success, and the user's work is lost.

## Purpose

Anything that does I/O can fail. Decide what the user sees, what gets
recorded, and that nothing is left half done.

## Guidance

- Separate expected errors (shown to the user, not reported) from unexpected
  ones (a generic message, and a full report to error tracking).
- ==Never swallow an error==: handle, rethrow or report it, on purpose.
- Add error boundaries per screen and catch unhandled rejections.
- Replace the framework's and the host's default not-found and error pages
  with your own: in the product's language, direction and look, with a way
  back. A default left in place shows users another language and look.
- Where the product serves pages from its own server, keep a static error
  page that the host, proxy or CDN serves when that server is down, times out
  or is being updated: the app cannot render a page when it is the thing that
  failed.
- Say what happened and what to do next, and keep the user's input when a
  submit fails.
- Return one error shape with a stable code and no internals. Log details with
  a request id the user can quote. Do not reveal which accounts exist.
- Retry automatically only where it is safe, bounded and backed off with some
  randomness, at one place in the chain of calls and not at every layer. If it
  runs on phones, treat offline as a normal state.

## Risks

- Empty catch blocks hiding a broken flow.
- A failed fetch rendering a blank screen nobody reports.
- Internal details shown to users.
- A framework or host default error page, in the wrong language, reaching
  real users.
- Expected errors flooding error tracking, so real ones are missed.

## Deliverables

- A rule for expected versus unexpected errors, error boundaries, the
  product's own not-found and error pages, a static page for when the server
  is down, and a server error shape with codes and request ids.

## Done when

- A search finds no empty catch, or one that only logs, on an I/O path.
- With the API failing, each main screen shows a useful message and keeps the
  user's input.
- A forced server error returns no internal details and shows in error
  tracking with its request id.
- An unknown address and a forced error show the product's own pages, in its
  language, with a way back, never a framework or host default.
- Where pages come from the product's server: with that server stopped,
  visitors get the static error page.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
