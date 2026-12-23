---
status: done
guidance: 2
---

## Decision

Nothing of its own serves HTTPS: the code host, npm and the landing page's host do. The install scripts download over HTTPS and check the sha256.

## Evidence

- packaging/install.sh
- Holds: Every hostname in DNS serves a valid certificate, and plain HTTP redirects to HTTPS. Checked: vacuous: the product has no hostname of its own; map/10-deployment/dns.md has no domain recorded, and nomiss-site has no deployment config or domain (its map has no 10-deployment phase, and no hostname other than npmjs.com in src/, public/ or package.json); everything is served by github.com and npm.
- Holds: Every hostname, opened over HTTP and over HTTPS, ends at its page with no redirect loop. Checked: vacuous: no hostname of its own, as above.
- Holds: Any certificate you renew yourself has been renewed for real once, and the server served the new one. Checked: vacuous: no certificate of its own; GitHub and npm serve HTTPS.
- Holds: The database connection from production requires TLS. Checked: vacuous: no database (map/06-architecture/infrastructure.md: no servers of its own).
- Holds: Any certificate not renewed by the host has an expiry alert, tested once. Checked: vacuous: no certificate of its own.

## Notes

- Still holds: the install script still downloads over HTTPS and checks the sha256; it now gives up on a connection that stalls.
