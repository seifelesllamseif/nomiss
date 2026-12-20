# Tooling

- **Ponytail**: a Claude Code and Codex plugin that pushes the agent to the smallest change that works: reuse, standard library and platform features before new code or dependencies. Fits when: agents write most of the code and it keeps growing. https://github.com/DietrichGebert/ponytail
- **Playwriter**: lets an agent drive your own Chrome, signed in, through Playwright code, from a CLI or MCP. Fits when: agents need to check a page, a dashboard or a flow behind a login. https://github.com/remorses/playwriter
- **Context7**: an MCP server that gives agents current documentation for the libraries a project uses. Fits when: agents keep writing code against old versions of an API. https://github.com/upstash/context7
- **Biome** (web): one fast formatter and linter for JavaScript, TypeScript, JSON and CSS. Fits when: you want one tool instead of ESLint plus Prettier. https://biomejs.dev
- **Ruff**: a fast Python linter and formatter. Fits when: the project has Python. https://docs.astral.sh/ruff
- **migrate-oxlint-config** (web): an agent skill that moves a JavaScript or TypeScript project onto Cloudflare's Oxlint config, with a passing baseline and one commit per rule. Fits when: lint is slow, or the project has none yet. https://github.com/cloudflare/oxlint-config/tree/main/skills/migrate-oxlint-config
