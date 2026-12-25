import { Spring } from "@/dot"

const EASE = "cubic-bezier(0.2, 0.1, 0.3, 1)"
export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/** React has taken `el` out of `parent`: puts it back where it was, out of reach, while it fades. */
export function leave(el: Element, parent: HTMLElement, place: Partial<CSSStyleDeclaration>, y = 0, light = 1) {
  const ghost = document.createElement("div")
  ghost.className = "leaving"
  ghost.inert = true
  ghost.ariaHidden = "true"
  Object.assign(ghost.style, place)
  ghost.append(el)
  parent.append(ghost)
  ghost.animate({ opacity: [light, 0], ...(y && !still() && { transform: ["none", `translateY(${y}px) scale(0.98)`] }) }, { duration: y ? 220 : 150, easing: y ? EASE : "ease-in-out", fill: "forwards" }).onfinish = () => ghost.remove()
}

/** For the `ref` of what comes and goes: it leaves the way it came. */
export const fades = (el: HTMLElement | null) => goes(el, 10)
/** Where something was just taken away, until the end of React's commit, which puts the next one there; and how far a text was scrolled that was. */
let left: Element[] = [], read = 0
/** For the words that take the place of others: the old ones fade, the new ones rise into their place. What has no other before it is just there. */
export const swaps = (el: HTMLElement | null) => {
  if (el && left.includes(el.offsetParent!)) el.animate({ opacity: [0, 1], ...(!still() && { transform: ["translateY(6px)", "none"] }) }, { duration: 260, delay: 60, easing: EASE, fill: "backwards" })
  return goes(el, 0)
}
const goes = (el: HTMLElement | null, y: number) => () => {
  const parent = el?.offsetParent as HTMLElement | null
  if (!el || !parent) return
  const scrolled = [el, ...el.children].map((c) => [c, c.scrollTop] as const)
  // The next text starts at its top. This one goes from where it was read, and so does its heading, which React takes away after it.
  if (el.role === "tabpanel" && (read = parent.scrollTop)) parent.scrollTop = 0
  const top = el.offsetTop - (el.matches("header, [role=tabpanel]") ? read : 0)
  // What stands on the toolbar keeps its distance to it, the rest to the top.
  const place = { left: el.offsetLeft + "px", ...(parent.id === "above" ? { bottom: parent.clientHeight - el.offsetTop - el.offsetHeight + "px" } : { top: top + "px" }), width: el.offsetWidth + "px", height: el.offsetHeight + "px", translate: getComputedStyle(el).translate }
  const light = Number(getComputedStyle(el).opacity) // less than 1 for what had not come in yet
  if (!y) left.push(parent)
  // After React's commit, before the next paint.
  queueMicrotask(() => {
    left = []
    read = 0
    if (el.isConnected) return // it goes with what it was in
    leave(el, parent, place, y, light)
    scrolled.forEach(([c, top]) => { c.scrollTop = top })
  })
}

const there = new WeakSet<Element>()
/** For a panel, the list in it, a row of that and what opens below one: each makes its own room as it comes to the one it is in, and gives it back as it goes. What a panel opens with is just there. */
export const unfolds = (el: HTMLElement | null) => {
  if (!el) return
  const list = el.parentElement!, shut = { height: "0px", paddingBlock: "0px", marginBlock: "0px", opacity: 0, overflow: "clip" }, open = () => ({ height: el.offsetHeight + "px", overflow: "clip" }), how = { duration: 220, easing: EASE }
  if (there.has(list) && !still()) el.animate([shut, open()], how)
  queueMicrotask(() => there.add(el))
  return () => {
    const next = el.nextSibling, from = open()
    // After React's commit, before the next paint.
    queueMicrotask(() => {
      if (el.isConnected || !list.isConnected || still()) return
      el.inert = true
      list.insertBefore(el, next?.parentNode === list ? next : null)
      el.animate([from, shut], how).onfinish = () => el.remove()
    })
  }
}

/** For the end of a part's opening: what is in it now is in sight, or as much of it as there is room for. */
export const shows = ({ target, currentTarget: el, propertyName }: React.TransitionEvent<HTMLElement>) => {
  if (target === el && propertyName === "opacity" && "open" in el.dataset) el.parentElement!.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" })
}

/** For what grows and shrinks to what it holds. */
export const grows = (el: HTMLElement | null) => {
  if (!el) return
  const size = () => ({ width: el.offsetWidth, height: el.offsetHeight })
  let from = size(), grow: Animation | undefined
  const ghost = (n: Node) => n instanceof Element && n.matches(".leaving")
  const watch = new MutationObserver((changes) => {
    if (changes.every((c) => [...c.addedNodes, ...c.removedNodes].every(ghost))) return
    grow?.cancel()
    const to = size()
    if (still() || (from.width === to.width && from.height === to.height)) return
    grow = el.animate({ width: [from.width + "px", to.width + "px"], height: [from.height + "px", to.height + "px"] }, { duration: 220, easing: EASE })
    el.dataset.growing = ""
    grow.onfinish = () => { delete el.dataset.growing }
  })
  // The size it was last seen at, whatever made it so: what is in it opens and folds by itself too.
  const seen = new ResizeObserver(() => { from = size() })
  watch.observe(el, { childList: true, subtree: true })
  seen.observe(el, { box: "border-box" })
  return () => { watch.disconnect(); seen.disconnect() }
}
/** The same, for a panel that also comes and goes. */
export const smooth = (el: HTMLElement | null) => {
  const grown = grows(el), gone = fades(el)
  return () => { grown?.(); gone() }
}

/** Where each phase and what is in it stands. Positions are those of the layout: a move under way does not count. */
export type Places = Map<HTMLElement, { top: number; left: number; width: number; parent: HTMLElement }>
export const placesIn = (world: HTMLElement): Places =>
  new Map([...world.querySelectorAll<HTMLElement>("[id^='f:'], [id^='f:'] > :not(.leaving)")].map((el) => [el, { top: el.offsetTop, left: el.offsetLeft, width: el.offsetWidth, parent: el.parentElement! }]))

/** From one set of phases and steps to the next: those that go fade where they stood, those that come fade in, the rest glide to their new place. */
export function settle(was: Places, now: Places) {
  for (const [el, { top, left, width, parent }] of was) if (!now.has(el) && !el.isConnected) {
    const phase = !was.has(parent)
    for (const e of [el, ...el.querySelectorAll("[id]")]) e.removeAttribute("id")
    if (phase) Object.assign(el.style, { left: "", top: "" }) // `left` and `top` here count where it was dragged to
    leave(el, parent, { top: top + "px", left: left + "px", width: width + "px" }, phase ? 10 : 0)
  }
  for (const [el, { top, left, parent }] of now) {
    const before = was.get(el), phase = !now.has(parent)
    if (!before) { if (phase || was.has(parent)) el.animate({ opacity: [0, 1], ...(phase && !still() && { transform: ["translateY(10px) scale(0.98)", "none"] }) }, { duration: phase ? 280 : 200, delay: 80, easing: phase ? EASE : "ease-out", fill: "backwards" }) }
    // Added to a glide under way, so that a quick second answer does not make it jump.
    else if ((before.top !== top || before.left !== left) && !("dragging" in el.dataset) && !still()) el.animate({ transform: [`translate(${before.left - left}px, ${before.top - top}px)`, "none"] }, { duration: 280, easing: EASE, composite: "add" })
  }
}

/** How many strips a page is, and how soft: the seconds its far edge is behind the one at the spine. */
const STRIPS = 18, SOFT = 0.26
/** `cover` stays where it is, and the page after it opens out of it like that of a book: to the side, or down where there is no room beside it. It bends as paper does, being strips on springs: what turns the first gets to the last a little later. `back`: it shuts. */
export function opens(cover: HTMLElement, delay: number, back = false) {
  const page = cover.nextElementSibling as HTMLElement, card = cover.parentElement!, beside = page.offsetTop === cover.offsetTop
  const { offsetWidth: w, offsetHeight: h, offsetLeft: x, offsetTop: y } = page, size = Math.ceil((beside ? w : h) / STRIPS) // whole pixels: its words stay sharp
  if (still() || card.querySelector(".bends")) return
  const spine = new Spring(1, 90, 16), strips = Array.from({ length: STRIPS }, () => new Spring(1, 2 * (STRIPS / SOFT) ** 2, 8)), at: string[][] = strips.map(() => [])
  const place = (along: number, up: number, turn: number) => beside ? `translate3d(${along}px, 0, ${up}px) rotateY(${-turn}rad)` : `translate3d(0, ${along}px, ${up}px) rotateX(${turn}rad)`
  spine.to = 0
  // Four steps for each picture, of which there are sixty a second. It shuts from where it lay flat first.
  for (let n = 0; n < 4 * (back ? 47 : 96); n++) {
    let along = 0, up = 0
    if (n % 4 === 0) strips.forEach((s, i) => {
      const turn = (s.x * Math.PI) / 2
      at[i].push(place(along, up, turn))
      along += Math.cos(turn) * size
      up += Math.sin(turn) * size
    })
    strips.forEach((s, i) => { s.to = ((strips[i - 1] ?? spine).x + (strips[i + 1] ?? s).x) / 2 })
    for (const s of [spine, ...strips]) s.step(1 / 240)
  }
  const how: KeyframeAnimationOptions = back ? { duration: 260, easing: "ease-out", direction: "reverse", fill: "both" } : { duration: (at[0].length * 1000) / 60, delay, fill: "both" }
  const sheet = document.createElement("div")
  sheet.className = "bends"
  sheet.inert = true
  sheet.ariaHidden = "true"
  // Near, it is larger than it will be: it has the room around the card, and no more, or the page would scroll.
  sheet.style.cssText = `left: ${x}px; top: ${y - 72}px; width: ${w + 12}px; height: ${h + 144}px; perspective-origin: ${beside ? 0 : w / 2}px ${72 + (beside ? h / 2 : 0)}px; --to: ${beside ? "right" : "bottom"}`
  sheet.append(...strips.map((_, i) => {
    const strip = document.createElement("div"), copy = page.cloneNode(true) as HTMLElement, light = document.createElement("i"), off = i * size, wide = size + +(i < STRIPS - 1)
    strip.style.cssText = beside ? `width: ${wide}px; height: ${h}px; transform-origin: 0 50%` : `width: ${w}px; height: ${wide}px; transform-origin: 50% 0`
    copy.style.cssText = light.style.cssText = `width: ${w}px; height: ${h}px; ${beside ? "left" : "top"}: ${-off}px`
    strip.append(copy, light)
    strip.animate({ transform: [...at[i], place(off, 0, 0)] }, how)
    light.animate({ opacity: [0.16, 0] }, how)
    return strip
  }))
  card.append(sheet)
  // Shut, the cover is a card of its own, with an edge at the fold too, and the shadow is that of the whole card.
  const alone = { ...how, duration: 260, easing: "ease-out" }
  cover.animate([{ borderRadius: "var(--radius-2xl)", boxShadow: `inset ${beside ? "-1px 0" : "0 -1px"} var(--border)`, offset: 0 }], alone)
  const waits = [page.animate({ opacity: [0, 0] }, how), card.animate([{ boxShadow: "none" }, { boxShadow: "none", offset: 0.5 }, {}], how)]
  if (!back) waits[0].onfinish = () => { sheet.remove(); for (const a of waits) a.cancel() }
}
