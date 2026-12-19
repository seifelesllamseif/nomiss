import { useSyncExternalStore } from "react"
// The map, as view.mjs build() makes it, and the lookups the page needs.
export type Status = "done" | "in-progress" | "blocked" | "missed" | "deferred" | "n/a" | "not-started" | "unwritten"
export type Section = [string, string] // [heading, html]

export interface Version { rev: string | null; date: string | null; subject: string; text: string; author?: string }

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
  story: string // one sentence: what goes wrong when this step is skipped
  purpose: string
  guide: Section[]
  project: { owner: string; approval: string; sections: Section[] } | null
  stack: string[]
  tasks?: { text: string; done: boolean }[] // top-level bullets under ## Tasks
  history: Version[] // newest first; an uncommitted edit has rev null
  stale: string | null
  gaps: string[]
  key: boolean
  gist: string
  local?: boolean // added in this browser, not in the map
}

export interface Phase {
  id: string
  num: number
  title: string
  later: boolean
  skipped?: string | null // the project skipped it; the html of why
  mine?: boolean // the project's own phase, from map/<folder>/_phase.md
  body: string
  items: Step[]
}

export interface Data {
  project: { name: string; stage: number; about: string } | null
  summary: { missed: number; stale: number; gaps: number; blocked: number } | null
  phases: Phase[]
}

declare global {
  interface Window { DATA: Data | null }
}

export const DATA = window.DATA!
export const P = DATA.project

// Steps and phases added or removed in this browser only: the map and the
// blueprint never see them. Applied once, at load; a change reloads the page.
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
// Yours sit after the phase you picked, as the project's own do (view.mjs).
for (const ph of local.phases) {
  const after = DATA.phases.findIndex((p) => p.id === ph.after), at = after < 0 ? DATA.phases.length : after + 1
  const n = after < 0 ? Math.floor(DATA.phases.at(-1)!.num) : Math.floor(DATA.phases[after].num)
  DATA.phases.splice(at, 0, { id: ph.id, num: n + 0.5, title: ph.title, later: false, mine: true, body: ph.about ? `<p>${ph.about.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)}</p>` : "", items: [] })
}
for (const st of local.steps) DATA.phases.find((p) => p.id === st.id.split("/")[0])?.items.push(blank(st.id, st.title))
DATA.phases = DATA.phases.filter((p) => !local.hidden.includes(p.id))
for (const p of DATA.phases) p.items = p.items.filter((s) => !local.hidden.includes(s.id))
const slug = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "step"
export const addStep = (phase: string, title: string) => saveLocal({ ...local, steps: [...local.steps, { id: `${phase}/mine-${slug(title)}-${Date.now() % 1e5}`, title }] })
export const addPhase = (title: string, after?: string, about?: string) => saveLocal({ ...local, phases: [...local.phases, { id: `mine-${slug(title)}-${Date.now() % 1e5}`, title, after, about }] })
// Removing something you added deletes it; removing the map's own only hides it here.
export const removeLocal = (id: string) => saveLocal({
  hidden: local.steps.some((s) => s.id === id) || local.phases.some((p) => p.id === id) ? local.hidden : [...local.hidden, id],
  steps: local.steps.filter((s) => s.id !== id && !s.id.startsWith(id + "/")),
  phases: local.phases.filter((p) => p.id !== id),
})

export const STATUS: Record<Status, string> = {
  done: "Done", "in-progress": "In progress", blocked: "Blocked", missed: "Missed", deferred: "Deferred",
  "n/a": "Not applicable", "not-started": "Not started", unwritten: "Not written yet",
}
export const OPEN = new Set<Status>(["not-started", "in-progress", "missed", "blocked"])

export const steps = DATA.phases.flatMap((p) => p.items)
export const written = steps.filter((s) => s.status !== "unwritten")
export const stepById = new Map(steps.map((s) => [s.id, s]))
export const phaseById = new Map(DATA.phases.map((p) => [p.id, p]))
export const phaseOf = (id: string) => phaseById.get(id.split("/")[0])!
export const fedBy: Record<string, string[]> = {}
export const neededBy: Record<string, string[]> = {}
for (const s of steps) {
  for (const f of s.feeds) (fedBy[f] ??= []).push(s.id)
  for (const d of s.dependsOn) (neededBy[d] ??= []).push(s.id)
}
export const stage = P ? DATA.phases.find((p) => p.num === P.stage) ?? null : null

// Without a project there is nothing to report but whether guidance exists.
export const statusOf = (s: Step): Status => (P || s.status === "unwritten" ? s.status : "not-started")
// A phase's number; the project's own phases read as the one they follow, plus.
export const num = (n: number) => String(Math.floor(n)).padStart(2, "0") + (Number.isInteger(n) ? "" : "+")
// Out of scope: not in v1 of the blueprint, or skipped by the project.
export const outOfScope = (p: Phase) => p.later || p.skipped != null
export const settled = (p: Phase) => {
  const w = p.items.filter((i) => i.status !== "unwritten")
  return { written: w.length, settled: w.filter((i) => !OPEN.has(i.status)).length }
}

// Every step linked to this one, with the kind of line drawn for it.
export const links = (s: Step) => [
  ["Depends on", s.dependsOn, false],
  ["Feeds back to", s.feeds, true],
  ["Needed by", neededBy[s.id] ?? [], false],
  ["Fed by", fedBy[s.id] ?? [], true],
] as const

export const linkTo = (id: string) => location.origin + location.pathname + location.search + "#" + id

// `nomiss serve` lets its own page write back to the map: tick a task, add a
// note. The file `nomiss view` makes is read-only.
export const canWrite = !!(window as { NOMISS_WRITE?: boolean }).NOMISS_WRITE
export async function write(what: "task" | "note" | "skip" | "phase" | "step", body: Record<string, unknown>) {
  const r = await fetch("/api/" + what, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
  if (!r.ok) throw new Error(await r.text())
}

// ── versions: the map as it stood at a commit ──

export type Snap = { rev: string | null; date: string | null; subject: string }
export const CURRENT: Snap = { rev: null, date: null, subject: "Current" }
const NOW = new Map(steps.map((s) => [s.id, s.status]))
// Every commit that touched a map file in scope, newest first, after the working copy.
// When nothing is uncommitted, the newest commit is the current version: listed once.
export function versionsOf(list: Step[]): Snap[] {
  const seen = new Map<string, Snap>()
  let dirty = false
  for (const s of list) for (const v of s.history) v.rev ? seen.has(v.rev) || seen.set(v.rev, v) : (dirty = true)
  const commits = [...seen.values()].sort((a, b) => Date.parse(b.date!) - Date.parse(a.date!))
  return [CURRENT, ...(dirty ? commits : commits.slice(1))]
}

// A step's file as it stood at a version: the newest commit of it no later than that one.
export const at = (s: Step, v: Snap) =>
  v.rev === null ? s.history[0] ?? null : s.history.find((h) => h.rev && Date.parse(h.date!) <= Date.parse(v.date!)) ?? null
export function statusAt(s: Step, v: Snap): Status {
  if (!P) return s.status === "unwritten" ? "unwritten" : "not-started"
  if (v.rev === null) return NOW.get(s.id) ?? s.status
  const f = at(s, v)
  return (f?.text.match(/^status:\s*(\S+)/m)?.[1] as Status) ?? "not-started"
}

// Show the whole map at a version: every step takes the status its file had
// then. Read-only, and only in this tab; CURRENT puts today back.
let viewing = CURRENT
const viewers = new Set<() => void>()
export function viewAt(v: Snap) {
  for (const s of steps) s.status = statusAt(s, v)
  viewing = v
  viewers.forEach((l) => l())
}
export const useViewing = () => useSyncExternalStore((l) => (viewers.add(l), () => { viewers.delete(l) }), () => viewing)
