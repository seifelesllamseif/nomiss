# Security testing

- **crosscheck** (web, service): finds what an app forgot to secure (missing rate limits, shipped secrets, debug pages) and tests cross-user access. Fits when: a web app or API before launch. https://www.npmjs.com/package/crosschecks
- **Semgrep**: static analysis with rules for common vulnerabilities in many languages, in CI or locally. Fits when: you want a check on every pull request. https://semgrep.dev
- **OWASP ZAP** (web, service): an open-source scanner that attacks a running web app. Fits when: you want a dynamic scan of a staging site. https://www.zaproxy.org
- **GitHub Dependabot and code scanning**: alerts and pull requests for vulnerable dependencies, and CodeQL analysis. Fits when: the code is on GitHub. https://docs.github.com/code-security
- **security-audit**: Cloudflare's agent skill that audits a whole codebase with separate reviewer agents, has a fresh agent try to disprove each finding, and can review each change in CI against the audit. Fits when: before launch or after a large feature, with an agent that can start subagents; run it in a disposable container, and more than once. https://github.com/cloudflare/security-audit-skill
