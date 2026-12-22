const EASE = "cubic-bezier(0.2, 0.1, 0.3, 1)"
export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/** React has taken `el` out of `parent`: puts it back where it was, out of reach, while it fades. */
export function leave(el: Element, parent: HTMLElement, place: Partial<CSSStyleDeclaration>, y = 0, x = 0, light = 1) {
  const ghost = document.createElement("div")
  ghost.className = "leaving"
  ghost.inert = true
  ghost.ariaHidden = "true"
  Object.assign(ghost.style, place)
  ghost.append(el)
  parent.append(ghost)
  ghost.animate({ opacity: [light, 0], ...(y && !still() && { transform: ["none", `translateY(${y}px) scale(0.98)`] }) }, { duration: y ? 220 : 150, easing: y ? EASE : "ease-in-out", fill: "forwards" }).onfinish = () => ghost.remove()
  if (x && !still()) for (const part of el.children) part.animate({ transform: ["none", `translateX(${-x}px)`] }, { duration: 150, easing: "ease-in", fill: "forwards" })
}

/** For the `ref` of what comes and goes: it leaves the way it came. */
export const fades = (el: HTMLElement | null) => goes(el, 10)
/** For what makes room for the next one in the same place, which fades in once this is gone. */
export const swaps = (el: HTMLElement | null) => goes(el, 0)
/** The same, for a page one moves on from: it leaves to one side, and the next comes from the other. */
export const turns = (el: HTMLElement | null) => goes(el, 0, true)
/** Which way that is: on (1), back (-1), or neither. */
export const way = { x: 0 }
const goes = (el: HTMLElement | null, y: number, turn = false) => () => {
  const parent = el?.offsetParent as HTMLElement | null
  if (!el || !parent) return
  const scrolled = [el, ...el.children].map((c) => [c, c.scrollTop] as const)
  // What stands on the toolbar keeps its distance to it, the rest to the top.
  const place = { left: el.offsetLeft + "px", ...(parent.id === "above" ? { bottom: parent.clientHeight - el.offsetTop - el.offsetHeight + "px" } : { top: el.offsetTop + "px" }), width: el.offsetWidth + "px", height: el.offsetHeight + "px", translate: getComputedStyle(el).translate }
  const x = turn && !still() ? way.x * 28 : 0
  // Moved on from before it had come in: it goes from as far as it was. One at 0 is only what `data-swapped` below did to it for what went with it.
  const coming = el.getAnimations({ subtree: true }).find((a) => (a as CSSAnimation).animationName === "swap-in" && Number(a.currentTime) > 0)?.effect as KeyframeEffect | undefined
  const light = coming ? Number(getComputedStyle(coming.target!).opacity) : 1
  if (!y) {
    parent.dataset.swapped = ""
    parent.style.setProperty("--from", x + "px")
  }
  // After React's commit, before the next paint.
  queueMicrotask(() => {
    if (el.isConnected) return // it goes with what it was in
    leave(el, parent, place, y, x, light)
    scrolled.forEach(([c, top]) => { c.scrollTop = top })
  })
}

/** For what grows and shrinks to what it holds. */
export const grows = (el: HTMLElement | null) => {
  if (!el) return
  const size = () => ({ width: el.offsetWidth, height: el.offsetHeight })
  let last = size(), grow: Animation | undefined
  const ghost = (n: Node) => n instanceof Element && n.matches(".leaving")
  const watch = new MutationObserver((changes) => {
    if (changes.every((c) => [...c.addedNodes, ...c.removedNodes].every(ghost))) return
    const from = grow?.playState === "running" ? size() : last
    grow?.cancel()
    last = size()
    if (still() || (from.width === last.width && from.height === last.height)) return
    grow = el.animate({ width: [from.width + "px", last.width + "px"], height: [from.height + "px", last.height + "px"] }, { duration: 220, easing: EASE })
  })
  watch.observe(el, { childList: true, subtree: true })
  return () => watch.disconnect()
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
    else if ((before.top !== top || before.left !== left) && !still()) el.animate({ transform: [`translate(${before.left - left}px, ${before.top - top}px)`, "none"] }, { duration: 280, easing: EASE, composite: "add" })
  }
}
