# 13-growth: Growth and optimization

- **iteration**: Ask: how a learning becomes a change (the loop from 12 to 08).
- **onboarding**: Look: first-run screens, empty states, welcome email.
- **acquisition**: Look: SEO metadata in the server response, canonical URLs, sitemap, robots, `og:*` and `twitter:*` tags, OG image routes or files (absolute HTTPS, no redirect), a meta-tag check in CI, referral code. Ask: where do users come from, and which pages get shared?
- **answer-engines**: Look: per-bot groups in `robots.txt` (search, live answers, training), `llms.txt` and Markdown page versions, JSON-LD with `@id` and `sameAs`, dated public figures, the repo's description, topics, homepage link and README. Ask: what do assistants say about the product now? Should AI training be allowed?
- **agent-readiness**: (web, service) Look: `Link` headers to machine-readable resources, Markdown responses to `Accept: text/markdown`, Content Signals in `robots.txt`, Web Bot Auth verification, `/.well-known/api-catalog`, OAuth authorization-server and protected-resource metadata, `auth.md`, an MCP server card, A2A agent card, Agent Skills or WebMCP tools, agent payment or checkout support (x402, MPP, UCP, ACP, AP2), unknown and well-known paths that return 404 rather than the app's page, a run through an agent-readiness checker. Ask: what may agents do here: read, act for a user, or buy? Missed when agents can only scrape pages or sign in with the user's password.
- **conversion**: Ask: the step from visitor to user, and its rate.
- **performance-optimization**: Look: Core Web Vitals, image optimization, caching, the slow-query log and N+1 queries, mobile startup time and list rendering.
- **cost-optimization**: Ask: the biggest line on the bill, and is it worth it?
- **scaling**: Ask: what breaks first at ten times the users?
- **experimentation**: Look: feature flags, A/B tooling.
- **roadmap**: Ask: the next three things, and why those.
