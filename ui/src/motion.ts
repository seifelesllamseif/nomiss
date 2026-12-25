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
