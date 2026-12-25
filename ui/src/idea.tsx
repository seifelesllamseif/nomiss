import { useLayoutEffect, useRef, useState } from "react"
import { StepAgents } from "@/agents"
import { viewport } from "@/canvas"
import { Button } from "@/components/ui/button"
import { P, STATUS, canWrite, guest, outOfScope, phaseOf, statusOf, stepById, useViewing, waitsFor, write, type Status, type Step } from "@/data"
import { Home } from "@/nod"
import { usePrefs } from "@/prefs"
import { cn } from "@/lib/utils"
import { mascot } from "@/mascot"
import { fades, still } from "@/motion"
import { tell } from "@/run"
import { play } from "@/sound"
import { StatusIcon } from "@/status"

/** The steps an idea is made of, each the petal of a flower: around from the left, the way one writes a question mark. */
export const IDEA = ["problem", "target-audience", "initial-concept", "existing-alternatives", "value-proposition", "assumptions"].map((name) => "01-idea/" + name)
export const hasIdea = () => !!P && IDEA.every((id) => stepById.has(id)) && !outOfScope(phaseOf(IDEA[0]))

// The flower noguess draws, 48 by 48 with its middle at 24, 17: where each petal points, and one with its foot at 0.
const TURNS = [-90, -45, 0, 45, 90, 135], STEM = 180, FOOT = 4.7, TIP = 16.1
const LEAF = "M0 0C-4.76 -3.2 -3.64 -8.8 0 -11.4C3.64 -8.8 4.76 -3.2 0 0Z", STALK = "M0 0C-4.76 -3.2 -3.64 -8.8 0 -11.5C3.64 -8.8 4.76 -3.2 0 0Z"
/** How full its petal is. One without a word yet is dashed. */
const FULL: Partial<Record<Status, number>> = { done: 1, "n/a": 1, "for-now": 0.8, "in-progress": 0.5, blocked: 0 }
const fullOf = (id: string) => FULL[statusOf(stepById.get(id)!)] ?? null

const Leaf = ({ d, full }: { d: string; full: number | null }) => (
  <g className="leaf" data-none={full === null || undefined}>
    <path className="pale" d={d} />
    <path className="line" d={d} />
    <path className="full" d={d} style={{ transform: `scale(${full ?? 0})` }} />
  </g>
)

/** How far the idea is: a petal for each step, and all of them in the stem. */
export function Flower({ whole, className, children, lit, onPick, onPoint }: { /** As noguess's sign. */ whole?: boolean; className?: string; /** In the place of its dot. */ children?: React.ReactNode; lit?: number | null; onPick?: (id: string) => void; onPoint?: (i: number | null) => void }) {
  const full = IDEA.map((id) => whole ? 1 : fullOf(id))
  return (
    <svg aria-hidden viewBox="0 0 48 48" fill="currentColor" data-open={onPick && ""} data-picked={lit != null || undefined} className={cn("flower size-4 shrink-0 overflow-visible", className)}>
      <g transform="translate(24 17)">
        {full.map((n, i) => (
          <g key={i} className={cn("petal", onPick && "cursor-pointer")} data-lit={lit === i || undefined} transform={`rotate(${TURNS[i]}) translate(0 ${-FOOT})`} onClick={() => onPick?.(IDEA[i])} onPointerEnter={(e) => e.pointerType !== "touch" && onPoint?.(i)} onPointerLeave={() => onPoint?.(null)}><Leaf d={LEAF} full={n} /></g>
        ))}
        <g className="petal" transform={`rotate(${STEM}) translate(0 -7.1)`}><Leaf d={STALK} full={full.every((n) => n === null) ? null : full.reduce<number>((all, n) => all + (n ?? 0), 0) / full.length} /></g>
      </g>
      {children ?? <circle cx="24" cy="42.8" r="3.5" />}
    </svg>
  )
}

/** Each petal comes from the sign on the card its step has on the map, and all go back there at once. With no map before it they grow where they are. */
function fly(svg: SVGSVGElement, map: boolean, back = false) {
  const at = svg.getBoundingClientRect(), unit = at.width / 48, within = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))
  if (still()) return
  svg.querySelectorAll<SVGElement>(".petal").forEach((petal, i) => {
    const card = map && IDEA[i] ? (document.getElementById("n:" + IDEA[i]) ?? document.getElementById("f:01-idea"))?.getBoundingClientRect() : undefined
    // Small there and turned, both about the middle of the flower. One whose card is off the screen comes over its edge.
    const scale = card ? 0.25 : 0, turn = -110, a = ((TURNS[i] - 90 + turn) * Math.PI) / 180, mid = ((FOOT + TIP) / 2) * scale
    const there = card ? {
      rotate: `${turn}deg`,
      translate: `${(within(card.left + card.width * 0.08, viewport.inset.left - 40, innerWidth + 40) - at.left) / unit - 24 - Math.cos(a) * mid}px ${(within(card.top + card.height / 2, -40, innerHeight + 40) - at.top) / unit - 17 - Math.sin(a) * mid}px`,
    } : {}
    petal.animate([{ scale, ...there, offset: back ? 1 : 0 }], back ? { duration: 220, easing: "ease-in", fill: "forwards" } : { duration: 560, delay: i * 40, easing: "cubic-bezier(0.35, 0, 0.1, 1)", fill: "backwards" })
    if (back) return
    petal.animate({ opacity: [0, 1] }, 90)
    if (IDEA[i]) setTimeout(() => play("pluck", i), i * 40 + 300)
  })
}

/** Where the dot is in the drawing, and half its width. */
const DOT = 42.9, ROUND = 4.3
const share = (n: number) => `${(n / 48) * 100}%`
const words = (s: Step, then: boolean) => (!then && (s.status === "not-yet" ? waitsFor(s) : s.gist)) || STATUS[statusOf(s)]
/** He opens the folder himself the first time it is there, as long as the page is open. */
let seen = false

/** The idea as a folder: on its front the flower and what the idea is, in it a paper for each part. `first`: the page starts with it, and there was no map to come from. `out`: the paper someone reads. */
export function Idea({ min, first, out, onOpen }: { min: boolean; first: boolean; out: string | null; onOpen: (id: string) => void }) {
  const viewing = useViewing(), lively = usePrefs().mascot !== "off", [open, setOpen] = useState(still), [lit, setLit] = useState<number | null>(null), ref = useRef<HTMLElement>(null), front = useRef<HTMLElement>(null)
  /** Where each paper is while the folder is shut, from where it is once it is open: in it, and its upper edge looks out. The folder itself is in the middle then. */
  const measure = () => {
    const mouth = front.current!, folder = mouth.parentElement!, papers = folder.querySelectorAll<HTMLElement>(".slip"), all = [folder, ...papers], shut = !("open" in folder.dataset)
    if (shut) for (const el of all) el.style.transition = "none"
    folder.style.setProperty("--rise", `${-mouth.offsetTop / 2 + 24}px`)
    papers.forEach((el, i) => {
      el.style.setProperty("--dx", `${mouth.offsetLeft + mouth.offsetWidth / 2 - el.offsetLeft - el.offsetWidth / 2}px`)
      el.style.setProperty("--dy", `${mouth.offsetTop - el.offsetTop - 12 - (i * 11) % 26}px`)
    })
    if (shut) { getComputedStyle(papers[0]).translate; for (const el of all) el.style.transition = "" }
  }
  /** A petal, its name or its paper: each has its note. */
  const point = (i: number | null) => { if (i !== null && i !== lit) play("pluck", i); setLit(i) }
  const turn = (to: boolean) => { mascot.does(to ? "pull" : "push", undefined, front.current!); setTimeout(() => { setOpen(to); if (to) IDEA.forEach((_, i) => setTimeout(() => play("pluck", i), 60 + i * 45)); else play("down") }, lively && !still() ? 330 : 0) }
  useLayoutEffect(() => {
    const el = ref.current!, svg = el.querySelector("svg")!, gone = fades(el), show = !seen && lively
    seen = true
    measure()
    fly(svg, !first)
    const opens = still() ? 0 : show ? setTimeout(() => turn(true), 640) : setTimeout(() => setOpen(true), 140)
    // The toolbar and what stands on it cover nothing of the page for good.
    const above = document.getElementById("above"), room = new ResizeObserver(() => { measure(); el.style.setProperty("--foot", (above ? above.offsetHeight + above.parentElement!.offsetHeight : 48) + "px") })
    for (const part of [above, above?.parentElement, el]) if (part) room.observe(part)
    return () => {
      clearTimeout(opens); room.disconnect(); fly(svg, true, true); gone()
      // Once it is back in the page, to fade: the papers go in.
      queueMicrotask(() => { const folder = el.querySelector<HTMLElement>("[data-folder]")!; getComputedStyle(folder.querySelector(".slip")!).translate; delete folder.dataset.open })
    }
  }, [])
  return (
    <main ref={ref} aria-label="Idea" className={cn("absolute inset-0 overflow-y-auto scroll-pt-18 scroll-pb-[calc(2rem+var(--foot,3rem))] px-3 pt-18 pb-[calc(2rem+var(--foot,3rem))] transition-[padding] duration-220 ease-spring motion-reduce:transition-none", !min && "md:ps-81")}>
      <div className="@container grid min-h-full place-items-center">
        <div data-folder data-open={open || undefined} className="card-in day">
          <section ref={front} data-front data-needs="">
            <button type="button" aria-expanded={open} aria-label={open ? "Close the folder" : "Open the folder"} onClick={() => turn(!open)} className="absolute inset-0 rounded-[inherit] outline-none focus-visible:ring-3 focus-visible:ring-ring" />
            <div data-flower className="pointer-events-none relative size-(--flower)">
              <Flower className="size-full *:pointer-events-auto" lit={lit} onPick={onOpen} onPoint={point}>{lively ? <Home at={`translate(24 ${DOT}) scale(${ROUND})`} /> : undefined}</Flower>
              {IDEA.map((id, i) => {
                const turn = (TURNS[i] * Math.PI) / 180, out = TIP + 1
                return (
                  <span key={id} aria-hidden onClick={() => onOpen(id)} onPointerEnter={(e) => e.pointerType !== "touch" && point(i)} onPointerLeave={() => point(null)}
                    style={{ top: share(17 - Math.cos(turn) * out), [TURNS[i] < 0 ? "right" : "left"]: share(24 + Math.abs(Math.sin(turn)) * out) }}
                    className={cn("pointer-events-auto absolute cursor-pointer px-1.5 py-1 text-[13px] leading-4 font-medium whitespace-pre transition-opacity", fullOf(id) !== 1 && lit !== i && "opacity-60", TURNS[i] ? "-translate-y-1/2" : "-translate-x-1/2 -translate-y-full text-center", TURNS[i] < 0 && "text-end")}>
                    {stepById.get(id)!.title.replace(" ", "\n")}
                  </span>
                )
              })}
            </div>
            <div className="pointer-events-none relative min-w-0 self-center">
              <h2 dir="auto" className="text-[clamp(1.125rem,4.4cqw,1.5rem)] leading-[1.2] font-semibold tracking-tight text-balance wrap-anywhere">{P!.name}</h2>
              <p dir="auto" className="mt-1.5 line-clamp-6 text-sm leading-5.5 text-pretty text-current/70 wrap-anywhere">{P!.gist}</p>
            </div>
          </section>
          <div aria-hidden data-back><span>Idea</span></div>
          <ul data-papers inert={!open}>
            {IDEA.map((id, i) => {
              const s = stepById.get(id)!, points = lit === null ? 0 : Math.sign(i - lit)
              return (
                <li key={id} data-out={out === id || undefined} data-lit={lit === i || undefined} className="slip" style={{ "--i": i, "--push": points } as React.CSSProperties} onPointerEnter={(e) => e.pointerType !== "touch" && point(i)} onPointerLeave={() => point(null)}>
                  <button type="button" onClick={() => onOpen(id)} onFocus={(e) => e.target.matches(":focus-visible") && setLit(i)} onBlur={() => setLit(null)}>
                    <span className="flex items-start justify-between">
                      <svg aria-hidden viewBox="-7 -7 14 14" fill="currentColor" className="-ms-0.5 size-6 overflow-visible"><g transform={`rotate(${TURNS[i]}) translate(0 5.7)`}><Leaf d={LEAF} full={fullOf(id)} /></g></svg>
                      <StatusIcon status={statusOf(s)} />
                    </span>
                    <span className="mt-1.5 block text-[15px] leading-5 font-semibold text-balance wrap-anywhere">{s.title}<span className="sr-only">: {STATUS[statusOf(s)]}</span></span>
                    <span dir="auto" className="gist mt-1 block text-[13px] leading-[1.125rem] text-muted-foreground wrap-anywhere">{words(s, !!viewing.rev)}</span>
                  </button>
                  {(canWrite || guest) && <StepAgents id={id} />}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </main>
  )
}

/** noguess is for macOS and Linux. */
export const canThink = canWrite && !/Win/.test(navigator.platform)
/** To noguess with this project's idea, to think it over there. Who does not have it gets to where it is from. */
export function OpenInNoguess() {
  const [busy, setBusy] = useState(false)
  const go = async () => {
    // A browser lets a page open one at the press itself: where to comes a moment later.
    const tab = window.open("", "_blank")
    if (!tab) return tell("Allow pop-ups for this page first")
    tab.opener = null
    tab.document.title = "noguess"
    tab.document.documentElement.style.colorScheme = document.documentElement.classList.contains("dark") ? "dark" : "light"
    setBusy(true)
    try { tab.location.replace((await write("noguess", {})) || "https://github.com/seifelesllamseif/noguess") } catch (error) { tab.close(); tell((error as Error).message) }
    setBusy(false)
  }
  return <Button variant="secondary" disabled={busy} onClick={go}><Flower whole /><span><span className="max-sm:hidden">Open in </span>noguess</span></Button>
}
