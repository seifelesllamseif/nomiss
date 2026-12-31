---
status: done
guidance: 1
---

## Decision

No `.env` files. nomiss needs no variable to run. The ones it or its installers read are listed in docs/usage.md, Environment variables. CI holds one secret, `HOMEBREW_TAP_KEY`; npm publishes through the workflow's OIDC identity with no stored token. On a user's computer nomiss keeps one key of its own, made at random for each project in its private temp folder: the end of the link `serve` prints.

## Evidence

- .github/workflows/release.yml
- .gitignore
- docs/usage.md
- src/helpers/path.rs
- Holds: The code has no fallback from one secret to another, and no production URL as a default. Checked: `env::var` in src/ reads only NOMISS_PORT, NO_COLOR, CI, NO_UPDATE_NOTIFIER, PATH, HOME and USERPROFILE, none a secret; release.yml reads `secrets.HOMEBREW_TAP_KEY` with no fallback; the URLs hard-coded in src/install/channel.rs, src/install/release.rs, src/server/update.rs and packaging/install.sh are the public release endpoints, which have no non-production counterpart.
- Holds: Every env read in the code is in its app's env example, and every variable there is read somewhere. Checked: the table in docs/usage.md stands in for an env example, since there is no env file. `grep -rn 'env::var' src` finds NOMISS_PORT, NO_COLOR, NO_UPDATE_NOTIFIER, CI and HOME, all in it, and PATH, which the system sets; NOMISS_INSTALL_DIR and NOMISS_VERSION are read in packaging/install.sh, the first also in install.ps1.
- Holds: Starting an app with a required variable removed fails at startup, naming the variable. Checked: none is required. Without NOMISS_PORT it takes 6420; without HOME it takes the account's home folder, and where there is none `user_home` (src/helpers/path.rs) stops and says to set HOME. That last branch was read, not seen running: every account here has a home.

## Notes

- docs/usage.md gained what nomiss costs an agent; the variables are the same.
- The key in the link `serve` prints is no variable: it is made at each start and kept in the private temp folder.
- docs/usage.md gained a line on the folders an agent may open; the variables are the same.
- The live page and the look for updates changed; neither reads a new variable.
- docs/usage.md gained a line on hiding phases that wait; the variables are the same.
- docs/usage.md gained lines on undo and the filter; the variables are the same.
- docs/usage.md gained lines on the history; the variables are the same.
- docs/usage.md names 0.3.0 in the workflow example; the variables are the same.
- The usage guide only names the new number of steps; nomiss still reads no secret.
- The usage guide says when the stop hook asks again; no variable or secret is involved.
- The usage guide says setup asks about the stop hook; `init` reads whether an agent runs it from that agent's own variables, only to not ask at its terminal.
- Still holds: recovery reads no variable and no key.
- Still holds: the usage guide only says more about a lost map.
- The variables an agent sets for its commands now also tell which agent the page suggests (`recommended` in src/server/programs.rs); only whether they are set is read.
- Still holds: the usage guide has a section on skills; no variable was added.
- Still holds: the skills section says what the agent does by itself and keeps no secret.
- Still holds: sharing keeps its words for the links in memory only and reads no variable.
- Still holds: a private repository's authors are looked up through the person's own `gh`; nomiss reads no token.
- Still holds: the program gained `forgot` and `prove`, the docs a section on each and on what nomiss catches.
- tests/holes/apps/notes/.env is made up, one of the planted holes: nothing in it opens anything.
- Still holds: no new secret. More of the page's writes ask for the same key, and the changelog is read from nomiss's packed files.
- `me` on the page is the name in git's own settings, no variable; the variables are the same.
- Still holds: the docs gained what a reviewer catches, measured.
- Still holds: no new secret or variable. Stopping an agent or the server asks for the same key.
- Still holds for 0.3.1: the new version number, the README opening with `npx nomiss forgot` and the measured answer, and a page test that waits better.
- Still holds: Auto, models and alerts take no key and no setting from outside; what docs/usage.md says of it is unchanged.
- Still holds: docs/usage.md now says that docs in a project are only a hint for the agent.
- Still holds: the install script, the page's update and three jobs of release.yml can be run again after a stop halfway; no variable or secret was added.
- Still holds: the page shows a decision as a sentence and points, and takes more than one thing that is wrong with a step.
- Still holds: read again when Auto became the default in new maps; it adds no key, no setting from outside, no service and nothing about a person.
- Still holds: everyone invited shares one link now, whose random word stays in memory as before; no variable was added.
- Still holds: an export in another language takes the same key, and the agent that says it is signed in as the person; no variable or secret was added.
- Still holds: the word of a link stays in memory as before; no variable or secret was added.
- Still holds for 0.3.3: the new version number, in Cargo.toml and in the workflow example of docs/usage.md.
- Still holds: opening the idea in noguess takes the key there is; no variable or secret was added.
- Still holds: no variable or secret was added; git is asked for the name of the person as before, in one place now.
- Still holds: no variable or secret was added.
- Still holds: no variable or secret was added.
- Still holds: only an import changed; no variable or secret was added.
- Still holds: docs/usage.md counts a step more; no variable or secret was added.
- Still holds: docs/usage.md says what Suggest a stack does; no variable or secret was added.
- Still holds: docs/usage.md says how a question is answered; no variable or secret was added.
- Still holds: the System page and Draw the system add no variable and no key.
