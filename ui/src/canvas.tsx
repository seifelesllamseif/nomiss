import { StackIcons } from "@/stack"
import { PhaseAgents, StepAgents } from "@/agents"
import { StartPill, tell } from "@/run"
import { memo, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"
import { cn } from "@/lib/utils"
import { StatusIcon } from "@/status"
import { Plus, Star, Undo2 } from "lucide-react"
import { DATA, OPEN, idle, type Phase, type Step, P, STATUS, addStep, canWrite, derive, outOfScope, write, differsNow, links, nowOf, num, phaseById, settled, stage, stepById, statusOf, steps, type Status } from "@/data"
import { TONES, setPref, usePrefs } from "@/prefs"
import { flushSync } from "react-dom"
import { PreviewCard, PreviewCardContent, PreviewCardTrigger } from "@/components/ui/preview-card"
import { leave, placesIn, settle, type Places } from "@/motion"

export type Tool = "move" | "hand"
export type Filter = "all" | "open" | "key"

// The steps whose status is not what the map showed before, also when the page was away.
const SEEN = "nomiss-seen:" + location.pathname
let turned = new Set<string>()
derive(() => {
  if (!canWrite) return
  const seen: Record<string, Status> = JSON.parse(sessionStorage.getItem(SEEN) ?? "{}")
  turned = new Set(steps.filter((s) => seen[s.id] && seen[s.id] !== nowOf(s)).map((s) => s.id))
  sessionStorage.setItem(SEEN, JSON.stringify(Object.fromEntries(steps.map((s) => [s.id, nowOf(s)]))))
})
const TURNED: Partial<Record<Status, string>> = { done: "success", "in-progress": "info", missed: "warning", blocked: "destructive" }

const PER_ROW = 7
const SPOT = "nomiss-view:" + location.pathname
const listeners = new Set<() => void>()

export const viewport = {
  x: 0, y: 0, z: 1,
  canvas: null as HTMLElement | null,
  world: null as HTMLElement | null,

  inset: { left: 0, top: 0, right: 0, bottom: 0 },
  moved: false,
  hand: false,
  space: false,
}

function apply(anim = false) {
  const { world, canvas, x, y, z } = viewport
  if (!world) return
  world.toggleAttribute("data-anim", anim)
  world.toggleAttribute("data-far", z < 0.6)
  world.toggleAttribute("data-tiny", z < 0.17)
  world.style.transform = `translate(${x}px, ${y}px) scale(${z})`
  world.style.setProperty("--z", String(z))

  if (canvas) { const g = 24 * (z < 0.5 ? z * 2 : z); canvas.style.backgroundSize = `${g}px ${g}px`; canvas.style.backgroundPosition = `${x}px ${y}px` }
  sessionStorage.setItem(SPOT, JSON.stringify({ x, y, z }))
  tick++
  listeners.forEach((l) => l())
}
let tick = 0
const subscribe = (l: () => void) => (listeners.add(l), () => { listeners.delete(l) })
export const useZoom = () => useSyncExternalStore(subscribe, () => Math.round(viewport.z * 100))
const useView = () => useSyncExternalStore(subscribe, () => tick)

const clamp = (z: number) => Math.min(4, Math.max(viewport.world ? fitZoom() * 0.8 : 0.05, 0.05, z))
const area = () => {
  const c = viewport.canvas!, i = viewport.inset, above = document.getElementById("above")?.offsetHeight ?? 0
  return { x: i.left, y: i.top, w: c.clientWidth - i.left - i.right, h: c.clientHeight - i.top - i.bottom - above }
}
export function zoomAt(z: number, px?: number, py?: number, anim = false) {
  const a = area()
  const preset = px === undefined
  px ??= a.x + a.w / 2
  py ??= a.y + a.h / 2
  z = clamp(z)
  viewport.x = px - ((px - viewport.x) / viewport.z) * z
  viewport.y = py - ((py - viewport.y) / viewport.z) * z
  viewport.z = z
  if (preset) keepInView()
  apply(anim)
}

function keepInView() {
  const a = area(), m = all(), z = viewport.z, pad = 48
  const axis = (pos: number, start: number, size: number, from: number, len: number) =>
    size * z <= len - pad * 2 ? from + (len - size * z) / 2 - start * z
      : Math.min(from + pad - start * z, Math.max(from + len - pad - (start + size) * z, pos))
  viewport.x = axis(viewport.x, m.x, m.w, a.x, a.w)
  viewport.y = axis(viewport.y, m.y - 56, m.h + 56, a.y, a.h)
}
type Rect = { x: number; y: number; w: number; h: number }

function box(el: HTMLElement): Rect {
  let x = 0, y = 0
  for (let e: HTMLElement | null = el; e && e !== viewport.world; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight }
}
const col = (id: string) => document.getElementById("f:" + id)
const card = (id: string) => document.getElementById("n:" + id)

function fit(r: Rect, maxZ = 1, top = false) {
  const a = area(), pad = 48, label = 56
  const z = clamp(Math.min((a.w - pad * 2) / r.w, top ? maxZ : (a.h - pad * 2 - label) / r.h, maxZ))
  viewport.z = z
  viewport.x = a.x + (a.w - r.w * z) / 2 - r.x * z
  viewport.y = a.y + label + (top ? pad / 2 : (a.h - label - r.h * z) / 2) - r.y * z
  apply(true)
}
const union = (bs: Rect[]): Rect => {
  const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y))
  return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y }
}
// Not those hidden for now, nor one that was just added: the overview is drawn before it is on the page.
const drawn = () => DATA.phases.filter((p) => col(p.id))
const all = () => union(drawn().map((p) => box(col(p.id)!)))
const fitZoom = () => { const a = area(), r = all(); return Math.min((a.w - 96) / r.w, (a.h - 152) / r.h) }
export const fitAll = () => fit(all())
export function zoomTo(id: string | null) {
  if (!id) return
  const c = card(id), f = col(id.split("/")[0])
  if (!f) return
  const fb = box(f)
  if (c) { const b = box(c); fit({ x: fb.x - 40, y: b.y - 140, w: fb.w + 80, h: 280 }, 1) }
  else fit(fb, 1.5)
}

export function reveal(id: string) {
  const el = card(id) ?? col(id)
  if (el) show(el, true)
}

/** Moves the view when `el` is not inside the part of it the panels and the minimap leave free. */
function show(el: Element, anim = false) {
  if (!viewport.canvas) return
  const r = el.getBoundingClientRect(), a = area(), m = 24
  const inside = r.left > a.x + m && r.right < a.x + a.w - m && r.top > a.y + m && r.bottom < a.y + a.h - m
  const map = document.getElementById("minimap")?.getBoundingClientRect() // no width while it is hidden
  if (inside && !(map?.width && r.right > map.left && r.bottom > map.top)) return
  viewport.x += a.x + a.w / 2 - (r.left + r.width / 2)
  viewport.y += a.y + a.h / 2 - (r.top + Math.min(r.height, a.h - 2 * m) / 2)
  apply(anim)
}

export const goHere = () => (stage ? look(stage) : fitAll())
/** The phase before and the one after too, where they can be read. */
function look(p: Phase) {
  const ps = drawn(), i = ps.indexOf(p), rs = i - (i % PER_ROW), n = area().w < 640 ? 1 : 3
  const start = n === 1 ? i : Math.max(rs, Math.min(i - 1, rs + PER_ROW - 3))
  const bs = ps.slice(start, start + n).map((p) => box(col(p.id)!))
  fit(union(bs), 1, true)
}
/** Shows or hides the phases that wait. The view stays, unless there would be nothing to see of it. */
export function showIdle(on: boolean) {
  flushSync(() => setPref("idle", on))
  const seen = (p: Phase) => { const a = area(), r = col(p.id)!.getBoundingClientRect(); return r.right > a.x && r.left < a.x + a.w && r.bottom > a.y && r.top < a.y + a.h }
  if (!(on ? idle : drawn()).some(seen)) on ? look(idle[0]) : goHere()
}
/** The phase the project is in can be read where the view is now: going there would change nothing. */
function isHere() {
  if (!stage || !col(stage.id) || !viewport.canvas || viewport.z < 0.6) return false
  const a = area(), b = box(col(stage.id)!), { x, y, z } = viewport, left = b.x * z + x, top = b.y * z + y
  return left >= a.x && left + b.w * z <= a.x + a.w && top < a.y + a.h - 60 && top + b.h * z > a.y + 60
}
export const useHere = () => useSyncExternalStore(subscribe, isHere)
export function restoreView() {
  const saved = JSON.parse(sessionStorage.getItem(SPOT) ?? "null")
  if (!saved) return false
  Object.assign(viewport, saved)
  apply()
  return true
}

type Offsets = Record<string, { x: number; y: number }>
const LAYOUT = "nomiss-layout:" + location.pathname
const layoutListeners = new Set<() => void>()
let offsets: Offsets = JSON.parse(localStorage.getItem(LAYOUT) ?? "{}")
const setOffsets = (o: Offsets) => {
  offsets = o
  localStorage.setItem(LAYOUT, JSON.stringify(o))
  layoutListeners.forEach((l) => l())
}
export const useLayout = () => useSyncExternalStore((l) => (layoutListeners.add(l), () => { layoutListeners.delete(l) }), () => offsets)
export const autoLayout = () => setOffsets({})

export function Canvas({ tool, onBackground, children }: { tool: Tool; onBackground: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const { background } = usePrefs()
  const [space, setSpace] = useState(false)
  const [grabbing, setGrabbing] = useState(false)
  const live = useRef({ space, onBackground })
  live.current = { space, onBackground }
  viewport.hand = tool === "hand" || space
  viewport.space = space

  useEffect(() => {
    const el = ref.current!
    viewport.canvas = el
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()

      if (e.ctrlKey || e.metaKey) zoomAt(viewport.z * Math.exp(-e.deltaY * (e.ctrlKey && !e.metaKey ? 0.01 : 0.002)), e.clientX - r.left, e.clientY - r.top)
      else { viewport.x -= e.deltaX; viewport.y -= e.deltaY; apply() }
    }
    let drag: { x: number; y: number; vx: number; vy: number; hit: Element | null } | null = null
    // From anywhere, a card too. A phase's title moves the phase instead, unless Space is held.
    const down = (e: PointerEvent) => {
      viewport.moved = false
      const hit = (e.target as Element).closest("[data-hit]")
      if (hit?.matches("input") || (hit?.matches("[data-title]") && !live.current.space && e.button === 0)) return
      drag = { x: e.clientX, y: e.clientY, vx: viewport.x, vy: viewport.y, hit }
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      if (!e.buttons) return up()
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y
      if (!viewport.moved) {
        if (Math.abs(dx) + Math.abs(dy) <= 3) return
        viewport.moved = true
        // Not before: a card that is only pressed gets its own click.
        el.setPointerCapture(e.pointerId)
        setGrabbing(true)
      }
      viewport.x = drag.vx + dx
      viewport.y = drag.vy + dy
      apply()
    }
    const up = () => {
      if (drag && !drag.hit && !viewport.moved) live.current.onBackground()
      drag = null
      setGrabbing(false)
    }
    const typing = (e: KeyboardEvent) => e.target instanceof Element && e.target.closest("input, textarea, [role=dialog]")
    // Space pans from the canvas or a focused card too (focus returns to the card when its dialog closes): it must not press the card.
    const onCanvas = (e: KeyboardEvent) => e.target === document.body || (e.target instanceof Element && !!e.target.closest("[data-hit]"))
    const kd = (e: KeyboardEvent) => { if (e.code === "Space" && !typing(e) && onCanvas(e)) { e.preventDefault(); if (!e.repeat) setSpace(true) } }
    const ku = (e: KeyboardEvent) => { if (e.code === "Space") { if (onCanvas(e)) e.preventDefault(); setSpace(false) } }
    // Tab reaches cards that are out of view or under a panel: move the view to them.
    const focus = (e: FocusEvent) => { if (e.target instanceof Element && e.target.matches(":focus-visible")) show(e.target) }
    // The browser's own search scrolls the canvas to what it finds: that is a move of the view too.
    const scroll = () => {
      viewport.x -= el.scrollLeft
      viewport.y -= el.scrollTop
      el.scrollTo(0, 0)
      apply()
    }
    el.addEventListener("focusin", focus)
    el.addEventListener("scroll", scroll)
    el.addEventListener("wheel", wheel, { passive: false })
    el.addEventListener("pointerdown", down)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)
    addEventListener("keydown", kd)
    addEventListener("keyup", ku)
    return () => {
      el.removeEventListener("focusin", focus)
      el.removeEventListener("scroll", scroll)
      el.removeEventListener("wheel", wheel)
      el.removeEventListener("pointerdown", down)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up)
      el.removeEventListener("pointercancel", up)
      removeEventListener("keydown", kd)
      removeEventListener("keyup", ku)
    }
  }, [])

  return (
    <main
      ref={ref}
      aria-label="Canvas"
      data-hand={tool === "hand" || space || undefined}
      data-grabbing={grabbing || undefined}
      className={cn("absolute inset-0 touch-none overflow-hidden select-none", background === "dots" && "bg-dots", background === "noise" && "bg-noise", (tool === "hand" || space) && "cursor-grab", grabbing && "cursor-grabbing")}
    >
      {children}
    </main>
  )
}

type Wire = { d: string; feed?: boolean; here?: boolean }

function phaseWires(): Wire[] {
  const ps = drawn(), bs = ps.map((p) => box(col(p.id)!)), out: Wire[] = []
  const at = stage ? ps.indexOf(stage) : -1
  for (let i = 0; i < bs.length - 1; i++) {
    const a = bs[i], b = bs[i + 1], y = (r: Rect) => r.y + 18, here = i === at - 1 || i === at
    if (Math.abs(a.y - b.y) < 1 && b.x > a.x) out.push({ here, d: `M${a.x + a.w + 8},${y(a)} L${b.x - 8},${y(b)}` })

    else if (b.x > a.x + a.w + 16) { const m = (a.x + a.w + b.x) / 2; out.push({ here, d: `M${a.x + a.w + 8},${y(a)} C${m},${y(a)} ${m},${y(b)} ${b.x - 8},${y(b)}` }) }
    else {
      const bottom = Math.max(...bs.filter((r) => Math.abs(r.y - a.y) < 1).map((r) => r.y + r.h)) + 24, cx = a.x + a.w / 2
      out.push({ here, d: `M${cx},${a.y + a.h + 8} L${cx},${bottom} L${b.x - 32},${bottom} L${b.x - 32},${y(b)} L${b.x - 8},${y(b)}` })
    }
  }
  return out
}

export const World = memo(function World({ selected, filter, onStep, onPhase, onWaiting, fits, version, turn }: {
  selected: string | null
  filter: Filter
  onStep: (id: string) => void
  onPhase: (id: string) => void
  onWaiting: (id: string) => void
  /** Only these are drawn, while the person finds out which steps fit. */
  fits: Set<string> | null
  version?: string | null
  /** Another one for each change to the map. */
  turn: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const lines = useRef<SVGSVGElement>(null)
  const prefs = usePrefs()
  const layout = useLayout()
  const [flow, setFlow] = useState<Wire[]>([])
  const [rels, setRels] = useState<Wire[]>([])
  const sel = selected ? stepById.get(selected) : undefined

  const drag = (id: string) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || viewport.space) return
    const el = col(id)!, start = { x: e.clientX, y: e.clientY }, o = offsets[id] ?? { x: 0, y: 0 }
    let at = o, frame = 0
    const follow = () => {
      frame = 0
      const ws = phaseWires()
      lines.current?.querySelectorAll<SVGPathElement>("path.flow-line").forEach((p, i) => ws[i] && p.setAttribute("d", ws[i].d))
    }
    const move = (m: PointerEvent) => {
      const dx = (m.clientX - start.x) / viewport.z, dy = (m.clientY - start.y) / viewport.z
      if (!viewport.moved && Math.abs(dx) + Math.abs(dy) < 3 / viewport.z) return
      viewport.moved = true
      el.dataset.dragging = ""
      at = { x: Math.round(o.x + dx), y: Math.round(o.y + dy) }
      el.style.left = at.x + "px"
      el.style.top = at.y + "px"
      frame ||= requestAnimationFrame(follow)
    }
    const up = () => {
      removeEventListener("pointermove", move)
      removeEventListener("pointerup", up)
      cancelAnimationFrame(frame)
      delete el.dataset.dragging
      if (at !== o) setOffsets({ ...offsets, [id]: at })
    }
    addEventListener("pointermove", move)
    addEventListener("pointerup", up)
  }
  const related = new Set(sel ? links(sel).flatMap(([, ids]) => ids) : [])

  const now = `${turn} ${prefs.idle} ${fits && [...fits]}`, before = useRef(now), places = useRef<Places>(new Map())
  useLayoutEffect(() => {
    viewport.world = ref.current
    const draw = () => { const wires = phaseWires(); setFlow(wires); places.current = placesIn(ref.current!); return wires }
    const was = places.current, svg = lines.current!, old = svg.cloneNode(true) as SVGElement, wires = draw()
    if (before.current !== now) {
      settle(was, places.current)
      if (wires.length !== old.querySelectorAll("path.flow-line").length) {
        old.querySelector("defs")!.remove()
        leave(old, ref.current!, { left: "0", top: "0" })
        svg.animate({ opacity: [0, 0, 1] }, 400)
      }
      // A line whose ends moved comes back once they are there.
      svg.querySelectorAll("path.flow-line").forEach((p, i) => p.getAttribute("d") !== wires[i]?.d && p.animate({ opacity: [0, 0, 1] }, 400))
    }
    document.fonts.ready.then(draw)
  }, [layout, now])
  // The view stays; the overview draws the steps left. Not at first: where the view starts is not known yet.
  useEffect(() => { if (before.current !== now) apply(); before.current = now }, [now])

  useLayoutEffect(() => {
    // A step that does not count yet has no card.
    const from = sel && card(sel.id)
    if (!from) return setRels([])
    const a = box(from), ay = a.y + a.h / 2, out: Wire[] = []
    for (const [, ids, feed] of links(sel)) for (const t of ids) {
      const el = card(t)
      if (!el) continue
      const b = box(el), by = b.y + b.h / 2
      const d = b.x > a.x + a.w ? `M${a.x + a.w},${ay} C${a.x + a.w + 80},${ay} ${b.x - 80},${by} ${b.x},${by}`
        : b.x + b.w < a.x ? `M${a.x},${ay} C${a.x - 80},${ay} ${b.x + b.w + 80},${by} ${b.x + b.w},${by}`
        : `M${a.x + a.w},${ay} C${a.x + a.w + 60},${ay} ${b.x + b.w + 60},${by} ${b.x + b.w},${by}`
      out.push({ d, feed })
    }
    setRels(out)
  }, [sel, layout, now])

  return (
    <div
      ref={ref}
      style={{ "--flow": TONES[prefs.flow], "--links": TONES[prefs.links] } as React.CSSProperties}
      data-move={prefs.animate === "off" ? undefined : prefs.animate}
      className="group/world absolute top-0 left-0 grid origin-top-left grid-cols-[repeat(7,--spacing(64))] items-start gap-x-28 gap-y-48 motion-safe:data-anim:transition-transform motion-safe:data-anim:duration-300 motion-safe:data-anim:ease-out"
    >
      <svg ref={lines} aria-hidden className="pointer-events-none absolute top-0 left-0 size-px overflow-visible">
        <defs>
          <marker id="flow-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 1L9 5L0 9z" className="fill-(--flow)" />
          </marker>
          <marker id="rel-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1L9 5L0 9z" className="fill-(--links)" />
          </marker>
        </defs>
        {flow.map((w, i) => (
          <path key={i} d={w.d} data-here={w.here || undefined} markerEnd="url(#flow-head)" vectorEffect="non-scaling-stroke" className="flow-line fill-none stroke-(--flow) stroke-[1.5]" />
        ))}
        {rels.map((w, i) => (
          <path key={i} d={w.d} markerEnd="url(#rel-head)" vectorEffect="non-scaling-stroke" strokeDasharray={w.feed ? "6 5" : undefined} className="animate-in fade-in-0 fill-none stroke-(--links) stroke-2" />
        ))}
      </svg>
      {DATA.phases.map((phase) => {
        if (!prefs.idle && !fits && idle.includes(phase)) return null
        const here = phase === stage, ph = fits ? { ...phase, items: phase.items.filter((s) => fits.has(s.id) || !s.version) } : phase
        const later = outOfScope(ph) ? [] : [...phase.items.filter((s) => !ph.items.includes(s)), ...ph.waiting ?? []]
        const { written, settled: n } = settled(ph)
        return (
          <section key={ph.id} id={"f:" + ph.id} aria-label={`${num(ph.num)} ${ph.title}`} style={{ left: layout[ph.id]?.x ?? 0, top: layout[ph.id]?.y ?? 0 }} className={cn("group/phase relative flex flex-col gap-2 rounded-xl data-dragging:z-10 data-dragging:outline-2 data-dragging:outline-offset-8 data-dragging:outline-ring", outOfScope(ph) && "hatched -m-3 p-3")}>
            <button
              type="button"
              data-hit
              data-title
              data-selected={selected === ph.id || undefined}
              onClick={() => !viewport.moved && onPhase(ph.id)}
              onPointerDown={drag(ph.id)}
              className={cn("absolute bottom-full left-0 flex w-[calc(100%*min(var(--z,1),1))] group-data-far/world:w-[calc((100%+5rem)*min(var(--z,1),1))] origin-bottom-left scale-[calc(1/min(var(--z,1),1))] flex-col items-start gap-1.5 rounded-md pb-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50", outOfScope(ph) && "left-3")}
            >
              <span className="max-w-full text-sm font-medium text-pretty text-muted-foreground group-hover/phase:text-foreground group-data-far/world:line-clamp-3 group-data-far/world:text-[13px] group-data-far/world:leading-4 in-data-hover:text-foreground in-data-selected:text-foreground">
                {num(ph.num)} <span className="group-data-tiny/world:hidden">{ph.title}</span> <PhaseAgents id={ph.id} />
              </span>
              <span className="flex max-w-full items-center gap-2 group-data-far/world:hidden">
                {here && <span className="pulse shrink-0 whitespace-nowrap rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">You are here</span>}
                {outOfScope(ph) ? <span className="text-xs text-muted-foreground">Skipped</span>
                  : !written ? !later.length && <span className="text-xs text-muted-foreground">No guidance yet</span>
                  : <Progress items={ph.items} label={P ? `${n}/${written}` : `${written}/${ph.items.length}`} />}
              </span>
            </button>
            {ph.items.map((s) => {
              const faded = ph.skipped != null || filter === "open" ? !OPEN.has(s.status) : filter === "key" ? !s.key : false
              const unwritten = s.status === "unwritten"
              // Looking at an older version: mark the steps whose status is not what it is now.
              const now = version ? nowOf(s) : null
              const differs = now != null && differsNow(s)
              return (
                <div key={s.id} className="group/step relative">
                <button
                  id={"n:" + s.id}
                  type="button"
                  data-hit
                  data-selected={selected === s.id || undefined}
                  data-related={related.has(s.id) || undefined}
                  data-differs={differs || undefined}
                  aria-label={`${s.title}: ${STATUS[statusOf(s)]}${differs ? `, ${STATUS[now!]} now` : ""}${s.key ? ", key step" : ""}`}
                  onClick={() => !viewport.moved && onStep(s.id)}
                  className={cn(
                    "relative flex w-full items-start gap-2 rounded-lg border bg-card px-3 py-2 text-left text-sm text-card-foreground shadow-xs outline-none transition-[opacity,border-color,box-shadow] hover:border-ring focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-hover:border-ring data-related:border-info/60 data-selected:border-ring data-selected:ring-3 data-selected:ring-ring/50 data-differs:border-info data-differs:ring-2 data-differs:ring-info/30",
                    unwritten && "border-dashed bg-card/50 text-muted-foreground shadow-none",
                    faded && "bg-transparent text-muted-foreground shadow-none",
                    turned.has(s.id) && "turned",
                  )}
                  style={turned.has(s.id) ? { "--turned": `var(--${TURNED[s.status] ?? "muted-foreground"})` } as React.CSSProperties : undefined}
                >
                  <StatusIcon status={statusOf(s)} className="mt-0.5" />
                  <span className="min-w-0 flex-1 leading-5 wrap-anywhere">
                    {s.title}
                    {s.stack.length > 0 && <StackIcons names={s.stack} />}
                    {differs && <span className="mt-0.5 flex items-center gap-1 text-xs text-info"><StatusIcon status={now!} className="size-3" />{STATUS[now!]} now</span>}
                  </span>
                  {s.key && <Star aria-hidden className="mt-1 size-3 shrink-0 fill-current text-muted-foreground" />}
                </button>
                {canWrite && <StepAgents id={s.id} />}
                {!version && !fits && <StartPill step={s} moved={() => viewport.moved} />}
                </div>
              )
            })}
            {later.length > 0 && <Later steps={later} pile={!ph.items.length} onStep={onStep} onAll={() => !viewport.moved && onWaiting(ph.id)} />}
            {!outOfScope(ph) && <AddInline label="Add step" onAdd={(t) => canWrite && !ph.id.startsWith("mine-") ? write("step", { phase: ph.id, title: t }) : addStep(ph.id, t)} className="transition-opacity opacity-0 pointer-coarse:opacity-100 group-hover/phase:opacity-100 focus-within:opacity-100 has-[input]:opacity-100" />}
            {outOfScope(ph) && canWrite && !ph.mine && !version && (
              <button type="button" data-hit onClick={() => !viewport.moved && write("skip", { phase: ph.id, reason: null }).catch((e: Error) => tell(e.message))} className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
                <Undo2 aria-hidden className="size-4" />Bring back
              </button>
            )}
          </section>
        )
      })}
    </div>
  )
})

/** How many steps of a phase wait, and which under the pointer. A phase with nothing in it yet shows them as a pile, so its place does not look forgotten. */
function Later({ steps, pile, onStep, onAll }: { steps: Step[]; pile: boolean; onStep: (id: string) => void; onAll: () => void }) {
  const [open, setOpen] = useState(false)
  // The list stays where it opened: it goes when the map moves under it.
  useEffect(() => (open ? subscribe(() => setOpen(false)) : undefined), [open])
  return (
    <PreviewCard open={open} onOpenChange={(o) => setOpen(o && !viewport.moved)}>
      <PreviewCardTrigger delay={120} closeDelay={120} render={<button type="button" data-hit />} onClick={onAll} className={cn("relative flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", pile && PILE)}>
        <StatusIcon status="not-yet" />{steps.length} not yet
      </PreviewCardTrigger>
      <PreviewCardContent sideOffset={pile ? 16 : 4}>
        <ul>
          {steps.map((s, i) => (
            <li key={s.id} className="from-pile" style={{ animationDelay: `${(i / steps.length) * 160}ms` }}>
              <button type="button" onClick={() => { setOpen(false); onStep(s.id) }} className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left leading-5 outline-none hover:bg-muted focus-visible:bg-muted">
                <StatusIcon status="not-yet" className="mt-0.5" /><span className="min-w-0 wrap-anywhere">{s.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </PreviewCardContent>
    </PreviewCard>
  )
}

export function AddInline({ label, onAdd, className }: { label: string; onAdd: (title: string) => unknown; className?: string }) {
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState("")
  return <div className={className}>{!editing ? (
      <button type="button" data-hit onClick={() => { if (!viewport.moved) { setError(""); setEditing(true) } }} className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        <Plus aria-hidden className="size-4" />{label}
      </button>
    ) : <>
      <input
        data-hit
        autoFocus
        aria-label={label}
        placeholder="Name, then Enter"
        onBlur={() => setEditing(false)}
        onKeyDown={async (e) => {
          const title = e.currentTarget.value.trim()
          if (e.key === "Escape") setEditing(false)
          if (e.key === "Enter" && title) try { await onAdd(title); setEditing(false) } catch (error) { setError((error as Error).message) }
        }}
        className="block h-9 w-full rounded-lg border border-ring bg-card px-3 text-sm outline-none ring-3 ring-ring/50 animate-in fade-in-0 duration-150 ease-in-out"
      />
      {error && <p role="alert" className="px-3 text-xs text-destructive">{error}</p>}
    </>}</div>
}

const PILE = "mb-3 border border-dashed border-muted-foreground/35 bg-card/60 hover:border-ring before:absolute before:inset-x-2 before:top-full before:h-1.5 before:rounded-b-lg before:border before:border-t-0 before:border-dashed before:border-muted-foreground/30 after:absolute after:inset-x-4 after:top-[calc(100%+0.375rem)] after:h-1.5 after:rounded-b-lg after:border after:border-t-0 after:border-dashed after:border-muted-foreground/20"
const ORDER: [Status, string][] = [["done", "bg-success"], ["in-progress", "bg-info"], ["missed", "bg-warning"], ["blocked", "bg-destructive"], ["deferred", "bg-muted-foreground/40"], ["n/a", "bg-muted-foreground/40"]]
function Progress({ items, label }: { items: { status: Status }[]; label: string }) {
  const w = items.filter((i) => i.status !== "unwritten")
  return (
    <span className="flex items-center gap-2" title={`${label} settled`}>
      <span className="flex h-1.5 w-20 overflow-hidden rounded-full bg-muted-foreground/15">
        {P && ORDER.map(([st, bg]) => { const n = w.filter((i) => i.status === st).length; return n ? <span key={st} className={cn(bg, "transition-[width] duration-300 ease-spring motion-reduce:transition-none")} style={{ width: `${(n / w.length) * 100}%` }} /> : null })}
      </span>
      <span className="text-xs text-muted-foreground tabular-nums">{label}</span>
    </span>
  )
}

export const isPhase = (id: string | null) => !!id && phaseById.has(id)

export function Minimap() {
  useView()
  useLayout()
  const [ready, setReady] = useState(false)
  useEffect(() => { document.fonts.ready.then(() => setReady(true)) }, [])
  if (!ready || !viewport.canvas) return null
  const c = all(), p = Math.max(c.w, c.h) * 0.05
  const m = { x: c.x - p, y: c.y - p, w: c.w + 2 * p, h: c.h + 2 * p }
  const k = Math.min(168 / m.w, 104 / m.h), W = m.w * k, H = m.h * k
  const cards = [...viewport.world!.querySelectorAll<HTMLElement>("[id^='n:']")].map(box)
  const a = area(), z = viewport.z

  const inset = 1.5 / k, v0 = { x: (a.x - viewport.x) / z, y: (a.y - viewport.y) / z }, v1 = { x: v0.x + a.w / z, y: v0.y + a.h / z }
  const cl = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
  const x0 = cl(v0.x, m.x + inset, m.x + m.w - inset - 8 / k), y0 = cl(v0.y, m.y + inset, m.y + m.h - inset - 8 / k)
  const v = { x: x0, y: y0, w: Math.max(8 / k, cl(v1.x, m.x + inset, m.x + m.w - inset) - x0), h: Math.max(8 / k, cl(v1.y, m.y + inset, m.y + m.h - inset) - y0) }
  const go = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.type === "pointermove" && !e.buttons) return
    const r = e.currentTarget.getBoundingClientRect()
    const wx = m.x + (e.clientX - r.left) / k, wy = m.y + (e.clientY - r.top) / k
    viewport.x = a.x + a.w / 2 - wx * z
    viewport.y = a.y + a.h / 2 - wy * z
    apply()
  }
  return (
    <div id="minimap" className="absolute right-3 bottom-3 z-10 hidden rounded-xl border bg-sidebar p-1.5 shadow-md max-[1500px]:bottom-18 sm:block">
      <svg width={W} height={H} viewBox={`${m.x} ${m.y} ${m.w} ${m.h}`} aria-label="Map overview" role="img"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); go(e) }} onPointerMove={go} className="block cursor-pointer touch-none rounded-lg">
        {cards.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx={6} className="fill-muted-foreground/25" />)}
        <rect x={v.x} y={v.y} width={v.w} height={v.h} rx={4 / k} vectorEffect="non-scaling-stroke" className="fill-foreground/5 stroke-foreground/60" strokeWidth={1.5} />
      </svg>
    </div>
  )
}
