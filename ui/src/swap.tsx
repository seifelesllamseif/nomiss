import { ChevronDown } from "lucide-react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { cn } from "@/lib/utils"
import { shows } from "@/motion"

/** Cross-fades two icons: scale 0.25 to 1, blur 4px to 0. */
export function Swap({ on, from, to }: { on: boolean; from: React.ReactNode; to: React.ReactNode }) {
  const look = (shown: boolean) => cn("col-start-1 row-start-1 transition-[opacity,scale,filter] duration-200 ease-spring", !shown && "opacity-0 motion-safe:scale-25 motion-safe:blur-xs")
  return <span className="grid"><span className={look(!on)}>{from}</span><span className={look(on)}>{to}</span></span>
}

/** In a row: its room opens and closes with it. */
export function Slide({ on, className, children }: { on: boolean; className?: string; children: React.ReactNode }) {
  return <span className={cn("slide grid transition-[grid-template-columns,margin,opacity,visibility] duration-220 ease-spring motion-reduce:transition-[opacity,visibility]", on ? "grid-cols-[1fr]" : "invisible grid-cols-[0fr] opacity-0", className)}><span className="min-w-0 overflow-clip [overflow-clip-margin:4px]">{children}</span></span>
}

/** The arrow of what folds, on what opens it: a `group/part`. */
export const TURNS = "size-4 shrink-0 transition-[rotate,color] duration-220 ease-spring group-data-panel-open/part:rotate-180 motion-reduce:transition-none"
/** Quiet words, and under them what they open. */
export const More = ({ words, className, children }: { words: string; className?: string; children: React.ReactNode }) => (
  <Collapsible className={cn("scroll-mb-4 text-sm", className)}>
    <CollapsibleTrigger className="group/part flex items-center gap-1.5 rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">{words}<ChevronDown aria-hidden className={TURNS} /></CollapsibleTrigger>
    <CollapsibleContent onTransitionEnd={shows}>{children}</CollapsibleContent>
  </Collapsible>
)

/** Words that turn over into others, letter by letter, and back. */
export const Roll = ({ on, from, to }: { on: boolean; from: string; to: string }) => (
  <span aria-hidden className="grid justify-items-start overflow-clip whitespace-pre">{[from, to].map((words, second) => (
    <span key={second} className="col-start-1 row-start-1">{[...words].map((letter, i) => (
      <span key={i} style={{ transitionDelay: `${i * 18}ms` }} className={cn("inline-block transition-[translate,opacity] duration-420 ease-swing motion-reduce:translate-none motion-reduce:transition-opacity", on !== !!second && (second ? "translate-y-full opacity-0" : "-translate-y-full opacity-0"))}>{letter}</span>
    ))}</span>
  ))}</span>
)

/** The chain on what copies a link: it comes apart, turns, and is a tick for as long as the link is copied. */
export const Copied = ({ on, chain, className }: { on: boolean; chain: React.ReactNode; className?: string }) => (
  <span className={cn("grid place-items-center *:col-start-1 *:row-start-1", className)}>
    <span className={cn("transition-[scale,rotate,opacity] duration-300 ease-swing motion-reduce:transition-opacity", on && "opacity-0 motion-safe:scale-50 motion-safe:rotate-90")}>{chain}</span>
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={cn("size-full text-success transition-[opacity,scale] duration-420 ease-swing motion-reduce:transition-opacity", !on && "opacity-0 motion-safe:scale-50")}>
      <path pathLength="1" d="m4.5 12.5 5 5L19.5 7" className={cn("[stroke-dasharray:1] transition-[stroke-dashoffset] duration-300 ease-out motion-reduce:transition-none", on ? "delay-120 [stroke-dashoffset:0]" : "[stroke-dashoffset:1]")} />
    </svg>
  </span>
)
