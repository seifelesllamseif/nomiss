---
status: done
guidance: 1
---

## Decision

A record in your repo of everything a software project has decided, from idea to retirement, kept current by the agents building it. It is not a planner (no dates, timelines or reminders), not a tick-box checklist, not a service or an account.

## Evidence

- README.md
- Holds: Anyone on the project can say in a sentence or two what the product is for and who it serves, and it matches the written version. Checked: solo project (git log: one author over 158 commits); README.md:18-21, Cargo.toml description and map/MAP.md say the same sentence.
- Holds: Each likely technical consequence has been raised in an architecture decision, even if the decision is to defer. Checked: local-only and no account: map/06-architecture/architecture-pattern.md (one binary, files unpacked to ~/.nomiss); outside services: map/06-architecture/integrations.md; size: map/06-architecture/scalability.md (deferred with a trigger).
- Holds: The first-release scope is written separately from the vision. Checked: map/03-product-definition/mvp.md holds the first version (blueprint, format, check), separate from this step.

## Notes

- Still holds after 0.3.0: the README now says the check verifies that proof is written down, not that it is true; the product sentence is unchanged. The quick start now says the map starts with the steps that fit and grows with the project; the blueprint is still the whole life, all 195 steps.
- The licences of what nomiss is built from now travel with it (THIRD-PARTY.md, listed in Cargo.toml): a part of the package, not of the promise.
- The quick start now says nomiss tells you when a newer one is out; the promise is the same.
- Smaller libraries (Cargo.toml) change the size of the program, not the promise.
- The quick start now says how little of nomiss an agent reads and what it takes on disk; the promise is the same.
- Starting an agent from the page makes the record cheaper to keep; it is still the agent that keeps it, and nothing is a service or an account.
- Five more steps, 200 in all, each on something the blueprint barely covered; a small project gets one of them.
- Still holds: the README says beside it how small the program is and what it costs an agent.
- Still holds: only the program's size in the README changed.
- Still holds: sharing goes from the user's own computer, with no account and no service of ours.
- Still holds: only the program's size in the README changed.
- Still holds for 0.3.1: the new version number, the README opening with `npx nomiss forgot` and the measured answer, and a page test that waits better.
- Still holds: only the size limit in README.md or CONTRIBUTING.md changed.
- Still holds: the README gained a link to how the parts fit together; the promise is the same.
- Still holds: the README says that guests write their own name; the promise is the same.
- Still holds: only the address of the README's CI badge changed.
- Still holds for 0.3.3: the new version number, in Cargo.toml and in the workflow example of docs/usage.md.
- Still holds: the README names noguess for the time before there is a project; the promise is the same.
- Still holds: `forgot` finds more, and names what is installed and used by no code; the promise is the same.
- Still holds: the README names 201 steps; the promise is the same.
- Still holds: 0.3.5 adds the System page, a drawing of what a project has decided it is made of; still a record and no planner.
