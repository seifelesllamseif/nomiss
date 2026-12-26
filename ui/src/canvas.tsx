import { StackIcons } from "@/stack"
import { PhaseAgents, StepAgents, followAgents } from "@/agents"
import { StepPerson } from "@/invite"
import { StartPill, tell } from "@/run"
import { memo, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"
import { cn, stored } from "@/lib/utils"
import { StatusIcon } from "@/status"
import { ChevronDown } from "lucide-react"
import { Plus, Star, Undo2 } from "@/icons"
import { Face } from "@/avatar"
import { DATA, OPEN, idle, type Phase, type Step, P, STATUS, addStep, canEdit, canWrite, guest, derive, outOfScope, write, differsNow, links, nowOf, num, phaseById, settled, stage, stepById, statusOf, steps, type Status } from "@/data"
import { TONES, setPref, usePrefs } from "@/prefs"
import { play } from "@/sound"
import { ties, type Ends, type Kept } from "@/ties"
import { flushSync } from "react-dom"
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
  if (steps.some((s) => turned.has(s.id) && nowOf(s) === "done")) play("right")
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
  /** Another page is in front of it: it stays where the person left it. */
  away: false,
}

/** What the view was last sent to. It goes along with that as the map or the room for it changes, until someone moves it by hand. */
let aim: ((anim: boolean) => void) | undefined
const to = (go: (anim: boolean) => void, anim = true) => { aim = go; go(anim) }
/** The map changed, or the room there is for it. */
export const stay = (anim = true) => (aim ? aim(anim) : apply())
/** Moved by hand: it stays there, and goes after no agent. */
const free = () => { aim = undefined; followAgents(false) }

function apply(anim = false) {
  const { world, canvas, x, y, z } = viewport
  if (!world || !canvas) return
  world.toggleAttribute("data-anim", anim)
  world.toggleAttribute("data-far", z < 0.6)
  world.toggleAttribute("data-tiny", z < 0.17)
  world.style.transform = `translate(${x}px, ${y}px) scale(${z})`
  world.style.setProperty("--z", String(z))

  const g = 24 * (z < 0.5 ? z * 2 : z)
  canvas.style.backgroundSize = `${g}px ${g}px`
  canvas.style.backgroundPosition = `${x}px ${y}px`
  sessionStorage.setItem(SPOT, JSON.stringify({ x, y, z, here: aim === here }))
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
  return { x: i.left, y: i.top, w: c.clientWidth - i.left - i.right, h: Math.max(160, c.clientHeight - i.top - i.bottom - above) }
}
export function zoomAt(z: number, px?: number, py?: number, anim = false) {
  const a = area()
  const preset = px === undefined
  px ??= a.x + a.w / 2
  py ??= a.y + a.h / 2
  z = clamp(z)
  free()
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

/** All of it in the middle, or what can still be read of it from its top: no smaller than `least`, and no larger than `most`. */
function fit(r: Rect, anim: boolean, { most = 1, least = 0, top = false } = {}) {
  const a = area(), pad = 48, label = 56, wide = (a.w - pad * 2) / r.w
  const z = clamp(Math.max(Math.min(wide, (a.h - pad * 2 - label) / r.h, most), Math.min(wide, least)))
  viewport.z = z
  viewport.x = a.x + (a.w - r.w * z) / 2 - r.x * z
  viewport.y = a.y + label + (top ? pad / 2 : Math.max((a.h - label - r.h * z) / 2, pad / 2)) - r.y * z
  apply(anim)
}
const union = (bs: Rect[]): Rect => {
  const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y))
  return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y }
}
// Not those hidden for now, nor one that was just added: the overview is drawn before it is on the page.
const drawn = () => DATA.phases.filter((p) => col(p.id))
const all = () => union(drawn().map((p) => box(col(p.id)!)))
const fitZoom = () => { const a = area(), r = all(); return Math.min((a.w - 96) / r.w, (a.h - 152) / r.h) }
export const fitAll = () => to((anim) => fit(all(), anim))
/** A step with what is around it, or a phase. */
export const zoomTo = (id: string) => to((anim) => {
  const c = card(id), f = col(id.split("/")[0])
  if (!f) return
  const r = box(f)
  if (!c) return fit(r, anim, { most: 1.5, least: 0.7 })
  // As much of what is around it as can still be read there.
  const b = box(c), h = Math.min(280, (area().h - 152) / 0.6)
  fit({ x: r.x - 40, y: b.y + (b.h - h) / 2, w: r.w + 80, h }, anim)
})

export const reveal = (id: string) => to((anim) => {
  const el = card(id) ?? col(id)
  if (el && !viewport.away) show(el, anim)
})

let before: { view: Pick<typeof viewport, "x" | "y" | "z">; aim: typeof aim; on: typeof aim } | undefined
/** The steps something is about stand out, and the view goes to where they begin. With none it goes back to where it was, unless it was moved meanwhile or is to stay. */
export function spot(ids: string[] = [], back = true) {
  const world = viewport.world!, { x, y, z } = viewport, had = before
  world.toggleAttribute("data-spot", ids.length > 0)
  for (const el of world.querySelectorAll("[id^='n:']")) el.toggleAttribute("data-lit", ids.includes(el.id.slice(2)))
  before = undefined
  if (ids.length) {
    // Moved by hand since: that is where it goes back to.
    const { view, aim: then } = had && aim === had.on ? had : { view: { x, y, z }, aim }
    reveal(ids[0])
    before = { view, aim: then, on: aim }
  } else if (had && back && aim === had.on) {
    Object.assign(viewport, had.view)
    aim = had.aim
    if (aim) aim(true)
    else apply(true)
  }
}

/** Where `el` is once the map is done moving: on its way, the page still shows it elsewhere. */
function landed(el: Element) {
  const world = viewport.world!, canvas = viewport.canvas!, w = world.getBoundingClientRect(), r = el.getBoundingClientRect(), k = (viewport.z * world.offsetWidth) / w.width
  // What the browser scrolled to show it is still to be taken into the view.
  return new DOMRect(viewport.x - canvas.scrollLeft + (r.left - w.left) * k, viewport.y - canvas.scrollTop + (r.top - w.top) * k, r.width * k, r.height * k)
}

/** Moves the view when `el` is not inside the part of it the panels and the minimap leave free, and says whether it did. */
function show(el: Element, anim = false) {
  if (!viewport.canvas) return
  const a = area(), m = 24, r = landed(el)
  const inside = r.left > a.x + m && r.right < a.x + a.w - m && r.top > a.y + m && r.bottom < a.y + a.h - m
  const map = document.getElementById("minimap")?.getBoundingClientRect() // no width while it is hidden
  if (inside && !(map?.width && r.right > map.left && r.bottom > map.top)) return
  viewport.x += a.x + a.w / 2 - (r.left + r.width / 2)
  viewport.y += a.y + a.h / 2 - (r.top + Math.min(r.height, a.h - 2 * m) / 2)
  apply(anim)
  return true
}

const here = (anim: boolean) => (stage ? look(stage, anim) : fit(all(), anim))
/** To the phase the project is in, and to the next one with it. */
export const goHere = () => to(here)
/** The phase before and the one after too, where they can be read (as `isHere` has it), or else it alone: as large as there is room for, on a large screen more than life-size. */
function look(p: Phase, anim: boolean) {
  const ps = drawn(), i = Math.max(0, ps.indexOf(p)), rs = i - (i % PER_ROW), start = Math.max(rs, Math.min(i - 1, rs + PER_ROW - 3))
  const three = union(ps.slice(start, start + 3).map((p) => box(col(p.id)!))), z = Math.min(1.25, Math.floor(((area().w - 96) / three.w) * 20) / 20)
  if (z < 0.6) fit(box(col(p.id)!), anim, { most: 1, least: 1, top: true })
  else fit(three, anim, { most: z, least: z, top: true })
}
/** Shows or hides the phases that wait. The view stays, unless there would be nothing to see of it. */
export function showIdle(on: boolean) {
  flushSync(() => setPref("idle", on))
  const seen = (p: Phase) => { const a = area(), r = col(p.id)!.getBoundingClientRect(); return r.right > a.x && r.left < a.x + a.w && r.bottom > a.y && r.top < a.y + a.h }
  const [first] = idle
  if (!(on ? idle : drawn()).some(seen)) on ? to((anim) => look(first, anim)) : goHere()
}
/** The phase the project is in can be read where the view is now: going there would change nothing. */
function isHere() {
  if (!stage || !col(stage.id) || !viewport.canvas || viewport.z < 0.6) return false
  const a = area(), b = box(col(stage.id)!), { x, y, z } = viewport, left = b.x * z + x, top = b.y * z + y
  return left >= a.x && left + b.w * z <= a.x + a.w && top < a.y + a.h - 60 && top + b.h * z > a.y + 60
}
export const useHere = () => useSyncExternalStore(subscribe, isHere)
export function restoreView() {
  const { here: at, ...saved } = JSON.parse(sessionStorage.getItem(SPOT) ?? "{}")
  if (!saved.z) return false
  Object.assign(viewport, saved)
  if (at) aim = here
  apply()
  return true
}

/** Where each phase was moved to, and the ties of the wires someone moved, made or took off (ties.ts). */
type Offsets = Record<string, Kept>
const LAYOUT = "nomiss-layout:" + location.pathname
const layoutListeners = new Set<() => void>()
let offsets: Offsets = stored(LAYOUT)
const setOffsets = (o: Offsets) => {
  offsets = o
  localStorage.setItem(LAYOUT, JSON.stringify(o))
  layoutListeners.forEach((l) => l())
}
export const useLayout = () => useSyncExternalStore((l) => (layoutListeners.add(l), () => { layoutListeners.delete(l) }), () => offsets)
export const autoLayout = () => setOffsets({})
const tie = (key: string, as?: Kept) => { const { [key]: _, ...rest } = offsets; setOffsets(as ? { ...rest, [key]: as } : rest) }

const gone = (away: boolean) => cn("transition-[opacity,visibility] duration-200 ease-in-out", away && "invisible opacity-0")
/** `away`: another page stands on it, and there is nothing of the map to see or to press. */
export function Canvas({ tool, away, onBackground, children }: { tool: Tool; away: boolean; onBackground: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const { background } = usePrefs()
  const [space, setSpace] = useState(false)
  const [grabbing, setGrabbing] = useState(false)
  const live = useRef({ space, away, onBackground })
  live.current = { space, away, onBackground }
  viewport.hand = tool === "hand" || space
  viewport.space = space
  viewport.away = away

  useEffect(() => {
    const el = ref.current!
    viewport.canvas = el
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()

      if (e.ctrlKey || e.metaKey) zoomAt(viewport.z * Math.exp(-e.deltaY * (e.ctrlKey && !e.metaKey ? 0.01 : 0.002)), e.clientX - r.left, e.clientY - r.top)
      else { free(); viewport.x -= e.deltaX; viewport.y -= e.deltaY; apply() }
    }
    // Every finger on it, and where. It goes along with one, and with what is between two, closer or further away as they part or meet.
    const on = new Map<number, [x: number, y: number]>()
    let hit: Element | null, title = false
    const between = () => { const [a, b = a] = on.values(); return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, far: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 } }
    // From anywhere, a card too. One finger on a phase's title moves the phase instead, unless Space is held.
    const down = (e: PointerEvent) => {
      if (e.isPrimary) { on.clear(); viewport.moved = false }
      hit = (e.target as Element).closest("[data-hit]")
      if (hit?.matches("input")) return
      title = e.isPrimary && e.button === 0 && !live.current.space && !!hit?.matches("[data-title]")
      on.set(e.pointerId, [e.clientX, e.clientY])
    }
    const move = (e: PointerEvent) => {
      const at = on.get(e.pointerId)
      if (!at) return
      if (!e.buttons) return up(e)
      if (title) return void on.set(e.pointerId, [e.clientX, e.clientY])
      if (!viewport.moved) {
        if (Math.abs(e.clientX - at[0]) + Math.abs(e.clientY - at[1]) <= 3) return
        viewport.moved = true
        free()
        // Not before: a card that is only pressed gets its own click.
        el.setPointerCapture(e.pointerId)
        setGrabbing(true)
      }
      const was = between()
      on.set(e.pointerId, [e.clientX, e.clientY])
      const is = between(), r = el.getBoundingClientRect()
      viewport.x += is.x - was.x
      viewport.y += is.y - was.y
      if (on.size > 1) zoomAt((viewport.z * is.far) / was.far, is.x - r.left, is.y - r.top)
      else apply()
    }
    const up = (e: PointerEvent) => {
      if (!on.delete(e.pointerId) || on.size) return
      if (!hit && !viewport.moved) live.current.onBackground()
      setGrabbing(false)
    }
    const typing = (e: KeyboardEvent) => e.target instanceof Element && e.target.closest("input, textarea, [role=dialog]")
    // Space pans from the canvas or a focused card too (focus returns to the card when its dialog closes): it must not press the card.
    const onCanvas = (e: KeyboardEvent) => !live.current.away && (e.target === document.body || (e.target instanceof Element && !!e.target.closest("[data-hit]")))
    // Only the click that ends a drag is none: Enter on a card is one again.
    const kd = (e: KeyboardEvent) => { viewport.moved = false; if (e.code === "Space" && !typing(e) && onCanvas(e)) { e.preventDefault(); if (!e.repeat) setSpace(true) } }
    const ku = (e: KeyboardEvent) => { if (e.code === "Space") { if (onCanvas(e)) e.preventDefault(); setSpace(false) } }
    // Tab reaches cards that are out of view or under a panel: move the view to them.
    const focus = (e: FocusEvent) => { if (e.target instanceof Element && e.target.matches(":focus-visible") && show(e.target)) aim = undefined }
    // The browser's own search scrolls the canvas to what it finds: that is a move of the view too.
    const scroll = () => {
      if (el.scrollLeft || el.scrollTop) aim = undefined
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
      inert={away}
      data-hand={tool === "hand" || space || undefined}
      data-grabbing={grabbing || undefined}
      className={cn("absolute inset-0 touch-none overflow-hidden select-none", background === "dots" && "bg-dots", background === "noise" && "bg-noise", (tool === "hand" || space) && "cursor-grab", grabbing && "cursor-grabbing")}
    >
      <div className={gone(away)}>{children}</div>
    </main>
  )
}

type Wire = { d: string; here?: boolean }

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

/** From the side of a step that looks at the other one. In one phase it goes around, on the right. */
function ends(line: SVGPathElement): Ends | undefined {
  const from = card(line.dataset.from!), to = card(line.dataset.to!)
  if (!from || !to) { line.removeAttribute("d"); return } // a step that does not count yet has no card
  const a = box(from), b = box(to), out = b.x + b.w < a.x ? -1 : 1, into = b.x > a.x + a.w ? 1 : -1
  return { a: [out > 0 ? a.x + a.w : a.x, a.y + a.h / 2], b: [into > 0 ? b.x : b.x + b.w, b.y + b.h / 2], out, into }
}

export const World = memo(function World({ selected, filter, onStep, onPhase, fits, version, turn }: {
  selected: string | null
  filter: Filter
  onStep: (id: string) => void
  onPhase: (id: string) => void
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
  const wires = useRef<ReturnType<typeof ties>>(undefined)
  const [layer] = useState(() => (e: SVGGElement) => { wires.current = ties(e, { ends, cards: () => [...ref.current!.querySelectorAll("section")].map(box), kept: () => offsets, keep: tie, play }); return wires.current.stop })
  const sel = selected ? stepById.get(selected) : undefined

  const drag = (id: string) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || viewport.space || !e.isPrimary) return
    const el = col(id)!, start = { x: e.clientX, y: e.clientY }, o = offsets[id] ?? { x: 0, y: 0 }, gone = new AbortController()
    let at = o, frame = 0
    const to = (p: Kept) => { at = p; el.style.left = p.x + "px"; el.style.top = p.y + "px" }
    const follow = () => {
      frame = 0
      const ws = phaseWires()
      lines.current?.querySelectorAll<SVGPathElement>("path.flow-line").forEach((p, i) => ws[i] && p.setAttribute("d", ws[i].d))
      wires.current?.draw()
    }
    const move = (m: PointerEvent) => {
      if (m.pointerId !== e.pointerId) return
      const dx = (m.clientX - start.x) / viewport.z, dy = (m.clientY - start.y) / viewport.z
      if (!viewport.moved && Math.abs(dx) + Math.abs(dy) < 3 / viewport.z) return
      viewport.moved = true
      el.dataset.dragging = ""
      to({ x: Math.round(o.x + dx), y: Math.round(o.y + dy) })
      frame ||= requestAnimationFrame(follow)
    }
    // With a second finger the map goes along with both, and the phase stands where it stood.
    const up = (m: PointerEvent) => {
      const second = m.type === "pointerdown"
      if (!second && m.pointerId !== e.pointerId) return
      gone.abort()
      cancelAnimationFrame(frame)
      delete el.dataset.dragging
      if (second) { to(o); follow() }
      else if (at !== o) setOffsets({ ...offsets, [id]: at })
    }
    addEventListener("pointermove", move, { signal: gone.signal })
    for (const name of ["pointerup", "pointercancel"] as const) addEventListener(name, up, { signal: gone.signal })
    addEventListener("pointerdown", up, { signal: gone.signal, capture: true }) // not the one that began it
  }
  // Each with whether it is only sent to: the line is dashed then.
  const related = new Map(sel ? links(sel).flatMap(([, ids, feed]) => ids.map((id) => [id, feed] as const)).sort((a, b) => +b[1] - +a[1]) : [])

  const [unfolded, setUnfolded] = useState<string[]>([])
  const now = `${turn} ${prefs.idle} ${fits && [...fits]} ${unfolded}`, before = useRef(now), places = useRef<Places>(new Map())
  useLayoutEffect(() => {
    viewport.world = ref.current
    const draw = () => { const ws = phaseWires(); setFlow(ws); places.current = placesIn(ref.current!); wires.current!.draw(); return ws }
    const was = places.current, svg = lines.current!, old = svg.cloneNode(true) as SVGElement, ws = draw()
    if (before.current !== now) {
      settle(was, places.current)
      if (ws.length !== old.querySelectorAll("path.flow-line").length) {
        old.querySelector("defs")!.remove()
        leave(old, ref.current!, { left: "0", top: "0" })
        svg.animate({ opacity: [0, 0, 1] }, 400)
      }
      // A line whose ends moved comes back once they are there.
      svg.querySelectorAll("path.flow-line").forEach((p, i) => p.getAttribute("d") !== ws[i]?.d && p.animate({ opacity: [0, 0, 1] }, 400))
    }
    document.fonts.ready.then(draw)
  }, [layout, now])
  useLayoutEffect(() => wires.current!.draw(), [sel])
  // Not at first: where the view starts is not known yet.
  useEffect(() => { if (before.current !== now) stay(); before.current = now }, [now])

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
        {[...related].map(([id, feed]) => (
          <path key={`${selected}>${id}`} data-from={selected!} data-to={id} markerEnd="url(#rel-head)" vectorEffect="non-scaling-stroke" strokeDasharray={feed ? "6 5" : undefined} className="animate-in fade-in-0 fill-none stroke-(--links) stroke-2" />
        ))}
        <g ref={layer} />
      </svg>
      {DATA.phases.map((phase) => {
        if (!prefs.idle && !fits && idle.includes(phase)) return null
        const here = phase === stage, ph = fits ? { ...phase, items: phase.items.filter((s) => fits.has(s.id) || !s.version) } : phase
        const later = outOfScope(ph) ? [] : [...phase.items.filter((s) => !ph.items.includes(s)), ...ph.waiting ?? []]
        const { written, settled: n } = settled(ph), open = unfolded.includes(ph.id)
        const card = (s: Step) => {
          const waits = later.includes(s), faded = waits || ph.skipped != null || filter === "open" ? !OPEN.has(s.status) : filter === "key" ? !s.key : false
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
                "group-data-spot/world:not-data-lit:opacity-40",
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
            {(canWrite || guest) && <StepAgents id={s.id} />}
            {canWrite && <StepPerson id={s.id} />}
            {!version && !fits && !waits && <StartPill step={s} moved={() => viewport.moved} />}
            </div>
          )
        }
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
                {ph.who && <span data-person={ph.who} className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"><Face name={ph.who} className="size-4" /><span className="truncate" dir="auto">{ph.who}</span></span>}
              </span>
            </button>
            {ph.items.map(card)}
            {later.length > 0 && (
              <button type="button" data-hit aria-expanded={open} onClick={() => !viewport.moved && setUnfolded(open ? unfolded.filter((id) => id !== ph.id) : [...unfolded, ph.id])} className={cn("relative flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", !ph.items.length && !open && PILE)}>
                <StatusIcon status="not-yet" />{later.length} not yet<ChevronDown aria-hidden className={cn("ms-auto size-4 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")} />
              </button>
            )}
            {open && later.map(card)}
            {!outOfScope(ph) && (!guest || canEdit(ph.id)) && <AddInline label="Add step" onAdd={(t) => (canWrite || guest) && !ph.id.startsWith("mine-") ? write("step", { phase: ph.id, title: t }) : addStep(ph.id, t)} className="transition-opacity opacity-0 pointer-coarse:opacity-100 group-hover/phase:opacity-100 focus-within:opacity-100 has-[input]:opacity-100" />}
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
const ORDER: [Status, string][] = [["done", "bg-success"], ["for-now", "bg-success/60"], ["in-progress", "bg-info"], ["missed", "bg-warning"], ["blocked", "bg-destructive"], ["broken", "bg-destructive"], ["deferred", "bg-muted-foreground/40"], ["n/a", "bg-muted-foreground/40"]]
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

export function Minimap({ away }: { away: boolean }) {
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
    free()
    viewport.x = a.x + a.w / 2 - wx * z
    viewport.y = a.y + a.h / 2 - wy * z
    apply()
  }
  return (
    <div id="minimap" data-floor="" className={cn("absolute right-3 bottom-3 z-10 hidden rounded-xl border bg-sidebar p-1.5 shadow-md max-[1500px]:bottom-18 sm:block", gone(away))}>
      <svg width={W} height={H} viewBox={`${m.x} ${m.y} ${m.w} ${m.h}`} aria-label="Map overview" role="img"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); go(e) }} onPointerMove={go} className="block cursor-pointer touch-none rounded-lg">
        {cards.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx={6} className="fill-muted-foreground/25" />)}
        <rect x={v.x} y={v.y} width={v.w} height={v.h} rx={4 / k} vectorEffect="non-scaling-stroke" className="fill-foreground/5 stroke-foreground/60" strokeWidth={1.5} />
      </svg>
    </div>
  )
}
