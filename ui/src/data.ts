import { useSyncExternalStore } from "react"
import { stored } from "@/lib/utils"

export type Status = "done" | "for-now" | "in-progress" | "blocked" | "missed" | "deferred" | "n/a" | "not-started" | "not-yet" | "unwritten" | "broken"
export type Section = [string, string]

export interface Version { rev: string | null; date: string | null; subject: string; text: string; author?: string; login?: string | null }

export interface Step {
  id: string
  title: string
  written: boolean
  /** Added by the project, not one of the blueprint. */
  mine?: boolean
  status: Status
  /** What is wrong with a file that cannot be read. */
  broken?: string | null
  version: string | null
  changeability: string | null
  ongoing: boolean
  dependsOn: string[]
  feeds: string[]
  story: string
  purpose: string
  guide: Section[]
  project: { owner: string; approval: string; sections: Section[] } | null
  stack: string[]
  tasks?: { text: string; done: boolean }[]
  /** What an agent decided without the person: the line as it stands, what was decided, and what it could be. */
  forNow?: [line: string, what: string, could: string[]][]
  history: Version[]
  stale: string | null
  changed?: string | null
  unreviewed?: string | null
  /** What a step waits for before it counts, any one of them; null for one on the map. */
  waits?: string[] | null
  gaps: string[]
  tools?: string
  /** What an agent may open and follow here by itself, and whether it is on for this project. */
  skills: { name: string; what: string; link: string; on: boolean }[]
  key: boolean
  gist: string
  linked?: { name: string; status: Status; decision: string }[]
  local?: boolean
}

export interface Phase {
  id: string
  num: number
  title: string
  skipped?: string | null
  /** Who works on it, where the map says. */
  who?: string | null
  mine?: boolean
  body: string
  items: Step[]
  waiting?: Step[]
}

export interface Data {
  project: { name: string; stage: number; about: string; /** In one line. */ gist: string; github: string | null; /** Agents decide in place of asking. */ auto: boolean; situation: string[] | null; /** What nobody could say yet: it counts as if it were so. */ unsure: string[] } | null
  /** What can be true of a project, such as team, each with what it means. */
  situations: [string, string][]
  summary: { missed: number; stale: number; changed?: number; unreviewed?: number; gaps: number; blocked: number; older?: number } | null
  phases: Phase[]
  /** Whether every step is on the map, whether the user was asked, and how many fit; null until the project says what it is. */
  scope: { all: boolean; asked: boolean; total: number; fit: number | null } | null
  /** The step `nomiss check` says comes next, or MAP. */
  next: string | null
  /** What the page can take back of what it changed, and do again: what it was, and the step or phase. */
  undo?: [what: string, at: string] | null
  redo?: [what: string, at: string] | null
  /** Someone the person who serves the map let in: their name, the phases they may write in, and the change of the map their page came with. */
  guest?: { name: string; phases: string[]; face: string | null; map?: number }
  /** Who serves the map, as git names them. */
  me?: string | null
  version: string
}

declare global {
  interface Window { DATA: Data | null }
}

/** The map on screen. All of this is worked out again on every change to the map: read it where it is used, or in `derive`. */
export let DATA: Data
export let P: Data["project"]
export let steps: Step[], written: Step[]
/** Steps that fit the project but do not count until it grows: they can be opened and read, and are in no other list. */
export let waiting: Step[]
export let stepById: Map<string, Step>, phaseById: Map<string, Phase>
/** The furthest phase the project has reached: `stage` in map/MAP.md. */
export let reached: Phase | null
/** Where the work is: the first phase, up to the one reached, that still has an open step. */
export let stage: Phase | null
export let fedBy: Record<string, string[]>, neededBy: Record<string, string[]>
/** The phases with nothing but steps that wait. The one the work is in is never one of them, and the map is never left empty. */
export let idle: Phase[]
let NOW: Map<string, Status>

/** What was added on a page that cannot write to the map. */
interface Local { steps: { id: string; title: string }[]; phases: { id: string; title: string; after?: string; about?: string }[] }
const LOCAL = "nomiss-local:" + location.pathname
let local: Local = { steps: [], phases: [], ...stored(LOCAL) }
const saveLocal = (next: Local) => { local = next; localStorage.setItem(LOCAL, JSON.stringify(next)); take(sent) }
const blank = (id: string, title: string): Step => ({
  id, title, written: false, status: "not-started", version: null, changeability: null, ongoing: false, dependsOn: [], feeds: [],
  story: "", purpose: "", guide: [], project: null, stack: [], history: [], stale: null, gaps: [], skills: [], key: false, gist: "", local: true,
})
const slug = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "step"
export const addStep = (phase: string, title: string) => saveLocal({ ...local, steps: [...local.steps, { id: `${phase}/mine-${slug(title)}-${Date.now() % 1e5}`, title }] })
export const addPhase = (title: string, after?: string, about?: string) => saveLocal({ ...local, phases: [...local.phases, { id: `mine-${slug(title)}-${Date.now() % 1e5}`, title, after, about }] })
export const removeLocal = (id: string) => saveLocal({ steps: local.steps.filter((s) => s.id !== id && !s.id.startsWith(id + "/")), phases: local.phases.filter((p) => p.id !== id) })
export const isLocal = (id: string) => local.steps.some((s) => s.id === id) || local.phases.some((p) => p.id === id)

export const STATUS: Record<Status, string> = {
  done: "Done", "for-now": "Done for now", "in-progress": "In progress", blocked: "Blocked", missed: "Missed", deferred: "Deferred",
  "n/a": "Not applicable", "not-started": "Not started", "not-yet": "Not yet", unwritten: "Not written yet", broken: "Cannot be read",
}
export const OPEN = new Set<Status>(["not-started", "in-progress", "missed", "blocked", "broken"])
/** Whether agents decide in place of asking: a setting of the project, which those in a terminal follow too. */
export const isAuto = () => !!P?.auto
export const LOOK_BACK = "look back"
export const waitsFor = (s: Step) => (s.waits?.includes(LOOK_BACK) ? "From a phase the project had passed when this map began" : `Once ${s.waits!.map((w) => DATA.situations.find(([word]) => word === w)?.[1] ?? w).join(", or ")}`)
export const phaseOf = (id: string) => phaseById.get(id.split("/")[0])!

let sent = window.DATA!, turn = 0
const readers = new Set<() => void>(), works: (() => void)[] = []
/** Runs `work` now and on every change to the map, before the page is drawn anew. */
export const derive = (work: () => void) => { works.push(work); work() }
/** Changes with the map. */
export const useMap = () => useSyncExternalStore((l) => (readers.add(l), () => { readers.delete(l) }), () => turn)

export const sentMap = () => sent

/** Puts a map on the page, as the server sends it. */
function take(next: Data) {
  sent = next
  DATA = structuredClone(next)
  P = DATA.project
  for (const ph of local.phases) {
    const after = DATA.phases.findIndex((p) => p.id === ph.after), at = after < 0 ? DATA.phases.length : after + 1
    const n = after < 0 ? Math.floor(DATA.phases.at(-1)!.num) : Math.floor(DATA.phases[after].num)
    DATA.phases.splice(at, 0, { id: ph.id, num: n + 0.5, title: ph.title, mine: true, body: ph.about ? `<p>${ph.about.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)}</p>` : "", items: [] })
  }
  for (const st of local.steps) DATA.phases.find((p) => p.id === st.id.split("/")[0])?.items.push(blank(st.id, st.title))
  for (const p of DATA.phases) p.waiting = (p.waiting ?? []).map((s) => ({ ...s, status: "not-yet" }))
  steps = DATA.phases.flatMap((p) => p.items)
  written = steps.filter((s) => s.status !== "unwritten")
  waiting = DATA.phases.flatMap((p) => p.waiting!)
  stepById = new Map([...steps, ...waiting].map((s) => [s.id, s]))
  phaseById = new Map(DATA.phases.map((p) => [p.id, p]))
  fedBy = {}
  neededBy = {}
  for (const s of steps) {
    for (const f of s.feeds) (fedBy[f] ??= []).push(s.id)
    for (const d of s.dependsOn) (neededBy[d] ??= []).push(s.id)
  }
  reached = P ? DATA.phases.find((p) => p.num === P!.stage) ?? null : null
  stage = reached && (DATA.phases.find((p) => p.num <= reached!.num && p.skipped == null && p.items.some((s) => OPEN.has(s.status))) ?? reached)
  idle = DATA.phases.filter((p) => p !== stage && !outOfScope(p) && !p.items.length && p.waiting!.length > 0)
  if (idle.length === DATA.phases.length) idle = []
  NOW = new Map(steps.map((s) => [s.id, s.status]))
  for (const s of steps) s.status = statusAt(s, viewing)
  works.forEach((work) => work())
  turn++
  readers.forEach((l) => l())
}

let asked = 0, shown = 0, pressed = 0, last = JSON.stringify(sent)
/** Takes in the map as it is now, and says whether it got here. What someone is writing stays: nothing on the page is thrown away. */
export async function load() {
  const mine = ++asked, r = await fetch("/data").catch(() => null), answer = await r?.text().catch(() => "") ?? "", text = r?.ok ? answer : ""
  // Someone deleted, moved or broke the map: what is on the page stays, under what brings the map back.
  if (r) dispatchEvent(new CustomEvent("nomiss-gone", { detail: r.ok ? null : { title: r.status === 404 ? "The map is gone" : "The map cannot be read", why: answer } }))
  if (!text || pressed || mine < shown) return !!text
  shown = mine // the same map too: an older answer still on its way must not win over it
  if (text === last) return true
  const next: Data = JSON.parse(text)
  // Another nomiss answers now: its page is another one too.
  if (next.version !== DATA.version) { reload(); return true }
  last = text
  take(next)
  return true
}

export const statusOf = (s: Step): Status => (P || s.status === "unwritten" ? s.status : "not-started")

export const num = (n: number) => String(Math.floor(n)).padStart(2, "0") + (Number.isInteger(n) ? "" : "+")

export const outOfScope = (p: Phase) => p.skipped != null
export const settled = (p: Phase) => {
  const w = p.items.filter((i) => i.status !== "unwritten")
  return { written: w.length, settled: w.filter((i) => !OPEN.has(i.status)).length }
}

export const links = (s: Step) => [
  ["Depends on", s.dependsOn, false],
  ["Feeds back to", s.feeds, true],
  ["Needed by", neededBy[s.id] ?? [], false],
  ["Fed by", fedBy[s.id] ?? [], true],
] as const

export const linkTo = (id: string) => location.origin + location.pathname + location.search + "#" + id

// The link `nomiss serve` prints ends in a key: only a page that was opened with it may start an agent.
// A guest's page has no more use for what their link ends in.
if (/[#?&]i=/.test(location.href)) history.replaceState(null, "", location.pathname)
const KEY = "nomiss-key", given = location.hash.match(/^#k=([0-9a-f]+)$/)?.[1]
if (given) { localStorage.setItem(KEY, given); history.replaceState(null, "", location.pathname + location.search) }
export const key = () => localStorage.getItem(KEY) ?? ""

/** The line to `nomiss serve`. An exported page has none, and cannot write. */
export const server = (window as { NOMISS_LIVE?: EventSource }).NOMISS_LIVE
export const canWrite = !!server
/** The name of whoever is here by an invitation. They get the map as it is, and write only in the phases given to them. */
export const guest = sent.guest?.name
export const canEdit = (id: string) => canWrite || !!DATA.guest?.phases.includes(id.split("/")[0])

// A text field is on the page only while someone writes in it, but for one under an agent's question; the note box is busy
// while it holds words, and a card can hold answers not saved yet: a reload would lose them, so it waits.
const WRITING = "form:not(#above *), textarea:not(#above *, [inert] *), input:not([type=checkbox]), #above textarea:is(:focus, :not(:placeholder-shown)), #above [data-hold], .plvoice[data-busy]"
let waits = 0
const reload = () => {
  clearTimeout(waits)
  if (document.querySelector(WRITING)) waits = window.setTimeout(reload, 500)
  else location.reload()
}

/** To the server, with the key that says this is the person's own page: who may write, and taking a change back, need it too. */
export const post = (what: string, body: Record<string, unknown>, signal?: AbortSignal) => fetch("/api/" + what, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: key(), ...body }), signal })

export async function write(what: "task" | "note" | "settle" | "close" | "reopen" | "auto" | "skip" | "phase" | "step" | "situation" | "skill" | "scope" | "who" | "undo" | "redo" | "key" | "run" | "reply" | "halt" | "invite" | "noguess" | "allow" | "uninvite" | "face" | "stop" | "update", body: Record<string, unknown>) {
  const r = await post(what, body)
  const said = await r.text()
  if (!r.ok) throw new Error(said)
  if (!["key", "run", "reply", "halt", "invite", "noguess", "stop", "update"].includes(what)) await load()
  return said
}

/** The same for what is pressed in a step, shown before the server has done it: `then` is what the step will be. Where the server could not, the step is as it was. */
export async function press(what: Parameters<typeof write>[0], id: string, body: Record<string, unknown>, then: Partial<Step>) {
  const was = sent, now = { ...was, phases: was.phases.map((p) => ({ ...p, items: p.items.map((s) => (s.id === id ? { ...s, ...then } : s)) })) }
  pressed++
  last = ""
  take(now)
  try {
    const r = await post(what, { id, ...body })
    if (!r.ok) throw new Error(await r.text())
  } catch (error) {
    if (sent === now) take(was)
    throw error
  } finally {
    // Whatever was asked for before the server had done it is older than what is on the page.
    pressed--
    shown = asked + 1
    void load()
  }
}

export async function stopServer() {
  try {
    await write("stop", {})
  } catch (error) {
    if (!(error instanceof TypeError)) throw error
  }
}

export type Snap = { rev: string | null; date: string | null; subject: string }
export const CURRENT: Snap = { rev: null, date: null, subject: "Current" }
let viewing = CURRENT

export function versionsOf(list: Step[]): Snap[] {
  const seen = new Map<string, Snap>()
  let dirty = false
  for (const s of list) for (const v of s.history) v.rev ? seen.has(v.rev) || seen.set(v.rev, v) : (dirty = true)
  const commits = [...seen.values()].sort((a, b) => Date.parse(b.date!) - Date.parse(a.date!))
  return [CURRENT, ...(dirty ? commits : commits.slice(1))]
}

/** A step's status in the current map, whatever version is on screen. */
export const nowOf = (s: Step): Status => NOW.get(s.id) ?? s.status
/** Whether an older version shows a step otherwise than now. Missed is worked out, never written in a file: it counts as not started. */
export const differsNow = (s: Step) => {
  const file = (x: Status) => (x === "missed" ? "not-started" : x)
  return file(nowOf(s)) !== file(s.status)
}
/** How many steps a commit changed. */
export const changedIn = (rev: string) => steps.filter((s) => s.history.some((h) => h.rev === rev)).length

export const at = (s: Step, v: Snap) =>
  v.rev === null ? s.history[0] ?? null : s.history.find((h) => h.rev && Date.parse(h.date!) <= Date.parse(v.date!)) ?? null
export function statusAt(s: Step, v: Snap): Status {
  if (!P) return s.status === "unwritten" ? "unwritten" : "not-started"
  if (v.rev === null) return NOW.get(s.id) ?? s.status
  const said = at(s, v)?.text.match(/^status:\s*["']?([\w/-]+)/m)?.[1] ?? ""
  if (said === "done" && /^## For now\s*$(?:\n(?!## ).*)*?\n[-*] /m.test(at(s, v)!.text)) return "for-now"
  return Object.hasOwn(STATUS, said) ? said as Status : "not-started"
}

const viewers = new Set<() => void>()
export function viewAt(v: Snap) {
  for (const s of steps) s.status = statusAt(s, v)
  viewing = v
  viewers.forEach((l) => l())
}
export const useViewing = () => useSyncExternalStore((l) => (viewers.add(l), () => { viewers.delete(l) }), () => viewing)

take(sent)
