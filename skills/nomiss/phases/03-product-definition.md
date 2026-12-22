# 03-product-definition: Product definition

- **vision**: Look: README intro. Ask: what it becomes if it works, and what it will never be.
- **personas**: Ask: who are the two or three kinds of user, including people with no account (email recipients, shared-link viewers)? Check them against the roles in the auth or database schema; one persona can hold several roles.
- **functional-requirements**: Look: routes, pages, API endpoints, feature flags. Write what exists; ask what is planned.
- **non-functional-requirements**: Ask: languages and RTL, accessibility level, speed, uptime, privacy obligations, supported devices. Missed when nothing is written and the app has users.
- **user-stories**: Look: issues, PR titles. Rarely worth its own file for a small project: link the tracker.
- **prioritization**: Ask: what comes first and what was cut?
- **mvp**: Look: what is actually built. Ask: what is the smallest version worth launching? Usually `key: true`.
- **scope-boundaries**: Ask: what is explicitly not in v1? Missed when scope keeps growing with no list.
- **acceptance-criteria**: Look: e2e tests, QA docs. Ask: how will you know a feature is finished?
