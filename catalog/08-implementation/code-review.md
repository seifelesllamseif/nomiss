# Code review

- **CodeRabbit**: AI review on every pull request, with a CLI and editor plugin to review before you commit. Fits when: pull requests wait on a human reviewer, or there is none. https://coderabbit.ai
- **Claude Code `/code-review`**: a review of the current diff or a pull request from inside Claude Code. Fits when: the team already works in Claude Code. https://code.claude.com/docs
- **GitHub Copilot code review**: Copilot as a requested reviewer on GitHub pull requests. Fits when: the team is on GitHub with Copilot. https://docs.github.com/copilot
- **Greptile**: AI review that indexes the whole repository, so comments draw on code outside the diff. Fits when: a large codebase where a change breaks things far away. https://greptile.com
- **deslop**: an agent skill that removes AI-generated slop from a diff: needless comments, defensive checks, casts and style that does not match the file. Fits when: agents write most of the code and reviews keep catching the same noise. https://github.com/cursor/plugins/tree/main/cursor-team-kit/skills/deslop
- **Thermo-nuclear code quality review**: an agent skill for a deliberately harsh maintainability review: weak abstractions, giant files, growing condition chains. Fits when: a codebase is getting harder to change and a normal review is too polite. https://github.com/cursor/plugins/tree/main/cursor-team-kit/skills/thermo-nuclear-code-quality-review
