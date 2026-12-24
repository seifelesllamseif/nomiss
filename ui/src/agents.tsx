import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { bare, cn, plural, stored, tokens } from "@/lib/utils"
import { fades, smooth } from "@/motion"
import { DATA, STATUS, isAuto, canWrite, guest, load as loadMap, num, phaseById, nowOf, stepById, useMap, write } from "@/data"
import { faces } from "@/avatar"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tip } from "@/tip"
import { BrushCleaning, ChevronDown, ChevronUp, CircleCheck, CircleDashed, LoaderCircle } from "lucide-react"
import { Auto, ListChecks, LocateFixed } from "@/icons"
import { hear } from "@/alerts"
import { tell } from "@/run"

// What agents report with `nomiss working`, and the step files that changed lately, from the live server.
export type AgentState = "thinking" | "writing" | "asks" | "done" | "idle"
export interface Agent { name: string; step: string | null; state: AgentState; at: number }
interface Report { agent: string; step: string | null; state: "working" | "done" | "stopped"; at: number }
/** The agent started from this page: at work, or with something to say. */
export interface Run {
  agent: string; name: string; model: string; step: string | null; state: "working" | "asks" | "done" | "failed"; now: string; said: string
  asks: { ask: string; many: boolean; answers: string[] }[]; at: number; of: number; /** Steps it goes on with after those, for as long as the map is on auto. */ then: number; before: [id: string, said: string, tokens: number][]; talks: boolean
  /** What it used so far, and what it was given again out of its cache. */
  tokens: number; again: number
}
interface Started { run: Run | null; programs: { id: string; name: string; /** Its models for a step that is words and for one that is code. */ fits: [string, string] | null; /** Whether it can say an export in another language. */ translates: boolean }[]; recommended: string | null }
/** Someone who came in by the link: whether they may work, when their page last asked, and what they have open. */
export interface Person { name: string; face?: string | null; works: boolean; seen: number; here: boolean; at: string | null }
/** The link to this map: whether it leads here, until when if it ends by itself, and whether it is one nobody was given yet. */
type Link = { open: boolean; until: number | null; fresh: boolean } | null
interface Snap extends Started { link: Link; people: Person[]; agents: Agent[]; written: Record<string, number>; now: number }

const DONE_FOR = 8e3, WRITING_FOR = 8e3, UNREPORTED_FOR = 2 * 60e3, EDITED_FOR = 10 * 60e3, IDLE_AFTER = 15 * 60e3, GONE_AFTER = 2 * 3600e3
/** Who an edit no agent reported is shown as. */
const SOMEONE = "someone"
// What was so before the page reloaded, until the server answers: the map would look still for a moment.
const RAW = "nomiss-activity"
let raw: Started & { link: Link; people: Person[]; reports: Report[]; written: Record<string, number>; skew: number } = { link: null, people: [], reports: [], written: {}, skew: 0, run: null, programs: [], recommended: null, ...(canWrite && JSON.parse(sessionStorage.getItem(RAW) ?? "{}")) }
let snap: Snap = { link: null, people: [], agents: [], written: {}, now: Date.now(), run: null, programs: [], recommended: null }
const listeners = new Set<() => void>()

function derive() {
  const now = Date.now() + raw.skew
  const agents = raw.reports.flatMap((r): Agent[] => {
    const age = now - r.at, wrote = r.step ? raw.written[r.step] : undefined
    const state: AgentState | null = r.state === "stopped" ? null
      : r.state === "done" ? (age < DONE_FOR ? "done" : null)
      : raw.run?.state === "asks" && raw.run.agent === r.agent ? "asks"
      : age > GONE_AFTER ? null
      : wrote && wrote >= r.at && now - wrote < WRITING_FOR ? "writing"
      : age > IDLE_AFTER && !(wrote && now - wrote < IDLE_AFTER) ? "idle"
      : "thinking"
    return state ? [{ name: r.agent, step: r.step, state, at: Math.max(r.at, wrote ?? 0) }] : []
  })
  // A step file changed with no agent reporting that step: still show someone at work, so a fill
  // or a script that never runs `nomiss working` does not leave the map looking still.
  // An edit is accounted for when an agent is on its step, or any agent said it was done after it. One that was answered
  // reports its step anew, after what it wrote there before.
  const reported = (id: string, at: number) => raw.reports.some((r) => r.state === "working" ? r.step === id : r.at >= at)
  const loose = Object.entries(raw.written).filter(([id, w]) => now - w < UNREPORTED_FOR && !reported(id, w)).sort((a, b) => b[1] - a[1])[0]
  if (loose) {
    const moved: Agent = { name: SOMEONE, step: loose[0], state: now - loose[1] < WRITING_FOR ? "writing" : "thinking", at: loose[1] }
    // One agent at work since before the edit: most likely its own, reported once and then not again.
    const busy = agents.filter((a) => a.state === "thinking" || a.state === "writing")
    if (busy.length === 1 && busy[0].at <= loose[1]) agents[agents.indexOf(busy[0])] = { ...moved, name: busy[0].name }
    else agents.push(moved)
  }
  snap = { link: raw.link, people: raw.people, agents, written: Object.fromEntries(Object.entries(raw.written).filter(([, at]) => now - at < EDITED_FOR)), now, run: raw.run, programs: raw.programs, recommended: raw.recommended }
  listeners.forEach((l) => l())
}

let at: string | null = null, map = DATA.guest?.map, since = 0, silent = 0
const ask = () => fetch(guest && at ? `/activity?at=${at}` : "/activity")
/** What a guest has open, for the person who let them in to see. */
export const lookAt = (id: string | null) => { if (guest && at !== id) { at = id; void load() } }

async function load() {
  try {
    const r = await ask()
    // The invitation ended: the page says so in the place of the map.
    if (guest && r.status === 403) return location.reload()
    const j = await r.json()
    if (guest) {
      if (silent > 2) dispatchEvent(new CustomEvent("nomiss-gone", { detail: null }))
      silent = 0
      // A map that was lost on its way is asked for again, but not on top of one a slow line still brings.
      if (map !== j.map && Date.now() - since > 15e3) {
        since = Date.now()
        void loadMap().then((got) => { if (got) map = j.map }).finally(() => { since = 0 })
      }
    }
    raw = { link: j.link ?? null, people: j.people ?? [], reports: j.agents, written: j.written, skew: j.now - Date.now(), run: j.run ?? null, programs: j.programs ?? [], recommended: j.recommended ?? null }
    sessionStorage.setItem(RAW, JSON.stringify(raw))
    faces(raw.people)
    derive()
    if (canWrite) hear(raw.run, raw.reports)
  } catch {
    // The server stopped, and its own page says so. A guest's cannot tell that from a bad connection, and goes on asking.
    if (guest && ++silent === 3) dispatchEvent(new CustomEvent("nomiss-gone", { detail: { title: "The map does not answer", why: "This page goes on by itself once it does. If it does not come back, ask for a new link." } }))
  }
}

// A guest's page has no line to the server: it asks, less often while nobody looks at it.
if (guest) setInterval(() => { if (!document.hidden || Date.now() % 12e3 < 3e3) void load() }, 3000)
// Who is here changes without a word from the server.
if (canWrite) setInterval(() => { if (raw.link && !document.hidden) void load() }, 5000)
if (canWrite || guest) {
  faces(raw.people)
  derive()
  load()
  addEventListener("nomiss-activity", load)
  setInterval(derive, 2000)
}

export const isBusy = (run: Run | null) => run?.state === "working" || run?.state === "asks"
export const activity = () => snap
/** "claude" reports itself so; people know it as Claude Code. */
export const nameOf = (agent: string) => snap.programs.find((p) => p.id === agent)?.name ?? agent
export const useActivity = () => useSyncExternalStore((l) => (listeners.add(l), () => { listeners.delete(l) }), () => snap)

export const LABEL: Record<AgentState, string> = { thinking: "Thinking", writing: "Writing", asks: "Asks you", done: "Done", idle: "Quiet" }
const ago = (ms: number) => ms < 60e3 ? "just now" : ms < 3600e3 ? `${Math.floor(ms / 60e3)}m ago` : `${Math.floor(ms / 3600e3)}h ago`
export const stepName = (id: string | null) => {
  const s = id ? stepById.get(id) : undefined, ph = id ? phaseById.get(id.split("/")[0]) : undefined
  return s && ph ? `${num(ph.num)} ${s.title}` : id ?? "the map"
}

// The 8-point star from the motion study: four long petals, four short, a dot in the middle.
const PETAL = "M24 21C20.6 15.5 21.4 6 24 1.5C26.6 6 27.4 15.5 24 21Z"
const SHORT = "M24 18C22 15.5 22.3 10.8 24 8C25.7 10.8 26 15.5 24 18Z"

export function AgentStar({ state, className }: { state: AgentState; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden data-state={state} className={cn("agent-star size-4 shrink-0", className)}>
      <g className="spin">
        {[0, 90, 180, 270].map((a) => <g key={a} transform={`rotate(${a} 24 24)`}><path d={PETAL} className="long" /></g>)}
        {[45, 135, 225, 315].map((a) => <g key={a} transform={`rotate(${a} 24 24)`}><path d={SHORT} className="short" /></g>)}
      </g>
      <circle cx="24" cy="24" r="2.2" className="core" />
      {state === "writing" && [20, 110, 200, 290].map((a, i) => (
        <g key={a} transform={`rotate(${a} 24 24)`}><circle cx="24" cy="10" r="1.6" className="spark" style={{ animationDelay: `${i * 0.28}s` }} /></g>
      ))}
    </svg>
  )
}

// The checker sphere: cells on a turning ball, lit by how much they face you.
const SPIN: Record<AgentState, number> = { idle: 0.25, asks: 0.25, thinking: 0.9, writing: 2.6, done: 0 }

export function PixelSphere({ state, className }: { state: AgentState; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!, ctx = canvas.getContext("2d")!
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    let frame = 0, angle = 0.6, last = performance.now()
    const LAT = 8, LON = 16, TILT = 0.38
    const draw = (t: number) => {
      const size = canvas.clientWidth, dpr = devicePixelRatio || 1
      if (canvas.width !== size * dpr) canvas.width = canvas.height = size * dpr
      angle += ((t - last) / 1000) * SPIN[state]
      last = t
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, size, size)
      ctx.fillStyle = getComputedStyle(canvas).color
      const r = size / 2 - 0.5
      const at = (lat: number, lon: number) => {
        const x = Math.cos(lat) * Math.sin(lon + angle), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon + angle)
        return [size / 2 + x * r, size / 2 + (y * Math.cos(TILT) - z * Math.sin(TILT)) * r, y * Math.sin(TILT) + z * Math.cos(TILT)]
      }
      for (let i = 0; i < LAT; i++) for (let j = 0; j < LON; j++) {
        if ((i + j) % 2) continue
        const gap = 0.12, la0 = -Math.PI / 2 + ((i + gap) / LAT) * Math.PI, la1 = -Math.PI / 2 + ((i + 1 - gap) / LAT) * Math.PI
        const lo0 = ((j + gap) / LON) * Math.PI * 2, lo1 = ((j + 1 - gap) / LON) * Math.PI * 2
        const c = [at(la0, lo0), at(la0, lo1), at(la1, lo1), at(la1, lo0)], z = (c[0][2] + c[1][2] + c[2][2] + c[3][2]) / 4
        if (z <= 0.05) continue
        const wave = state === "thinking" ? 0.55 + 0.45 * Math.sin(t / 260 - i * 0.9) : state === "idle" ? 0.45 : 1
        ctx.globalAlpha = Math.min(1, z * 1.15) * wave
        ctx.beginPath()
        c.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
        ctx.fill()
      }
      if (!still && state !== "done") frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [state])
  return <canvas ref={ref} aria-hidden data-state={state} className={cn("agent-sphere size-5 shrink-0", className)} />
}

/** On a step card: who is on it now, or that its file was just changed. */
export function StepAgents({ id }: { id: string }) {
  const { agents, written, now } = useActivity()
  const here = agents.filter((a) => a.step === id)
  const edited = written[id] && now - written[id] < WRITING_FOR
  if (!here.length && !edited) return null
  const first = here[0], state = first?.state ?? "writing"
  const who = here.length > 1 ? `${here.length} agents` : first && first.name !== "agent" ? nameOf(first.name) : ""
  return (
    <span ref={fades} aria-hidden className="agent-pill pointer-events-none absolute -top-2.5 right-2 flex items-center gap-1 rounded-full border bg-card py-0.5 ps-1 pe-2 text-[11px] leading-4 shadow-xs">
      <AgentStar state={state} />
      <span className="font-medium">{first ? LABEL[state] : "Edited"}</span>
      {who && <span className="max-w-24 truncate text-muted-foreground">{who}</span>}
    </span>
  )
}

/** Beside a phase title: a star while any agent is in the phase. */
export function PhaseAgents({ id }: { id: string }) {
  const { agents } = useActivity()
  const here = agents.filter((a) => a.step?.split("/")[0] === id && a.state !== "idle")
  if (!here.length) return null
  return <AgentStar state={here.some((a) => a.state === "writing") ? "writing" : here[0].state} className="inline size-3.5 align-[-2px]" />
}

// The strip stays as the person left it, on their next visit too.
const STRIP_KEY = "nomiss-strip"
type StripPrefs = { follow: boolean; list: boolean; cleared: number; min: boolean }
let strip: StripPrefs = { follow: false, list: false, cleared: 0, min: false, ...stored(STRIP_KEY) }
const setStrip = (p: Partial<StripPrefs>) => { strip = { ...strip, ...p }; localStorage.setItem(STRIP_KEY, JSON.stringify(strip)); listeners.forEach((l) => l()) }
/** Someone who starts an agent wants to see where it works. */
export const followAgents = () => setStrip({ follow: true })
// One look for every control; a toggle that is on gets a filled background.
const round = "size-7 rounded-full p-0 text-muted-foreground hover:text-foreground aria-pressed:bg-foreground/10 aria-pressed:text-foreground [&_svg]:size-3.5"

export const setAuto = (on: boolean, then?: () => void) => void write("auto", { on }).then(() => on && then?.(), (e: Error) => tell(e.message))
export function AutoButton({ named, then }: { named?: boolean; /** What it goes on with once it is on. */ then?: () => void }) {
  useMap()
  const on = isAuto()
  return (
    <Tip label={on ? "Auto is on: agents decide, and go on to the next step" : "Auto: agents decide, and go on from step to step"}>
      <Button variant="ghost" aria-label="Auto" aria-pressed={on} onClick={() => setAuto(!on, then)} className={cn(round, "aria-pressed:bg-success/15 aria-pressed:text-success", named && "w-auto gap-1.5 px-2.5 text-[13px]")}><Auto />{named && <span className="max-sm:hidden">Auto</span>}</Button>
    </Tip>
  )
}

/** Above the bottom toolbar while agents work: what one of them is doing, taking turns, with follow, the task list, clear and minimize. */
export function AgentStrip({ onOpen, onFollow }: { onOpen: (id: string) => void; onFollow: (id: string) => void }) {
  const { agents, now, run } = useActivity()
  useMap()
  const prefs = useSyncExternalStore((l) => (listeners.add(l), () => { listeners.delete(l) }), () => strip)
  const busy = agents.filter((a) => a.state !== "idle")
  const listed = agents.filter((a) => a.state === "thinking" || a.state === "writing" || a.at > prefs.cleared)
  const latest = busy.reduce<Agent | undefined>((m, a) => (!m || a.at > m.at ? a : m), undefined)
  const [turn, setTurn] = useState(0), several = busy.length > 1
  useEffect(() => {
    if (!several) return
    const t = setInterval(() => setTurn((n) => n + 1), 3500)
    return () => clearInterval(t)
  }, [several])
  // Following: the canvas goes to the step the latest agent moved to.
  const target = prefs.follow ? latest?.step : undefined
  useEffect(() => { if (target) onFollow(target) }, [target, onFollow])
  // What the agent started here asks or did takes its place.
  if (!busy.length || run && run.state !== "working") return null
  const a = busy[turn % busy.length], own = run?.agent === a.name, of = run ? run.of + (isAuto() ? run.then : 0) : 1
  return (
    <div ref={smooth} className={cn("agent-strip flex flex-col overflow-clip rounded-t-xl border border-b-0 bg-muted dark:bg-card", prefs.min ? "ms-3 self-start" : "mx-3 self-stretch")}>
      {prefs.list && !prefs.min && (
        <ul className="max-h-[50vh] space-y-1 overflow-y-auto overscroll-contain p-1.5 pb-0 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-foreground/25">
          {listed.map((g) => <AgentTasks key={g.name} agent={g} onOpen={onOpen} />)}
        </ul>
      )}
      <div className="flex min-h-9 items-center gap-1 py-1 ps-3 pe-1">
        <button type="button" onClick={() => a.step && onOpen(a.step)} className="flex min-h-7 min-w-0 flex-1 items-center gap-2 rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <AgentStar state={a.state} />
          {prefs.min ? <span className="text-sm tabular-nums">{plural(busy.length, "agent")} at work</span> : <span key={a.name + a.state} className="agent-strip-text min-w-0 flex-1">
            <span className={cn("block truncate", a.state !== "done" && "shimmer")}>{LABEL[a.state]} {stepName(a.step)}{!own && a.name !== "agent" && <span className="text-muted-foreground"> {nameOf(a.name)}</span>}</span>
            {own && (of > 1 || run.tokens > 0 || run.now) && <span className="flex gap-3 text-xs text-muted-foreground tabular-nums">
              {of > 1 && <span className="shrink-0">Step {run.at} of {of}</span>}
              {run.tokens > 0 && <span title={run.again ? `and ${tokens(run.again)} read again from its cache` : undefined} className="shrink-0">{tokens(run.tokens)}</span>}
              <span className="truncate">{run.now}</span>
            </span>}
          </span>}
          {busy.length > 1 && !prefs.min && <span className="shrink-0 max-sm:hidden text-xs text-muted-foreground tabular-nums">{(turn % busy.length) + 1}/{busy.length}</span>}
        </button>
        {!prefs.min && <>
          <AutoButton />
          <Tip label={prefs.follow ? "Stop following" : "Follow: the map moves to each step an agent works on"}>
            <Button variant="ghost" aria-label="Follow the agents" aria-pressed={prefs.follow} onClick={() => setStrip({ follow: !prefs.follow })} className={round}>
              <LocateFixed />
            </Button>
          </Tip>
          <Tip label={prefs.list ? "Hide the tasks" : "Show every agent's tasks"}>
            <Button variant="ghost" aria-label="Tasks" aria-pressed={prefs.list} onClick={() => setStrip({ list: !prefs.list })} className={round}>
              <ListChecks />
            </Button>
          </Tip>
          <Tip label="Clear finished and quiet agents">
            <Button variant="ghost" aria-label="Clear finished and quiet agents" disabled={!listed.some((g) => g.state === "done" || g.state === "idle")} onClick={() => setStrip({ cleared: now })} className={cn(round, "max-sm:hidden")}>
              <BrushCleaning />
            </Button>
          </Tip>
        </>}
        <Tip label={prefs.min ? "Show the agents bar" : "Minimize the agents bar"}>
          <Button variant="ghost" aria-label={prefs.min ? "Show the agents bar" : "Minimize the agents bar"} onClick={() => setStrip({ min: !prefs.min })} className={round}>
            {prefs.min ? <ChevronUp /> : <ChevronDown />}
          </Button>
        </Tip>
      </div>
    </div>
  )
}

/** One agent in the strip's list: its step and the step's tasks, the next open one turning. */
function AgentTasks({ agent, onOpen }: { agent: Agent; onOpen: (id: string) => void }) {
  const step = agent.step ? stepById.get(agent.step) : undefined, tasks = step?.tasks ?? []
  const done = tasks.filter((t) => t.done).length, next = agent.state === "thinking" || agent.state === "writing" ? tasks.findIndex((t) => !t.done) : -1
  return (
    <li>
      <details open className="group rounded-lg bg-background/60 dark:bg-muted/40">
        <summary className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-lg px-2.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          <AgentStar state={agent.state} />
          <button type="button" disabled={!agent.step} onClick={(e) => { e.preventDefault(); if (agent.step) onOpen(agent.step) }} className="min-w-0 flex-1 truncate text-left font-medium hover:underline disabled:no-underline">
            {stepName(agent.step)}{agent.name !== "agent" && <span className="font-normal text-muted-foreground"> {nameOf(agent.name)}</span>}
          </button>
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{tasks.length ? `${done}/${tasks.length}` : step && STATUS[nowOf(step)]}</span>
          {tasks.length > 0 && <ChevronDown className="size-3.5 shrink-0 text-muted-foreground transition-transform -rotate-90 group-open:rotate-0" />}
        </summary>
        {tasks.length > 0 && (
          <ul className="space-y-0.5 px-2.5 pb-2">
            {tasks.map((t, i) => (
              <li key={i} className={cn("flex min-h-7 items-start gap-2 py-1 text-sm leading-5 [&>svg]:mt-0.5", !t.done && i !== next && "text-muted-foreground")}>
                {t.done ? <CircleCheck className="size-4 shrink-0 text-success" /> : i === next ? <LoaderCircle className="size-4 shrink-0 animate-spin motion-reduce:animate-none" /> : <CircleDashed className="size-4 shrink-0 opacity-60" />}
                <span className={cn("min-w-0 flex-1 wrap-anywhere", t.done && "line-through decoration-muted-foreground/50")}>{bare(t.text)}</span>
                {i === next && <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular-nums dark:bg-background">{Math.round((done / tasks.length) * 100)}%</span>}
              </li>
            ))}
          </ul>
        )}
      </details>
    </li>
  )
}

/** Top bar: how many agents are working, and on what. */
export function AgentsButton({ onOpen }: { onOpen: (id: string) => void }) {
  const { agents, written, now, run } = useActivity()
  const busy = agents.filter((a) => a.state !== "done" && a.state !== "idle")
  const asks = busy.some((a) => a.state === "asks")
  const state: AgentState = asks ? "asks" : agents.some((a) => a.state === "writing") ? "writing" : busy.length ? "thinking" : "idle"
  const label = asks ? "An agent asks you" : busy.length ? `${busy.length} ${busy.length === 1 ? "agent" : "agents"} working` : "No agent working"
  const edits = Object.entries(written).sort((a, b) => b[1] - a[1])
  const [shown, setShown] = useState(false)
  const go = (id: string) => { setShown(false); onOpen(id) }
  return (
    <Popover open={shown} onOpenChange={setShown}>
      <Tip label={label} side="bottom">
        <PopoverTrigger ref={smooth} render={<Button variant="ghost" aria-label={label} className={cn("gap-1.5 px-2", !busy.length && "text-muted-foreground")} />}>
          <PixelSphere state={state} />
          {busy.length > 0 && <span className="tabular-nums">{busy.length}</span>}
        </PopoverTrigger>
      </Tip>
      <PopoverContent side="bottom" align="end" className="w-88 gap-0 p-0">
        <p className="px-4 pt-3 pb-2 text-xs font-medium text-muted-foreground">Agents</p>
        {agents.length ? (
          <ul className="px-1.5 pb-1.5">
            {agents.map((a) => (
              <li key={a.name}>
                <button type="button" disabled={!a.step} onClick={() => a.step && go(a.step)} className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
                  <PixelSphere state={a.state} className="size-7" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{nameOf(a.name)}{run?.agent === a.name && run.model && <span className="font-normal text-muted-foreground"> {run.model}</span>}</span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <AgentStar state={a.state} className="size-3" />
                      <span className="truncate">{LABEL[a.state]} {stepName(a.step)}</span>
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{ago(now - a.at)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 pb-3 text-sm text-muted-foreground">No agent at work right now.</p>
        )}
        {edits.length > 0 && (
          <>
            <p className="border-t px-4 pt-3 pb-2 text-xs font-medium text-muted-foreground">Edited lately</p>
            <ul className="px-1.5 pb-1.5">
              {edits.slice(0, 8).map(([id, at]) => (
                <li key={id}>
                  <button type="button" onClick={() => go(id)} className="flex w-full items-center gap-3 rounded-md px-2.5 py-1.5 text-left outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
                    <span className="min-w-0 flex-1 truncate">{stepName(id)}</span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{ago(now - at)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}
