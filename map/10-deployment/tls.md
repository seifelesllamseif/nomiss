---
status: done
guidance: 1
---

## Decision

Nothing of its own serves HTTPS: the code host, npm and the landing page's host do. The install scripts download over HTTPS and check the sha256.

## Evidence

- packaging/install.sh
