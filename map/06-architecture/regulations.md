---
status: done
guidance: 1
---

## Decision

No law asks anything of the build today. An agent's reading of what nomiss is, not a lawyer's:

- Data protection: does not apply to nomiss. It runs on the user's computer, has no accounts and sends no telemetry, so nobody's data reaches the maintainer. What leaves the computer goes to others: names typed into `nomiss name` to registries, stores and social sites, the GitHub username of a commit's author to GitHub, for a picture, the fingerprint of an email a guest signs with to Gravatar, for theirs, the lines of an export in another language to the agent program the person picked and the company behind its model, and, while the map is shared, the map to its guests through a tunnel the person opens. SECURITY.md lists all of it.
- Rules for software products (the EU's Cyber Resilience Act): does not apply while nomiss is free and earns nothing. It covers open source only when it is supplied as part of a business. Selling support or a paid version, or taking more in sponsorship than nomiss costs, would need another look.
- Sector rules: none. It is a tool for developers, in no regulated field.
- Age rules: do not apply. It is not made for children and collects nothing about anyone.
- Accessibility law: does not apply to a free developer tool; the page aims for WCAG all the same (05-design/accessibility).
- Payment, consumer and tax rules: do not apply. Nothing is sold.
- Export and data location: do not apply. nomiss holds no data and contains no encryption; git and curl make its connections.

The licences of what it is built from do ask for something, their notices, and 04-planning/legal-and-compliance keeps those.

## Rationale

Each area was ruled out for a reason that can be checked, so that a change in nomiss shows which one to look at again.

Turned down, all weighed later:

- Saying only that it is a free tool and no law applies: it would hide what each answer rests on.
- Meeting the Cyber Resilience Act anyway: paperwork for a rule that does not cover it. What helps users is there without it: a private way to report a hole, checksums and provenance on npm.
- Paying a lawyer now: nothing is sold and no data is held, so little could come of being wrong.

What would reopen this: earning money with nomiss, holding data of its users, or shipping encryption of its own.

## Evidence

- SECURITY.md
- LICENSE
- https://digital-strategy.ec.europa.eu/en/policies/cra-open-source
- Holds: Every area above is marked applies or does not, with a reason. Checked: the list in the Decision against the areas in the step: data protection, sector, age, accessibility, payment with consumer and tax, export and data location, and one it does not name, rules for software products.
- Holds: Every requirement points at the step that builds it. Checked: no area applies, so no law leaves a requirement; the licences' notices are kept in 04-planning/legal-and-compliance (THIRD-PARTY.md).
- Holds: The list was checked against the markets and data in the current plan. Checked: the plan is anyone, anywhere, through GitHub, npm and Homebrew, free (04-planning/business-model). For the data, every address in the code was listed (`grep -rhoE 'https?://…' src ui/src`) and matches what SECURITY.md says nomiss contacts.

## Notes

- Still holds after 0.3.0: the daily look for a newer release reads GitHub's public list of tags and sends nothing about the user; SECURITY.md lists it, with how to turn it off.
- The libraries changed (THIRD-PARTY.md lists the new ones, under the MIT and Apache 2.0 licences); no area above does.
- An agent started from the page is the person's own program under their own account; nomiss passes it the project's map on this computer and sends nothing itself, so no area above changes.
- The fixes to starting an agent send nothing anywhere; the key a page keeps stays on this computer.
- The card that starts an agent now ignores the second half of a double click; no law is touched by it.
- The page explains what a step is and shows what each is for; it takes in and sends nothing new.
- The view that stays in place while someone answers touches no law.
- The button to the current phase and the smoother motion touch no law.
- The redrawn sheet for a new phase asks for the same three things as before.
- The path on every dialog touches no law.
- The redrawn menus touch no law.
- Exports in the project's name and a map that no longer loads again touch no law.
- Hiding phases and showing what waits touch no law.
- Words in the help and motion touch no law.
- The export window and motion between steps touch no law.
- The switch for the legend and the words for a phase that waits touch no law.
- Undo and the filter menu touch no law.
- The history stays on the user's own computer and names nobody beyond the authors already in git; it touches no law.
- Bringing a lost map back reads the project's own git history on this computer; it touches no law.
- Still holds: the icons are our own drawings; Lucide's and the brand icons are listed in the licences as before.
- Still holds: one more choice of looks is kept in the browser, nothing about the person.
- Still holds: the page suggests an agent from what is on this computer; nothing is sent or kept.
- Still holds: the round icons are our own drawings too.
- Still holds: a skill the agent opens is fetched from its public repository with git, which learns nothing about the person or the project; SECURITY.md lists it.
- Still holds: a guest's name and the last time their page asked are kept in memory until the map stops, on the user's own computer; nothing of it reaches the maintainer.
- Still holds: in Share the phases open inside the panel, below their row, and one switch lets in anyone with the link; what each may do is the same.
- Still holds: a guest is sent less than before, the map as it is now; nothing new leaves the computer.
- Still holds: notes keep the day they were taken in the step file, glass and the slider are a setting in the browser, and the picture for what you did comes from the authors the page already has; nothing new leaves the computer.
- Still holds: Move and Hand became the Settings choice with icons; nothing else changed.
- Still holds: the bend at the glass rim is drawn in the browser from the panel's own size; nothing is read or sent for it.
- Still holds: the page gained a refusal for a name already in the list and for a stop with an old link; nothing new is kept or sent.
- Still holds: SECURITY.md has one more line, on Auto; nothing new about a person is kept or sent.
- Still holds: only how a step's text is laid out on the page changed.
- Still holds: the stack was looked over and a test and the way the view moves changed; nothing new about a person is kept or sent.
- Still holds: the page shows a decision as a sentence and points, and takes more than one thing that is wrong with a step.
- Still holds: read again when Auto became the default in new maps; it adds no key, no setting from outside, no service and nothing about a person.
- Still holds: noguess is started on this computer with the folder of the project, and nothing more leaves the computer for it.
- Still holds: a guest's page also says how many changes the map has had since nomiss started, which it asked for anyway, and nothing else leaves the computer.
- Still holds: what a person says is wrong carries the name git has for them, where it said "the user". Their commits carry it already, and nothing more leaves the computer for it.
- Still holds: that someone does not know an answer, or what their project is, is written into their own map, a guest's name is kept without the signs nobody sees, and nothing more leaves the computer for either.
- Still holds: the search of the page reads the decisions it has already, in the browser; nothing more is read or sent.
- Still holds: how the page is laid out in a narrow window and where Nod may be changed; nothing more is read, kept or sent.
