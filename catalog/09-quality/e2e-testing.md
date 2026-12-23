# End-to-end testing

- **Playwright** (web, desktop): browser tests across Chromium, Firefox and WebKit, with tracing and a test generator. Fits when: most web apps. https://playwright.dev
- **Maestro** (mobile): end-to-end flows for iOS and Android apps written in YAML. Fits when: a mobile app, including React Native and Flutter. https://maestro.dev
- **Cypress** (web): browser tests that run inside the page, with a time-travel debugger. Fits when: the team already knows it. https://cypress.io
- **create-verification-skill**: an agent skill that writes a project-local skill for driving the app the way a user does, for a UI, CLI or service. Fits when: agents change the app but have no scripted way to prove it still works. https://github.com/cursor/plugins/tree/main/pstack/skills/create-verification-skill
- **Bombadil** (web): explores a web or terminal interface by itself and checks the rules you state. Fits when: bugs reach users in flows nobody wrote a test for. https://github.com/antithesishq/bombadil
