const EASE = "cubic-bezier(0.2, 0.1, 0.3, 1)"
export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/** React has taken `el` out of `parent`: puts it back where it was, out of reach, while it fades. */
function leave(el: HTMLElement, parent: HTMLElement, place: Partial<CSSStyleDeclaration>, y = 0) {
  const ghost = document.createElement("div")
  ghost.className = "leaving"
  ghost.inert = true
  ghost.ariaHidden = "true"
  Object.assign(ghost.style, place)
  ghost.append(el)
  parent.append(ghost)
  ghost.animate({ opacity: [1, 0], ...(y && !still() && { transform: ["none", `translateY(${y}px) scale(0.98)`] }) }, { duration: y ? 220 : 150, easing: y ? EASE : "ease-in-out", fill: "forwards" }).onfinish = () => ghost.remove()
}

/** For the `ref` of what comes and goes: it leaves the way it came. */
export const fades = (el: HTMLElement | null) => goes(el, 10)
/** For what makes room for the next one in the same place, which fades in once this is gone. */
export const swaps = (el: HTMLElement | null) => goes(el, 0)
const goes = (el: HTMLElement | null, y: number) => () => {
  const parent = el?.offsetParent as HTMLElement | null
  if (!el || !parent) return
  const scrolled = [el, ...el.children].map((c) => [c, c.scrollTop] as const)
  // What stands on the toolbar keeps its distance to it, the rest to the top.
  const place = { left: el.offsetLeft + "px", ...(parent.id === "above" ? { bottom: parent.clientHeight - el.offsetTop - el.offsetHeight + "px" } : { top: el.offsetTop + "px" }), width: el.offsetWidth + "px", height: el.offsetHeight + "px", translate: getComputedStyle(el).translate }
  if (!y) parent.dataset.swapped = ""
  // After React's commit, before the next paint.
  queueMicrotask(() => {
    leave(el, parent, place, y)
    scrolled.forEach(([c, top]) => { c.scrollTop = top })
  })
}

/** The same, for a panel that also grows and shrinks to what it holds. */
export const smooth = (el: HTMLElement | null) => {
  if (!el) return
  const size = () => ({ width: el.offsetWidth, height: el.offsetHeight })
  let last = size(), grow: Animation | undefined
  const watch = new MutationObserver(() => {
    const from = grow?.playState === "running" ? size() : last
    grow?.cancel()
    last = size()
    if (still() || (from.width === last.width && from.height === last.height)) return
    grow = el.animate({ width: [from.width + "px", last.width + "px"], height: [from.height + "px", last.height + "px"] }, { duration: 220, easing: EASE })
  })
  watch.observe(el, { childList: true, subtree: true })
  const gone = fades(el)
  return () => { watch.disconnect(); gone() }
}

/** Where each phase and what is in it stands. Positions are those of the layout: a move under way does not count. */
export type Places = Map<HTMLElement, { top: number; parent: HTMLElement }>
export const placesIn = (world: HTMLElement): Places =>
  new Map([...world.querySelectorAll<HTMLElement>("[id^='f:'], [id^='f:'] > :not(.leaving)")].map((el) => [el, { top: el.offsetTop, parent: el.parentElement! }]))

/** From one set of steps to the next: those that go fade where they stood, those that come fade in, the rest glide to their new place. */
export function settle(was: Places, now: Places) {
  for (const [el, { top, parent }] of was) if (!now.has(el) && !el.isConnected) {
    el.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"))
    leave(el, parent, { top: top + "px", left: "0", width: "100%" })
  }
  for (const [el, { top }] of now) {
    const before = was.get(el)
    if (!before) el.animate({ opacity: [0, 1] }, { duration: 200, delay: 80, easing: "ease-out", fill: "backwards" })
    // Added to a glide under way, so that a quick second answer does not make it jump.
    else if (before.top !== top && !still()) el.animate({ transform: [`translateY(${before.top - top}px)`, "none"] }, { duration: 280, easing: EASE, composite: "add" })
  }
}
