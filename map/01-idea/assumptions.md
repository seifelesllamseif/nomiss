---
status: in-progress
guidance: 1
---

## Decision

All four core assumptions are still unproven, by the owner's account: that agents keep the map current without being reminded, that developers want the record inside their repo, that people run `nomiss check` before a release, and that the blueprint's guidance fits projects unlike nomiss.

## Tasks

- [ ] Pick the first one to test and how (02-discovery/validation-experiments).

## Notes

The trials so far (a client brochure site, the landing page, this repo) bear on the first and fourth: agents filled and kept the map without prompting, and the blueprint needed changes for static sites and client work.

For 0.2.26 the fourth had a harder trial: three private web projects unlike nomiss (a small site, an app with payments for a client, a dashboard), about to launch. The same model looked at each twice, once asked what was missed and once filling a map, and a third agent judged the finds without knowing whose they were. The map found 79 real problems and the plain question 61. On the serious ones they were about level: 23 and 19, and earlier judges had called the four in between moderate. A first map of 23, 34 and 39 files found no fewer than one of 47, 53 and 58. One run each, so a direction and not a proof.
