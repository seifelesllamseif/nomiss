# 09-quality: Quality assurance

- **unit-testing**: Look: test files, test script, coverage config.
- **integration-testing**: Look: tests that hit a real database or API.
- **e2e-testing**: Look: Playwright, Cypress, Detox or Maestro config and specs, and the database and base URL they run against. Ask: which environment do the tests write to? Missed when the main flow has none and the project is near release, or the tests write to production.
- **functional-testing**: Ask: is there a manual test pass before release? Where is it written?
- **regression-testing**: Look: tests added with bug fixes.
- **accessibility-testing**: Look: axe or Lighthouse runs, jsx-a11y lint. Ask: tested with a keyboard and a screen reader?
- **compatibility**: Look: browserslist, minimum iOS and Android versions in the app config, `supportsTablet` and iPad layouts, Android architectures (32-bit devices). Ask: which browsers, OS versions and devices, and were they tried? RTL if the project has Arabic. Missed when nobody knows the minimum supported OS or browser.
- **performance-testing**: Look: Lighthouse scores, bundle analysis, load tests.
- **model-evaluation**: (ml) Look: eval scripts and sets, metrics per slice, a model card. Ask: what is the bar to ship, and how does the model do on the worst slice? Missed when the only number is overall accuracy on data the model saw.
- **access-control-testing**: Look: tests that sign in as two users or tenants and cross between them, `crosscheck.yaml` and its scan in CI, a saved scan report. Ask: can one user reach another's data through search, export, file links or the AI assistant, and does access end after sign-out or removal from a team? Missed when the only tests use one account, or they never run in CI.
- **security-testing**: Look: secret scanning, an access-control test with two accounts (crosscheck or similar), dependency audit in CI, a pentest report.
- **acceptance-testing**: Ask: who accepts the release (you, a client), and against what?
- **bug-triage**: Look: the issue tracker and its labels. Ask: where do bugs go?
