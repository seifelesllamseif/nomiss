import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { cn } from "@/lib/utils"
import { canWrite, num, phaseById, stepById } from "@/data"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tip } from "@/tip"

// What agents report with `nomiss working`, and the step files that changed lately, from the live server.
export type AgentState = "thinking" | "writing" | "done" | "idle"
export interface Agent { name: string; step: string | null; state: AgentState; at: number }
interface Report { agent: string; step: string | null; state: "working" | "done"; at: number }
interface Snap { agents: Agent[]; written: Record<string, number>; now: number }

const DONE_FOR = 8e3, WRITING_FOR = 8e3, EDITED_FOR = 10 * 60e3, IDLE_AFTER = 15 * 60e3, GONE_AFTER = 2 * 3600e3
let raw: { reports: Report[]; written: Record<string, number>; skew: number } = { reports: [], written: {}, skew: 0 }
let snap: Snap = { agents: [], written: {}, now: Date.now() }
const listeners = new Set<() => void>()

function derive() {
  const now = Date.now() + raw.skew
  const agents = raw.reports.flatMap((r): Agent[] => {
    const age = now - r.at, wrote = r.step ? raw.written[r.step] : undefined
    const state: AgentState | null = r.state === "done" ? (age < DONE_FOR ? "done" : null)
      : age > GONE_AFTER ? null
      : wrote && wrote >= r.at && now - wrote < WRITING_FOR ? "writing"
      : age > IDLE_AFTER && !(wrote && now - wrote < IDLE_AFTER) ? "idle"
      : "thinking"
    return state ? [{ name: r.agent, step: r.step, state, at: Math.max(r.at, wrote ?? 0) }] : []
  })
  snap = { agents, written: Object.fromEntries(Object.entries(raw.written).filter(([, at]) => now - at < EDITED_FOR)), now }
  listeners.forEach((l) => l())
}

async function load() {
  try {
    const j = await (await fetch("/activity")).json()
    raw = { reports: j.agents, written: j.written, skew: j.now - Date.now() }
    derive()
  } catch { /* the server stopped; the page says so */ }
}

if (canWrite) {
  load()
  addEventListener("nomiss-activity", load)
  setInterval(derive, 2000)
}

const useActivity = () => useSyncExternalStore((l) => (listeners.add(l), () => { listeners.delete(l) }), () => snap)

export const LABEL: Record<AgentState, string> = { thinking: "Thinking", writing: "Writing", done: "Done", idle: "Quiet" }
const ago = (ms: number) => ms < 60e3 ? "just now" : ms < 3600e3 ? `${Math.floor(ms / 60e3)}m ago` : `${Math.floor(ms / 3600e3)}h ago`
const stepName = (id: string | null) => {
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
const SPIN: Record<AgentState, number> = { idle: 0.25, thinking: 0.9, writing: 2.6, done: 0 }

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
  const who = here.length > 1 ? `${here.length} agents` : first && first.name !== "agent" ? first.name : ""
  return (
    <span aria-hidden className="agent-pill absolute -top-2.5 right-2 flex items-center gap-1 rounded-full border bg-card py-0.5 ps-1 pe-2 text-[11px] leading-4 shadow-xs">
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

/** Above the bottom toolbar while agents work: what one of them is doing, taking turns. */
export function AgentStrip({ onOpen }: { onOpen: (id: string) => void }) {
  const { agents } = useActivity()
  const busy = agents.filter((a) => a.state !== "idle")
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (busy.length < 2) return
    const t = setInterval(() => setTurn((n) => n + 1), 3500)
    return () => clearInterval(t)
  }, [busy.length])
  if (!busy.length) return null
  const a = busy[turn % busy.length]
  return (
    <button type="button" onClick={() => a.step && onOpen(a.step)} className="agent-strip absolute inset-x-3 bottom-full flex h-9 items-center gap-2 rounded-t-xl border border-b-0 bg-muted ps-3 pe-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-card">
      <AgentStar state={a.state} />
      <span key={a.name + a.state} className="agent-strip-text min-w-0 flex-1 truncate">
        <span className={cn(a.state !== "done" && "shimmer")}>{LABEL[a.state]} {stepName(a.step)}</span>
        {a.name !== "agent" && <span className="text-muted-foreground"> {a.name}</span>}
      </span>
      {busy.length > 1 && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{(turn % busy.length) + 1}/{busy.length}</span>}
    </button>
  )
}

/** Top bar: how many agents are working, and on what. */
export function AgentsButton({ onOpen }: { onOpen: (id: string) => void }) {
  const { agents, written, now } = useActivity()
  const busy = agents.filter((a) => a.state !== "done" && a.state !== "idle")
  const state: AgentState = agents.some((a) => a.state === "writing") ? "writing" : busy.length ? "thinking" : "idle"
  const label = busy.length ? `${busy.length} ${busy.length === 1 ? "agent" : "agents"} working` : "No agent working"
  const edits = Object.entries(written).sort((a, b) => b[1] - a[1])
  const [shown, setShown] = useState(false)
  const go = (id: string) => { setShown(false); onOpen(id) }
  return (
    <Popover open={shown} onOpenChange={setShown}>
      <Tip label={label} side="bottom">
        <PopoverTrigger render={<Button variant="ghost" aria-label={label} className={cn("gap-1.5 px-2", !busy.length && "text-muted-foreground")} />}>
          <PixelSphere state={state} />
          {busy.length > 0 && <span className="tabular-nums">{busy.length}</span>}
        </PopoverTrigger>
      </Tip>
      <PopoverContent side="bottom" align="end" sideOffset={12} className="w-88 gap-0 p-0">
        <p className="px-4 pt-3 pb-2 text-xs font-medium text-muted-foreground">Agents</p>
        {agents.length ? (
          <ul className="px-1.5 pb-1.5">
            {agents.map((a) => (
              <li key={a.name}>
                <button type="button" disabled={!a.step} onClick={() => a.step && go(a.step)} className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
                  <PixelSphere state={a.state} className="size-7" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{a.name}</span>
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
          <p className="px-4 pb-3 text-sm text-muted-foreground">No agent has reported yet. An agent runs <code className="rounded bg-muted px-1.5 py-0.5 text-xs">nomiss working &lt;step&gt;</code> when it starts a step, and shows up here.</p>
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
