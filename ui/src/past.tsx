import { useEffect, useState } from "react"
import { ChevronDown } from "lucide-react"
import { GitCommitVertical, UserRound } from "@/icons"
import { AgentStar, nameOf, useActivity } from "@/agents"
import { face } from "@/avatar"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { DATA, canWrite, phaseById, stepById, steps, useMap, waiting } from "@/data"
import { Empty, Row, StepLink } from "@/dialogs"
import { cn, plural } from "@/lib/utils"

/** What the page did to the map, or an agent said it does: a line of the server's history. */
type Entry = { at: number; step: string | null } & ({ what: string; taken?: "back" | "again"; agent?: undefined } | { agent: string; state: "working" | "done" | "stopped"; task?: string })
interface Deed { at: number; who: string; icon: React.ReactNode; words: string; about: string[]; times: number }

const titled = (id: string) => phaseById.get(id)?.title ?? stepById.get(id)?.title ?? id
const means = (word: string) => DATA.situations.find(([w]) => w === word)?.[1] ?? word
/** Each change by its name: what it does, and what it did. */
const WORDS: Record<string, [does: string, did: string, name: (at: string) => string]> = {
  tick: ["Tick a task of", "Ticked a task of", titled],
  untick: ["Open a task of", "Opened a task of", titled],
  note: ["Add a note to", "Added a note to", titled],
  skip: ["Skip", "Skipped", titled],
  unskip: ["Bring back", "Brought back", titled],
  add: ["Add", "Added", titled],
  on: ["Turn on:", "Turned on:", means],
  off: ["Turn off:", "Turned off:", means],
  scope: ["Change which steps fit", "Changed which steps fit", () => ""],
}
export function said([what, at]: [what: string, at: string], past = false) {
  const [does, did, name] = WORDS[what] ?? [what, what, titled]
  return `${past ? did : does} ${name(at)}`.trim()
}

function deeds(log: Entry[]): Deed[] {
  const all: Deed[] = log.flatMap((e): Deed[] => {
    const about = e.step && (stepById.has(e.step) || phaseById.has(e.step)) ? [e.step] : []
    if (e.agent === undefined) {
      const words = said([e.what, e.step ?? ""], !e.taken)
      return [{ at: e.at, who: "You", icon: <UserRound />, words: e.taken ? `${e.taken === "back" ? "Undid" : "Did again"}: ${words}` : words, about, times: 1 }]
    }
    if (e.state !== "working") return []
    return [{ at: e.at, who: nameOf(e.agent), icon: <AgentStar state="idle" />, words: e.task || `Worked on ${e.step ? titled(e.step) : "the map"}`, about, times: 1 }]
  })
  const commits = new Map<string, Deed>()
  for (const s of [...steps, ...waiting]) for (const v of s.history) if (v.rev) {
    const same = commits.get(v.rev)
    if (same) same.about.push(s.id)
    else commits.set(v.rev, { at: Date.parse(v.date!), who: v.author ?? "", icon: v.author ? <img src={face(v.author)} alt="" className="rounded-full bg-muted" /> : <GitCommitVertical />, words: v.subject, about: [s.id], times: 1 })
  }
  // The same thing over and over is one line.
  return [...all, ...commits.values()].sort((a, b) => b.at - a.at).reduce<Deed[]>((list, d) => {
    const last = list.at(-1)
    if (last && last.who === d.who && last.words === d.words && day(last.at) === day(d.at)) last.times++
    else list.push(d)
    return list
  }, [])
}

const day = (at: number) => new Date(at).toDateString()
function dayName(at: number) {
  const back = Math.round((new Date(day(Date.now())).getTime() - new Date(day(at)).getTime()) / 864e5)
  return back < 2 ? ["Today", "Yesterday"][back] ?? "Today" : new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })
}

const PAGE = 60
let kept: Entry[] | null = canWrite ? null : []

/** Everything done on this map, by anyone, the latest first. */
export function Past({ onOpen }: { onOpen: (id: string) => void }) {
  const [log, setLog] = useState(kept), [room, setRoom] = useState(PAGE), turn = useMap()
  useActivity() // an agent's own name comes with it
  useEffect(() => {
    if (!canWrite) return
    const get = () => fetch("/history").then((r) => r.json()).then((l: Entry[]) => setLog(kept = l), () => setLog((l) => l ?? []))
    void get()
    addEventListener("nomiss-activity", get)
    return () => removeEventListener("nomiss-activity", get)
  }, [turn])
  if (!log) return null
  const all = deeds(log), days = new Map<string, Deed[]>()
  for (const d of all.slice(0, room)) days.set(day(d.at), [...days.get(day(d.at)) ?? [], d])
  if (!all.length) return <Row title="" stack><Empty>Nothing yet</Empty></Row>
  return <>
    {[...days].map(([key, list]) => (
      <Row key={key} title={dayName(list[0].at)} stack>
        <ul className="-mx-2 grid">{list.map((d) => <li key={d.at + d.who + d.words}><Line {...d} onOpen={onOpen} /></li>)}</ul>
      </Row>
    ))}
    {all.length > room && <div className="py-6"><Button variant="outline" onClick={() => setRoom(room + PAGE)}>Show older</Button></div>}
  </>
}

const LINE = "flex w-full items-start gap-3 rounded-md px-2 py-2 text-left text-sm leading-5 [&>svg]:mt-0.5 [&>svg]:size-5 [&>svg]:shrink-0 [&>svg]:text-muted-foreground [&>img]:mt-0.5 [&>img]:size-5 [&>img]:shrink-0"
const PRESS = "outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"

function Line({ at, who, icon, words, about, times, onOpen }: Deed & { onOpen: (id: string) => void }) {
  const many = about.length > 1
  const time = new Date(at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
  const named = about.length === 1 && !words.includes(titled(about[0])) && titled(about[0])
  const inside = <>
    {icon}
    <span className="min-w-0 flex-1">
      <span className="line-clamp-2 wrap-anywhere first-letter:uppercase group-data-panel-open/line:line-clamp-none">{words}</span>
      <span className="block text-xs leading-5 text-muted-foreground">{[who, named, many && plural(about.length, "step"), times > 1 && `${times} times`].filter(Boolean).join(" / ")}</span>
    </span>
    <time dateTime={new Date(at).toISOString()} className="shrink-0 text-xs leading-5 text-muted-foreground tabular-nums">{time}</time>
  </>
  if (!about.length) return <div className={LINE}>{inside}</div>
  if (!many) return <button type="button" onClick={() => onOpen(about[0])} className={cn(LINE, PRESS)}>{inside}</button>
  return (
    <Collapsible>
      <CollapsibleTrigger className={cn(LINE, PRESS, "group/line")}>{inside}<ChevronDown className="size-4! transition-transform group-data-panel-open/line:rotate-180" /></CollapsibleTrigger>
      <CollapsibleContent><div className="grid ps-8">{about.map((id) => <StepLink key={id} id={id} onOpen={onOpen} />)}</div></CollapsibleContent>
    </Collapsible>
  )
}
