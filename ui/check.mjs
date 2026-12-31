// Opens the page in Chrome the way `nomiss serve` shows it: no accessibility failures, usable from the keyboard, and
// nothing someone is writing gets lost. `cargo build` first, then `npm run check` here.
import assert from "node:assert/strict"
import { AsyncLocalStorage } from "node:async_hooks"
import { execFileSync, spawn, spawnSync } from "node:child_process"
import { once } from "node:events"
import { existsSync, appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { availableParallelism, tmpdir } from "node:os"
import { delimiter, join, resolve } from "node:path"
import { setTimeout as sleep } from "node:timers/promises"
import { pathToFileURL } from "node:url"
import { chromium } from "playwright-core"
import { blocks, bullets, hasWords, languageOf, sayEach, sections } from "./src/lib/text.ts"

const nomiss = resolve(import.meta.dirname, process.argv[2] ?? "../target/debug/nomiss")
const axe = join(import.meta.dirname, "node_modules/axe-core/axe.min.js")
const temp = mkdtempSync(join(tmpdir(), "nomiss-page-"))
const browser = await chromium.launch({ channel: "chrome" }), pagesOf = new AsyncLocalStorage()
/** A page of the check that asks for it, and closed with it. */
const newPage = async (options) => { const page = await browser.newPage(options); pagesOf.getStore().push(page); return page }
const running = new Set()

// Stands in for Claude Code, whose name it has: asks twice, and once it is answered keeps the answer and says it is done.
// Lines to translate it says with the language before them, but for those a file names: not at all, or only once it is gone.
mkdirSync(join(temp, "bin"))
writeFileSync(join(temp, "bin/claude"), `#!/usr/bin/env node
const { appendFileSync, existsSync, readFileSync, writeFileSync } = require("node:fs")
const told = readFileSync(0, "utf8"), again = process.argv.includes("--resume"), into = /\\nINTO: (.*)\\n\\n([^]*)/.exec(told)
if (into) {
  const lines = into[2].trim().split("\\n"), at = (name) => __dirname + "/" + into[1] + name, lost = existsSync(at(".lost")) && readFileSync(at(".lost"), "utf8")
  appendFileSync(at(".asked"), lines.join("\\n") + "\\n")
  while (existsSync(at(".hold"))) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50)
  console.log(JSON.stringify({ type: "result", is_error: false, result: lines.filter((line) => !lost || !line.includes(lost)).map((line) => line.replace(": ", ": " + (into[1] === "Arabic" ? "قال " : into[1] + " "))).join("\\n") }))
  process.exit()
}
writeFileSync(again ? "answers.txt" : "told.txt", told)
appendFileSync("args.txt", process.argv.slice(2).join(" ") + "\\n")
while (existsSync("hold") && readFileSync("args.txt", "utf8").split("\\n").length > 6) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50)
console.log(JSON.stringify({ type: "result", session_id: "s-1", is_error: false, result: again ? "People sign in by a link." : "ASK: How should people sign in?\\n- With a password\\n- With a link\\n\\nASK: How long may they stay?\\n- One day\\n- One week" }))
`, { mode: 0o755 })
writeFileSync(join(temp, "bin/codex"), "", { mode: 0o755 })
// No way in from the internet is opened by a check: the first program for it fails, the other only says an address.
writeFileSync(join(temp, "bin/cloudflared"), "#!/bin/sh\nexit 1\n", { mode: 0o755 })
writeFileSync(join(temp, "bin/ssh"), "#!/bin/sh\necho \"$@\" > \"$(dirname \"$0\")/asked\"\necho Your tunnel will expire in 60 minutes. Upgrade\necho https://quiet-river.free.pinggy.net\nexec cat\n", { mode: 0o755 })
// Claude Code runs `nomiss serve` here, so it is the one the page suggests.
const env = { ...process.env, CLAUDECODE: "1", HOME: temp, PATH: join(temp, "bin") + delimiter + process.env.PATH }

function start(dir, port = 0) {
  const run = spawn(nomiss, ["serve", dir, "--port", String(port)], { env })
  running.add(run)
  return new Promise((ok, no) => {
    run.once("error", no)
    run.once("exit", (code) => no(new Error(`nomiss serve ended with ${code}`)))
    run.stdout.once("data", (line) => ok({ run, url: /http:\S+/.exec(line)[0] }))
  })
}

/** Hears one sentence as soon as it listens: the real one needs a microphone and a network. */
function hearing() {
  window.SpeechRecognition = class {
    start() {
      setTimeout(() => this.onresult?.({ results: [Object.assign([{ transcript: "Ask about refunds" }], { isFinal: true })] }), 50)
      window.dropLine = () => { this.onerror?.({ error: "network" }); this.onend?.() }
    }
    stop() { this.onend?.() }
    abort() {}
  }
}

const STEP = "map/08-implementation/frontend.md", CARD = "[id='n:08-implementation/frontend']"
function project(name) {
  const dir = join(temp, name)
  mkdirSync(join(dir, "map/08-implementation"), { recursive: true })
  writeFileSync(join(dir, "map/MAP.md"), "---\nstage: 8\ntypes: [web]\nfeatures: []\nsituation: [users]\n---\n\n# shop\n\nSells tea.\n")
  writeFileSync(join(dir, STEP), "---\nstatus: in-progress\nguidance: 1\n---\n\n## Decision\n\nReact, with 01-idea/problem in map/01-idea/problem.md.\n\n## Tasks\n\n- [ ] Split the cart.\n")
  return dir
}

const still = (page) => page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect.getComputedTiming().endTime === Infinity))

/** A project of its own for each check, served, with a page open on it. */
async function open(name, options) {
  const dir = project(name), step = join(dir, STEP)
  const { run, url } = await start(dir)
  const page = await newPage({ viewport: { width: 1440, height: 900 }, ...options })
  await page.addInitScript(hearing)
  await page.goto(url)
  await page.locator("[data-anim]").waitFor() // on its way to the phase the project is in
  await still(page)
  return { page, run, url, dir, step, agentWrites: () => appendFileSync(step, "- [ ] An agent wrote this.\n") }
}
/** A picture of the page, where NOMISS_SHOTS names a folder for them. */
const shot = async (page, name) => { if (process.env.NOMISS_SHOTS) await page.screenshot({ path: join(process.env.NOMISS_SHOTS, `${name}.png`) }) }
/** Waits until `is` holds: only a busy computer needs that long. */
const until = async (is, what) => { for (const since = Date.now(); !(await is().catch(() => false)); await sleep(100)) assert(Date.now() - since < 30000, what) }
const button = (page, name) => page.getByRole("button", { name }).first()
/** Fingers on the glass, where each is, and which it is where that is not its place in the list. */
const touching = async (page) => { const cdp = await page.context().newCDPSession(page); return (type, ...on) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: on.map(([x, y, id], i) => ({ x, y, id: id ?? i })) }) }

/** Opens a dialog from the keyboard, looks at it, and closes it: it takes the focus, and gives it back. */
async function opened(page, name, look) {
  const dialogs = page.locator("[role=dialog]"), top = dialogs.nth(await dialogs.count())
  await button(page, name).focus()
  await page.keyboard.press("Enter")
  await top.waitFor()
  await page.waitForFunction(() => [...document.querySelectorAll("[role=dialog]")].at(-1).contains(document.activeElement)).catch(() => assert.fail(`${name} leaves the focus behind`))
  await sleep(200)
  await look?.()
  await page.keyboard.press("Escape")
  await top.waitFor({ state: "detached" })
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label") ?? document.activeElement.innerText), name, "a closed dialog gives the focus back")
}

const FOR_AXE = { reducedMotion: "reduce", bypassCSP: true } // axe is a script of ours
async function violations(page, screen, part) {
  await page.locator("[data-slot=tooltip-content]").waitFor({ state: "detached" }) // one on its way out is not part of the screen
  await sleep(250) // colours on their way are not the ones people read, and a slow computer takes longer
  await still(page)
  // Whatever can be pressed says so under the pointer, and no words are joined by a dot or a dash.
  const plain = await page.evaluate((part) => {
    const at = part ? document.querySelector(part) : document.body, seen = (e) => e.checkVisibility({ visibilityProperty: true })
    const press = "button:enabled, a[href], summary, label:has(:enabled), [role=menuitem], [role=menuitemradio], [role=option], [role=tab], [role=switch], [role=radio]"
    return [...at.querySelectorAll(press)].filter((e) => seen(e) && !e.matches("[aria-disabled=true], [data-disabled]") && getComputedStyle(e).cursor !== "pointer").map((e) => `no pointer: ${e.outerHTML.slice(0, 160)}`)
      .concat(at.innerText.split("\n").filter((line) => /·|\s[-–—]\s/.test(line)))
  }, part)
  assert.deepEqual(plain, [], screen)
  await page.addScriptTag({ path: axe })
  // skip-link takes the links between steps for skip links.
  const found = await page.evaluate((part) => axe.run(part ? [part] : document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"], rules: { "skip-link": { enabled: false } } }), part)
  assert.deepEqual(found.violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 160)} ${v.nodes[0].any[0]?.message ?? ""}`), [], screen)
}

async function noViolations(colorScheme) {
  const { page } = await open(`axe-${colorScheme}`, { colorScheme, ...FOR_AXE })
  const scan = (screen) => violations(page, screen)
  const tabs = async (screen) => {
    for (const tab of await page.getByRole("tab").all()) { await tab.click(); await sleep(200); await scan(`${screen}, ${await tab.innerText()}`) }
    await page.keyboard.press("Escape")
    await page.getByRole("dialog").waitFor({ state: "detached" })
  }
  await scan("map")
  await page.locator(CARD).click()
  await opened(page, "Dictate a note", () => scan("note"))
  await tabs("step")
  await button(page, /project overview/).click()
  await tabs("overview")
  for (const name of ["Settings", "Search", "Add phase"]) await opened(page, name, () => scan(name))
  await button(page, "Help").click()
  await page.getByRole("tab", { name: "Keys" }).click()
  await scan("help")
  await page.keyboard.press("Escape")
  await button(page, "Zoom").click()
  await page.getByRole("menu").waitFor()
  await violations(page, "a menu", "[role=menu]")
}

async function keyboard() {
  const { page } = await open("keyboard")
  for (let i = 0; i < 90; i++) {
    await page.keyboard.press("Tab")
    const look = () => page.evaluate(() => {
      const e = document.activeElement, r = e.getBoundingClientRect()
      const over = [[r.left + 4, r.top + 4], [r.right - 4, r.bottom - 4]].map(([x, y]) => document.elementFromPoint(x, y)).filter((o) => !e.contains(o)).map((o) => o?.outerHTML.slice(0, 80) ?? "outside")
      return { name: e.getAttribute("aria-label") ?? e.innerText, over, at: [r.left, r.top, r.right, r.bottom].map(Math.round), ring: getComputedStyle(e).boxShadow !== "none" }
    })
    // On a slow machine the map is still on its way there.
    let card = await look()
    for (let n = 0; n < 20 && (card.over.length || !card.ring); n++) { await sleep(100); card = await look() }
    assert.ok(!card.over.length && card.ring, `focus is hidden on ${JSON.stringify(card)}`)
  }
  for (const name of ["Search", "Settings", "Add phase", "shop, project overview"]) await opened(page, name)
  // What closes leaves the focus in what was opened since.
  await button(page, "Settings").click()
  await button(page, "Help").click()
  await page.getByRole("dialog", { name: "Settings" }).waitFor({ state: "detached" })
  const inHelp = () => page.evaluate(() => document.querySelector("[role=dialog][aria-label=Help]").contains(document.activeElement))
  await until(inHelp, "Help does not take the focus")
  await sleep(200)
  assert.ok(await inHelp(), "the focus went back to Settings")
  await page.keyboard.press("Escape")
  await page.getByRole("dialog").waitFor({ state: "detached" })
  await page.locator(CARD).focus()
  await page.keyboard.press("Enter")
  await opened(page, "Dictate a note")
  await button(page, "Close").click()
  // A step the project has not grown into is found too.
  await button(page, "Search").click()
  await page.getByRole("combobox").fill("on-call")
  assert.match(await page.getByRole("option").first().innerText(), /On-call\s+Not yet/)
}

async function writing() {
  const { page, agentWrites, dir, step } = await open("writing")
  let loads = 0
  page.on("load", () => loads++)
  await page.locator(CARD).click()
  await sleep(1500) // the server starts to watch once a page is open
  agentWrites()
  await page.getByText("An agent wrote this.").waitFor() // a change shows by itself, in what is open too
  await page.keyboard.press("Escape")

  const what = "Move every order from the old shop."
  await button(page, "Add phase").click()
  await page.getByLabel("Name").fill("Data migration")
  await page.getByLabel("What it is for").fill(what)
  writeFileSync(join(dir, "map/08-implementation/backend.md"), "---\nstatus: done\n---\n\n## Decision\n\nNone.\n")
  await page.locator("[id='n:08-implementation/backend'][aria-label*='Done']").waitFor()
  assert.equal(await page.getByLabel("What it is for").inputValue(), what, "a change leaves what someone writes")
  await page.getByRole("dialog").getByRole("button", { name: "Add phase" }).click()
  await page.locator("[id='f:data-migration']").waitFor()
  assert.ok(readFileSync(join(dir, "map/data-migration/_phase.md"), "utf8").includes(what))
  // It goes by its name: "08+" and "Phase 8.5 of 15" made it a part of the phase before it.
  writeFileSync(join(dir, "map/data-migration/orders.md"), "---\ntitle: Orders\nstatus: not-started\n---\n")
  await page.locator("[id='n:data-migration/orders']").waitFor()
  assert.equal(await page.locator("[id='f:data-migration']").getAttribute("aria-label"), "Data migration")
  await page.locator("[id='f:data-migration'] [data-title]").focus()
  await page.keyboard.press("Enter")
  await page.getByRole("dialog").getByText(/^After phase \d+ \/ /).waitFor()
  assert.match(await page.getByRole("dialog").getByRole("button", { name: /Orders/ }).last().innerText(), /^Orders/)
  // On a phone its mark stands for it, as the number does for the others: a long name leaves the step no room for its own.
  const long = "Moving every order, refund and customer over from the old shop"
  writeFileSync(join(dir, "map/data-migration/_phase.md"), `---\ntitle: ${long}\nafter: 08-implementation\n---\n\n${what}\n`)
  await page.locator(`[id='f:data-migration'][aria-label='${long}']`).waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole("dialog").getByRole("button", { name: /Orders/ }).last().click()
  const path = page.getByRole("navigation", { name: "Where you are" })
  await path.getByRole("button", { name: /^Orders, / }).waitFor()
  await still(page)
  const cut = () => path.evaluate((e) => [e, ...e.querySelectorAll(".truncate")].filter((x) => x.scrollWidth > x.clientWidth).map((x) => x.innerText))
  assert.deepEqual(await cut(), [], "the path is cut")
  await path.getByRole("button", { name: long }).click()
  await page.getByRole("dialog").getByText(/^After phase \d+ \/ /).waitFor()
  // In its own window it has more room, and one read from right to left is cut at its end.
  const arabic = "نقل كل الطلبات والعملاء والمدفوعات من المتجر القديم إلى المتجر الجديد"
  writeFileSync(join(dir, "map/data-migration/_phase.md"), `---\ntitle: ${arabic}\nafter: 08-implementation\n---\n`)
  await path.getByRole("button", { name: arabic }).waitFor()
  await still(page)
  assert.deepEqual(await cut(), [arabic])
  assert(await path.getByText(arabic).evaluate((e) => { const first = new Range(), at = e.getBoundingClientRect(); first.setStart(e.firstChild, 0); first.setEnd(e.firstChild, 1); const it = first.getBoundingClientRect(); return it.left >= at.left && it.right <= at.right + 1 }), "it is cut where it begins")
  writeFileSync(join(dir, "map/data-migration/_phase.md"), `---\ntitle: ${long}\nafter: 08-implementation\n---\n\n${what}\n`)
  await path.getByRole("button", { name: long }).waitFor()
  await page.getByRole("dialog").getByRole("button", { name: "Start an agent" }).click()
  await page.getByText(`All of ${long}`).waitFor()
  await page.keyboard.press("Escape")
  await page.setViewportSize({ width: 1440, height: 900 })

  // Words that were heard are kept when the listening breaks off, or the note cannot be saved.
  const dictate = async () => {
    await button(page, "Dictate a note").click()
    await page.getByRole("group").getByRole("button", { name: "Dictate a note" }).click()
    await page.getByText("Ask about refunds").waitFor()
  }
  await page.locator(CARD).focus() // the new phase moved it, maybe under the sidebar
  await page.keyboard.press("Enter")
  await dictate()
  await page.evaluate(() => dropLine())
  await page.getByText("Not saved: Dictation could not reach the speech service.").waitFor()
  assert.equal(await page.getByLabel("Your note").inputValue(), "Ask about refunds")
  await button(page, "Discard").click()

  await dictate()
  await page.route("**/api/note", (request) => request.fulfill({ status: 500, body: "the disk is full" }))
  await button(page, "Add note").click()
  await page.getByText("Not saved: the disk is full").waitFor()
  await page.getByLabel("Your note").fill("Ask about refunds and returns")
  await page.unroute("**/api/note")
  await button(page, "Save note").click()
  await page.getByRole("dialog").getByText("Ask about refunds and returns").first().waitFor()
  await until(async () => readFileSync(step, "utf8").includes("Ask about refunds and returns"), "the note is written") // shown before it is
  // A step nobody opened yet takes one too, and is still to decide.
  await page.keyboard.press("Escape")
  await page.locator("[id='n:08-implementation/error-handling']").focus()
  await page.keyboard.press("Enter")
  await dictate()
  const added = page.waitForFunction(() => [...document.querySelectorAll("[role=dialog]")].some((e) => e.textContent.includes("Note added"))) // for less than a second
  await button(page, "Add note").click()
  await added
  // It closes by itself once the note is saved, and the note shows the day it was taken.
  await page.getByRole("group").getByRole("button", { name: "Dictate a note" }).waitFor({ state: "detached" })
  await page.getByRole("dialog").getByText("Not decided yet").first().waitFor() // the one before may be on its way out
  const day = new Date().toLocaleDateString("sv")
  await page.getByRole("dialog").locator(`time[datetime='${day}']`).waitFor()
  assert.equal(readFileSync(join(dir, "map/08-implementation/error-handling.md"), "utf8"), `---\nstatus: not-started\n---\n\n## Notes\n\n- ${day}: Ask about refunds\n`)
  await page.keyboard.press("Escape")
  await page.locator(CARD).focus()
  await page.keyboard.press("Enter")

  await page.route("**/api/task", (request) => request.fulfill({ status: 500, body: "the disk is full" }))
  await page.getByRole("dialog").getByText("Split the cart.").click()
  await page.getByText("Not saved: the disk is full").waitFor()
  assert.equal(await page.getByRole("checkbox").first().isChecked(), false, "a tick that was not saved is taken back")

  // Skipped with one press, and back: nobody is asked why.
  const skip = join(dir, "map/13-growth/_phase.md")
  await page.keyboard.press("Escape")
  await page.locator("[id='l:13-growth']").click()
  await button(page, "Skip this phase").click()
  await button(page, "Bring back").waitFor()
  await until(async () => readFileSync(skip, "utf8") === "---\nstatus: skipped\n---\n", "the phase is skipped in the map")
  await button(page, "Bring back").click()
  await button(page, "Skip this phase").waitFor()
  await until(async () => !existsSync(skip), "the phase is as it was in the map")
  assert.equal(loads, 0, "the page never loads anew")
}

async function stopped() {
  const { page, run, url, dir } = await open("stopped")
  const away = page.getByText("The server is stopped"), { port } = new URL(url)
  // A page left from an earlier `nomiss serve` does not stop this one, and says why.
  const link = await page.evaluate(() => { const k = localStorage.getItem("nomiss-key"); localStorage.setItem("nomiss-key", "0"); return k })
  await button(page, "Stop the server").click()
  await page.getByRole("button", { name: "Stop", exact: true }).click()
  await page.getByRole("alert").getByText("This link is an old one").waitFor()
  assert.equal(await away.count(), 0)
  await page.evaluate((k) => localStorage.setItem("nomiss-key", k), link)
  await page.keyboard.press("Escape")
  await button(page, "Add phase").click()
  await page.getByLabel("Name").fill("Data migration")
  run.kill()
  await away.waitFor()
  // Another project's map at the same address is not this one: what is written here must not end up there.
  const other = await start(project("other"), port)
  await page.waitForResponse((r) => r.url().endsWith("/project"))
  await sleep(300)
  assert.ok(await away.isVisible(), "another project's map is not taken for this one")
  other.run.kill()
  await once(other.run, "exit")
  await start(dir, port)
  await away.waitFor({ state: "detached" })
  assert.equal(await page.getByLabel("Name").inputValue(), "Data migration")
}

/** Someone deletes the map while its page is open: the page says how to bring it back, keeps what is on it, and goes on. */
async function gone() {
  const { page, dir } = await open("gone", FOR_AXE), git = (...args) => execFileSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.com", ...args])
  git("init", "-q"); git("add", "."); git("commit", "-qm", "map")
  await button(page, "Add phase").click()
  await page.getByLabel("Name").fill("Data migration")
  rmSync(join(dir, "map"), { recursive: true })
  const says = page.getByText(/checkout -- map$/)
  await says.waitFor()
  // Nothing under it hears a key or a click, and it reads as the dialog it is.
  await page.getByRole("dialog", { name: "The map is gone" }).waitFor()
  for (const key of ["Escape", "Escape", "ControlOrMeta+k", "x"]) await page.keyboard.press(key)
  assert.ok(await page.evaluate(() => document.querySelector("dialog").open))
  await page.mouse.click(20, 20)
  await violations(page, "the notice", "dialog")
  git("checkout", "--", "map")
  await says.waitFor({ state: "detached" })
  assert.equal(await page.getByLabel("Name").inputValue(), "Data migration")
  assert.equal(await page.evaluate(() => document.activeElement === document.querySelector("form input")), true, "back to the field")
  assert.equal(await page.getByPlaceholder(/^Search/).count(), 0, "no search opened behind it")
  // A head with a conflict is no empty project.
  const head = readFileSync(join(dir, "map/MAP.md"), "utf8")
  writeFileSync(join(dir, "map/MAP.md"), `<<<<<<< HEAD\n${head}=======\n>>>>>>> other\n`)
  await page.getByRole("dialog", { name: "The map cannot be read" }).waitFor()
  writeFileSync(join(dir, "map/MAP.md"), head)
  await page.getByRole("dialog", { name: "The map cannot be read" }).waitFor({ state: "detached" })
}

/** An icon moves when its button is pressed, and stands as it did after; not for who asked for less motion. */
async function icons() {
  const { page } = await open("icons"), gear = page.locator("button:has-text('Settings') [data-m=turn]").first()
  // Counted from the start of each: on a busy computer it is over before the first look.
  await gear.evaluate((e) => { window.moved = 0; const animate = e.animate; e.animate = (...how) => { window.moved++; return animate.apply(e, how) } })
  const moves = () => page.evaluate(() => [window.moved, window.moved = 0][0])
  await button(page, "Settings").click()
  assert.equal(await moves(), 1)
  await still(page)
  assert.equal(await gear.evaluate((e) => getComputedStyle(e).rotate), "none")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await button(page, "Settings").click()
  assert.equal(await moves(), 0)
  // One choice for the boxes and the icons, and it is still there the next time.
  const look = () => page.evaluate(() => [getComputedStyle(document.querySelector("aside")).borderRadius, getComputedStyle(document.querySelector(".drawn path")).strokeLinecap])
  const round = await look()
  await button(page, "Settings").click()
  await page.getByRole("radio", { name: "Sharp", exact: true }).click()
  const sharp = await look()
  assert.ok(parseFloat(round[0]) > parseFloat(sharp[0]) && sharp[1] === "butt" && round[1] === "round", `${sharp} ${round}`)
  await page.reload()
  assert.deepEqual(await look(), sharp)
}

/** What people write by hand: a status nobody knows, a title that is a number, a link that is no link, words without an end. */
async function handmade() {
  const long = "x".repeat(400), { page, dir, step, url } = await open("handmade", { viewport: { width: 320, height: 700 }, ...FOR_AXE })
  const said = (text) => writeFileSync(step, `---\nstatus: ${text}\n---\n\n## Decision\n\nIt is in \`${long}\` and https://example.com/${long}.\n\n## Tasks\n\n- [ ] Split ${long}\n`)
  writeFileSync(join(dir, "map/08-implementation/Our_own.v2.md"), "---\ntitle: 2026\nstatus: done\n---\n\n## Decision\n\nx\n")
  said("Done")
  await page.goto(url.replace(/#.*/, "#%"))
  await page.reload()
  await page.locator("[id^='n:']").first().waitFor()
  await page.goto(url.replace(/#.*/, "#08-implementation/frontend"))
  const dialog = page.getByRole("dialog")
  await dialog.getByText("Cannot be read").first().waitFor()
  await dialog.getByText(/status "Done" is not one of/).first().waitFor()
  const wide = () => page.evaluate(() => [...document.querySelectorAll("[role=dialog] *")].filter((e) => !e.closest("pre, svg, .sr-only, [role=tablist]") && !e.matches(".sr-only") && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.outerHTML.slice(0, 120)))
  assert.deepEqual(await wide(), [], "long words stay in the dialog")
  await violations(page, "a file that cannot be read", "[role=dialog]")
  // A tick goes to the task it says, also when someone put one above it meanwhile.
  said("in-progress")
  const box = page.getByRole("checkbox").first()
  await page.route("**/data", (request) => request.abort())
  writeFileSync(step, readFileSync(step, "utf8").replace("- [ ] Split", "- [ ] New\n- [ ] Split"))
  await Promise.all([page.waitForResponse((r) => r.url().endsWith("/api/task")), box.evaluate((e) => e.click())])
  assert.match(readFileSync(step, "utf8"), /- \[ \] New\n- \[x\] Split/)
  await page.unroute("**/data")
  await page.getByRole("navigation", { name: "Where you are" }).getByRole("button", { name: "shop" }).click()
  await page.getByRole("tab", { name: /^Phases/ }).click()
  await page.getByRole("tab", { name: /^Phases/, selected: true }).waitFor()
  await still(page)
  assert.deepEqual(await wide(), [], "the phases fit a small phone")
}

/** The button to the project's phase is only an icon there, and says where it goes from anywhere else. */
async function going() {
  const { page } = await open("going"), go = button(page, /^Go to phase/), there = page.locator("[aria-current=location]"), words = go.getByText(/^Go to phase/)
  await there.waitFor()
  await words.waitFor({ state: "hidden" })
  await page.keyboard.press("Shift+1")
  await there.waitFor({ state: "detached" })
  await words.waitFor()
  await go.click()
  await there.waitFor()
  // It stays with what the person is at, whatever becomes of the room for it, until they move the map themselves.
  const title = page.locator("[id^='f:01-'] [data-title]"), at = async () => { await still(page); const { x, y } = await title.boundingBox(); return [Math.round(x), Math.round(y)] }, free = () => title.evaluate((e) => { const r = e.getBoundingClientRect(); return r.left > 0 && r.right < innerWidth && r.top > 64 && r.bottom < document.getElementById("above").getBoundingClientRect().top })
  const stood = await at(), comes = (to, what) => until(async () => String(await at()) === String(to), what)
  const wheels = async (from, y) => { await page.mouse.wheel(0, y); await until(async () => String(await at()) !== String(from), "the wheel moves nothing"); return at() }
  await page.setViewportSize({ width: 900, height: 620 })
  await until(free, "the phase is not where it can be seen any more")
  await page.setViewportSize({ width: 1440, height: 900 })
  await comes(stood, "it does not come back as the window grows")
  // What an offer comes to stands out on the map, and all is as it was once the card is closed.
  await page.locator("#start").click()
  const lit = () => page.locator("[data-spot] [data-lit]").evaluateAll((all) => all.map((e) => e.id))
  await until(async () => (await lit()).length > 5, "the steps it comes to do not stand out")
  await page.locator("#above > section").getByRole("button", { name: /Next step/ }).hover()
  await until(async () => (await lit()).length === 1, "the next step does not stand out")
  await still(page)
  assert.ok(await page.locator("[data-lit]").evaluate((e) => { const r = e.getBoundingClientRect(); return r.top > 64 && r.bottom < document.getElementById("above").getBoundingClientRect().top }), "the next step is under the card")
  await shot(page, "offer")
  await page.keyboard.press("Escape")
  await page.locator("[data-spot]").waitFor({ state: "detached" })
  await page.waitForFunction(() => !document.querySelector("#above > section"))
  await comes(stood, "it does not go back to where it was")
  // Moved by hand while the card was open, it goes back to where the hand left it.
  await page.locator("#start").click()
  await until(async () => (await lit()).length > 5, "the steps it comes to do not stand out")
  await page.mouse.move(1000, 300)
  const left = await wheels(stood, 60)
  await page.locator("#above > section").getByRole("button", { name: /Next step/ }).hover()
  await until(async () => (await lit()).length === 1, "the next step does not stand out")
  await page.keyboard.press("Escape")
  await page.locator("[data-spot]").waitFor({ state: "detached" })
  await page.waitForFunction(() => !document.querySelector("#above > section"))
  await sleep(300) // it may be there already, and only then go on
  await comes(left, "it goes back past where the hand moved it")
  await page.mouse.move(1000, 700)
  const moved = await wheels(left, 90)
  await page.setViewportSize({ width: 1440, height: 700 })
  await sleep(100)
  assert.deepEqual(await at(), moved, "it goes on by itself after the hand moved it")
}

/** The same path on every dialog: up to the phase and the project, beside with an arrow, down from a list. */
async function moving() {
  const { page } = await open("moving"), path = page.getByRole("navigation", { name: "Where you are" })
  const at = (title) => page.getByRole("dialog").getByRole("heading", { level: 2 }).first().filter({ hasText: title }).waitFor()
  const [first, second] = await page.locator("[id^='n:']").evaluateAll((all) => all.map((e) => e.innerText.trim()))
  await page.locator("[id^='n:']").first().click()
  await at(first)
  await page.waitForFunction(() => document.querySelector("[role=dialog]").contains(document.activeElement))
  await page.keyboard.press("ArrowRight")
  await at(second)
  await path.getByRole("button", { name: "Previous step" }).click()
  await at(first)
  await path.getByRole("button", { name: /^01 / }).click()
  await page.keyboard.press("ArrowRight") // the button that had the focus is gone
  await path.getByRole("button", { name: /project overview/ }).click()
  await path.getByRole("button", { name: "Phases" }).click()
  await page.getByRole("menuitem", { name: /Quality/ }).click()
  await at("Quality")
}

/** The map is moved from anywhere and a phase by its title, with either tool; the sidebar's button stays where it is. */
async function dragging() {
  const { page } = await open("dragging"), card = page.locator("[id^='n:']").first(), title = page.locator("[data-title]").first()
  await still(page) // it opens gliding to the project's phase
  const box = (what) => what.boundingBox(), round = ({ x, y }) => [Math.round(x), Math.round(y)]
  const drag = async (what) => {
    const { x, y } = await box(what)
    await page.mouse.move(x + 20, y + 10)
    await page.mouse.down()
    await page.mouse.move(x + 60, y + 40, { steps: 4 })
    await page.mouse.up()
  }
  for (const tool of ["v", "h"]) {
    await page.keyboard.press(tool)
    const [cardWas, titleWas] = [await box(card), await box(title)]
    await drag(card)
    assert.deepEqual(round(await box(title)), round({ x: titleWas.x + 40, y: titleWas.y + 30 }), `the whole map moves with a card (${tool})`)
    await drag(title)
    assert.deepEqual(round(await box(card)), round({ x: cardWas.x + 80, y: cardWas.y + 60 }), `a phase moves by its title (${tool})`)
    assert.equal(await page.getByRole("dialog").count(), 0, "a drag opens nothing")
  }
  await page.keyboard.press("v")
  const toggle = button(page, /^(Minimize|Expand) UI$/), stood = await box(toggle)
  await page.keyboard.press("Control+b")
  await button(page, "Expand UI").waitFor()
  await still(page)
  assert.deepEqual(await box(toggle), stood)
  await button(page, "Expand UI").click()
  await page.keyboard.press("Control+k")
  await page.getByRole("combobox").fill("theme")
  await page.keyboard.press("Enter")
  await page.locator("main > canvas:first-child").waitFor() // the rain is behind the cards
  await page.waitForFunction(() => document.documentElement.classList.contains("dark") && !document.querySelector("main > canvas"))
  await page.context().setOffline(true)
  await button(page, /^(v\d|Update to)/).click()
  await page.getByText("You are offline.", { exact: true }).waitFor() // what changed in a release can say so too
}

/** Two fingers on the map: it gets as much bigger as they part, what is between them stays there, and the one that is left moves it on. */
async function pinching() {
  const { page } = await open("pinching", { viewport: { width: 390, height: 700 }, hasTouch: true }), fingers = await touching(page)
  const [phase, other] = [1, 2].map((n) => page.locator(`[id^='f:0${n}-']`)), title = phase.locator("> [data-title]")
  const at = async (what = phase) => { await page.evaluate(() => new Promise(requestAnimationFrame)); const { x, y, width } = await what.boundingBox(); return [x, y, width] }
  const back = async () => { await button(page, /^Go to phase/).click(); await still(page) }
  const near = (a, b, what) => assert.ok(a.every((v, i) => Math.abs(v - b[i]) < 1), `${what}: ${a} and ${b}`)
  const [x, y, width] = await at(), k = 220 / 140, big = [190 - (190 - x) * k, 380 - (380 - y) * k, width * k]
  await fingers("touchStart", [120, 380])
  await fingers("touchStart", [120, 380], [260, 380])
  for (let i = 5; i <= 40; i += 5) await fingers("touchMove", [120 - i, 380], [260 + i, 380])
  near(await at(), big, "it does not go with two fingers")
  await fingers("touchMove", [110, 400], [330, 400])
  near(await at(), [big[0] + 30, big[1] + 20, big[2]], "it does not go along with both")
  await fingers("touchEnd", [110, 400])
  await fingers("touchMove", [300, 390, 1])
  near(await at(), [big[0], big[1] + 10, big[2]], "it does not go on with the one that is left")
  await fingers("touchEnd")
  assert.equal(await page.getByRole("dialog").count(), 0, "it opens what lies under the fingers")
  // One finger on its title moves a phase. With a second one it is the map again, and the phase stands where it stood.
  await back()
  const placed = () => page.evaluate(() => localStorage.getItem("nomiss-layout:/")), apart = async () => { const [[a, b, w], [c, d]] = [await at(), await at(other)]; return [(a - c) / w, (b - d) / w] }
  const box = await title.boundingBox(), [u, v] = [box.x + 40, box.y + box.height / 2], stood = await apart()
  await fingers("touchStart", [u, v])
  await fingers("touchMove", [u + 30, v + 30])
  await fingers("touchStart", [u + 30, v + 30], [u + 130, v + 230])
  await fingers("touchMove", [u + 20, v + 10], [u + 150, v + 270])
  assert.ok((await at())[2] > width * 1.1, "it does not go with two fingers, one of them on a title")
  await fingers("touchEnd")
  near(await apart(), stood, "a pinch moves a phase")
  assert.equal(await placed(), null)
  // A finger the system takes away has let go of it: what moves after that takes nothing along.
  await back()
  await fingers("touchStart", [u, v])
  await fingers("touchMove", [u + 30, v + 30])
  await at()
  await fingers("touchCancel")
  const left = await at()
  await page.mouse.move(300, 600)
  near(await at(), left, "it follows a hand that does not hold it")
  assert.ok(await placed())
}

/** The picture holds every phase in a shape that can be read; the document carries the project's name and never ours. */
async function exporting() {
  const { page } = await open("exporting")
  await page.evaluate(() => { window.print = () => { window.paper = document.getElementById("paper").textContent + document.title } })
  await button(page, "Export").click()
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("menuitem", { name: "Save as SVG" }).click()])
  const file = join(temp, "map.svg")
  await download.saveAs(file)
  const svg = readFileSync(file, "utf8"), [, width, height] = /width="([\d.]+)" height="([\d.]+)"/.exec(svg)
  const phases = await page.locator("[data-title]").count()
  assert.equal([...svg.matchAll(/font-weight="600"[^>]*>\d\d /g)].length, phases)
  assert.ok(width / height < 3, `a strip of ${width} by ${height}`)
  await button(page, "Export").click()
  await page.getByRole("menuitem", { name: "Save as PDF" }).click()
  const paper = await (await page.waitForFunction(() => window.paper)).jsonValue()
  assert.match(paper, /shop.*React, with Problem in map\/01-idea\/problem\.md\./s) // a step by its name, a path as it is
  assert.doesNotMatch(paper, /nomiss/i)
}

/** The page of the idea is a folder with a flower on it: each petal comes from the card of its step and is as full as that one is settled. A paper for each step comes out of it, and opens that. Nod does what an agent does, and noguess goes on from there. */
async function idea() {
  const part = (name, status, said) => writeFileSync(join(temp, `idea/map/01-idea/${name}.md`), `---\nstatus: ${status}\nguidance: 1\n---\n\n## Decision\n\n${said}\n`)
  mkdirSync(join(temp, "idea/map/01-idea"), { recursive: true })
  part("problem", "done", "Shops cannot take cards. Nobody told them how.")
  part("target-audience", "in-progress", "- **Small** shops\n- Cafés")
  const { page, dir } = await open("idea", { bypassCSP: true }), main = page.getByRole("main", { name: "Idea" }), dialog = page.getByRole("dialog"), world = page.locator("[class*=group\\/world]")
  const to = (name) => page.getByRole("complementary").getByRole("button", { name, exact: true }), row = (name) => main.getByRole("button", { name: new RegExp(`^${name}`) }), petal = main.locator(".petal")
  const full = () => petal.locator(".full").evaluateAll((all) => all.map((e) => +/[\d.]+/.exec(e.style.transform)[0])), is = (does) => page.locator(`.mascot[data-does="${does}"]`).waitFor()
  const agent = (...words) => spawnSync(nomiss, ["working", ...words, "--as", "claude"], { env, cwd: dir })
  // Where a petal comes from: "far" from a card, or grown where it is.
  const watch = () => { window.flown = []; const animate = Element.prototype.animate; Element.prototype.animate = function (frames, how) { if (this.matches(".petal") && frames[0]) window.flown.push(frames[0].translate ? "far" : "here"); return animate.call(this, frames, how) } }
  const flown = () => page.evaluate(() => window.flown.splice(0).join(" "))
  // What Nod thinks of by himself is up to chance: here he thinks of nothing.
  const calmly = () => { Math.random = () => 0.9 }
  for (const script of [watch, calmly]) { await page.addInitScript(script); await page.evaluate(script) }
  // Someone looks at another part of the map, with no step of the idea in it.
  await page.mouse.move(800, 400)
  await page.mouse.wheel(2400, 0)
  const stood = await world.evaluate((e) => e.style.transform)
  // The folder opens by itself, and its papers stand around it. One press shuts it, and what is in it is out of reach then.
  const papers = main.locator("[data-papers] > li"), folder = main.locator("[data-folder]"), inside = () => papers.evaluateAll((all) => all.filter((e) => { const { top, bottom } = e.getBoundingClientRect(), front = document.querySelector("[data-front]").getBoundingClientRect(); return top >= front.top - 40 && top < front.bottom }).length)
  await to("Idea").click()
  await main.getByRole("heading", { name: "shop" }).first().waitFor()
  assert.equal(await flown(), "far far far far far far far")
  await button(page, "Close the folder").waitFor()
  assert.equal(await papers.count(), 7)
  await until(async () => (await inside()) === 0, "the papers are still in the folder")
  await button(page, "Close the folder").click()
  await button(page, "Open the folder").waitFor()
  await until(async () => (await inside()) === 7, "the papers are still out")
  assert.ok(await main.locator("[data-papers]").evaluate((e) => e.inert), "what is in a shut folder can be pressed")
  await to("Lifecycle").click()
  await to("Idea").click()
  await until(async () => await folder.last().evaluate((e) => "open" in e.dataset), "it opens again")
  await until(async () => (await main.count()) === 1, "the one before is still there")
  assert.match(await flown(), /(far ?){7}$/)
  assert.deepEqual(await full(), [1, 0.5, 0, 0, 0, 0, 0])
  assert.match(await row("Problem").innerText(), /Shops cannot take cards$/)
  assert.match(await row("Target").innerText(), /Small shops, Cafés$/)
  await page.locator(CARD).waitFor({ state: "hidden" })
  await is("")
  await violations(page, "the idea")
  await shot(page, "idea")
  for (const key of ["h", "Shift+1", "Escape"]) await page.keyboard.press(key) // the map's own

  await row("Target").hover()
  await main.locator(".petal[data-lit]:nth-child(2)").waitFor()
  await row("Target").click()
  await dialog.getByRole("heading", { name: "Target audience" }).first().waitFor()
  await page.keyboard.press("Escape")
  await dialog.waitFor({ state: "detached" })
  assert.match(await page.evaluate(() => document.activeElement.innerText), /^Target audience/)
  await petal.first().click()
  await dialog.getByRole("heading", { name: "Problem" }).first().waitFor()
  await page.keyboard.press("Escape")
  await dialog.waitFor({ state: "detached" })

  agent("01-idea/value-proposition")
  await is("think")
  part("value-proposition", "in-progress", "Paid in a minute.")
  await is("write")
  // How long he is glad, by the clock of the page.
  await page.evaluate(() => {
    const him = document.querySelector(".mascot")
    let from
    window.joy = new Promise((ok) => new MutationObserver((_, look) => { if (him.dataset.does === "glad") from ??= performance.now(); else if (from) { look.disconnect(); ok(performance.now() - from) } }).observe(him, { attributes: true }))
  })
  part("value-proposition", "done", "Paid in a minute.")
  part("hard-to-copy", "in-progress", "The shops that vouch for it.")
  await is("glad")
  agent("01-idea/value-proposition") // it thinks again meanwhile, and he is glad to the end
  assert.ok(await page.evaluate(() => window.joy) > 1500, "what the agent does next cuts his joy short") // 2.6 s, of which a busy page misses the beginning
  assert.deepEqual(await full(), [1, 0.5, 0, 0, 1, 0, 0.5])
  await is("think")
  part("initial-feasibility", "done", "Two weeks of work.") // written and done in one go
  await is("glad")
  agent("--done")
  await is("")

  // Its address is known a moment after the press, and an old tab of the map is where it was.
  await page.context().route(/^http:..127.0.0.1:6410|^https:..github.com/, (route) => route.fulfill({ contentType: "text/html", body: "there" }))
  writeFileSync(join(temp, "bin/noguess"), "#!/bin/sh\necho 'noguess: http://127.0.0.1:6410/#k=0a'\nexec sleep 20\n", { mode: 0o755 })
  const leads = async () => { const [tab] = await Promise.all([page.waitForEvent("popup"), button(page, "Open in noguess").click()]); return tab }
  await (await leads()).waitForURL("http://127.0.0.1:6410/#k=0a")
  for (const [answer, url] of [[{ body: "" }, "https://github.com/seifelesllamseif/noguess"], [{ status: 400, body: "noguess: this map cannot be read" }]]) {
    await page.route("**/api/noguess", (route) => route.fulfill(answer), { times: 1 })
    const tab = await leads()
    if (url) await tab.waitForURL(url)
    else await until(async () => tab.isClosed(), "a tab that leads nowhere stays")
  }
  await page.getByText("this map cannot be read").waitFor()

  await page.reload()
  await is("")
  assert.equal(await flown(), "here here here here here here here")
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" })
  await page.setViewportSize({ width: 320, height: 640 })
  const search = async (name) => { await page.keyboard.press("Control+k"); await page.getByRole("combobox").fill(name); await page.keyboard.press("Enter") }
  await search("lifecycle")
  await page.locator(CARD).waitFor()
  assert.deepEqual([await world.evaluate((e) => e.style.transform), await page.locator("main[data-hand]").count()], [stood, 0], "the map moved behind the idea")
  await search("idea")
  await violations(page, "the idea, dark on a small phone")
  await shot(page, "idea-phone")
  assert.equal(await flown(), "")
  const fits = () => main.evaluate((e) => [e, ...e.querySelectorAll("[data-front], [data-front] *, .slip")].every((x) => x.closest("svg, .sr-only") || Math.round(x.getBoundingClientRect().right) <= innerWidth) && e.scrollWidth <= innerWidth && e.querySelector("[data-flower] svg").clientWidth > 100)
  assert.ok(await fits(), "it does not fit the screen")
  // Twice the text, as a person sets it in the browser.
  const chrome = await page.context().newCDPSession(page), text = (standard) => chrome.send("Page.setFontSizes", { fontSizes: { standard, fixed: 13 } })
  await chrome.send("Page.enable")
  await text(32)
  await shot(page, "idea-large-text")
  if (process.env.NOMISS_SHOTS) { await main.evaluate((e) => { e.scrollTop = e.querySelector("[data-front]").offsetTop }); await shot(page, "idea-large-text-front") }
  assert.ok(await fits(), "it does not fit the screen in twice the text")
  const squeezed = await page.locator("[aria-label=Tools] .slide").evaluateAll((all) => all.filter((e) => e.checkVisibility({ visibilityProperty: true }) && e.offsetWidth < e.querySelector("button").offsetWidth).map((e) => e.innerText))
  assert.deepEqual(squeezed, [], "buttons without room")
  await text(16)
  // As tall as an agent's questions, on the toolbar.
  await page.evaluate(() => { document.getElementById("above").append(Object.assign(document.createElement("div"), { id: "tall", style: "height: 300px" })) })
  await until(() => main.evaluate((e) => { e.scrollTop = 1e6; return [...e.querySelectorAll("button")].at(-1).getBoundingClientRect().bottom <= document.getElementById("above").getBoundingClientRect().top }), "a card hides the last step")
  await page.evaluate(() => document.getElementById("tall").remove())
  // A link to what is on the map leads to the map.
  await page.evaluate(() => { location.hash = "08-implementation/frontend" })
  await dialog.waitFor()
  await page.keyboard.press("Escape")
  await page.locator(CARD).waitFor()
  await search("idea")
  await main.waitFor()
  // With its phase out of the map there is no such page.
  writeFileSync(join(dir, "map/01-idea/_phase.md"), "---\nstatus: skipped\n---\n")
  await page.locator(CARD).waitFor()
  await until(async () => !(await page.getByText("Idea", { exact: true }).count()), "a way to it is left") // the search had it in its list, and is on its way out
}

/** Nod is a cat, a dot with a face or no more than a dot, as one likes. On the map he lives beside the tools, and wherever he is let go he goes back there. */
async function company() {
  const { page } = await open("company"), nod = page.locator(".mascot"), panel = page.getByRole("dialog", { name: "Settings" })
  const is = (does) => page.locator(`.mascot[data-does="${does}"]`).waitFor(), box = () => nod.locator("[data-whole]").boundingBox(), world = () => page.locator("[class*=group\\/world]").evaluate((e) => e.style.transform)
  await page.addInitScript(() => {
    Math.random = () => 0.9 // what he thinks of by himself is up to chance: here he thinks of nothing
    new MutationObserver(() => { window.greeted ||= !!document.querySelector("[data-does=hello]"); window.fell ||= !!document.querySelector("[data-does=falls]") }).observe(document, { attributes: true, childList: true, subtree: true }) // both are over soon
  })
  for (const [had, has] of [[false, 0], [true, 1]]) { // it was a switch once
    await page.evaluate((mascot) => localStorage.setItem("nomiss-prefs", JSON.stringify({ mascot })), had)
    await page.reload()
    await page.locator(CARD).waitFor()
    await (has ? nod.waitFor() : sleep(300))
    assert.equal(await nod.count(), has, `${had} was stored`)
  }
  await page.waitForFunction(() => window.greeted)
  await is("")
  const { x, y, width, height } = await box(), stood = await world()
  await page.mouse.move(x + width / 2, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(900, 300, { steps: 5 })
  await is("held")
  for (let to = 900; to > 400; to -= 70) { await page.mouse.move(to, 300); await sleep(12) }
  await page.mouse.up()
  await page.waitForFunction(() => window.fell)
  await page.locator("[aria-label=Tools] .mascot").waitFor() // seven seconds on a fast computer
  assert.equal(await world(), stood, "the map went along with him")

  // On the edge of the settings one sees what one chooses, on a phone too.
  const stands = async (on = panel) => { const [him, it] = [await box(), await on.boundingBox()]; return him.y < it.y - 10 && Math.abs(him.y + him.height - it.y) < 12 && him.x > it.x && him.x + him.width < it.x + it.width }
  const choose = async (what) => { await panel.getByRole("radio", { name: what, exact: true }).click(); await still(page) }
  for (const [name, viewport] of [["wide", { width: 1440, height: 900 }], ["phone", { width: 390, height: 844 }]]) {
    await page.setViewportSize(viewport)
    if (await button(page, "Expand UI").count()) await button(page, "Expand UI").click()
    await button(page, "Settings").click()
    await still(page)
    await choose("Dot with a face")
    await page.locator("[data-looks=dot]").waitFor()
    await until(stands, `he does not stand on the edge of the settings, ${name}`)
    await sleep(500)
    await shot(page, `company-${name}`)
    await choose("Plain dot")
    await nod.waitFor({ state: "detached" })
    await page.reload()
    await page.locator("[aria-label=Tools]").waitFor()
    await sleep(400)
    assert.equal(await nod.count(), 0, "he is there again")
    if (await button(page, "Expand UI").count()) await button(page, "Expand UI").click()
    await button(page, "Settings").click()
    await choose("Cat")
    await page.locator(".mascot:not([data-looks=dot])").waitFor()
    await page.keyboard.press("Escape")
    await panel.waitFor({ state: "detached" })
  }
  // Under the open sidebar he says nothing, as his words are over all of the page, and what he was saying is gone as it opens.
  const speaks = async () => { await page.evaluate(() => dispatchEvent(new CustomEvent("mascot", { detail: ["hello", "Can you hear me? ".repeat(12)] }))); await sleep(200); return page.locator(".says").count() } // for thirteen seconds
  assert.equal(await speaks(), 0, "his words lie over the sidebar")
  await button(page, "Minimize UI").click()
  await until(async () => await speaks() === 1, "nobody hears him")
  await button(page, "Expand UI").click()
  await until(async () => !(await page.locator(".says").count()), "what he said lies over the sidebar")
  // On a phone the filter opens where he lives: it lifts him, and he lies on nothing it offers.
  await button(page, "Minimize UI").click()
  await button(page, /^Filter/).click()
  await until(() => stands(page.getByRole("menu")), "he lies on what the filter offers")
  // On a low window a card reaches up to the bar at the top: he would stand on its buttons.
  await page.setViewportSize({ width: 320, height: 390 })
  await page.getByRole("menuitem", { name: /^Which steps fit/ }).click()
  await page.locator("#above > section").waitFor()
  await until(async () => !(await page.locator(".over .mascot").count()), "he stands on the bar at the top")
  // And where a panel is as high as the window, no strip of him is left above it. He is on his way there while it still grows, which takes a slow computer this long.
  await page.setViewportSize({ width: 1280, height: 640 })
  await button(page, "Expand UI").click()
  await sleep(600)
  await page.addStyleTag({ content: "[role=dialog] { animation-duration: 1.5s !important }" })
  await button(page, "Settings").click()
  await panel.waitFor()
  await sleep(3000)
  assert.ok((await nod.boundingBox()).y > 0, "a strip of him is left over a panel as high as the window")
}

/** The dialog shows the first page and the picture of what is chosen, and each is the button that makes it. */
async function choosing() {
  const { page } = await open("choosing")
  await page.evaluate(() => { window.print = () => { window.paper = document.getElementById("paper").textContent } })
  await button(page, "Export").click()
  await page.getByRole("menuitem", { name: "More options" }).click()
  const box = page.getByRole("dialog"), sheet = box.locator(".sheet"), seen = box.locator("img[src^='data:image/svg+xml;charset']")
  await sheet.filter({ hasText: "shop" }).waitFor()
  await box.getByRole("button", { name: /^What: / }).click()
  await box.evaluate((e) => new MutationObserver(() => { window.faded ||= !!e.querySelector(".leaving") }).observe(e, { childList: true, subtree: true })) // it is gone in a moment
  await box.getByRole("menuitemradio", { name: /^06 / }).click() // in the window, not over it
  await still(page)
  await sheet.getByText("Technology stack").waitFor()
  assert.ok(await page.evaluate(() => window.faded), "the old page is gone at once")
  assert.equal(await seen.count(), 1)
  const [w, h, outer] = await seen.evaluate((e) => [e.offsetWidth, e.offsetHeight, e.parentElement.offsetHeight])
  assert.ok(w > 50 && h <= outer, `the picture is ${w} by ${h} in ${outer}`)
  const legend = async () => />(Done|In progress|Missed|Not started)</.test(decodeURIComponent(await seen.getAttribute("src")))
  assert.ok(await legend())
  await box.getByRole("switch", { name: "Legend" }).click()
  await still(page)
  assert.ok(!await legend())
  const [download] = await Promise.all([page.waitForEvent("download"), box.getByRole("button", { name: "Save as PNG" }).click()])
  assert.match(download.suggestedFilename(), /^06 .*\.png$/)
  await box.getByRole("button", { name: "Save as PDF" }).click()
  assert.match(await (await page.waitForFunction(() => window.paper)).jsonValue(), /Technology stack/)
  // On a phone held sideways the window keeps to the screen and scrolls, and a list in it is in sight as it opens.
  await page.setViewportSize({ width: 844, height: 390 })
  const edges = (el) => el.evaluate((e) => { const { top, bottom } = e.getBoundingClientRect(); return [top, bottom].map(Math.round) }), list = page.getByRole("menu")
  await box.getByRole("button", { name: /^What: / }).click()
  await list.waitFor()
  await still(page)
  for (const el of [box, list]) { const [top, bottom] = await edges(el); assert.ok(top >= 0 && bottom <= 390, `from ${top} to ${bottom} of 390`) }
  await shot(page, "choosing-sideways")
  await page.keyboard.press("Escape")
  await list.waitFor({ state: "detached" })
  await box.evaluate((e) => { e.scrollTop = 0 })
  await box.getByRole("button", { name: "Close" }).click({ timeout: 3000 })
  // Where one pressed to open a list, a second press closes it: nothing moves under the pointer.
  await page.setViewportSize({ width: 1440, height: 900 })
  await button(page, "Add phase").click()
  await still(page)
  const after = box.getByRole("button", { name: /^After / }), said = await after.innerText(), was = await edges(after)
  await after.click()
  await list.waitFor()
  await still(page)
  await shot(page, "choosing-after")
  assert.deepEqual(await edges(after), was, "the button moved away from under the pointer")
  await page.mouse.click(...await after.evaluate((e) => { const { x, y, width, height } = e.getBoundingClientRect(); return [x + width / 2, y + height / 2] }))
  await list.waitFor({ state: "detached" })
  assert.equal(await after.innerText(), said)
}

/** What goes out speaks the language one picks, or two. Each line is asked for once, only what is shown before a file is wanted, and Stop ends it. */
async function speaking() {
  const { page } = await open("speaking", FOR_AXE), bin = (name) => join(temp, "bin", name), calls = []
  page.on("request", (request) => request.url().endsWith("/api/translate") && calls.push(request))
  const asked = (lang) => existsSync(bin(lang + ".asked")) ? readFileSync(bin(lang + ".asked"), "utf8").trim().split("\n").map((line) => line.replace(/^\d+: /, "")) : []
  await page.evaluate(() => { window.print = () => { window.paper = document.querySelector("#paper .paper").outerHTML } })
  const printed = async () => { const paper = await (await page.waitForFunction(() => window.paper)).jsonValue(); await page.evaluate(() => { window.paper = undefined; dispatchEvent(new Event("afterprint")) }); return paper }
  const menu = async (item) => { await button(page, "Export").click(); await page.getByRole("menuitem", { name: item }).click() }
  await menu("More options")
  const box = page.getByRole("dialog"), sheet = box.locator(".sheet"), pick = (name) => box.getByRole("radio", { name, exact: true }).click(), pdf = box.getByRole("button", { name: "Save as PDF" })
  const into = async (name) => { await pick("Other…"); await box.getByLabel("Which language?").fill(name); await page.keyboard.press("Enter") }
  await sheet.filter({ hasText: "shop" }).waitFor()
  assert.equal(await box.locator("[inert]").getByText("Which language do you want?").count(), 1, "a map in English asks nothing")
  assert.equal(await box.getByRole("radio", { name: "English" }).getAttribute("aria-checked"), "true")

  // The list closes from wherever one is in the window, and nothing else does.
  await pick("Other…")
  await page.keyboard.press("Tab")
  await page.keyboard.press("Tab")
  await page.keyboard.press("Escape")
  await box.getByRole("listbox").waitFor({ state: "detached" })
  assert.ok(await box.evaluate((e) => e.contains(document.activeElement)), "Escape closes more than the list")
  await page.waitForFunction(() => !document.querySelector(".leaving"))

  // Until all on the sheets is said they stay as they were, and Stop ends it.
  writeFileSync(bin("French.hold"), "")
  await into("français")
  await until(async () => asked("French").includes("Idea and opportunity"), "the names of what one sees are asked for")
  assert.ok(await pdf.isDisabled() && !asked("French").includes("Split the cart."), "the document waits until it is wanted")
  assert.equal(calls.length, 1, "a browser has six connections for all pages of a map")
  await box.getByRole("button", { name: "Stop" }).click()
  rmSync(bin("French.hold"))
  await box.getByRole("button", { name: "Translate" }).first().click()
  await sheet.getByText("French Idea and opportunity").waitFor()
  await violations(page, "export, in French")
  await shot(page, "export-french")
  const names = asked("French").length
  await pdf.click()
  assert.match(await printed(), /lang="fr".*<h4>French Decision<\/h4>.*French React, with French Problem in map\/01-idea\/problem\.md\..*French Split the cart\./s)
  await until(() => pdf.isEnabled(), "the document is done")
  const once = asked("French")
  assert.ok(once.length > names && !once.slice(names).some((line) => once.slice(names / 2, names).includes(line)), "a line is asked for once")
  await pdf.click()
  await printed()
  assert.equal(asked("French").length, once.length)

  // One that does not come is said, and nothing goes on by itself. Whoever reads from the right has all of it that way round.
  writeFileSync(bin("Arabic.lost"), "Product definition")
  await into("ar")
  await box.getByRole("alert").getByText("Some lines were not translated").waitFor()
  const tried = asked("Arabic").length
  rmSync(bin("Arabic.lost"))
  await box.getByRole("button", { name: "Translate" }).first().click()
  await sheet.locator("[dir=rtl]").getByText("قال Product definition").waitFor()
  assert.equal(asked("Arabic").length, tried + 1)
  const seen = async () => { await still(page); return decodeURIComponent(await box.locator("img[src^='data:image/svg+xml;charset']").getAttribute("src")) }
  assert.match(await seen(), /scale\(-1 1\)[^]*direction="rtl"[^>]*>01 قال Idea and opportunity</)
  await pick("Both")
  await sheet.locator(".two").waitFor()
  assert.match(await seen(), />01 Idea and opportunity<[^]*>01 قال Idea and opportunity</)
  await shot(page, "export-both")
  await page.setViewportSize({ width: 320, height: 640 })
  await violations(page, "export, in two languages on a small phone")
  await shot(page, "export-both-phone")
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.keyboard.press("Escape")
  await box.waitFor({ state: "detached" })

  // From the menu it goes out in the languages picked last: at once where all was said, else as soon as it is.
  await Promise.all([page.waitForEvent("download"), menu("Save as SVG")])
  assert.equal(await box.count(), 0)
  await menu("Save as PDF")
  assert.match(await printed(), /Split the cart\.[^]*قال Split the cart\./)
  await box.waitFor({ state: "detached" })
}

/** What a text is made of, which needs no page: only its words are said in another language, each in its place, and a language is told from its neighbours. */
async function telling() {
  const code = "```sh\n# a comment\nmake release now\n\n## no heading\n```", heard = []
  const text = `Run:\n\n${code}\n### Why\nIt is cheap\nand quick.\n\n| a | b |\n|---|---|\n| one | \`two\` |\nAfter it.\n> quoted\n+ [ ] first\n+ second\n\nAs here:\n\n    let total = price\n\nmap/MAP.md\n\n- item\n\n    more of it\n<!-- not\n\nthis -->\n\n价格是3.5美元。`
  assert.equal(sayEach(text, (line) => hasWords(line) ? (heard.push(line), `(${heard.length})`) : line), `(1)\n\n${code}\n### (2)\n(3)\n\n(4)\n|---|---|\n(5)\n(6)\n> (7)\n+ [ ] (8)\n+ (9)\n\n(10)\n\n    let total = price\n\nmap/MAP.md\n\n- (11)\n\n    (12)\n<!-- not\n\nthis -->\n\n(13)`)
  assert.deepEqual([heard[2], heard[4], heard[12]], ["It is cheap and quick.", "| one | `two` |", "价格是3.5美元。"])
  assert.deepEqual(blocks(`Text\n${code}\n### Why\nCheap.\n| a |\n|---|\nEnd:\n- one\n  goes on\n- two`).flatMap(bullets), ["Text", code, "### Why", "Cheap.", "| a |\n|---|", "End:", "- one\n  goes on", "- two"])
  assert.deepEqual(sections(`Before\n## Decision\n${code}\n## Notes\nx`), ["Before\n", "Decision", `\n${code}\n`, "Notes", "\nx"])
  for (const [lang, said] of Object.entries({
    en: "Deploy to prod. Do a dry run, to check. Add to CI. Back up to S3, do not skip.", da: "Vi gemmer ordrerne på en server, og kunden betaler hver måned.", sv: "Vi sparar beställningarna på en server och kunden betalar varje månad.",
    pt: "Usamos um servidor para guardar os pedidos. A equipa paga por mês e não há reembolso para o cliente.", es: "Usamos un servidor para guardar los pedidos. El equipo paga por mes y no hay reembolso para el cliente.",
    nl: "Wij bewaren de bestellingen op een server en de klant betaalt per maand.", de: "Wir speichern die Bestellungen auf einem Server und zahlen monatlich.", zh: "我们使用Node.js来部署服务器。价格是3.5美元，每月付款。", ja: "データはSQLite3.45に保存します。",
  })) assert.equal(languageOf(said), lang, said)
}

/** A map in another language than ours: the person is asked first, whichever way they want something out of it. */
async function asking() {
  const dir = project("asking")
  writeFileSync(join(dir, "map/MAP.md"), "---\nstage: 8\ntypes: [web]\nfeatures: []\nsituation: [users]\n---\n\n# خبز الزاوية\n\nموقع يطلب منه أهل الحي خبز الصباح.\n")
  writeFileSync(join(dir, STEP), "---\nstatus: done\nguidance: 1\n---\n\n## Decision\n\nالصفحة تفتح على خبز الغد مباشرة، والزر الكبير في الأسفل.\n\n```sh\nmake release\n\ngit push\n```\n")
  const { url } = await start(dir), page = await newPage({ viewport: { width: 1440, height: 900 }, ...FOR_AXE })
  await page.goto(url)
  await page.locator(CARD).waitFor()
  await page.evaluate(() => { navigator.clipboard.writeText = async (text) => { window.copied = text } })
  const menu = async () => { await button(page, "Export").click(); await page.getByRole("menuitem", { name: "Copy as Markdown" }).click() }
  const copied = async () => { const text = await (await page.waitForFunction(() => window.copied)).jsonValue(); await page.evaluate(() => { window.copied = undefined }); return text }
  await menu()
  const box = page.getByRole("dialog")
  await box.getByText("Which language do you want?").waitFor()
  assert.equal(await box.getByRole("radio", { name: /^(As is|Arabic|English|Both|Other…)$/ }).count(), 5)
  assert.equal(await box.getByRole("radiogroup", { name: "Language" }).locator("[aria-checked=true]").count(), 0)
  await violations(page, "export, asking")
  await shot(page, "export-asks")
  await box.getByRole("radio", { name: "English" }).click()
  assert.match(await copied(), /^# خبز الزاوية map\n[^]*### Frontend \(Done\)\n## Decision\n\nEnglish الصفحة.*\n\n```sh\nmake release\n\ngit push\n```\n/m)
  await box.waitFor({ state: "detached" })
  await menu() // not again
  assert.match(await copied(), /English الصفحة/)
  assert.equal(await box.count(), 0)
}

/** The old and the new just after `el` was pressed: how much one sees of each. All goes fifty times slower, or a slow machine sees only the end. */
const between = async (cdp, el, next) => {
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.02 })
  const seen = await el.evaluate(async (el, next) => {
    el.click()
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    const light = (e) => { if (!e?.checkVisibility()) return 0; let l = 1; for (; e; e = e.parentElement) l *= getComputedStyle(e).opacity; return l }
    const old = [...document.querySelectorAll(".leaving")]
    return [old.length ? Math.min(...old.map(light)) : light(document.querySelector("[data-slot=tabs-content][hidden]")), light([...document.querySelectorAll(next)].find((e) => !e.closest(".leaving")))]
  }, next)
  await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 })
  return seen
}

/** Wherever there are tabs, what was read fades out before the next one fades in; so does a page one moves on from. */
async function tabbing() {
  const { page } = await open("tabbing"), cdp = await page.context().newCDPSession(page)
  await cdp.send("Animation.enable")
  const fades = async (where) => {
    const tabs = page.getByRole("tab"), many = await tabs.count()
    assert.ok(many > 1, where)
    for (let i = many - 1; i >= 0; i--) {
      if (await tabs.nth(i).getAttribute("aria-selected") === "true") continue
      const [was, next] = await between(cdp, tabs.nth(i), "[data-slot=tabs-content]:not([hidden])")
      assert.ok(was > 0 && next < 1, `${where}, tab ${i + 1}: the old at ${was}, the new at ${next}`)
      await still(page)
    }
  }
  await button(page, "Help").click()
  await page.getByRole("tab").first().waitFor()
  await still(page)
  await fades("help")
  await page.keyboard.press("Escape")
  await page.getByRole("tab").first().waitFor({ state: "detached" })
  await page.locator(CARD).click()
  await page.getByRole("tab").first().waitFor()
  await still(page)
  await fades("a step")
  const path = page.getByRole("navigation", { name: "Where you are" })
  const moves = async (name) => {
    const [was, next] = await between(cdp, path.getByRole("button", { name }), "[role=dialog] [data-slot=dialog-header]")
    assert.ok(was > 0 && next < 1, `${name}: the old at ${was}, the new at ${next}`)
    await still(page)
  }
  await moves("Next step")
  await moves("Previous step")
  await moves(/^08 /)
  await moves("Next phase")
  await moves("Previous phase")
  await fades("a phase")
  await moves(/project overview/)
  await fades("the overview")
}

/** The phrase not to miss is marked on each line it stands on, wherever that is; two versions are told apart by whole words. */
async function reading() {
  const { page, dir, step } = await open("reading"), git = (...args) => execFileSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.com", ...args])
  git("init", "-q"); git("add", "."); git("commit", "-qm", "A shop")
  writeFileSync(step, readFileSync(step, "utf8").replace("React, with", "نخبز كل صباح، React with"))
  git("commit", "-qam", "Bread")
  writeFileSync(step, readFileSync(step, "utf8").replace("نخبز", "نوصل"))
  git("commit", "-qam", "Brought to the door")
  await page.goto("about:blank"); await page.goBack()
  await page.locator(CARD).click()
  await page.getByRole("tab", { name: "Guidance" }).click()
  const marked = async () => {
    await still(page)
    // Where the words begin and end, and how high they stand; and the same of the strokes.
    return page.evaluate(() => [[...document.querySelector("mark").getClientRects()].map((r) => [r.left, r.right, (r.top + r.bottom) / 2]), [...document.querySelectorAll(".strokes path")].map((e) => {
      const [a, b] = [0, e.getTotalLength()].map((n) => e.getPointAtLength(n).matrixTransform(e.getScreenCTM()))
      return [Math.min(a.x, b.x), Math.max(a.x, b.x), (a.y + b.y) / 2]
    })])
  }
  for (const width of [1100, 640]) { // on one line, then on two
    await page.setViewportSize({ width, height: 900 })
    await page.locator("mark").scrollIntoViewIfNeeded()
    let words, strokes
    await until(async () => { [words, strokes] = await marked(); return words.length === (width > 1000 ? 1 : 2) && strokes.length === words.length * 2 }, "there and back on each line")
    strokes.forEach((s, i) => s.forEach((at, k) => assert.ok(Math.abs(at - words[i >> 1][k]) < 6, `stroke ${i} at ${s}, the words at ${words[i >> 1]}`)))
  }
  await shot(page, "reading")
  await page.getByRole("tab", { name: "History" }).click()
  const said = (kind) => page.locator(`[role=tabpanel] span[class*="${kind}"]`).allInnerTexts()
  await page.getByRole("button", { name: "Compare", exact: true }).click()
  await until(async () => (await said("bg-success")).join("|") === "نوصل ", "the new word")
  assert.deepEqual(await said("line-through"), ["نخبز "])
  // What a version says otherwise opens under it, and into sight.
  await page.getByRole("button", { name: "Compare", exact: true }).click()
  await page.setViewportSize({ width: 1100, height: 440 })
  const first = page.getByRole("button", { name: "Compare with latest" }).last()
  await first.click()
  await until(async () => (await said("bg-success")).join("").startsWith("نوصل"), "what is new since the first version")
  await until(() => first.evaluate((e) => { const { top, bottom } = e.closest("section").getBoundingClientRect(); return top >= 0 && bottom <= innerHeight }), "it opens out of sight")
  // Who does not want the highlighter has it off, there and then.
  await page.setViewportSize({ width: 1100, height: 900 })
  await page.keyboard.press("Escape")
  await button(page, "Settings").click()
  await page.getByRole("switch", { name: "Highlighter" }).click()
  await page.keyboard.press("Escape")
  await page.locator(CARD).click()
  await page.getByRole("tab", { name: "Guidance" }).click()
  await page.locator(".strokes").first().waitFor({ state: "attached" })
  await until(() => page.locator(".strokes").evaluateAll((all) => all.every((e) => getComputedStyle(e).opacity === "0")), "the highlighter goes on")
}

/** A slip is taken back: with the arrow, the keys, or on the phase itself; what someone changed since stays theirs. */
async function undoing() {
  const { page, dir } = await open("undoing"), skip = join(dir, "map/03-product-definition/_phase.md")
  const phase = page.locator("[id='f:03-product-definition']"), back = phase.getByRole("button", { name: "Bring back" })
  assert.equal(await button(page, "Undo").isVisible(), false)
  await phase.locator("[data-title]").click()
  await page.getByRole("button", { name: "Skip this phase" }).click()
  await page.getByRole("button", { name: "Bring back" }).first().waitFor()
  assert.ok(existsSync(skip))
  await page.keyboard.press("ControlOrMeta+z") // the dialog is still open
  await page.getByRole("button", { name: "Skip this phase" }).waitFor()
  assert.ok(!existsSync(skip))
  await page.keyboard.press("Escape")
  await page.getByRole("dialog").waitFor({ state: "detached" })
  await button(page, "Redo").click()
  await back.waitFor()
  // Where the browser puts what it searches for: beside the sidebar, not under it.
  assert.ok(await back.evaluate((e) => { e.scrollIntoView({ block: "start", inline: "start" }); return e.getBoundingClientRect().left >= document.querySelector("aside").getBoundingClientRect().right }))
  await back.click()
  await back.waitFor({ state: "detached" })
  assert.ok(!existsSync(skip))
  await button(page, "Undo").click()
  await back.waitFor()
  appendFileSync(skip, "Sold through a partner.\n")
  await button(page, "Undo").click()
  await page.getByText("map/03-product-definition/_phase.md was changed after that").waitFor()
  assert.match(readFileSync(skip, "utf8"), /partner/)
  // All of it is in the history, with what an agent does while it is open.
  await button(page, /project overview$/).click()
  await page.getByRole("tab", { name: "History" }).click()
  const lines = page.getByRole("tabpanel").getByRole("listitem")
  await lines.first().waitFor()
  assert.match(await lines.first().innerText(), /Undid: Bring back Product definition\s+You/)
  spawnSync(nomiss, ["working", "take a refund back", "--as", "claude", dir], { env })
  await lines.filter({ hasText: /Take a refund back\s*Claude Code/i }).waitFor()
}

/** While nothing is built and no stack is written, an agent can be asked for one: it is told how, and ends with that step. */
async function suggesting(viewport = { width: 1440, height: 900 }) {
  const stack = "06-architecture/technology-selection", { page, dir } = await open(`suggesting-${viewport.width}`, { viewport, ...FOR_AXE })
  const card = page.locator("#above > section"), offer = card.getByRole("button", { name: "Suggest a stack" })
  await page.locator("#start").click()
  await card.getByRole("button", { name: /Next step/ }).waitFor()
  assert.equal(await offer.count(), 0, "a project that is being built is offered a stack")
  writeFileSync(join(dir, "map/MAP.md"), "---\nstage: 1\ntypes: [web]\nfeatures: []\nsituation: []\n---\n\n# shop\n\nSells tea.\n")
  await offer.waitFor()
  await violations(page, "a stack to suggest", ABOVE)
  await shot(page, `suggest-a-stack-${viewport.width}`)
  // One that is written leaves nothing to suggest.
  const file = join(dir, `map/${stack}.md`)
  mkdirSync(join(dir, "map/06-architecture"))
  writeFileSync(file, "---\nstatus: in-progress\nstack: [Astro]\n---\n\n## Decision\n\nAstro, for pages that only inform.\n")
  await offer.waitFor({ state: "detached" })
  rmSync(file)
  await press(page, "Suggest a stack")
  await page.getByText("Which agent should do it?").waitFor()
  const asked = page.waitForRequest("**/api/run")
  await press(page, /for code/)
  const { steps, then } = (await asked).postDataJSON()
  assert.deepEqual([steps, then || []], [[stack], []], "it goes on to other steps")
  await until(async () => existsSync(join(dir, "told.txt")), "no agent was started")
  const told = readFileSync(join(dir, "told.txt"), "utf8")
  assert(told.includes(`Finish one step of this project's nomiss map: ${stack}`) && told.includes("## Suggest a stack"), "the agent is not told how to suggest one")
}

/** The System page: what four headings hold in the architecture steps is drawn, as a picture where there is room and as a list on a phone. A part says what it needs and opens the step that says so, and until a step has those lines an agent is offered to write them. */
async function system(viewport = { width: 1440, height: 900 }) {
  const pattern = "06-architecture/architecture-pattern", data = "06-architecture/database-design", { page, dir } = await open(`system-${viewport.width}`, { viewport, ...FOR_AXE })
  const wide = viewport.width > 767, main = page.getByRole("main", { name: "System" }), dialog = page.getByRole("dialog"), card = page.locator("#above > section"), offer = card.getByRole("button", { name: "Draw the system" })
  const row = page.getByRole("complementary").getByRole("button", { name: "System", exact: true }), part = (name) => main.getByRole("button", { name: new RegExp(`^${name}`) })
  const write = (step, lines) => writeFileSync(join(dir, `map/${step}.md`), `---\nstatus: in-progress\nguidance: 1\n---\n\n## Decision\n\nAs drawn.\n${lines}`)
  const opens = async (it, title) => {
    await it.click()
    await dialog.getByRole("heading", { name: title }).first().waitFor()
    await page.keyboard.press("Escape")
    await dialog.waitFor({ state: "detached" })
    await main.waitFor()
  }
  writeFileSync(join(dir, "map/MAP.md"), "---\nstage: 8\ntypes: [web]\nfeatures: [database]\nsituation: [users]\n---\n\n# shop\n\nSells tea.\n")
  mkdirSync(join(dir, "map/06-architecture"))
  write(pattern, "")
  if (!wide) await button(page, "Expand UI").click()
  await page.getByRole("complementary").getByRole("button", { name: "Lifecycle", exact: true }).waitFor()
  assert.equal(await row.count(), 0, "a page for a system that no step describes")
  // Search is named by a need alone and Line by what belongs to what: both are drawn all the same.
  write(pattern, "\n## Parts\n\n- Shop, web, Astro: where people buy\n- App, mobile: where people order\n- Orders, database, Supabase: keeps every order\n- Payments, not ours: takes the money\n\n## Needs\n\n- Shop > Orders: places an order\n- App > Orders: places an order\n- Orders > Payments: asks for the charge\n- Payments > Orders, later: says it is paid\n- Shop > Search: finds a tea\n")
  write(data, "\n## Remembers\n\n- Customer, personal: name, phone\n- Order: when, total\n\n## Belongs\n\n- Order > Customer\n- Line > Order: is in\n")
  await row.click()
  await main.waitFor()
  await still(page)
  if (wide) {
    await main.getByText("5 parts, 3 things kept").waitFor()
    assert.deepEqual(await Promise.all([".face", ".bar", ".tile", ".kept", ".cord.draws", ".cord.later"].map((kind) => main.locator(kind).count())), [2, 2, 1, 3, 4, 2], "faces, machines, what is not ours, what is kept, cords that wait and cords that hear back later, the one of the legend with them")
    await part("Shop, Astro: where people buy. needs Orders: places an order. needs Search: finds a tea$").waitFor()
    await part("Payments: takes the money. answers Orders later: says it is paid$").waitFor()
    await main.getByText("Not chosen yet").waitFor()
    const boxes = await main.locator(".face, .bar, .tile, .kept, .words").evaluateAll((all) => all.map((e) => { const { left, top, right, bottom } = e.getBoundingClientRect(); return [left, top, right, bottom] }))
    assert.ok(boxes.every(([l, t, r, b], i) => boxes.every(([l2, t2, r2, b2], j) => i >= j || r <= l2 || r2 <= l || b <= t2 || b2 <= t)), "two things of the drawing stand on each other")
    assert.ok(await main.evaluate((e) => e.scrollWidth <= e.clientWidth), "a small system does not fit the window")
    await violations(page, "the system")
    await shot(page, "system")
    // What a part has to do with is lit while the pointer is on it.
    await part("Orders").hover()
    await until(async () => (await main.locator(".cord[data-lit]").count()) === 4, "the cords of Orders are not lit")
    await page.mouse.move(5, 5)
    await until(async () => (await main.locator("[data-lit]").count()) === 0, "they stay lit")
    await opens(part("Orders"), "Architecture pattern")
    assert.match(await page.evaluate(() => document.activeElement.innerText), /^Orders/, "a closed step gives the focus back")
    await opens(part("Customer\\s+personal data"), "Database design")
    // A line an agent adds is drawn the moment it is written.
    appendFileSync(join(dir, `map/${pattern}.md`), "- App > Payments: pays\n")
    await until(async () => (await main.locator(".cord.draws").count()) === 5, "a new need is not drawn")
    // Lines written carelessly are drawn all the same, with nothing left without a place or a size: a name twice or missing, a need of itself, needs in a ring and in a chain, something kept outside and twice, things that belong to each other.
    const errors = []
    page.on("pageerror", (error) => errors.push(String(error)))
    const sound = async (says, what) => {
      await main.getByText(says).waitFor()
      await still(page)
      assert.deepEqual(errors, [], what)
      assert.ok(await main.evaluate((e) => [...e.querySelectorAll(".sys path")].every((path) => !/NaN|Infinity|undefined/.test(path.getAttribute("d")))
        && [...e.querySelectorAll(".sys :is(.face, .bar, .tile, .kept, .words)")].every((it) => { const { width, height, left, top } = it.getBoundingClientRect(); return [left, top].every(Number.isFinite) && width > 0 && height > 0 })), what)
    }
    write(data, `\n## Remembers\n\n- Card, in Payments, personal: number\n- Card: twice\n- Order: ${"something long that is kept, ".repeat(12)}\n\n## Belongs\n\n- Order > Card\n- Card > Order\n- Order > Order\n`)
    write(pattern, "\n## Parts\n\n- Shop, web: where people buy\n- shop, mobile: the same name again\n- , service: no name\n- Orders, database\n- Payments, not ours\n- Mail, not ours\n\n## Needs\n\n- Shop > Shop: itself\n- Shop > Orders > Payments: a chain\n- Orders > Shop: back again\n- Payments > Mail: not ours to not ours\n- > Orders: from nothing\n- Orders >\n")
    await sound("4 parts, 2 things kept", "carelessly written")
    assert.deepEqual(await Promise.all([".face", ".bar", ".cord.draws", ".kept"].map((kind) => main.locator(kind).count())), [1, 1, 4, 1], "one of each name, a cord for each pair of a chain and none to itself, and a card only under what is ours")
    await main.locator(".sys").getByText("Keeps Card").waitFor()
    write(pattern, "\n## Parts\n\n- Payments, not ours\n- Mail, not ours\n\n## Needs\n\n- Payments > Mail: sends a receipt\n")
    await sound("2 parts, 2 things kept", "nothing of ours")
    // A system far larger than any drawing suits, every part needing the three after it, is drawn without a wait.
    write(pattern, `\n## Parts\n\n${Array.from({ length: 40 }, (_, i) => `- s${i}, service`).join("\n")}\n\n## Needs\n\n${Array.from({ length: 37 }, (_, i) => `- s${i} > s${i + 1} > s${i + 3}\n- s${i} > s${i + 2}`).join("\n")}\n`)
    await sound("41 parts, 2 things kept", "a very large system") // with the one that keeps the card, which no line of its own names any more
    // More than a line of cards hangs small, in columns under the part that keeps them. What one is tied to shows while it is held, and all it keeps is said above its column.
    write(pattern, "\n## Parts\n\n- Shop, web: where people buy\n- Orders, database\n- Cache, database\n- Queue, service\n\n## Needs\n\n- Shop > Orders\n- Shop > Cache\n- Shop > Queue\n- Cache > Queue, later: something long that is said between the two of them\n")
    write(data, `\n## Remembers\n\n${Array.from({ length: 20 }, (_, i) => `- T${i}: ${Array.from({ length: i % 9 + 1 }, (_, n) => `kept ${n}`).join(", ")}`).join("\n")}\n- Seen, in Cache: when\n\n## Belongs\n\n- T1 > T0\n- T2 > T0: is one\n- T19 > T0\n- Seen > T0\n- T7 > T1\n`)
    await sound("4 parts, 21 things kept", "many things kept")
    assert.deepEqual(await Promise.all([".kept.small", ".kept:not(.small)", ".loose", ".note"].map((kind) => main.locator(kind).count())), [21, 0, 5, 0], "small cards, whole ones, the threads between them and what one says of itself")
    const [[l0, t0, r0, b0], ...small] = await main.locator(".folder, .kept").evaluateAll((all) => all.map((e) => { const { left, top, right, bottom } = e.getBoundingClientRect(); return [left, top, right, bottom] }))
    assert.ok(small.every(([l, t, r, b], i) => l >= l0 && t >= t0 && r <= r0 && b <= b0 && small.every(([l2, t2, r2, b2], j) => i >= j || r <= l2 || r2 <= l || b <= t2 || b2 <= t)), "small cards stand on each other, or outside the folder")
    const shown = (kind) => main.locator(kind).evaluateAll((all) => all.filter((e) => getComputedStyle(e).opacity === "1").length)
    assert.equal(await shown(".loose"), 0, "a thread between small cards shows with nothing held")
    await violations(page, "the system, with many things kept")
    await part("T0\\s").hover()
    await until(async () => (await shown(".loose")) === 4 && (await main.locator(".kept[data-lit]").count()) === 5, "what T0 is tied to is not lit")
    assert.match(await main.locator(".note").innerText(), /^T0 Kept 0$/)
    await part("T1\\s").focus()
    await until(async () => /^T1 belongs to T0\. Kept 0, kept 1$/.test(await main.locator(".note").innerText()), "a card held by the keyboard does not say what it is tied to")
    await page.mouse.move(5, 5)
    await page.evaluate(() => document.activeElement.blur())
    await until(async () => (await main.locator("[data-lit], .note").count()) === 0, "it stays held")
    // Words with no room between two parts wait, whole, until one of the two is pointed at.
    const tucked = main.locator(".words.tucked")
    assert.deepEqual([await tucked.count(), await shown(".words.tucked")], [1, 0], "words without room show cut")
    await part("Queue").hover()
    await until(async () => (await shown(".words.tucked")) === 1, "they do not show when their part is pointed at")
    assert.ok(await tucked.evaluate((e) => e.scrollWidth <= e.clientWidth), "and are cut then")
    await page.mouse.move(5, 5)
  } else {
    const rows = main.getByRole("listitem")
    assert.equal(await rows.count(), 8, "the parts, and what is kept")
    assert.ok(await main.locator(".sys").isHidden(), "the drawing is squeezed into a phone")
    assert.match(await rows.nth(5).innerText(), /^Customer\s+Personal data\s+name, phone$/i)
    assert.match(await rows.nth(7).innerText(), /^Line\s+is in Order$/i)
    assert.match(await rows.first().innerText(), /^Shop\s+Astro\s+where people buy\s+Needs Orders: places an order\s+Needs Search: finds a tea$/i)
    assert.match(await rows.nth(2).innerText(), /Keeps Customer, Order, Line$/)
    assert.match(await rows.nth(3).innerText(), /^Payments\s+Not ours\s+takes the money\s+Answers Orders later: says it is paid$/i)
    await violations(page, "the system, on a phone")
    await shot(page, "system-phone")
    await opens(part("Orders"), "Architecture pattern")
  }
  // With its lines gone the page goes with them, and an agent is offered to write them: the parts first, then what is kept.
  await page.locator("#start").click()
  await card.getByRole("button", { name: /Next step/ }).waitFor()
  assert.equal(await offer.count(), 0, "a system that is drawn is offered to be drawn")
  write(pattern, "")
  write(data, "")
  await main.waitFor({ state: "detached" })
  await press(page, "Draw the system")
  await page.getByText("Which agent should do it?").waitFor()
  const asked = page.waitForRequest("**/api/run")
  await press(page, /for code/)
  assert.deepEqual((await asked).postDataJSON().steps, [pattern, data])
  await until(async () => existsSync(join(dir, "told.txt")), "no agent was started")
  assert(readFileSync(join(dir, "told.txt"), "utf8").includes("## Draw the system"), "the agent is not told how to write the parts")
}

/** What waits is a look away: a phase says which of its steps do, and those with nothing else can be hidden and stay so. */
async function waiting() {
  const { page, dir } = await open("waiting", { reducedMotion: "reduce", bypassCSP: true })
  writeFileSync(join(dir, "map/MAP.md"), "---\nstage: 1\ntypes: [web]\nfeatures: []\nsituation: []\nsteps: fit\n---\n\n# shop\n\nSells tea.\n")
  const phases = page.locator("section[id^='f:']"), eye = (word) => button(page, new RegExp(`^${word} \\d+ not yet phases$`))
  await eye("Hide").waitFor()
  const all = await phases.count(), many = Number(/\d+/.exec(await eye("Hide").getAttribute("aria-label"))[0])
  await button(page, /^Go to phase/).click()
  await still(page)
  const pile = page.locator("[id='f:02-discovery']").getByRole("button", { name: /not yet$/ }), list = page.locator("[id='f:02-discovery'] [id^='n:']")
  await pile.click()
  await list.first().waitFor()
  assert.equal(`${await list.count()} not yet`, await pile.innerText())
  await violations(page, "the steps that wait", "[id='f:02-discovery']")
  const name = await list.first().innerText()
  await list.first().click()
  await page.getByRole("dialog").getByRole("heading", { name }).first().waitFor()
  await page.getByRole("navigation", { name: "Where you are" }).getByRole("button", { name: /^02 / }).click()
  await page.getByRole("dialog").getByText(/Phase 2 of \d+ \/ \d+ not yet/).waitFor() // and not "0 of 0 settled"
  await page.getByRole("tab", { name: /^Not yet/, selected: true }).waitFor()
  await page.keyboard.press("Escape")
  await page.getByRole("dialog").waitFor({ state: "detached" })
  await eye("Hide").click()
  assert.equal(await phases.count(), all - many)
  await page.waitForFunction(() => !document.querySelector(".leaving"))
  assert.equal(await page.locator("path.flow-line").count(), all - many - 1, "the arrows join what is left")
  await page.reload()
  await eye("Show").waitFor()
  assert.equal(await phases.count(), all - many, "hidden after a visit too")
  await eye("Show").click()
  assert.equal(await phases.count(), all)
}

/** Only the page's own scripts run, here and in the copy someone downloads. */
async function scripts() {
  const { page } = await open("scripts")
  const foreign = async (on, where) => {
    await on.evaluate(() => document.body.insertAdjacentHTML("beforeend", "<img src=x onerror='window.ran = 1'>"))
    await sleep(300)
    assert.equal(await on.evaluate(() => window.ran), undefined, `a script that is not ours runs in ${where}`)
  }
  await foreign(page, "the page")
  await button(page, "Export").click()
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("menuitem", { name: "Download the page as HTML" }).click()])
  const file = join(temp, "copy.html")
  await download.saveAs(file)
  // A copy is for someone else: the map as it is, and nothing of what it said before.
  assert((await page.evaluate(() => fetch("/data").then((r) => r.text()))).includes('"subject":"Not committed yet"'), "the page itself has the map's past")
  assert(!readFileSync(file, "utf8").includes('"subject":'), "a downloaded copy has the map's past")
  const copy = await newPage()
  await copy.goto(pathToFileURL(file).href)
  await copy.locator("[data-hit]").first().waitFor()
  await foreign(copy, "a downloaded copy")
  assert.equal(await copy.getByText("noguess").count(), 0, "a copy opens a program here")
}

/** A row or a button of the card above the toolbar. It takes no answer in its first moment, which may be a second click. */
async function press(page, name) { const it = page.locator("#above > section").getByRole("button", { name }).first(); await it.waitFor(); await sleep(350); await it.click() }

const ABOVE = "#above" // the map behind it is looked at on its own, and is partly covered here
const ASKS = "[role=dialog]" // what an agent asks has the whole window
/** Presses a button of that window, once it takes a press. */
async function answer(page, name) { const it = page.locator(ASKS).getByRole("button", { name }).first(); await it.waitFor(); await sleep(350); await it.click() }
/** An agent is started in the one card, asks with the whole window to itself and is answered there; which one is asked once and never assumed. */
async function agents(colorScheme, viewport) {
  const { page, dir } = await open(`agents-${colorScheme}`, { colorScheme, viewport, ...FOR_AXE })
  const card = page.locator("#above > section"), main = page.locator("#start")
  // A page left from an earlier `nomiss serve` says so before it asks anything.
  const link = await page.evaluate(() => { const k = localStorage.getItem("nomiss-key"); localStorage.setItem("nomiss-key", "0"); return k })
  await main.click()
  await page.getByText("This link is an old one").waitFor()
  await violations(page, "an old link", ABOVE)
  await page.evaluate((k) => localStorage.setItem("nomiss-key", k), link)
  await press(page, "Close")
  await main.click()
  await card.getByRole("button", { name: /Next step/ }).waitFor()
  await violations(page, "what to start", ABOVE)
  await sleep(350)
  await page.keyboard.press("Escape")
  await card.waitFor({ state: "detached" })
  assert.equal(await page.evaluate(() => document.activeElement.id), "start", "a closed card gives the focus back")
  await main.click()
  await card.waitFor()
  await sleep(350)
  // A slow double click: its second half comes when the next card is there.
  await card.getByRole("button", { name: /Next step/ }).click()
  await sleep(400)
  await page.mouse.down({ clickCount: 2 })
  await page.mouse.up({ clickCount: 2 })
  await page.getByText("Which agent should do it?").waitFor()
  await violations(page, "which agent", ABOVE)
  assert.throws(() => readFileSync(join(dir, "told.txt")), "no agent starts before one is named")
  // Which one, and on which model, are one step: a press shows the models of another one.
  const agent = card.getByRole("radiogroup", { name: "Agent" })
  // Whatever else this computer has comes between them.
  const named = await agent.getByRole("radio").allInnerTexts()
  assert.deepEqual([...named.slice(0, 2), named.at(-1)], ["Claude Code", "Codex", "Another one"])
  await agent.getByRole("radio", { name: "Codex" }).click()
  await card.getByText("As set in Codex").waitFor()
  await violations(page, "the models of another agent", ABOVE)
  await shot(page, `agent-${colorScheme}`)
  await agent.getByRole("radio", { name: "Claude Code" }).click()
  await press(page, /for code/)
  await page.getByText("How should people sign in?").waitFor()
  // It has the whole window, whatever its size, and nothing in it is wider or says a label in two lines.
  const ask = page.getByRole("dialog", { name: "Claude Code asks you" })
  const fits = async (what) => {
    await still(page)
    assert.deepEqual(await ask.evaluate((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height] }), [0, 0, viewport.width, viewport.height], `${what}: the question has the window to itself`)
    assert.deepEqual(await ask.evaluate((e) => {
      const lines = (n) => { const range = document.createRange(); range.selectNodeContents(n); return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size }
      const texts = (bar) => { const walk = document.createTreeWalker(bar, NodeFilter.SHOW_TEXT), all = []; for (let n; (n = walk.nextNode());) all.push(n); return all }
      return [...e.querySelectorAll("header, footer")].flatMap(texts).filter((n) => lines(n) > 1).map((n) => n.data)
        .concat([...e.querySelectorAll("*")].filter((c) => c.checkVisibility() && c.getBoundingClientRect().right > innerWidth + 0.5).map((c) => c.outerHTML.slice(0, 120)))
    }), [], `${what}: a label takes two lines, or something is wider than the window`)
  }
  await fits("a question")
  assert.equal(await ask.evaluate((e) => document.getElementById(e.getAttribute("aria-describedby"))?.textContent), "How should people sign in?", "the window does not say what is asked to whoever hears it")
  // He is with the question where there is room for him, and under the window on a phone: none of him is left over it.
  await until(async () => !(await page.locator(".over .mascot").count()) && (await ask.locator(".mascot").count()) === +(viewport.width >= 640), "the mascot is over a question, or not with it")
  await violations(page, "a question", ASKS)
  await shot(page, `question-${colorScheme}`)
  await sleep(350)
  // A press marks an answer and sends nothing: Enter on it does, or the button at the end.
  await page.keyboard.press("2")
  await ask.getByRole("button", { name: "With a link", pressed: true }).waitFor()
  await sleep(400)
  assert.equal(await page.getByText("How long may they stay?").count(), 0, "a marked answer went out by itself")
  await page.keyboard.press("Enter")
  await page.getByText("How long may they stay?").waitFor()
  await page.reload()
  await page.getByText("How long may they stay?").waitFor() // what was answered lives through a reload
  await fits("the second question")
  // Put away, it waits in one line above the toolbar, and comes back as it was.
  await answer(page, "Answer later")
  await ask.waitFor({ state: "detached" })
  await violations(page, "a question that waits", ABOVE)
  await shot(page, `question-waits-${colorScheme}`)
  assert.equal(await page.evaluate(() => document.activeElement.innerText), "Answer", "a question put away leaves the focus behind")
  await page.keyboard.press("Enter")
  await page.getByText("How long may they stay?").waitFor()
  // Escape puts a field away and leaves the window, then the window itself.
  await answer(page, "Something else")
  await page.getByLabel("In your own words").fill("Two days")
  await page.keyboard.press("Escape")
  await page.getByLabel("In your own words").waitFor({ state: "detached" })
  await sleep(300)
  assert.ok(await ask.isVisible(), "Escape in a field closes the question")
  await page.keyboard.press("Escape")
  await ask.waitFor({ state: "detached" })
  await press(page, "Answer")
  await answer(page, "Something else")
  await page.getByLabel("In your own words").fill("Three days")
  await violations(page, "own words", ASKS)
  await page.keyboard.press("Enter")
  await page.getByText("People sign in by a link.").waitFor()
  await ask.waitFor({ state: "detached" })
  await violations(page, "done", ABOVE)
  assert.match(readFileSync(join(dir, "answers.txt"), "utf8"), /sign in\?\nAnswer: With a link\n[^]*stay\?\nAnswer: Three days/)
  // A page whose link is old does not put the agent's card away for everyone, and says why.
  await page.evaluate(() => localStorage.setItem("nomiss-key", "0"))
  await press(page, "Close")
  await page.getByText("This link is an old one").waitFor()
  await page.evaluate((k) => localStorage.setItem("nomiss-key", k), link)
  await page.reload()
  await page.getByText("People sign in by a link.").waitFor()
  await press(page, "Close")
  await main.click()
  await card.getByRole("button", { name: /^Claude Code .* Change$/ }).waitFor()
  await still(page)
  await shot(page, `start-${colorScheme}`)
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll("#above > section")].some((e) => e.getBoundingClientRect().right > innerWidth))
  assert.equal(wide, false, "the card fits the screen")
}

/** On auto an agent decides and goes on from step to step; what it decided is looked over after, and a done step is not the end. */
/** The map lands on the step its agent goes to, also from far away: following it began while the map was still on its way. */
async function landing() {
  const { page, dir } = await open("landing")
  for (const [name, text] of [["hold", ""], ["args.txt", "\n".repeat(6)]]) writeFileSync(join(dir, name), text) // the agent stays at work
  // Started on the page of the idea, it leaves nobody there without word: which step, for how long, all of it to read.
  const strip = page.locator(".agent-strip"), idea = page.getByRole("main", { name: "Idea" })
  await page.getByRole("complementary").getByRole("button", { name: "Idea", exact: true }).click()
  await page.locator("#start").click()
  await press(page, /Next step/)
  const card = await page.locator("#above > section").evaluate((e) => e.offsetWidth)
  await press(page, /for code/)
  await strip.getByRole("timer").first().waitFor()
  assert.ok(await idea.isVisible(), "the page someone is on goes away under them")
  assert.equal(await strip.evaluate((e) => e.offsetWidth), card)
  assert.deepEqual(await strip.locator(".truncate").evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.innerText)), [], "its words are cut")
  await strip.getByRole("button", { name: "Tasks" }).click()
  await page.getByRole("complementary").getByRole("button", { name: "Lifecycle", exact: true }).click()
  await sleep(700)
  await until(async () => { await still(page); return page.evaluate(async () => {
    const { run } = await (await fetch("/activity")).json(), r = document.getElementById(`n:${run.step}`).getBoundingClientRect()
    return r.left > 312 && r.right < innerWidth && r.top > 64 && r.bottom < innerHeight - 72
  }) }, "the step is not where the map went")
  // A zoom by hand moves the map too: it goes after no agent any more.
  const follows = (pressed) => page.getByRole("button", { name: "Follow the agents", pressed }).waitFor()
  await follows(true)
  await page.keyboard.press("-")
  await follows(false)
  // What it asks while something is open waits in its line: no window comes over a window.
  await button(page, "Settings").click()
  await page.getByRole("switch", { name: "Sounds" }).waitFor()
  rmSync(join(dir, "hold"))
  await page.locator("#above > section").getByRole("button", { name: "Answer" }).waitFor()
  await sleep(400)
  assert.equal(await page.getByRole("dialog", { name: "Claude Code asks you" }).count(), 0, "a question comes over what is open")
  await page.keyboard.press("Escape")
  await page.getByRole("switch", { name: "Sounds" }).waitFor({ state: "detached" })
  await press(page, "Answer")
  await page.getByText("How should people sign in?").waitFor()
  // What is marked is for the questions as they were asked: stopped from another page and asked again, nothing is.
  const ask = page.getByRole("dialog", { name: "Claude Code asks you" })
  await sleep(350)
  await page.keyboard.press("2")
  await ask.getByRole("button", { name: "With a link", pressed: true }).waitFor()
  await page.evaluate(() => fetch("/api/halt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: localStorage.getItem("nomiss-key") }) }))
  await ask.waitFor({ state: "detached" })
  await page.locator("#start").click()
  await press(page, /Next step/) // which agent is known by now
  await page.getByText("How should people sign in?").waitFor()
  await sleep(400)
  assert.equal(await ask.getByRole("button", { pressed: true }).count(), 0, "an answer marked for questions that were stopped is marked on the next ones")
}

async function deciding() {
  const { page, dir } = await open("deciding", FOR_AXE), read = (file) => readFileSync(join(dir, file), "utf8"), card = page.locator("#above > section")
  const problem = "map/01-idea/problem.md", started = () => read("args.txt").trim().split("\n")
  mkdirSync(join(dir, "map/01-idea"))
  writeFileSync(join(dir, problem), "---\nstatus: done\nguidance: 1\n---\n\n## Decision\n\nShops cannot take cards.\n\n## For now\n\n- Prices are in euros. Could be: dollars; pounds\n- Buyers pay the fee. Could be: the shop pays it\n")
  spawnSync(nomiss, ["working", "08-implementation/backend", "--as", "codex"], { env, cwd: dir })

  // An alert is asked for, and then it is heard once for each thing. A computer with no sound card, as in CI, never starts the audio.
  await page.evaluate(() => { window.tones = 0; AudioContext.prototype.resume = async () => {}; const make = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { window.tones++; return make.call(this) } })
  await button(page, "Settings").click()
  await page.getByRole("switch", { name: "Sounds" }).click() // of the hand: an alert is heard without them
  await page.getByRole("radio", { name: "Sound", exact: true }).click()
  await violations(page, "alerts", "[role=dialog]")
  await page.keyboard.press("Escape")
  await page.waitForFunction(() => window.tones > 0)
  await page.evaluate(() => { window.tones = 0 })

  await button(page, "Minimize the agents bar").click()
  await page.locator("#start").click()
  await press(page, /^Which agent/)
  await violations(page, "another agent is at work", ABOVE)
  await press(page, "Opus")
  await press(page, /Next step/)
  await card.getByText(/^Next step, /).waitFor() // two could write over each other: it asks once more, and the card before it names Opus too
  await press(page, "Opus")
  await page.getByText("How should people sign in?").waitFor()
  await page.waitForFunction(() => window.tones > 0)
  assert.equal(started().length, 1)
  assert.match(started()[0], /--model opus/)
  writeFileSync(join(dir, "hold"), "") // at its sixth step it works until this is gone: the page has to come to rest to be looked at
  await answer(page, "Auto")
  await until(async () => started().length > 5, "it goes on by itself")
  assert.match(read("map/MAP.md"), /^auto: true$/m)
  await page.getByText("agents at work").first().waitFor() // as small as it was put
  await button(page, "Show the agents bar").click()
  await page.getByText(/^Step \d+ of \d+$/).waitFor()
  await violations(page, "on auto", ABOVE)
  // No step twice, though none of them was closed.
  const ran = await page.evaluate(async () => (await (await fetch("/activity")).json()).run.before.map(([id]) => id))
  assert.equal(new Set(ran).size, ran.length)
  await page.locator(".agent-strip").getByRole("button", { name: "Auto" }).click()
  await until(async () => !/^auto: true$/m.test(read("map/MAP.md")), "it is off")
  rmSync(join(dir, "hold"))
  // Off, it ends with the step at hand, and may ask in it again.
  const rest = page.locator(ASKS).getByRole("button", { name: "You decide the rest" }), next = card.getByRole("button", { name: /^Next: / })
  await rest.or(next).waitFor()
  if (await rest.isVisible()) await answer(page, "You decide the rest")
  await next.waitFor()
  await violations(page, "done, with something to look over", ABOVE)

  await press(page, "Look over 2")
  await page.getByText("Prices are in euros.").waitFor()
  await violations(page, "looking over", ABOVE)
  // Escape puts the field away and leaves the card.
  await press(page, "Something else")
  await page.getByLabel("What it should be").fill("Yen")
  await page.keyboard.press("Escape")
  await page.getByLabel("What it should be").waitFor({ state: "detached" })
  await press(page, /dollars/)
  await page.getByText("Buyers pay the fee.").waitFor()
  await press(page, "Keep it")
  await until(async () => !read(problem).includes("## For now"), "all was looked over")
  assert.match(read(problem), /status: in-progress[^]*- \[ \] Change to: dollars/)

  await page.evaluate(() => { location.hash = "01-idea/problem" })
  await button(page, "Mark as done").click()
  await until(async () => /status: done[^]*- \[x\] Change to/.test(read(problem)), "the person closes a step")
  await button(page, "Mark as done").waitFor({ state: "hidden" }) // the page has heard of it too
  await button(page, "Something is wrong").click()
  await page.getByLabel("What is wrong").fill("It was yen")
  await violations(page, "what is wrong with a done step")
  await page.keyboard.press("Enter")
  await until(async () => /status: in-progress[^]*- \[ \] The user says this is wrong: It was yen/.test(read(problem)), "a done step is opened again")
  // And one more, sent with two presses: once is enough.
  await button(page, "Something is wrong").click()
  await page.getByLabel("What is wrong").fill("No refunds")
  await page.keyboard.press("Enter")
  await page.keyboard.press("Enter")
  await until(async () => read(problem).includes("wrong: No refunds"), "another thing is wrong")
  await sleep(300)
  assert.equal(read(problem).split("wrong: No refunds").length, 2)
}

/** With its last task a step is done, seen before the server has said so. What asks for words comes out of its button, and nothing under it jumps. */
async function closing(width) {
  const { page, dir, step } = await open(`closing-${width}`, { viewport: { width, height: 800 } }), cdp = await page.context().newCDPSession(page), dialog = page.getByRole("dialog"), says = (what) => until(async () => what.test(readFileSync(step, "utf8")), `the step does not say ${what}`)
  await cdp.send("Animation.enable")
  // How far the tasks go from one picture to the next, at most. Ten times slower, or a slow machine sees only the end.
  const jump = async (act) => {
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 0.1 })
    await page.evaluate(() => {
      const tasks = [...document.querySelectorAll("[role=tabpanel] h3")].find((e) => e.textContent.startsWith("Tasks")), look = () => { window.tops.push(tasks.getBoundingClientRect().top); window.looks = requestAnimationFrame(look) }
      window.tops = []
      look()
    })
    await act()
    await sleep(3500)
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 })
    return page.evaluate(() => { cancelAnimationFrame(window.looks); return Math.max(...window.tops.map((top, i) => Math.abs(top - window.tops[Math.max(i - 1, 0)]))) })
  }
  await page.evaluate(() => { location.hash = "08-implementation/frontend" })
  await dialog.getByText("Split the cart.").waitFor()
  await still(page)
  let go
  const heard = new Promise((ok) => { go = ok })
  await page.route("**/api/task", async (route) => { await heard; await route.continue() })
  await dialog.getByText("Split the cart.").click()
  await dialog.getByText("Done", { exact: true }).first().waitFor()
  await button(page, "Mark as done").waitFor({ state: "hidden" })
  // The map as it was, which comes when something else in it changes meanwhile, does not take that back.
  const [map] = await Promise.all([page.waitForResponse("**/data"), writeFileSync(join(dir, "map/08-implementation/backend.md"), "---\nstatus: done\n---\n\n## Decision\n\nNone.\n")])
  assert.match(await map.text(), /"text":"Split the cart.","done":false/)
  await sleep(300)
  assert.ok(await page.getByRole("checkbox").first().isChecked(), "a tick is taken back by what is older")
  go()
  await says(/^status: done$[^]*- \[x\] Split/m)
  await still(page)
  const out = await jump(() => button(page, "Something is wrong").click())
  await page.getByLabel("What is wrong").fill("No refunds")
  await shot(page, `closing-${width}`)
  const back = await jump(() => page.keyboard.press("Enter"))
  assert.ok(out < 12 && back < 12, `it jumps by ${out} as the field comes, and by ${back} as it goes`)
  await says(/^status: in-progress$[^]*wrong: No refunds/m)
}

/** A section is as the person left it, in every step and on their next visit. What they write opens the one it goes to. */
async function folding() {
  const { page, dir } = await open("folding"), dialog = page.getByRole("dialog"), part = (name, open) => dialog.locator(`h3:not(.leaving *) [aria-expanded=${open}]`, { hasText: name }), to = (name) => page.evaluate((id) => { location.hash = id }, "08-implementation/" + name)
  writeFileSync(join(dir, "map/08-implementation/backend.md"), "---\nstatus: in-progress\n---\n\n## Decision\n\nNone.\n\n## Tasks\n\n- [ ] Say what is sold.\n\n## Notes\n\n- 2026-01-02: Nobody asked.\n")
  await page.reload()
  await to("frontend")
  await part("Tasks", true).click()
  await to("backend")
  await dialog.getByRole("heading", { name: "Backend" }).first().waitFor()
  await part("Tasks", false).waitFor()
  await page.reload()
  await part("Tasks", false).waitFor()
  assert.equal(await dialog.getByText("Say what is sold.").count(), 0)
  await button(page, "Something is wrong").click()
  await page.getByLabel("What is wrong").fill("It is slow")
  await page.keyboard.press("Enter")
  await dialog.locator("li", { hasText: "It is slow" }).waitFor()
  await part("Notes", false).waitFor() // looked up now and then
  await button(page, "Write a note").click()
  await page.getByLabel("Your note").fill("Ask about refunds")
  await button(page, "Save note").click()
  await dialog.locator("li", { hasText: "Ask about refunds" }).waitFor()
}

/** Someone is there by name and picture, and either leads to what they did here: from a task of theirs, the history and the search. */
async function naming() {
  const { page, dir, step } = await open("naming"), git = (...args) => execFileSync("git", ["-C", dir, ...args]), dialog = page.getByRole("dialog"), at = () => dialog.getByRole("heading", { name: "Mira", exact: true }).last()
  git("init", "-q"); git("config", "user.name", "Mira"); git("config", "user.email", "t@example.com"); git("add", "."); git("commit", "-qm", "A shop")
  await page.reload()
  await page.locator(CARD).click()
  await button(page, "Something is wrong").click()
  await page.getByLabel("What is wrong").fill("No refunds")
  await page.keyboard.press("Enter")
  await until(async () => readFileSync(step, "utf8").includes("- [ ] Mira says this is wrong: No refunds"), "it is hers")
  await dialog.getByRole("button", { name: "Mira" }).click()
  await at().waitFor()
  await dialog.getByText("Said what is wrong in Frontend").waitFor()
  assert.ok(!readFileSync(step, "utf8").includes("[x]"), "a press on her name ticks her task")
  await page.getByRole("tab", { name: "History" }).click()
  await dialog.getByRole("button", { name: "Mira" }).last().click()
  await at().waitFor()
  await page.keyboard.press("Escape")
  await dialog.waitFor({ state: "detached" })
  // What was decided is found by its words, not by their ends, and first in the step that begins with them.
  await Promise.all([page.waitForResponse("**/data"), writeFileSync(join(dir, "map/08-implementation/backend.md"), "---\nstatus: done\n---\n\n## Decision\n\nIt takes what React/Supabase sends on Wednesdays, and that's\nall. AT&T calls it a \"strict mode\", `@sentry/nextjs` a Map<string>. Über alles.\n")])
  await page.keyboard.press("Control+k")
  for (const word of ["supabase", "that's", "at&t", '"strict', "map<string>", "react"]) {
    await page.getByRole("combobox").fill(word)
    await page.getByRole("option", { name: /^Backend/ }).waitFor()
  }
  assert.match((await page.getByRole("option").allTextContents())[0], /^Frontend/)
  for (const end of ["nesdays", "ber alles"]) {
    await page.getByRole("combobox").fill(end)
    await page.getByText("Nothing found.").waitFor()
    await page.getByRole("combobox").fill("")
  }
  // An @ is for people, until it is the name of a package.
  await page.getByRole("combobox").fill("")
  await page.keyboard.type("@mir")
  await page.getByRole("option", { name: /^Mira/ }).waitFor()
  assert.equal(await page.getByRole("combobox").inputValue(), "mir")
  await page.getByRole("combobox").fill("")
  await page.keyboard.type("sentry/nextjs")
  await page.getByRole("option", { name: /^Backend/ }).waitFor()
  assert.equal(await page.getByRole("combobox").inputValue(), "@sentry/nextjs")
  // The search closes with what was found still in it.
  await page.getByRole("combobox").fill("mira")
  await page.getByRole("option", { name: /^Mira/ }).waitFor()
  await page.evaluate(() => { window.empty = 0; new MutationObserver(() => { window.empty += document.body.textContent.includes("Nothing found") }).observe(document.body, { childList: true, subtree: true }) })
  await page.keyboard.press("Enter")
  await at().waitFor()
  await page.getByRole("combobox").waitFor({ state: "detached" })
  assert.equal(await page.evaluate(() => window.empty), 0)
}

/** What the hand does is heard: one sound for each press, the same backwards for what closes, and none before a hand was there or where the person wants none. */
async function sounding() {
  const { page } = await open("sounding")
  // Each sound with the height of everything in it, in half tones from its C. What is played together was called for together.
  await page.addInitScript(() => {
    window.heard = []
    // Looking at the page from here counts as a hand for Chrome.
    let hasBeenActive = false
    addEventListener("pointerdown", () => { hasBeenActive = true }, true)
    Object.defineProperty(navigator, "userActivation", { get: () => ({ hasBeenActive }) })
    AudioContext.prototype.resume = async () => {} // a computer with no sound card, as in CI, never starts the audio
    for (const how of ["setValueAtTime", "exponentialRampToValueAtTime"]) {
      const does = AudioParam.prototype[how]
      AudioParam.prototype[how] = function (value, at) {
        // What is asked for in one go is one sound, however long that takes.
        if (value > 20) { if (!window.one) { window.heard.push({ notes: window.one = [] }); queueMicrotask(() => { window.one = undefined }) } window.one.push(Math.round(12 * Math.log2(value / 523.25))) }
        return does.call(this, value, at)
      }
    }
  })
  await page.reload()
  await page.locator(CARD).waitFor()
  await still(page)
  // So many have to come, however slow the computer is; then none may follow.
  const heard = async (what, many = 0) => { await page.evaluate(() => { window.heard = [] }); await what(); await page.waitForFunction((n) => window.heard.length >= n, many).catch(() => {}); await sleep(150); return page.evaluate(() => window.heard.map((h) => h.notes)) }
  const once = async (says, what) => { const all = await heard(what, 1); assert.equal(all.length, 1, `${says}: ${JSON.stringify(all)}`); return all[0] }
  assert.deepEqual(await heard(async () => { await page.locator(CARD).focus(); await page.keyboard.press("Enter"); await page.getByRole("dialog").waitFor(); await page.keyboard.press("Escape"); await page.getByRole("dialog").waitFor({ state: "detached" }) }), [], "it sounds before anything was pressed")
  // A step, a menu, a panel and a list: up, and the same way down.
  const escape = () => page.keyboard.press("Escape"), box = page.locator("[role=dialog], [role=menu]")
  for (const [name, opens, closes] of [
    ["a step", () => page.locator(CARD).click(), () => box.getByRole("button", { name: "Close" }).click()], ["a menu", () => button(page, "Zoom").click(), escape],
    ["a panel", () => button(page, "Settings").click(), () => button(page, "Settings").click()], ["a dialog", () => button(page, "Add phase").click(), null], ["a list", () => page.getByRole("button", { name: /^After / }).click(), escape],
  ]) {
    const up = await once(`${name} opens`, opens)
    await sleep(250)
    assert.ok(up[0] < up.at(-1), `${name} does not go up`)
    if (closes) assert.deepEqual((await once(`${name} closes`, closes)).toReversed(), up, `${name} does not close as it opens`)
    await sleep(250)
  }
  await escape()
  await box.first().waitFor({ state: "detached" })
  // A task that is done is heard as that, and one that is taken back is not.
  await once("the step opens again", () => page.locator(CARD).click())
  const task = page.getByRole("dialog").getByText("Split the cart.").first(), ticked = await once("a task is done", () => task.click())
  assert.notDeepEqual(await once("a task is open again", () => task.click()), ticked)
  await escape()
  await box.first().waitFor({ state: "detached" })
  // Which sounds, and none.
  await once("Settings open", () => button(page, "Settings").click())
  const panel = page.getByRole("dialog", { name: "Settings" }), glass = () => panel.getByRole("switch", { name: "Glass" }).click()
  const [off, on] = [await once("a switch goes off", glass), await once("a switch goes on", glass)]
  assert.ok(off[0] > Math.min(...off) && on[0] === Math.min(...on), "a switch sounds the same both ways")
  const kits = new Set()
  for (const kit of ["Classic", "Soft", "Retro", "Wood"]) {
    await once(kit, () => panel.getByRole("radio", { name: kit, exact: true }).click())
    const all = []
    for (const name of ["Done", "Asks you", "Error"]) all.push(await once(name, () => panel.getByRole("button", { name }).click()))
    kits.add(JSON.stringify(all))
  }
  assert.equal(kits.size, 4, "two of them sound the same")
  await shot(page, "settings-sounds")
  await once("the last one", () => panel.getByRole("switch", { name: "Sounds" }).click())
  assert.deepEqual(await heard(async () => { await glass(); await escape(); await page.locator(CARD).click(); await box.first().waitFor(); await escape() }), [], "it sounds where the person wants none")
}

/** A step shows which skill an agent opened for it and what it says that did; a switch has the last word. */
async function skills() {
  const dir = project("skills"), skill = join(dir, ".agents/skills/ponytail"), head = () => readFileSync(join(dir, "map/MAP.md"), "utf8")
  mkdirSync(skill, { recursive: true })
  writeFileSync(join(skill, "SKILL.md"), "Write less.")
  const { url } = await start(dir), page = await newPage({ viewport: { width: 390, height: 780 }, ...FOR_AXE })
  await page.goto(`${url.split("/#")[0]}/#08-implementation/frontend`)
  const row = (name) => page.locator("[role=dialog] li").filter({ hasText: name }), agent = (...words) => spawnSync(nomiss, [...words, "--as", "claude"], { env, cwd: dir })
  const part = (name) => page.locator("[role=dialog]").getByRole("button", { name: new RegExp(`^${name}`) })
  const turn = async (on) => { await row("ponytail").getByRole("switch").click(); await page.waitForFunction((on) => document.querySelector("[aria-label='Use ponytail']").ariaChecked === on, String(on)) }
  await part("Skills").click() // to look up, so it is shut at first
  await row("ponytail").getByText("Not used yet").waitFor()
  agent("working", "08-implementation/frontend")
  agent("use", "ponytail")
  agent("use", "ponytail", "--helped", "One line instead of a class")
  await row("ponytail").getByText("Used today by Claude Code").waitFor()
  await row("ponytail").getByText("Helped: One line instead of a class").waitFor()
  assert(await row("ponytail").locator("p[title]").evaluate((e) => e.offsetHeight < 1.5 * parseFloat(getComputedStyle(e).lineHeight)), "what it does takes more than a line")
  await violations(page, "a step's skills")
  await turn(false)
  assert.match(head(), /^skills_off: \[ponytail\]$/m)
  await turn(true)
  agent("use", "ponytail", "--useless", "Only text here", "--off")
  await row("ponytail").getByText("Claude Code turned it off: Only text here").waitFor()
  await turn(true)
  await page.keyboard.press("Escape")
  await button(page, /project overview/).click()
  await page.getByRole("tab", { name: /Skills and tools/ }).click()
  await row("ponytail").getByText("Used today by Claude Code").waitFor()
  await part("Tools and websites").click()
  await violations(page, "the skills and tools of a project")
  await page.getByRole("button", { name: /UI design/ }).click()
  // Each tool is a link by its name, and by nothing else.
  await part("Tools and websites").click()
  const tool = page.locator("[role=dialog] li", { has: page.locator("a b") }).first()
  assert.equal(await tool.locator("a:not([aria-hidden])").innerText(), await tool.locator("b").innerText())
  assert.equal(await tool.locator("a:not([target=_blank])").count(), 0, "a tool's link opens in the place of the map")
  await page.getByRole("button", { name: /Show all/ }).click()
  await row("Penpot").waitFor()
}

/** On half a laptop's screen nothing lies over the last row of the sidebar. What opens from that row stands beside it or above it, wholly on the screen: pressed while the sidebar still grows, and as the window gets narrow or a phone is turned. */
async function panels() {
  const { page } = await open("panels", { viewport: { width: 683, height: 700 } }), panel = page.getByRole("dialog")
  await page.locator("[aria-current=location]").waitFor() // three phases would be too small to read here, and the way to the one they are in would lead nowhere
  const chrome = await page.context().newCDPSession(page)
  await chrome.send("Page.enable")
  const names = ["Settings", "Help", /check for updates/]
  // Twice the text makes a phone's layout of a small laptop's.
  for (const [standard, windows] of [[32, [[1024, 600], [390, 844], [320, 640]]], [16, [[683, 700], [390, 844], [844, 390]]]]) {
    await chrome.send("Page.setFontSizes", { fontSizes: { standard, fixed: 13 } })
    for (const name of names) {
      await page.setViewportSize({ width: windows[0][0], height: windows[0][1] })
      if (await button(page, "Expand UI").count()) await button(page, "Expand UI").click()
      await button(page, name).dispatchEvent("click") // at once
      for (const [width, height] of windows) {
        await page.setViewportSize({ width, height })
        await until(() => panel.evaluate((e) => { const b = e.getBoundingClientRect(), row = document.querySelector("aside footer").getBoundingClientRect(); return b.x >= 0 && b.y >= 0 && b.right <= innerWidth && b.bottom <= innerHeight && b.height > 100 && (b.x >= row.right || b.bottom <= row.top) && ![...e.querySelectorAll(":not(svg *)")].some((x) => x.getBoundingClientRect().right > b.right + 1) }), `${name} is not wholly on the screen, beside or above its button, or what is in it goes on past it, ${width} by ${height}, letters of ${standard}`)
      }
      await page.keyboard.press("Escape")
      await panel.waitFor({ state: "detached" })
    }
  }
  await page.setViewportSize({ width: 683, height: 700 })
  for (const name of names) await button(page, name).click({ trial: true }) // nothing lies over it
  await button(page, "Start an agent").click()
  await page.locator("#above > section button").first().click({ trial: true, position: { x: 12, y: 12 } }) // nor the sidebar over a card
}

/** Between a phone and a large screen the card takes the small map's corner. And no rule asks the whole page what it holds, to style something in it: all of it would be styled anew with each part that comes or goes. */
async function corner() {
  const { page } = await open("corner", { viewport: { width: 1200, height: 800 } }), map = page.locator("#minimap")
  await map.waitFor()
  await button(page, "Start an agent").click()
  await map.waitFor({ state: "hidden" })
  await page.keyboard.press("Escape")
  await map.waitFor()
  assert.deepEqual(await page.evaluate(() => {
    const all = (rules) => [...rules].flatMap((r) => [r.selectorText ?? "", ...all(r.cssRules ?? [])])
    return [...document.styleSheets].flatMap((sheet) => all(sheet.cssRules)).filter((asks) => /(^|[\s,>+~(])((:root|html|body|\[data-glass\])[^\s,]*|\*?):has\(.*\)\s/.test(asks))
  }), [])
}

/** All the steps count until the person takes the smaller map, and they can have them back. */
async function fitting() {
  const dir = join(temp, "fitting"), head = () => readFileSync(join(dir, "map/MAP.md"), "utf8")
  mkdirSync(dir)
  spawnSync(nomiss, ["init", dir], { env })
  assert.match(head(), /^steps: all\b/m)
  const { url } = await start(dir), page = await newPage({ viewport: { width: 390, height: 780 }, ...FOR_AXE })
  await page.goto(url)
  await page.locator("[aria-current=location]").waitFor() // the page has taken its place
  await button(page, "See which fit").click()
  const card = page.locator("#above > section"), done = card.getByRole("button", { name: /^Show only these/ }), next = card.getByRole("button", { name: "Next", exact: true })
  await press(page, "Web app or site")
  await violations(page, "what it is", ABOVE)
  await next.click()
  // One question at a time, however slow the computer: it is answered, and then the next one is waited for.
  const asked = async () => (await card.locator("h2").allTextContents()).join()
  const answer = async (how) => { for (let said; (said = await asked());) { await sleep(350); await how(); await until(async () => await asked() !== said, `the question after: ${said}`) } } // no answer counts the moment a question comes up
  const fits = () => card.getByText(/ of \d+ steps fit$/).innerText()
  let unsure = 0
  await answer(async () => { unsure++; await card.locator("li button").last().filter({ hasText: "I don't know" }).click() })
  await done.waitFor()
  assert.ok(unsure > 3 && /^At most /.test(await fits()), "not knowing is no answer")
  await violations(page, "nothing known", ABOVE)
  await shot(page, "unsure-phone")
  await done.click()
  await card.waitFor({ state: "detached" })
  assert.match(head(), /^unsure: \[[a-z, -]+\]$/m)
  // It is asked again, and what is known by then takes the place of that.
  await button(page, /^Filter/).click()
  await page.getByRole("menuitem", { name: /^Which steps fit/ }).click()
  await press(page, "Answer again")
  const most = await fits()
  await answer(async () => {
    const many = await next.count()
    if (!many || await next.isDisabled() || await card.locator("[aria-pressed=true]").filter({ hasText: "I don't know" }).count()) await card.locator("li button").first().click()
    if (many) await next.click()
  })
  await done.waitFor()
  assert.notEqual(await fits(), most)
  await page.waitForFunction(() => !document.querySelector(".leaving")) // what fades out is taken away
  await still(page)
  const [phase, above] = [await page.locator("[id^='f:01-'] [data-title]").boundingBox(), await card.boundingBox()]
  assert.ok(phase.y > 60 && phase.y + phase.height < above.y, "what the person is at is under the card")
  await violations(page, "which steps fit", ABOVE)
  await press(page, /^Show only these/)
  await card.waitFor({ state: "detached" })
  assert.match(head(), /^steps: fit\b/m)
  // All of them again, from the bar, and the answers are still there.
  const answered = head().match(/^(types|situation|stage):.*/gm)
  await button(page, /^Filter/).click()
  await page.waitForFunction(() => getComputedStyle(document.getElementById("above")).opacity === "0") // the menu lies over nothing
  await page.getByRole("menuitem", { name: /^Which steps fit/ }).click()
  await press(page, /^Keep all/)
  await card.waitFor({ state: "detached" })
  assert.match(head(), /^steps: all\b/m)
  assert.deepEqual(head().match(/^(types|situation|stage):.*/gm), answered)
  await button(page, /^Filter/).click()
  await page.getByRole("menuitem", { name: /^Which steps fit/ }).click()
  await page.getByText("as it is now").waitFor()
  await page.getByRole("menu").waitFor({ state: "detached" })
  await page.keyboard.press("Escape")
  await card.waitFor({ state: "detached" })
  // What an agent wrote where nobody knew counts, and stays when one opens this and only looks. Not knowing what it is is an answer too.
  const now = ["types: []", "features: [payments, email]", "unsure: [web, cli, accounts, money]"]
  writeFileSync(join(dir, "map/MAP.md"), now.reduce((text, line) => text.replace(new RegExp(`^${line.split(":")[0]}: .*$`, "m"), line), head()))
  await button(page, /^Filter/).click()
  await page.getByRole("menuitem", { name: /^Which steps fit/ }).click()
  await press(page, /^Show only these/)
  await card.waitFor({ state: "detached" })
  assert.deepEqual(now.filter((line) => !head().includes(`\n${line}`)), [], head())
  assert.doesNotMatch(spawnSync(nomiss, ["check", dir], { env, encoding: "utf8" }).stdout, /types is empty/)
}

/** The wires of a step run through a cable tie on each side. It goes where the hand puts it, and back with the rest of the layout. */
async function tying() {
  const id = "06-architecture/technology-selection", { page } = await open("tying"), card = page.locator(`[id='n:${id}']`), ties = page.locator(".tie:not(.off) .band"), reset = page.getByRole("button", { name: "Reset layout" })
  const middle = async (what) => { const { x, y, width, height } = await what.boundingBox(); return [x + width / 2, y + height / 2] }
  const rest = () => page.evaluate(async () => { const all = () => [...document.querySelectorAll("[data-to], .tie")].map((e) => e.getAttribute("d") ?? e.getAttribute("transform")).join(); for (let had; had !== all();) { had = all(); for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame) } })
  const drag = async ([x, y], dx, dy) => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 6 }) }
  const near = (a, b, what) => assert.ok(a.every((v, i) => Math.abs(v - b[i]) < 2), `${what}: ${a} and ${b}`)
  const pick = async () => { await page.evaluate((id) => { history.replaceState(null, "", location.pathname); location.hash = id }, id); await page.getByRole("dialog").waitFor(); await page.keyboard.press("Escape"); await page.getByRole("dialog").waitFor({ state: "detached" }); await page.mouse.move(5, 895); await still(page); await rest() }
  const tying = () => page.evaluate(() => document.querySelector("main").hasAttribute("data-tying"))
  // Nothing is tied where no wire is: with Shift held the hand moves the map as ever. After that Enter opens a card again.
  const before = await card.boundingBox(), ground = await page.evaluate(() => { for (let y = 120; y < 800; y += 20) for (let x = 520; x < 1200; x += 20) if ([0, 20, 40].every((d) => document.elementFromPoint(x + d, y - d)?.matches("main"))) return [x, y] })
  await page.mouse.move(...ground)
  await page.keyboard.down("Shift")
  assert.equal(await tying(), false)
  await drag(ground, 30, -20)
  await page.mouse.up()
  await page.keyboard.up("Shift")
  near(Object.values(await card.boundingBox()), [before.x + 30, before.y - 20, before.width, before.height], "the map did not come along")
  await card.focus()
  await page.keyboard.press("Enter")
  await page.getByRole("dialog").waitFor()
  await page.keyboard.press("Escape")
  await page.getByRole("dialog").waitFor({ state: "detached" })
  await pick()
  // Every wire goes from the side that looks at the other step, or around to one of the same phase, and through the tie of that side.
  const seen = await page.evaluate(() => [...document.querySelectorAll("[data-to]")].filter((e) => e.getAttribute("d")).map((e) => {
    const at = (n) => e.getPointAtLength(n).matrixTransform(e.getScreenCTM()), long = e.getTotalLength(), a = at(0), b = at(long), [from, to] = [e.dataset.from, e.dataset.to].map((id) => document.getElementById("n:" + id).getBoundingClientRect())
    const out = a.x < from.left + 2 ? "left" : "right", into = b.x < to.left + 2 ? "left" : "right", through = [...document.querySelectorAll(".tie .band")].map((t) => t.getBoundingClientRect()).filter((r) => Array.from({ length: 400 }, (_, i) => at((long * i) / 399)).some((p) => p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom)).map((r) => (r.left < from.left ? "left" : "right"))
    return { to: e.dataset.to, out, into, should: to.left > from.right ? "right left" : to.right < from.left ? "left right" : "right right", ends: Math.abs(a.y - from.top - from.height / 2) < 1.5 && Math.abs(b.y - to.top - to.height / 2) < 1.5 && Math.abs(a.x - from[out]) < 1.5 && Math.abs(b.x - to[into]) < 1.5, through }
  }))
  assert.ok(seen.length > 3 && new Set(seen.map((w) => w.out)).size === 2, `too few wires to look at: ${JSON.stringify(seen)}`)
  for (const w of seen) assert.ok(w.ends && `${w.out} ${w.into}` === w.should && (w.through.includes(w.out) || seen.filter((o) => o.out === w.out).length < 2), JSON.stringify(w))
  const sides = ["left", "right"].filter((side) => seen.filter((w) => w.out === side).length > 1)
  assert.equal(await ties.count(), sides.length)
  // It is where the hand is, with its wires, while the map stays, and it is there for whoever comes back.
  const tie = ties.last(), was = await middle(tie), at = await card.boundingBox(), z = at.width / await card.evaluate((e) => e.offsetWidth)
  const beside = async () => { const [x, y] = await middle(ties.last()), b = await card.boundingBox(); return [(x - b.x) / z, (y - b.y) / z] }
  await drag(was, 6, 70)
  near(await middle(tie), [was[0] + 6, was[1] + 70], "it is not where the hand is")
  await shot(page, "tie-held")
  await page.mouse.up()
  await rest()
  near(Object.values(await card.boundingBox()), Object.values(at), "the map comes along")
  const left = await beside()
  assert.equal(await reset.count(), 1)
  await page.reload()
  await still(page)
  await pick()
  near(await beside(), left, "it is not where it was left")
  // It goes with its phase, and the hand tool moves the map through it.
  const title = page.locator("[id='f:06-architecture'] > [data-title]")
  await drag(await middle(title), 0, 40)
  await rest()
  near(await beside(), left, "it stays behind")
  await page.mouse.up()
  await page.keyboard.press("h")
  const [map, on] = [await card.boundingBox(), await middle(ties.last())]
  await drag(on, 20, 10)
  await page.mouse.up()
  near([(await card.boundingBox()).x, (await card.boundingBox()).y], [map.x + 20, map.y + 10], "the hand takes the tie")
  await page.keyboard.press("v")
  await pick()
  // A line across some wires ties them too, a double click takes a tie off, and all of it goes back with the layout.
  const [x, y] = await middle(ties.last()), tall = (await ties.last().boundingBox()).height
  await page.keyboard.down("Shift")
  await page.mouse.move(x - 10, y - tall)
  assert.equal(await tying(), true)
  await drag([x - 12, y - tall], 0, 2 * tall)
  assert.match(await page.locator("main > .tying-says").textContent(), /^\d+ wires$/) // over the cards, not under them
  await shot(page, "tie-line")
  await page.mouse.up()
  await page.keyboard.up("Shift")
  await rest()
  assert.equal(await ties.count(), sides.length + 1)
  await page.mouse.dblclick(...await middle(ties.last()))
  await rest()
  assert.equal(await ties.count(), sides.length)
  // With the map further away it is as easy to take.
  await page.keyboard.press("-")
  await still(page)
  await rest()
  assert.ok((await card.boundingBox()).width < 0.7 * at.width)
  assert.ok(await ties.last().evaluate((e) => { const { right, y, height } = e.getBoundingClientRect(); return Array.from({ length: 9 }, (_, i) => document.elementFromPoint(right + i + 1, y + height / 2)?.closest(".tie")).every((tie) => tie === e.parentElement) }), "it is harder to take with the map further away")
  // One hand at a time: a second finger, or a second press with Shift held, does not pull it away from the first, and leaves nothing behind.
  const fingers = await touching(page), [p, q] = await middle(ties.last()), other = [p + 90, q + 90], after = [p + 130, q + 130], spot = await card.boundingBox()
  await fingers("touchStart", [p, q])
  await fingers("touchMove", [p, q - 12])
  await fingers("touchStart", [p, q - 12], other)
  await fingers("touchMove", [p, q - 12], after)
  await rest()
  near(await middle(ties.last()), [p, q - 12], "a second finger pulls it away")
  near(Object.values(await card.boundingBox()), Object.values(spot), "a second finger moves the map as the first holds a tie")
  await fingers("touchEnd")
  await rest()
  await page.keyboard.down("Shift")
  await fingers("touchStart", [p + 20, q - 90])
  await fingers("touchMove", [p + 20, q - 60])
  await fingers("touchStart", [p + 20, q - 60], other)
  await fingers("touchMove", [p + 20, q - 60], after)
  await fingers("touchEnd")
  await page.keyboard.up("Shift")
  await until(async () => !(await page.locator(".tying, .tying-says").count()), "a line nobody draws is still there")
  // Without ties each wire runs by itself, and with them again they are where they were.
  const had = await ties.count(), cable = async () => { await button(page, "Settings").click(); await page.getByRole("switch", { name: "Cable ties" }).click(); await button(page, "Settings").click(); await rest() }
  await cable()
  assert.equal(await ties.count(), 0)
  assert.ok(await page.locator("[data-to]").count())
  await cable()
  assert.equal(await ties.count(), had)
  await reset.click()
  await still(page)
  await rest()
  assert.equal(await reset.count(), 0)
  assert.equal(await ties.count(), sides.length)
  assert.equal(await page.evaluate(() => localStorage.getItem("nomiss-layout:/")), "{}")
  // What the browser kept and nobody can read any more stops nothing.
  for (const had of ["null", "{"]) {
    await page.evaluate((had) => { for (const key of ["nomiss-layout:" + location.pathname, "nomiss-local:" + location.pathname, "nomiss-strip", "nomiss-model", "nomiss-prefs"]) localStorage[key] = had }, had)
    await page.reload()
    await ties.first().waitFor()
  }
}

/** One lets others in by a link. They say themselves who they are, one of them works on a phase from a small phone, and all are shut out again. */
async function inviting() {
  // Stands in for the way in from the internet: a guest goes to our own door, which is what it would lead to.
  const { page, dir, step } = await open("inviting", { ...FOR_AXE, permissions: ["clipboard-read", "clipboard-write"] })
  const people = page.getByRole("list", { name: "Who has access" }), panel = page.getByRole("dialog", { name: "Share" }), out = (on) => on.getByText("This link is over").waitFor()
  // GitHub has Omar and nobody else; a picture that does not load leaves the initials.
  const picture = await page.screenshot({ clip: { x: 0, y: 0, width: 96, height: 64 } })
  const github = (route) => route.request().url().includes("/omar?") ? route.fulfill({ contentType: "image/png", body: picture }) : route.fulfill({ status: 404 })
  await page.route(/avatars\.githubusercontent\.com|gravatar\.com/, github)
  /** Someone elsewhere, on a phone of their own, at what the link leads to. */
  const guest = async (link, options) => {
    const theirs = await newPage({ viewport: { width: 390, height: 800 }, ...FOR_AXE, ...options })
    await theirs.route(/avatars\.githubusercontent\.com|gravatar\.com/, github)
    await theirs.goto(`http://${readFileSync(join(temp, "bin/asked"), "utf8").match(/ 0:(\S+)/)[1]}/${link.split("/").at(-1)}`)
    return theirs
  }
  const says = async (theirs, name) => { await theirs.getByRole("textbox", { name: "Your name" }).fill(name); await button(theirs, "Open the map").click() }
  const inside = async (theirs) => { await theirs.locator(CARD).waitFor(); await still(theirs) }
  /** Presses the ticket, and has what it copied. */
  const copied = async (name, meanwhile) => {
    await panel.getByRole("button", { name }).click()
    await meanwhile?.()
    await panel.getByRole("status").getByText("Copied").waitFor({ state: "attached" })
    const link = await page.evaluate(() => navigator.clipboard.readText())
    assert.match(link, /^https:\/\/quiet-river\.free\.pinggy\.net\/\?i=[0-9a-f]{32}$/)
    return link
  }

  await button(page, "Share").click()
  assert.equal(await panel.locator("input").count(), 0, "the person has to write down who they let in")
  assert.equal(await people.count(), 0)
  // It takes its time: the ticket says so, and it is not given up when the panel closes.
  const made = Promise.withResolvers(), asked = []
  await page.route("**/api/invite", async (route) => { asked.push(route); await made.promise; await route.continue() })
  const link = await copied(/Copy link$/, async () => {
    await panel.getByText("About two minutes").waitFor()
    await shot(page, "share-long")
    await page.keyboard.press("Escape")
    await panel.waitFor({ state: "detached" })
    await button(page, "Share").click()
    await panel.getByRole("button", { name: /Making the link$/ }).waitFor()
    made.resolve()
  })
  assert.equal(asked.length, 1, "the panel that opens again asks for another one")
  await page.unroute("**/api/invite")
  await button(page, "Anyone with the link: Can view").waitFor()
  await panel.getByText(/^Until \d/).waitFor()
  await violations(page, "share, a link")
  await shot(page, "share")

  // Without its word nobody is even told what the map is called.
  for (const one of ["", `#i=${"0".repeat(32)}`]) {
    const lost = await guest(one)
    await out(lost)
    assert.doesNotMatch(await lost.evaluate(() => document.body.innerText), /shop/)
    await lost.close()
  }
  const sara = await guest(link)
  await sara.getByText("shop").waitFor()
  assert(await button(sara, "Open the map").isDisabled(), "it opens for nobody")
  await violations(sara, "the door, without a name")
  await sara.getByRole("textbox", { name: "Your name" }).fill("Sara")
  await violations(sara, "the door, with a name")
  await shot(sara, "share-door")
  await sara.setViewportSize({ width: 844, height: 390 })
  await until(() => button(sara, "Open the map").evaluate((e) => e.getBoundingClientRect().bottom < innerHeight), "on a phone held sideways the way in is below the window")
  await shot(sara, "share-door-sideways")
  await sara.setViewportSize({ width: 390, height: 800 })
  await says(sara, "Sara")
  await inside(sara)
  assert.equal(sara.url().split("/").at(-1), "")
  await sara.reload()
  await inside(sara)
  // The next one cannot be Sara too. Their picture comes from where they say.
  assert.equal(await copied(/Copy link$/), link)
  const omar = await guest(link.replace("?", "#"), { viewport: { width: 320, height: 640 }, colorScheme: "dark" })
  await says(omar, "sara")
  await omar.getByRole("alert").getByText("Someone here has that name").waitFor()
  await violations(omar, "the door, a name that is taken")
  await shot(omar, "share-door-taken")
  await says(omar, "@omar")
  await inside(omar)
  await omar.getByText("View only").waitFor({ state: "attached" })
  const pictureOf = (name) => people.getByRole("listitem").filter({ hasText: name }).locator("img")
  await until(async () => await pictureOf("omar").evaluate((img) => img.src.includes("/omar?") && img.naturalWidth > 0), "a picture from GitHub")
  await until(async () => (await pictureOf("Sara").getAttribute("src"))?.startsWith("data:image/svg"), "initials for who has no picture")
  // One long name leaves every row its buttons.
  const long = "M".repeat(40), third = await guest(link)
  await says(third, long)
  await people.getByText(long).waitFor()
  assert(await people.evaluate((list) => { const panel = list.closest("[aria-label=Share]").getBoundingClientRect(); return [...list.querySelectorAll("button")].every((b) => b.getBoundingClientRect().right <= panel.right) }), "a long name pushes no button out of the panel")

  // Sara gets a phase to work on. What was asked before that and is answered after it does not take it back.
  const before = Promise.withResolvers(), late = Promise.withResolvers(), over = Promise.withResolvers()
  await page.route("**/activity", async (route) => { const old = await route.fetch(); before.resolve(); await late.promise; await route.fulfill({ response: old }); over.resolve() }, { times: 1 })
  await page.evaluate(() => dispatchEvent(new Event("nomiss-activity")))
  await before.promise
  await button(page, "Sara: Can view").click()
  await page.getByRole("group", { name: "What Sara may do" }).getByRole("button", { name: /Implementation/ }).click()
  await button(page, "Sara: Phase 8").waitFor()
  await until(async () => readFileSync(join(dir, "map/MAP.md"), "utf8").includes("\nwho: [08-implementation Sara]\n"), "Sara has phase 8")
  await sleep(1000) // the page has asked who is here since then
  const back = button(page, "Sara: Can view").waitFor({ timeout: 1000 }).then(() => true, () => false)
  late.resolve()
  await over.promise
  assert.equal(await back, false, "an older answer takes back what they were given")
  // Two presses right after each other both count, to give and to take away.
  const given = async (...phases) => {
    for (const name of [/Quality/, /Deployment/]) await page.getByRole("group", { name: "What Sara may do" }).getByRole("button", { name }).click()
    await until(async () => readFileSync(join(dir, "map/MAP.md"), "utf8").includes(`\nwho: [${phases.map((id) => `${id} Sara`).join(", ")}]\n`), `Sara has ${phases}`)
  }
  await given("08-implementation", "09-quality", "10-deployment")
  await button(page, "Sara: 3 phases").waitFor()
  await given("08-implementation")
  await button(page, "Sara: Phase 8").waitFor()
  assert.equal(await page.getByRole("menu").count(), 0, "nothing opens over the panel")
  for (const row of await people.getByRole("listitem").all()) assert(await row.evaluate((el) => { const at = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(at.x + 60, at.y + 20)) }), "who has access stays in sight")
  await violations(page, "share, what they may do")
  await shot(page, "share-may")
  assert.match(readFileSync(join(dir, "map/MAP.md"), "utf8"), /\nwho: \[08-implementation Sara\]\n/)
  await sara.getByText("08", { exact: true }).first().waitFor({ state: "attached" })
  // With many of them, their numbers take the room beside the open sidebar, and no more.
  const one = readFileSync(join(dir, "map/MAP.md"), "utf8")
  writeFileSync(join(dir, "map/MAP.md"), one.replace("[08-implementation Sara]", "[01-idea Sara, 02-discovery Sara, 03-product-definition Sara, 04-planning Sara, 05-design Sara, 06-architecture Sara, 07-foundations Sara, 08-implementation Sara, 09-quality Sara, 10-deployment Sara, 11-production-operations Sara, 12-analytics-feedback Sara]"))
  await sara.setViewportSize({ width: 768, height: 800 })
  await sara.keyboard.press("ControlOrMeta+b")
  await sara.getByText(/^01, 02, 03, /).waitFor()
  await still(sara)
  const [side, top] = await Promise.all(["aside[aria-label=Layers]", "header[data-floor]"].map((part) => sara.locator(part).boundingBox()))
  assert(side.width > 200 && top.x > side.x + side.width, "the bar of a guest lies over the sidebar")
  assert(top.width > 420, "the numbers of the phases leave room unused")
  writeFileSync(join(dir, "map/MAP.md"), one)
  await sara.keyboard.press("ControlOrMeta+b")
  await sara.setViewportSize({ width: 390, height: 800 })
  for (const gone of ["Share", "Stop the server", "No agent working", "Undo"]) assert.equal(await sara.getByRole("button", { name: gone }).count(), 0, gone)
  assert.equal(await sara.getByText("noguess").count(), 0, "a guest opens a program here")
  await violations(sara, "a guest's map")
  await sara.locator(CARD).click()
  await sara.getByRole("dialog").getByText("Split the cart.").first().waitFor()
  await violations(sara, "a guest's step")
  await shot(sara, "guest-step")
  const task = sara.getByRole("checkbox")
  if (!(await task.count())) await sara.getByRole("tab", { name: /Tasks/ }).click()
  await task.first().click({ force: true })
  await until(async () => readFileSync(step, "utf8").includes("[x] Split the cart."), "a guest's tick is written")
  await sara.getByRole("tab", { name: "Decision" }).click()
  await button(sara, "Write a note").click()
  await sara.getByLabel("Your note").fill("Two carts at once")
  await violations(sara, "a guest writes a note")
  await button(sara, "Save note").click()
  await sara.getByLabel("Your note").waitFor({ state: "detached" })
  assert.match(readFileSync(step, "utf8"), /- \d{4}-\d\d-\d\d: Sara, a guest: Two carts at once/)
  // What changes here is there a moment later, and the other way around: where she is, and the picture she gives herself.
  await sara.route("**/data", (route) => route.abort(), { times: 2 }) // and is asked for again when the line drops
  appendFileSync(step, "- [ ] Written meanwhile.\n")
  await sara.getByText("Written meanwhile.").first().waitFor()
  await people.getByText("Frontend").waitFor()
  await sara.getByLabel("Your picture").setInputFiles({ name: "me.png", mimeType: "image/png", buffer: picture })
  await until(async () => (await pictureOf("Sara").getAttribute("src")).startsWith("data:image/jpeg"), "a picture of their own")
  await button(page, "Sara: Phase 8").click()
  await page.getByRole("group", { name: "What Sara may do" }).waitFor({ state: "detached" })
  await violations(page, "share, who is here", "[aria-label=Share]")
  await shot(page, "share-people")
  await page.keyboard.press("Escape")
  await page.locator(CARD).locator("..").getByText("Sara").waitFor()
  await still(page)
  await shot(page, "host-map")

  // The person has a phone too. Who is put out is out at once, and the link with them; the others stay.
  await page.keyboard.press("ControlOrMeta+B") // as a phone has the sidebar
  await page.setViewportSize({ width: 390, height: 800 })
  await button(page, "Share").click()
  await people.getByText("Frontend").waitFor()
  await violations(page, "share, on a phone")
  await shot(page, "share-phone")
  await button(page, "Sara: Phase 8").click()
  await still(page)
  await violations(page, "share, what one may do on a phone")
  await shot(page, "share-may-phone")
  // Even where a phase that was given to them the moment before is still on its way, which is no news once it arrives.
  const arrives = Promise.withResolvers()
  await page.route("**/api/allow", async (route) => { await arrives.promise; await route.continue() }, { times: 1 })
  await page.getByRole("group", { name: "What Sara may do" }).getByRole("button", { name: /Quality/ }).click()
  await button(page, "Remove").click()
  await out(sara)
  await violations(sara, "the door, a link that is over")
  await shot(sara, "share-door-over")
  await people.getByText("Sara").waitFor({ state: "detached" })
  const answer = page.waitForResponse("**/api/allow")
  arrives.resolve()
  assert.equal((await answer).ok(), false, "one who is out is given a phase")
  await still(page)
  assert.equal(await panel.getByRole("alert").count(), 0, "it says that something went wrong")
  assert.match(readFileSync(join(dir, "map/MAP.md"), "utf8"), /\nwho: \[\]\n/)
  const next = await copied(/Copy new link$/)
  assert.notEqual(next, link)
  await out(await guest(link))
  const lena = await guest(next)
  await says(lena, "Lena")
  await inside(lena)
  assert.equal(await omar.locator(CARD).count(), 1, "one who stays is put out as well")
  await button(page, "Anyone with the link: Can view").click()
  await button(page, "Remove").click()
  await people.waitFor({ state: "detached" })
  for (const one of [omar, lena, third]) await out(one)
  await panel.getByRole("button", { name: /Copy link$/ }).waitFor()
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.keyboard.press("Escape")

  // Whose a phase is can be said without any link.
  await page.locator("[id='f:03-product-definition'] [data-title]").click()
  await page.getByRole("button", { name: "Assign" }).click()
  await page.getByLabel("Assign to").fill("Omar")
  await page.keyboard.press("Enter")
  await page.getByRole("button", { name: "Assigned to Omar" }).waitFor()
  await violations(page, "a phase of someone")
  await shot(page, "phase-who")
  assert.match(readFileSync(join(dir, "map/MAP.md"), "utf8"), /\nwho: \[03-product-definition Omar\]\n/)
  // Omar came by a link and only looks. With a phase given to them they have those that had their name, too.
  await page.keyboard.press("Escape")
  await button(page, "Share").click()
  const again = await guest(await copied(/Copy link$/))
  await says(again, "Omar")
  await inside(again)
  await again.getByText("View only").waitFor({ state: "attached" })
  await button(page, "Omar: Can view").click()
  await page.getByRole("group", { name: "What Omar may do" }).getByRole("button", { name: /Implementation/ }).click()
  await button(page, "Omar: 2 phases").waitFor()
}

const checks = { "no violations, light": () => noViolations("light"), "no violations, dark": () => noViolations("dark"), keyboard, writing, stopped, gone, icons, handmade, scripts, exporting, choosing, telling, speaking, asking, waiting, undoing, tabbing, reading, going, moving, dragging, pinching, idea, company,
  "agents, light": () => agents("light", { width: 1440, height: 900 }), "agents, dark on a small phone": () => agents("dark", { width: 320, height: 640 }), "which steps fit": fitting, suggesting, "suggesting, on a phone": () => suggesting({ width: 390, height: 844 }), system, "system, on a phone": () => system({ width: 390, height: 844 }), corner, panels, landing, deciding, closing: () => closing(1440), "closing, on a phone": () => closing(390), folding, naming, sounding, tying, skills, inviting }
// Six at a time, or as many as there are cores: with more, a page waits so long for its turn to draw that a click gives up. A name after the program runs only the checks with it.
const left = Object.entries(checks).filter(([name]) => name.includes(process.argv[3] ?? ""))
let failed = 0
await Promise.all(Array.from({ length: Math.min(6, availableParallelism()) }, async () => {
  for (let next; (next = left.shift());) {
    const [name, check] = next, pages = []
    try { await pagesOf.run(pages, check); console.log("ok  ", name) } catch (error) { failed++; console.log("FAIL", name, "\n", (error.message ?? String(error)).split("\n").slice(0, 12).join("\n"), /check\.mjs:\d+/.exec(error.stack)?.[0] ?? "") }
    await Promise.all(pages.map((page) => page.close())) // what still moves in them would slow the next ones down
  }
}))
await browser.close()
running.forEach((run) => run.kill())
rmSync(temp, { recursive: true, force: true })
process.exit(failed ? 1 : 0)
