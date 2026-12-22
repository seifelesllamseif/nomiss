// Opens the page in Chrome the way `nomiss serve` shows it: no accessibility failures, usable from the keyboard, and
// nothing someone is writing gets lost. `cargo build` first, then `npm run check` here.
import assert from "node:assert/strict"
import { spawn, spawnSync } from "node:child_process"
import { once } from "node:events"
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { delimiter, join, resolve } from "node:path"
import { setTimeout as sleep } from "node:timers/promises"
import { pathToFileURL } from "node:url"
import { chromium } from "playwright-core"

const nomiss = resolve(import.meta.dirname, process.argv[2] ?? "../target/debug/nomiss")
const axe = join(import.meta.dirname, "node_modules/axe-core/axe.min.js")
const temp = mkdtempSync(join(tmpdir(), "nomiss-page-"))
const browser = await chromium.launch({ channel: "chrome" })
const running = new Set()

// Stands in for Claude Code, whose name it has: asks twice, and once it is answered keeps the answer and says it is done.
mkdirSync(join(temp, "bin"))
writeFileSync(join(temp, "bin/claude"), `#!/usr/bin/env node
const { readFileSync, writeFileSync } = require("node:fs")
const told = readFileSync(0, "utf8"), again = process.argv.includes("--resume")
writeFileSync(again ? "answers.txt" : "told.txt", told)
console.log(JSON.stringify({ type: "result", session_id: "s-1", is_error: false, result: again ? "People sign in by a link." : "ASK: How should people sign in?\\n- With a password\\n- With a link\\n\\nASK: How long may they stay?\\n- One day\\n- One week" }))
`, { mode: 0o755 })
const env = { ...process.env, HOME: temp, PATH: join(temp, "bin") + delimiter + process.env.PATH }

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
  writeFileSync(join(dir, STEP), "---\nstatus: in-progress\nguidance: 1\n---\n\n## Decision\n\nReact.\n\n## Tasks\n\n- [ ] Split the cart.\n")
  return dir
}

/** A project of its own for each check, served, with a page open on it. */
async function open(name, options) {
  const dir = project(name), step = join(dir, STEP)
  const { run, url } = await start(dir)
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...options })
  page.setDefaultTimeout(5000)
  await page.addInitScript(hearing)
  await page.goto(url)
  await page.locator("[data-hit]").first().waitFor()
  return { page, run, url, dir, step, agentWrites: () => appendFileSync(step, "\nAn agent wrote this.\n") }
}
const button = (page, name) => page.getByRole("button", { name }).first()
const reloads = (page, timeout = 10000) => page.waitForEvent("load", { timeout }).then(() => true, () => false)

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
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect.getComputedTiming().endTime === Infinity))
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
}

async function keyboard() {
  const { page } = await open("keyboard")
  for (let i = 0; i < 90; i++) {
    await page.keyboard.press("Tab")
    const card = await page.evaluate(() => {
      const e = document.activeElement, r = e.getBoundingClientRect(), look = getComputedStyle(e)
      const clear = [[r.left + 4, r.top + 4], [r.right - 4, r.bottom - 4]].every(([x, y]) => e.contains(document.elementFromPoint(x, y)))
      return { name: e.getAttribute("aria-label") ?? e.innerText, clear, ring: look.boxShadow !== "none" }
    })
    assert.ok(card.clear && card.ring, `focus is hidden on ${JSON.stringify(card)}`)
  }
  for (const name of ["Search", "Settings", "Add phase", "shop, project overview"]) await opened(page, name)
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
  await sleep(1500) // the server starts to watch once a page is open
  let reload = reloads(page)
  agentWrites()
  assert.ok(await reload, "a change shows by itself")

  const what = "Move every order from the old shop."
  await button(page, "Add phase").click()
  await page.getByLabel("Name").fill("Data migration")
  await page.getByLabel("What it is for").fill(what)
  reload = reloads(page, 3000)
  agentWrites()
  assert.equal(await reload, false, "a change waits while someone writes")
  reload = reloads(page)
  await page.getByRole("dialog").getByRole("button", { name: "Add phase" }).click()
  assert.ok(await reload, "and shows once it is saved")
  assert.ok(readFileSync(join(dir, "map/data-migration/_phase.md"), "utf8").includes(what))

  // Words that were heard are kept when the listening breaks off, or the note cannot be saved.
  const dictate = async () => {
    await button(page, "Dictate a note").click()
    await page.getByRole("group").getByRole("button", { name: "Dictate a note" }).click()
    await page.getByText("Ask about refunds").waitFor()
  }
  await page.locator(CARD).click()
  await dictate()
  await page.evaluate(() => dropLine())
  await page.getByText("Not saved: Dictation could not reach the speech service.").waitFor()
  assert.equal(await page.getByLabel("Your note").inputValue(), "Ask about refunds")
  await button(page, "Discard").click()

  await dictate()
  renameSync(step, step + ".away")
  await button(page, "Add note").click()
  await page.getByText("Not saved: not in the map").waitFor()
  await page.getByLabel("Your note").fill("Ask about refunds and returns")
  renameSync(step + ".away", step)
  reload = reloads(page)
  await button(page, "Save note").click()
  assert.ok(await reload, "a saved note shows")
  assert.match(readFileSync(step, "utf8"), /Ask about refunds and returns/)

  await page.route("**/api/task", (request) => request.fulfill({ status: 500, body: "the disk is full" }))
  await page.getByRole("dialog").getByText("Split the cart.").click()
  await page.getByText("Not saved: the disk is full").waitFor()
  assert.equal(await page.getByRole("checkbox").isChecked(), false, "a tick that was not saved is taken back")
}

async function stopped() {
  const { page, run, url, dir } = await open("stopped")
  await button(page, "Add phase").click()
  await page.getByLabel("Name").fill("Data migration")
  const away = page.getByText("The server is stopped"), { port } = new URL(url)
  run.kill()
  await away.waitFor()
  // Another project's map at the same address is not this one: what is written here must not end up there.
  const other = await start(project("other"), port)
  await page.waitForResponse((r) => r.url().endsWith("/project"), { timeout: 15000 })
  await sleep(300)
  assert.ok(await away.isVisible(), "another project's map is not taken for this one")
  other.run.kill()
  await once(other.run, "exit")
  await start(dir, port)
  await away.waitFor({ state: "detached", timeout: 15000 })
  assert.equal(await page.getByLabel("Name").inputValue(), "Data migration")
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
}

/** The same path on every dialog: up to the phase and the project, beside with an arrow, down from a list. */
async function moving() {
  const { page } = await open("moving"), path = page.getByRole("navigation", { name: "Where you are" })
  const at = (title) => page.getByRole("dialog").getByRole("heading", { level: 2 }).first().filter({ hasText: title }).waitFor()
  const [first, second] = await page.locator("[id^='n:']").evaluateAll((all) => all.map((e) => e.innerText.trim()))
  await page.locator("[id^='n:']").first().click()
  await at(first)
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
  const copy = await browser.newPage()
  await copy.goto(pathToFileURL(file).href)
  await copy.locator("[data-hit]").first().waitFor({ timeout: 5000 })
  await foreign(copy, "a downloaded copy")
}

/** A row or a button of the card above the toolbar. It takes no answer in its first moment, which may be a second click. */
async function press(page, name) { await sleep(350); await page.locator("#above > section").getByRole("button", { name }).first().click() }

const ABOVE = "#above" // the map behind it is looked at on its own, and is partly covered here
/** An agent is started, asks and is answered, all in the one card; which one is asked once and never assumed. */
async function agents(colorScheme, viewport) {
  const { page, dir } = await open(`agents-${colorScheme}`, { colorScheme, viewport, ...FOR_AXE })
  const card = page.locator("#above > section"), main = page.locator("#start")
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
  await press(page, /^Claude Code/)
  await page.getByText("How should people sign in?").waitFor()
  assert.equal(await page.locator("[role=dialog]").count(), 0)
  await violations(page, "a question", ABOVE)
  await sleep(350)
  await page.keyboard.press("2")
  await page.getByText("How long may they stay?").waitFor()
  await page.reload()
  await page.getByText("How long may they stay?").waitFor() // what was answered lives through a reload
  await press(page, "Something else")
  await page.getByLabel("In your own words").fill("Three days")
  await violations(page, "own words", ABOVE)
  await page.keyboard.press("Enter")
  await page.getByText("People sign in by a link.").waitFor()
  await violations(page, "done", ABOVE)
  assert.match(readFileSync(join(dir, "answers.txt"), "utf8"), /sign in\?\nAnswer: With a link\n[^]*stay\?\nAnswer: Three days/)
  await press(page, "Close")
  await main.click()
  await card.getByRole("button", { name: /With Claude Code/ }).waitFor()
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll("#above > section")].some((e) => e.getBoundingClientRect().right > innerWidth))
  assert.equal(wide, false, "the card fits the screen")
}

/** All the steps count until the person takes the smaller map, and they can have them back. */
async function fitting() {
  const dir = join(temp, "fitting"), head = () => readFileSync(join(dir, "map/MAP.md"), "utf8")
  mkdirSync(dir)
  spawnSync(nomiss, ["init", dir], { env })
  assert.match(head(), /^steps: all\b/m)
  const { url } = await start(dir), page = await browser.newPage({ viewport: { width: 390, height: 780 }, ...FOR_AXE })
  page.setDefaultTimeout(5000)
  await page.goto(url)
  const where = () => page.evaluate(() => document.querySelector("[data-hit]").getBoundingClientRect().toJSON())
  await page.locator("[aria-current=location]").waitFor() // the page has taken its place
  await sleep(350)
  const stood = await where()
  await button(page, "See which fit").click()
  const card = page.locator("#above > section"), done = card.getByRole("button", { name: /^Show only these/ }), next = card.getByRole("button", { name: "Next", exact: true })
  await press(page, "Web app or site")
  await violations(page, "what it is", ABOVE)
  await next.click()
  for (let i = 0; i < 12 && !await done.count(); i++) {
    await sleep(400)
    if (await done.count()) break
    if (!await next.count() || await next.isDisabled()) await card.locator("li button").first().click()
    await sleep(100)
    if (await next.count() && await next.isEnabled()) await next.click()
  }
  assert.match(head(), /^steps: all\b/m, "nothing is written before the person says so")
  await page.waitForFunction(() => !document.querySelector(".leaving")) // what fades out is taken away
  assert.deepEqual(await where(), stood, "the map stays where the person was looking")
  await violations(page, "which steps fit", ABOVE)
  await press(page, /^Show only these/)
  await page.waitForEvent("load")
  assert.match(head(), /^steps: fit\b/m)
  await page.locator("[data-hit]").first().waitFor()
  // All of them again, from the bar, and the answers are still there.
  const answered = head().match(/^(types|situation|stage):.*/gm)
  await button(page, /which fit$/).click()
  await press(page, /^Keep all/)
  await page.waitForEvent("load")
  assert.match(head(), /^steps: all\b/m)
  assert.deepEqual(head().match(/^(types|situation|stage):.*/gm), answered)
  await button(page, /which fit$/).click()
  await page.getByText("as it is now").waitFor()
}

const checks = { "no violations, light": () => noViolations("light"), "no violations, dark": () => noViolations("dark"), keyboard, writing, stopped, scripts, going, moving,
  "agents, light": () => agents("light", { width: 1440, height: 900 }), "agents, dark on a small phone": () => agents("dark", { width: 320, height: 640 }), "which steps fit": fitting }
const results = await Promise.allSettled(Object.entries(checks).map(async ([name, check]) => {
  try { await check(); console.log("ok  ", name) } catch (error) { console.log("FAIL", name, "\n", (error.message ?? String(error)).split("\n").slice(0, 12).join("\n")); throw error }
}))
await browser.close()
running.forEach((run) => run.kill())
rmSync(temp, { recursive: true, force: true })
process.exit(results.some((r) => r.status === "rejected") ? 1 : 0)
