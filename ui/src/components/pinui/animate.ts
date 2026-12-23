/** What the recorder needs of an animation library, and no more: springs, eases, a delay and a stop. */
type Spring = { type: "spring"; stiffness: number; damping: number; mass?: number; delay?: number }
type Eased = { duration: number; ease?: "linear" | "easeOut" | readonly [number, number, number, number]; delay?: number; repeat?: number }
export type Options = Spring | Eased
/** Ends when every value arrived, or was stopped or sent elsewhere. */
export type Move = Promise<unknown> & { stop: () => void }

/** A number that moves. */
export class Value {
  now: number
  /** A second. */
  speed = 0
  private put?: (now: number) => void
  constructor(now: number, put?: (now: number) => void) { this.now = now; this.put = put }
  set(now: number) { this.now = now; this.put?.(now) }
  jump(now: number) { moving.get(this)?.end(); this.set(now) }
}

const moving = new Map<Value, { at: (seconds: number) => number | null; to: number; start: number; end: () => void }>()
let frame = 0, last = 0
const tick = (time: number) => {
  for (const [value, move] of moving) {
    if (time < move.start) continue
    const now = move.at((time - move.start) / 1000)
    if (now === null) { value.set(move.to); move.end(); continue }
    value.speed = ((now - value.now) * 1000) / Math.max(1, time - Math.max(last, move.start))
    value.set(now)
  }
  last = time
  frame = moving.size ? requestAnimationFrame(tick) : 0
}

/** The CSS curve: how far along at a share of the time. */
const curve = ([x1, y1, x2, y2]: readonly number[]) => (share: number) => {
  const on = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
  let low = 0, high = 1
  for (let i = 0; i < 20; i++) { const t = (low + high) / 2; if (on(x1, x2, t) < share) low = t; else high = t }
  return on(y1, y2, low)
}

/** Every spring here swings past its end: `damping` stays under twice the root of stiffness times mass. */
const spring = ({ stiffness, damping, mass = 1 }: Spring, from: number, to: number, speed: number) => {
  const fade = damping / (2 * mass), swing = Math.sqrt(stiffness / mass - fade * fade), far = to - from, push = (fade * far - speed) / swing
  return (t: number) => {
    const left = Math.exp(-fade * t)
    return left * (Math.abs(far) + Math.abs(push)) < Math.max(0.0005, Math.abs(far) / 1000) ? null : to - left * (far * Math.cos(swing * t) + push * Math.sin(swing * t))
  }
}

const eased = ({ duration, ease, repeat = 0 }: Eased, stops: number[]) => {
  const bend = ease === "linear" ? (share: number) => share : curve(ease === "easeOut" ? [0, 0, 0.58, 1] : ease ?? [0.25, 0.1, 0.35, 1])
  return (t: number) => {
    if (t >= duration * (repeat + 1)) return null
    const along = ((t % duration) / duration) * (stops.length - 1), part = Math.floor(along)
    return stops[part] + (stops[part + 1] - stops[part]) * bend(along - part)
  }
}

const send = (value: Value, to: number | number[], options: Options) => new Promise<void>((done) => {
  const speed = value.speed
  moving.get(value)?.end()
  const stops = Array.isArray(to) ? to : [value.now, to]
  const end = () => { moving.delete(value); value.speed = 0; done() }
  value.set(stops[0])
  if ("duration" in options && !options.duration && !options.delay) { value.set(stops.at(-1)!); return done() }
  moving.set(value, { to: stops.at(-1)!, start: performance.now() + (options.delay ?? 0) * 1000, at: "type" in options ? spring(options, stops[0], stops.at(-1)!, speed) : eased(options, stops), end })
  frame ||= requestAnimationFrame(tick)
})

const STYLES = {
  opacity: (now: number) => ({ opacity: `${now}` }),
  x: (now: number) => ({ translate: `${now}px` }),
  scale: (now: number) => ({ scale: `${now}` }),
  rotate: (now: number) => ({ rotate: `${now}deg` }),
  blur: (now: number) => ({ filter: now ? `blur(${now}px)` : "none" }),
  strokeDashoffset: (now: number) => ({ strokeDashoffset: `${now}` }),
}
type Styles = Partial<Record<keyof typeof STYLES, number | number[]>>
const known = new WeakMap<Element, Partial<Record<keyof typeof STYLES, Value>>>()

export const animate = (what: Value | HTMLElement | SVGElement, to: number | number[] | Styles, options: Options): Move => {
  let values: [Value, number | number[]][]
  if (what instanceof Value) values = [[what, to as number | number[]]]
  else {
    const has = known.get(what) ?? {}
    known.set(what, has)
    values = (Object.entries(to) as [keyof typeof STYLES, number | number[]][]).map(([style, to]) => {
      const first = style === "scale" ? 1 : style === "opacity" || style === "strokeDashoffset" ? parseFloat(getComputedStyle(what)[style]) || 0 : 0
      return [has[style] ??= new Value(first, (now) => Object.assign(what.style, STYLES[style](now))), to]
    })
  }
  return Object.assign(Promise.all(values.map(([value, to]) => send(value, to, options))), { stop: () => values.forEach(([value]) => moving.get(value)?.end()) })
}
