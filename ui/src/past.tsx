import { useEffect, useState } from "react"
import { Check, ChevronDown } from "lucide-react"
import { GitCommitVertical, UserRound, Zap } from "@/icons"
import { AgentStar, nameOf, useActivity } from "@/agents"
import { Face } from "@/avatar"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { DATA, canWrite, phaseById, stepById, steps, useMap, waiting, write, type Step } from "@/data"
import { Empty, Row, StepLink } from "@/dialogs"
import { cn, plural, tokens } from "@/lib/utils"
import { tell } from "@/run"
import { Switch } from "@/settings"

/** What the page did to the map, or an agent said it does: a line of the server's history. */
type AgentEntry = { at: number; step: string | null; agent: string; state: "working" | "done" | "stopped"; task?: string; used?: string; tokens?: number; said?: true; helped?: boolean; why?: string; off?: true }
type Entry = { at: number; step: string | null; what: string; by?: string | null; taken?: "back" | "again"; agent?: undefined } | AgentEntry
interface Deed { at: number; who: string; /** Someone, not an agent. */ person?: boolean; icon: React.ReactNode; words: string; about: string[]; times: number; tokens?: number }

const titled = (id: string) => phaseById.get(id)?.title ?? stepById.get(id)?.title ?? id
const means = (word: string) => DATA.situations.find(([w]) => w === word)?.[1] ?? word
/** Each change by its name: what it does, and what it did. */
const WORDS: Record<string, [does: string, did: string, name: (at: string) => string]> = {
  tick: ["Tick a task of", "Ticked a task of", titled],
  untick: ["Open a task of", "Opened a task of", titled],
  note: ["Add a note to", "Added a note to", titled],
  keep: ["Keep what was decided in", "Kept what was decided in", titled],
  change: ["Change what was decided in", "Changed what was decided in", titled],
  close: ["Mark as done:", "Marked as done:", titled],
  reopen: ["Say what is wrong in", "Said what is wrong in", titled],
  auto: ["Let agents decide", "Let agents decide", () => ""],
  ask: ["Have agents ask", "Had agents ask", () => ""],
  skip: ["Skip", "Skipped", titled],
  unskip: ["Bring back", "Brought back", titled],
  add: ["Add", "Added", titled],
  on: ["Turn on:", "Turned on:", means],
  off: ["Turn off:", "Turned off:", means],
  use: ["Let agents use", "Let agents use", (name) => name],
  leave: ["Keep agents from using", "Kept agents from using", (name) => name],
  who: ["Change who works on", "Changed who works on", (at) => at ? titled(at) : "phases"],
  scope: ["Change which steps fit", "Changed which steps fit", () => ""],
}
export function said([what, at]: [what: string, at: string], past = false) {
  const [does, did, name] = WORDS[what] ?? [what, what, titled]
  return `${past ? did : does} ${name(at)}`.trim()
}

function deeds(log: Entry[]): Deed[] {
  const job: Record<string, Deed> = {}
  const all: Deed[] = log.flatMap((e): Deed[] => {
    const about = e.step && (stepById.has(e.step) || phaseById.has(e.step)) ? [e.step] : []
    if (e.agent === undefined) {
      const words = said([e.what, e.step ?? ""], !e.taken)
      const face = e.by ?? DATA.me
      return [{ at: e.at, who: face ?? "You", person: !!face, icon: face ? <Face name={face} /> : <UserRound />, words: e.taken ? `${e.taken === "back" ? "Undid" : "Did again"}: ${words}` : words, about, times: 1 }]
    }
    if (e.state !== "working") {
      // What it used is said as it ends: it goes with what it was on.
      if (e.tokens && job[e.agent]) job[e.agent].tokens = (job[e.agent].tokens ?? 0) + e.tokens
      return []
    }
    if (e.used) return [{ at: e.at, who: nameOf(e.agent), icon: <Zap />, words: e.helped === undefined ? `${e.said ? "Says it follows" : "Opened the skill"} ${e.used}` : `${e.off ? "Turned off" : e.helped ? "Was helped by" : "Got no help from"} ${e.used}: ${e.why}`, about, times: 1 }]
    return [job[e.agent] = { at: e.at, who: nameOf(e.agent), icon: <AgentStar state="idle" />, words: e.task || `Worked on ${e.step ? titled(e.step) : "the map"}`, about, times: 1 }]
  })
  const commits = new Map<string, Deed>()
  for (const s of [...steps, ...waiting]) for (const v of s.history) if (v.rev) {
    const same = commits.get(v.rev)
    if (same) same.about.push(s.id)
    else commits.set(v.rev, { at: Date.parse(v.date!), who: v.author ?? "", person: !!v.author, icon: v.author ? <Face name={v.author} /> : <GitCommitVertical />, words: v.subject, about: [s.id], times: 1 })
  }
  // The same thing over and over is one line.
  return [...all, ...commits.values()].sort((a, b) => b.at - a.at).reduce<Deed[]>((list, d) => {
    const last = list.at(-1)
    if (last && last.who === d.who && last.words === d.words && day(last.at) === day(d.at)) {
      last.times++
      if (d.tokens) last.tokens = (last.tokens ?? 0) + d.tokens
    }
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

function useLog() {
  const [log, setLog] = useState(kept), turn = useMap()
  useActivity() // an agent's own name comes with it
  useEffect(() => {
    if (!canWrite) return
    const get = () => fetch("/history").then((r) => r.json()).then((l: Entry[]) => setLog(kept = l), () => setLog((l) => l ?? []))
    void get()
    addEventListener("nomiss-activity", get)
    return () => removeEventListener("nomiss-activity", get)
  }, [turn])
  return log
}

/** What agents did with a skill, the latest first; with a step, only in work that touched it, which the agent may have named before or after. */
function uses(log: Entry[], skill: string, step?: string) {
  const all: AgentEntry[] = [], work = new Map<string, { did: AgentEntry[]; here: boolean }>()
  const close = (agent: string) => { const w = work.get(agent); if (w?.here) all.push(...w.did); work.delete(agent) }
  for (const e of log) {
    if (e.agent === undefined) continue
    if (e.state !== "working") { close(e.agent); continue }
    const now = work.get(e.agent) ?? { did: [], here: false }
    if (e.used === skill) now.did.push(e)
    now.here ||= !step || e.step === step
    work.set(e.agent, now)
  }
  ;[...work.keys()].forEach(close)
  return all.sort((a, b) => b.at - a.at)
}

/** What it does, without when: that is for the agent, which follows it by itself. */
const does = (what: string) => what.slice(what.indexOf(": ") + 1).replace("the user", "you").trim()

/** Skills, of one step or of the whole project: whether agents may use each, how often they did, and what they say it did for the work. */
export function Skills({ skills, step }: { skills: Step["skills"]; step?: string }) {
  const log = useLog()
  return (
    <ul className="grid grid-cols-1 gap-5">
      {skills.map(({ name, link, what, on }) => {
        const did = log ? uses(log, name, step) : [], used = did.filter((e) => e.helped === undefined), last = used[0]
        const judged = did.find((e) => e.helped !== undefined), dropped = !on && log?.find((e): e is AgentEntry => e.agent !== undefined && e.used === name && !!e.off)
        const day = last && dayName(last.at).replace(/^[TY]/, (c) => c.toLowerCase())
        return (
          <li key={name} className="flex items-start gap-3 text-sm leading-6">
            {last ? <Check className="mt-1 size-4 shrink-0 text-success" /> : <Zap className="mt-1 size-4 shrink-0 text-muted-foreground" />}
            <div className="min-w-0 flex-1">
              <a href={link} target="_blank" rel="noreferrer" className={cn("py-1 font-medium underline-offset-4 hover:underline", !on && "text-muted-foreground")}>{name}</a>
              <p title={what} className="truncate text-[13px] text-muted-foreground first-letter:uppercase">{does(what)}</p>
              <p className={cn("font-medium", last ? "text-success" : on ? "text-warning" : "text-muted-foreground")}>
                {last ? `${used.every((e) => e.said) ? "Says it follows it" : used.length > 1 ? `Used ${used.length} times, last` : "Used"} ${day} by ${nameOf(last.agent)}` : on ? "Not used yet" : "Off"}
              </p>
              {(dropped || judged) && <p className="text-pretty wrap-anywhere"><span className="font-medium">{dropped ? `${nameOf(dropped.agent)} turned it off: ` : judged!.helped ? "Helped: " : "No help: "}</span>{(dropped || judged!).why}</p>}
            </div>
            {canWrite && <Switch label={`Use ${name}`} on={on} onChange={(on) => void write("skill", { name, on }).catch((e: Error) => tell(e.message))} />}
          </li>
        )
      })}
    </ul>
  )
}

/** Everything done on this map, by anyone or by one of them, the latest first. */
export function Past({ onOpen, who }: { onOpen: (id: string) => void; who?: string }) {
  const log = useLog(), [room, setRoom] = useState(PAGE)
  if (!log) return null
  const all = deeds(log).filter((d) => !who || d.person && d.who === who), days = new Map<string, Deed[]>()
  for (const d of all.slice(0, room)) days.set(day(d.at), [...days.get(day(d.at)) ?? [], d])
  if (!all.length) return <Row title="" stack><Empty>Nothing yet</Empty></Row>
  return <>
    {[...days].map(([key, list], i) => (
      <Row key={key} title={dayName(list[0].at)} count={list.length} open={!i} stack>
        <ul className="-mx-2 grid grid-cols-1">{list.map((d) => <li key={d.at + d.who + d.words}><Line {...d} {...(who && { who: "", person: false, icon: null })} onOpen={onOpen} /></li>)}</ul>
      </Row>
    ))}
    {all.length > room && <div className="py-6"><Button variant="outline" onClick={() => setRoom(room + PAGE)}>Show older</Button></div>}
  </>
}

const LINE = "relative isolate flex w-full items-start gap-3 px-2 py-2 text-left text-sm leading-5 *:pointer-events-none [&_[data-person]]:pointer-events-auto [&>svg]:mt-0.5 [&>svg]:size-5 [&>svg]:shrink-0 [&>svg]:text-muted-foreground [&_img]:size-5 [&_img]:shrink-0"
/** Behind all of its line, with the person on it a button of their own. */
const PRESS = "pointer-events-auto! absolute inset-0 -z-1 rounded-md outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"

function Line({ at, who, person, icon, words, about, times, tokens: used, onOpen }: Deed & { onOpen: (id: string) => void }) {
  const many = about.length > 1
  const time = new Date(at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
  const named = about.length === 1 && !words.includes(titled(about[0])) && titled(about[0])
  const more = [named, many && plural(about.length, "step"), times > 1 && `${times} times`, used && tokens(used)].filter(Boolean)
  const inside = <>
    {person ? <button type="button" tabIndex={-1} aria-hidden data-person={who} className="mt-0.5 shrink-0 rounded-full">{icon}</button> : icon}
    <span className="min-w-0 flex-1">
      <span className="line-clamp-2 wrap-anywhere first-letter:uppercase group-data-open/line:line-clamp-none">{words}</span>
      {(who || more.length > 0) && <span className="block text-xs leading-5 text-muted-foreground">{person ? <button type="button" data-person={who} className="rounded-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">{who}</button> : who}{more.map((x, i) => (who || i ? " / " : "") + x)}</span>}
    </span>
    <time dateTime={new Date(at).toISOString()} className="shrink-0 text-xs leading-5 text-muted-foreground tabular-nums">{time}</time>
  </>
  if (!about.length) return <div className={LINE}>{inside}</div>
  if (!many) return <div className={LINE}><button type="button" aria-label={words} onClick={() => onOpen(about[0])} className={PRESS} />{inside}</div>
  return (
    <Collapsible className="group/line">
      <div className={LINE}><CollapsibleTrigger aria-label={words} className={PRESS} />{inside}<ChevronDown className="size-4! transition-transform group-data-open/line:rotate-180" /></div>
      <CollapsibleContent><div className="grid ps-8">{about.map((id) => <StepLink key={id} id={id} onOpen={onOpen} />)}</div></CollapsibleContent>
    </Collapsible>
  )
}
