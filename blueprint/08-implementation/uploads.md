---
title: Files and uploads
version: 1
changeability: moderate
needs: [user-content]
depends_on: [06-architecture/authorization, 06-architecture/security-and-privacy, 08-implementation/api]
feeds: [09-quality/security-testing, 11-production-operations/cost, 06-architecture/personal-data]
concerns: [security, privacy, cost]
---

## What breaks

A file taken on trust can run on your server, attack whoever opens it, or show
a private document to anyone with the link.

## Purpose

A file is input nobody has read, kept for years and opened by other people.
Accepting one, storing it and handing it out each need their own check.

## Guidance

- Allow only the kinds of file the product needs, and check what the file
  really is: its name and its declared type are the sender's word.
- Limit size, count and total space per user. For archives, limit what comes
  out of them, not only what goes in.
- Store each file under a name you make up, away from what the server runs, and
  keep the user's own name only to show it.
- ==Check who is asking on every download==, as for any record. A link that
  needs no sign-in opens for whoever holds it: keep its life short, or make the
  file public on purpose.
- Serve files so a browser cannot run them as part of your site: from a
  separate address where you can, with their real type, as a download unless
  they must show.
- Work on files outside the request, with a limit on time and memory. Keep the
  libraries that open them updated; a crafted file attacks those first.
- Remove hidden details from photos others will see, such as where they were
  taken.
- If other people open the files, scan them for malware first, and let users
  report one (see 08-implementation/abuse-prevention).
- If the browser sends files straight to storage, let its permission cover one
  file of one size, and check the file after it arrives.
- Delete the file with its record and with the account, and clear out uploads
  nobody finished.
- Show progress, let a failed upload go on or start again, and say which limit
  was passed.

## Risks

- A page or script uploaded as a picture, running as your site.
- A storage folder anyone can list.
- A bill for storage and downloads nobody limited.

## Deliverables

- The allowed kinds and limits, where files live, who can open each, and how
  they are deleted.

## Done when

- A script renamed as a picture, a file over the limit and an archive that
  swells are each refused.
- A second user, and nobody signed in, cannot open the first user's private
  file by its address.
- Deleting a record or an account removes its files from storage.

## From experience

<!-- Real incidents and near misses, promoted from projects' maps. Each project's agent records its own under From experience in its map step. -->
