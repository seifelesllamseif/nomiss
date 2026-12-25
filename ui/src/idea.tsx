import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { StepAgents, useActivity } from "@/agents"
import { viewport } from "@/canvas"
import { Button } from "@/components/ui/button"
import { P, STATUS, canWrite, guest, outOfScope, phaseOf, statusOf, stepById, useViewing, waitsFor, write, type Status, type Step } from "@/data"
import { dot, type Dot, type Mood } from "@/dot"
import { cn } from "@/lib/utils"
import { fades, opens, still } from "@/motion"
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

/** What agents do about the idea, as the creature shows it. */
function useMood(): Mood {
  const { agents, run } = useActivity(), states = agents.filter((a) => IDEA.includes(a.step!)).map((a) => a.state)
  return states.includes("asks") ? "ask" : states.includes("writing") ? "write" : states.includes("thinking") ? "think" : run?.state === "failed" && IDEA.includes(run.step!) ? "oops" : "rest"
}

/** The dot under the flower, alive (dot.ts): it is glad about each step that is settled, and waves to who comes in. */
function Creature({ greets }: { greets: boolean }) {
  const at = useRef<SVGGElement>(null), it = useRef<Dot>(null), had = useRef<number>(null), mood = useMood(), done = IDEA.filter((id) => fullOf(id) === 1).length
  useLayoutEffect(() => { it.current = dot(at.current!, (n) => play("pluck", n % 8), true); return it.current.end }, [])
  useEffect(() => it.current!.be(mood), [mood])
  useEffect(() => { if (had.current !== null && done > had.current) it.current!.glad(); had.current = done }, [done])
  useEffect(() => {
    if (!greets) return
    // Two notes, the way one calls out to somebody.
    const said = [setTimeout(() => { it.current!.hello(); play("pluck", 3) }, HELLO), setTimeout(() => play("pluck", 2), HELLO + 170)]
    return () => said.forEach(clearTimeout)
  }, [])
  return <g transform={`translate(24 ${DOT}) scale(${ROUND})`}><g ref={at} className="dot" /></g>
}

/** Where the dot is in the drawing, and half its width. */
const DOT = 42.9, ROUND = 4.3
const share = (n: number) => `${(n / 48) * 100}%`
/** It says hello once, as long as the page is open: when it has landed, and then the card opens. */
let met = false
const HELLO = 620

const words = (s: Step, then: boolean) => (!then && (s.status === "not-yet" ? waitsFor(s) : s.gist)) || STATUS[statusOf(s)]

/** The idea on one page: its flower, and what was decided about each part of it. `first`: the page starts with it, and there was no map to come from. */
export function Idea({ min, first, onOpen }: { min: boolean; first: boolean; onOpen: (id: string) => void }) {
  const viewing = useViewing(), [lit, setLit] = useState<number | null>(null), [greets] = useState(() => !met && !still()), ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!, svg = el.querySelector("svg")!, cover = el.querySelector<HTMLElement>("[data-cover]")!, gone = fades(el)
    met = true
    fly(svg, !first)
    opens(cover, greets ? HELLO + 280 : 60)
    // The toolbar and what stands on it cover nothing of the page for good.
    const above = document.getElementById("above"), room = new ResizeObserver(() => el.style.setProperty("--foot", above!.offsetHeight + above!.parentElement!.offsetHeight + "px"))
    if (above) [above, above.parentElement!].forEach((part) => room.observe(part))
    return () => { room.disconnect(); fly(svg, true, true); opens(cover, 0, true); gone() }
  }, [])
  return (
    <main ref={ref} aria-label="Idea" className={cn("@container absolute inset-0 overflow-y-auto scroll-pt-18 scroll-pb-[calc(2rem+var(--foot,3rem))] px-3 pt-18 pb-[calc(2rem+var(--foot,3rem))] transition-[padding] duration-220 ease-spring motion-reduce:transition-none", !min && "md:ps-81")}>
      <div className="grid min-h-full place-items-center">
        <div className="card-in relative w-full max-w-108 rounded-2xl text-card-foreground shadow-sm @3xl:flex @3xl:max-w-4xl">
          <div data-cover className="@container relative z-1 flex shrink-0 rounded-t-2xl border border-b-0 bg-card pt-16 pb-6 @3xl:w-[calc(26rem+1px)] @3xl:rounded-tr-none @3xl:rounded-bl-2xl @3xl:border-r-0 @3xl:border-b @3xl:pt-18 @3xl:pb-14">
            <div className="relative m-auto aspect-square w-[clamp(min(9rem,100%),(50cqw-5.5rem)*2.8,17rem)]">
              <Flower className="size-full" lit={lit} onPick={onOpen} onPoint={setLit}><Creature greets={greets} /></Flower>
              {greets && <span aria-hidden style={{ right: share(24 + ROUND * 1.05), bottom: share(48 - DOT + ROUND * 0.55) }} className="says absolute rounded-2xl rounded-br-sm bg-foreground px-3 py-1.5 text-[13px] leading-4 font-semibold text-background">Hello</span>}
              {IDEA.map((id, i) => {
                const turn = (TURNS[i] * Math.PI) / 180, out = TIP + 1
                return (
                  <span key={id} aria-hidden onClick={() => onOpen(id)} onPointerEnter={() => setLit(i)} onPointerLeave={() => setLit(null)}
                    style={{ top: share(17 - Math.cos(turn) * out), [TURNS[i] < 0 ? "right" : "left"]: share(24 + Math.abs(Math.sin(turn)) * out) }}
                    className={cn("absolute hidden cursor-pointer px-1.5 py-1 text-[13px] leading-4 font-medium whitespace-pre transition-colors @min-[17.5rem]:block", fullOf(id) !== 1 && lit !== i && "text-muted-foreground", TURNS[i] ? "-translate-y-1/2" : "-translate-x-1/2 -translate-y-full text-center", TURNS[i] < 0 && "text-end")}>
                    {stepById.get(id)!.title.replace(" ", "\n")}
                  </span>
                )
              })}
            </div>
          </div>
          <div className="min-w-0 flex-1 rounded-b-2xl border border-t-0 bg-card px-6 pb-6 @3xl:rounded-tr-2xl @3xl:rounded-bl-none @3xl:border-t @3xl:border-l-0 @3xl:py-8 @3xl:ps-0 @3xl:pe-10">
            <h2 dir="auto" className="text-[22px] leading-7 font-semibold tracking-tight text-balance wrap-anywhere">{P!.name}</h2>
            <p dir="auto" className="mt-1.5 text-sm leading-6 text-pretty text-muted-foreground wrap-anywhere">{P!.gist}</p>
            <div className="-mx-3 mt-4 grid gap-0.5">
              {IDEA.map((id, i) => {
                const s = stepById.get(id)!
                return (
                  <div key={id} className="relative" onPointerEnter={() => setLit(i)} onPointerLeave={() => setLit(null)}>
                    <button type="button" onClick={() => onOpen(id)} className={cn("flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left text-sm leading-5 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50", lit === i && "bg-muted")}>
                      <StatusIcon status={statusOf(s)} className="mt-0.5" />
                      <span className="min-w-0 flex-1 wrap-anywhere">
                        <span className="font-medium">{s.title}</span><span className="sr-only">: {STATUS[statusOf(s)]}</span>
                        <span dir="auto" className="line-clamp-2 text-[13px] text-muted-foreground">{words(s, !!viewing.rev)}</span>
                      </span>
                    </button>
                    {(canWrite || guest) && <StepAgents id={id} />}
                  </div>
                )
              })}
            </div>
          </div>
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
