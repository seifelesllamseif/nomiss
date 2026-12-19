---
title: Signing keys and store credentials
version: 1
changeability: hard
ongoing: true
depends_on: [10-deployment/accounts-and-access, 10-deployment/production-secrets]
feeds: [10-deployment/app-store, 11-production-operations/secret-rotation]
concerns: [security, risk, knowledge-transfer]
---

## Purpose

An app's identity is the key it is signed with. Lose it and you may never update
the app again; leak it and someone else can. Store credentials can publish in
your name. These are the hardest secrets to replace, so they need the most care
about where they live and who holds them. `n/a` without a store app.

## Guidance

- Know which keys exist. With Play App Signing, Google holds the app signing key
  and you hold an upload key: a lost upload key can be reset through Google, the
  signing key never leaves them. Without it, your key is the only one, and
  losing it means a new listing. On iOS, certificates and profiles can be
  regenerated, as long as someone has the access to do it.
- If the build service manages credentials for you (an Expo-managed keystore),
  write down that it does, and keep a backup copy in the team's vault. A managed
  key is still a key you depend on.
- Publishing credentials: the Play service account JSON and the App Store Connect
  API key (`.p8`). Record where each lives (CI secrets, build service, vault),
  who created it, its role (the least that can upload), and how to revoke and
  replace it.
- Check what goes to remote builders. They upload the project folder, and a
  keystore, `.p8` or service account file sitting in it goes too unless it is
  excluded (`.easignore`; `.gitignore` alone may not apply). Never commit them.
- At least two people can reach the keys or regenerate them. A keystore on one
  laptop is a single point of failure.
- Write how to rotate each one, and rotate the credentials a person could reach
  when they leave.

## Risks

- Losing the only signing key of an app without Play App Signing: that listing
  can never be updated.
- A service account with admin rights on the whole developer account, leaked in
  a build log or a repo.
- Certificates and push keys expiring and blocking a release at the worst moment.

## Deliverables

- A list of every signing key and store credential: what it is, where it lives,
  who can reach it, how to rotate it.
- A backup, outside the build service, of every key that cannot be regenerated.

## Done when

- A second person has produced and uploaded a store build from the documented
  credentials.
- The remote build upload has been checked and contains no key files.

## From experience

<!-- Your own incidents and near misses, first person. Agents never write here. -->
