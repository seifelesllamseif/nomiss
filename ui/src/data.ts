import { useSyncExternalStore } from "react"

export type Status = "done" | "in-progress" | "blocked" | "missed" | "deferred" | "n/a" | "not-started" | "not-yet" | "unwritten"
export type Section = [string, string]

export interface Version { rev: string | null; date: string | null; subject: string; text: string; author?: string; login?: string | null }

export interface Step {
  id: string
  title: string
  written: boolean
  status: Status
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
  history: Version[]
  stale: string | null
  changed?: string | null
  unreviewed?: string | null
  /** What a step waits for before it counts, any one of them; null for one on the map. */
  waits?: string[] | null
  gaps: string[]
  tools?: string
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
  mine?: boolean
  body: string
  items: Step[]
  waiting?: Step[]
}

export interface Data {
  project: { name: string; stage: number; about: string; github: string | null; situation: string[] | null } | null
  /** What can be true of a project, such as team, each with what it means. */
  situations: [string, string][]
  summary: { missed: number; stale: number; changed?: number; unreviewed?: number; gaps: number; blocked: number; older?: number } | null
  phases: Phase[]
  /** Whether every step is on the map, whether the user was asked, and how many fit; null until the project says what it is. */
  scope: { all: boolean; asked: boolean; total: number; fit: number | null } | null
  /** The step `nomiss check` says comes next, or MAP. */
  next: string | null
  version: string
}

declare global {
  interface Window { DATA: Data | null }
}

export const DATA = window.DATA!
export const P = DATA.project

export interface Local { hidden: string[]; steps: { id: string; title: string }[]; phases: { id: string; title: string; after?: string; about?: string }[] }
const LOCAL = "nomiss-local:" + location.pathname
export const local: Local = (() => {
  try { return { hidden: [], steps: [], phases: [], ...JSON.parse(localStorage.getItem(LOCAL) ?? "{}") } } catch { return { hidden: [], steps: [], phases: [] } }
})()
export const saveLocal = (next: Local) => { localStorage.setItem(LOCAL, JSON.stringify(next)); location.reload() }
const blank = (id: string, title: string): Step => ({
  id, title, written: false, status: "not-started", version: null, changeability: null, ongoing: false, dependsOn: [], feeds: [],
  story: "", purpose: "", guide: [], project: null, stack: [], history: [], stale: null, gaps: [], key: false, gist: "", local: true,
})

for (const ph of local.phases) {
  const after = DATA.phases.findIndex((p) => p.id === ph.after), at = after < 0 ? DATA.phases.length : after + 1
  const n = after < 0 ? Math.floor(DATA.phases.at(-1)!.num) : Math.floor(DATA.phases[after].num)
  DATA.phases.splice(at, 0, { id: ph.id, num: n + 0.5, title: ph.title, mine: true, body: ph.about ? `<p>${ph.about.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)}</p>` : "", items: [] })
}
for (const st of local.steps) DATA.phases.find((p) => p.id === st.id.split("/")[0])?.items.push(blank(st.id, st.title))
DATA.phases = DATA.phases.filter((p) => !local.hidden.includes(p.id))
for (const p of DATA.phases) {
  p.items = p.items.filter((s) => !local.hidden.includes(s.id))
  p.waiting = (p.waiting ?? []).filter((s) => !local.hidden.includes(s.id)).map((s) => ({ ...s, status: "not-yet" }))
}
const slug = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "step"
export const addStep = (phase: string, title: string) => saveLocal({ ...local, steps: [...local.steps, { id: `${phase}/mine-${slug(title)}-${Date.now() % 1e5}`, title }] })
export const addPhase = (title: string, after?: string, about?: string) => saveLocal({ ...local, phases: [...local.phases, { id: `mine-${slug(title)}-${Date.now() % 1e5}`, title, after, about }] })

export const removeLocal = (id: string) => saveLocal({
  hidden: local.steps.some((s) => s.id === id) || local.phases.some((p) => p.id === id) ? local.hidden : [...local.hidden, id],
  steps: local.steps.filter((s) => s.id !== id && !s.id.startsWith(id + "/")),
  phases: local.phases.filter((p) => p.id !== id),
})

export const STATUS: Record<Status, string> = {
  done: "Done", "in-progress": "In progress", blocked: "Blocked", missed: "Missed", deferred: "Deferred",
  "n/a": "Not applicable", "not-started": "Not started", "not-yet": "Not yet", unwritten: "Not written yet",
}
export const OPEN = new Set<Status>(["not-started", "in-progress", "missed", "blocked"])

export const steps = DATA.phases.flatMap((p) => p.items)
export const written = steps.filter((s) => s.status !== "unwritten")
/** Steps that fit the project but do not count until it grows: they can be opened and read, and are in no other list. */
export const waiting = DATA.phases.flatMap((p) => p.waiting ?? [])
export const stepById = new Map([...steps, ...waiting].map((s) => [s.id, s]))
const MEANS = new Map(DATA.situations)
export const LOOK_BACK = "look back"
export const waitsFor = (s: Step) => (s.waits?.includes(LOOK_BACK) ? "From a phase the project had passed when this map began" : `Once ${s.waits!.map((w) => MEANS.get(w) ?? w).join(", or ")}`)
export const phaseById = new Map(DATA.phases.map((p) => [p.id, p]))
export const phaseOf = (id: string) => phaseById.get(id.split("/")[0])!
export const fedBy: Record<string, string[]> = {}
export const neededBy: Record<string, string[]> = {}
for (const s of steps) {
  for (const f of s.feeds) (fedBy[f] ??= []).push(s.id)
  for (const d of s.dependsOn) (neededBy[d] ??= []).push(s.id)
}
/** The furthest phase the project has reached: `stage` in map/MAP.md. */
export const reached = P ? DATA.phases.find((p) => p.num === P.stage) ?? null : null
/** Where the work is: the first phase, up to the one reached, that still has an open step. */
export const stage = reached && (DATA.phases.find((p) => p.num <= reached.num && p.skipped == null && p.items.some((s) => OPEN.has(s.status))) ?? reached)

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
const KEY = "nomiss-key", given = location.hash.match(/^#k=([0-9a-f]+)$/)?.[1]
if (given) { localStorage.setItem(KEY, given); history.replaceState(null, "", location.pathname + location.search) }
export const key = () => localStorage.getItem(KEY) ?? ""

/** The line to `nomiss serve`. An exported page has none, and cannot write. */
export const server = (window as { NOMISS_LIVE?: EventSource }).NOMISS_LIVE
export const canWrite = !!server

// A text field is on the page only while someone writes in it, but for one under an agent's question; the note box is busy
// while it holds words, and a card can hold answers not saved yet: a reload would lose them, so it waits.
const WRITING = "form:not(#above *), textarea:not(#above *), input:not([type=checkbox]), #above textarea:is(:focus, :not(:placeholder-shown)), #above [data-hold], .plvoice[data-busy]"
let waits = 0
export const reload = () => {
  clearTimeout(waits)
  if (document.querySelector(WRITING)) waits = window.setTimeout(reload, 500)
  else location.reload()
}

export async function write(what: "task" | "note" | "skip" | "phase" | "step" | "situation" | "scope" | "run" | "reply" | "halt" | "stop" | "update", body: Record<string, unknown>) {
  const r = await fetch("/api/" + what, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
  if (!r.ok) throw new Error(await r.text())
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
const NOW = new Map(steps.map((s) => [s.id, s.status]))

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
  const f = at(s, v)
  return (f?.text.match(/^status:\s*(\S+)/m)?.[1] as Status) ?? "not-started"
}

let viewing = CURRENT
const viewers = new Set<() => void>()
export function viewAt(v: Snap) {
  for (const s of steps) s.status = statusAt(s, v)
  viewing = v
  viewers.forEach((l) => l())
}
export const useViewing = () => useSyncExternalStore((l) => (viewers.add(l), () => { viewers.delete(l) }), () => viewing)
