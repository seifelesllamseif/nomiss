---
status: done
guidance: 1
---

## Decision

No `.env` files. The product reads only `NOMISS_PORT`, `NOMISS_VERSION` and `NOMISS_INSTALL_DIR`. CI holds one secret, `HOMEBREW_TAP_KEY`; npm publishes through the workflow's OIDC identity with no stored token.

## Evidence

- .github/workflows/release.yml
- .gitignore
