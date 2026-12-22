import { useEffect, useRef, useState } from "react"
import { ListFilter, LoaderCircle, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useActivity } from "@/agents"
import { Ask, Body, Card, Choices, Foot, Wrong } from "@/ask"
import { useStarting } from "@/run"
import { Tip } from "@/tip"
import { cn } from "@/lib/utils"
import { fades } from "@/motion"
import { DATA, canWrite, derive, steps, write } from "@/data"

type Word = { word: string; means: string; shown: string | null }
type Question = { ask: string; many: boolean; choices: [string, number, string[]][] }
interface Scan {
  types: Word[]; features: Word[]; questions: Question[]; team: boolean
  said: { stage: number | null; types: string[]; features: string[] | null; situation: string[] | null }
}

export let canFit: boolean
let scope: NonNullable<typeof DATA.scope>
derive(() => { canFit = canWrite && !!DATA.scope; scope = DATA.scope! })
const LABEL: Record<string, string> = {
  web: "Web app or site", mobile: "Phone app", desktop: "Desktop app", service: "Service or API", library: "Library", cli: "Command line tool", game: "Game", ml: "Its own AI model",
  embedded: "Device", extension: "Extension", backend: "Backend", database: "Data it keeps", accounts: "Accounts", payments: "Payments", email: "Email", notifications: "Notifications",
  llm: "AI features", "user-content": "Content by its users", webhooks: "Webhooks",
}
const named = (word: string) => LABEL[word] ?? word
const listed = (words: string[]) => new Intl.ListFormat("en").format(words.map((w) => named(w).replace(/^[A-Z](?=[a-z ])/, (c) => c.toLowerCase())))
const LATER = "nomiss-fit-later"

/** In the toolbar: how many of all the steps are on this map, and the way to change it. */
export function FitButton({ onOpen }: { onOpen: () => void }) {
  const count = scope.all ? `All ${scope.total} steps` : `${scope.fit ?? steps.length} of ${scope.total}`
  return (
    <Tip label="Which steps fit this project">
      <Button variant="ghost" aria-label={`${count}: which fit`} onClick={onOpen} className="text-muted-foreground tabular-nums max-sm:px-2"><ListFilter /><span className="max-lg:hidden">{count}</span></Button>
    </Tip>
  )
}

/** Above the toolbar of a map nobody has been asked about yet, until an agent is at work there. */
export function FitHint({ onOpen }: { onOpen: () => void }) {
  const { agents, run } = useActivity()
  const { card, note } = useStarting()
  const [later, setLater] = useState(() => localStorage.getItem(LATER) === DATA.project?.name)
  if (scope.asked || later || run || card || note || agents.some((a) => a.state !== "idle")) return null
  return (
    <div ref={fades} className="agent-strip flex min-h-10 items-center gap-2 rounded-t-xl border border-b-0 bg-muted py-1 ps-3.5 pe-1 dark:bg-card">
      <p className="text-muted-foreground">Are {scope.total} steps too many?</p>
      <Button variant="outline" size="sm" onClick={onOpen}>See which fit</Button>
      <Tip label="Not now"><Button variant="ghost" size="icon-sm" aria-label="Not now" onClick={() => { localStorage.setItem(LATER, DATA.project!.name); setLater(true) }} className="text-muted-foreground"><X /></Button></Tip>
    </div>
  )
}

/** The answers a map already holds, as the choices that give them. None for a question it does not answer. */
function choicesIn(questions: Question[], { stage, situation }: Scan["said"]): string[][] {
  return questions.map(({ many, choices }) => {
    if (!situation) return []
    const true_ = choices.filter(([, at, words]) => at <= (stage ?? 0) && words.every((w) => situation.includes(w)))
    const said = true_.filter(([, , words]) => words.length)
    return (many && said.length ? said : true_.slice(-1)).map(([answer]) => answer)
  })
}

/** What the project is, in the scan's words and a few questions, and how many steps that leaves: the map shows only those. */
export function FitCard({ onFits, onClose }: { onFits: (ids: Set<string> | null) => void; onClose: () => void }) {
  const [scan, setScan] = useState<Scan | null>(null)
  const [on, setOn] = useState<{ types: string[]; features: string[] }>({ types: [], features: [] })
  const [given, setGiven] = useState<string[][]>([])
  const [changing, setChanging] = useState(false)
  const [at, setAt] = useState(0)
  const [fits, setFits] = useState<string[]>([])
  const [why, setWhy] = useState("")
  const moved = useRef(false), going = useRef(false)
  useEffect(() => {
    fetch("/scan").then((r) => r.json()).then((s: Scan) => {
      const found = (list: Word[]) => list.filter((w) => w.shown).map((w) => w.word)
      setScan(s)
      setOn({ types: s.said.types.length ? s.said.types : found(s.types), features: s.said.features ?? found(s.features) })
      setGiven(choicesIn(s.questions, s.said))
      setAt(s.said.situation ? -1 : 0)
    }, () => setWhy("The server did not answer."))
    return () => onFits(null)
  }, [onFits])

  // The history shows a team by itself.
  const asked = scan?.questions.filter((q) => !(scan.team && q.choices.some(([, , words]) => words.includes("team")))) ?? []
  const left = asked.filter((q) => !given[scan!.questions.indexOf(q)]?.length).length
  const known = on.types.length > 0
  const screens = [...(known && !changing ? ["shown"] : ["types", "features"]), ...asked, "result"]
  const here = at < 0 ? screens.length - 1 : at, screen = screens[here]
  /** A question without an answer counts with all it could be, so the number only falls while someone answers. */
  const answers = () => {
    const { questions, team, said } = scan!
    // What a map says can be finer than these answers, so an answer left as it was leaves the map's own words.
    const before = choicesIn(questions, said), same = (i: number) => !!said.situation && given[i].join() === before[i].join()
    const own = (said.situation ?? []).filter((w) => !questions.some((q) => q.choices.some(([, , words]) => words.includes(w))))
    const words = questions.flatMap((q, i) => {
      const about = q.choices.flatMap(([, , w]) => w)
      if (same(i)) return said.situation!.filter((w) => about.includes(w))
      return q.choices.filter(([answer]) => !given[i].length || given[i].includes(answer)).flatMap(([, , w]) => w)
    })
    const stage = questions[0].choices.find(([answer]) => given[0].includes(answer))?.[1]
    return { ...on, stage: same(0) ? said.stage : stage ?? null, situation: [...new Set([...words, ...(team ? ["team"] : []), ...own])] }
  }
  const body = scan && JSON.stringify(answers())
  useEffect(() => {
    if (!body) return
    let late = false
    fetch("/api/fit", { method: "POST", headers: { "Content-Type": "application/json" }, body }).then((r) => (r.ok ? r.json() : Promise.reject())).then((ids: string[]) => { if (!late) { setWhy(""); setFits(ids); onFits(new Set(ids)) } }, () => { if (!late) setWhy("The server could not count them.") })
    return () => { late = true }
  }, [body, onFits])

  const go = (to: number) => { moved.current = true; setAt(to) }
  const toggle = (list: string[], word: string) => (list.includes(word) ? list.filter((w) => w !== word) : [...list, word])
  const answer = (q: Question, choice: string) => {
    if (going.current) return
    setGiven((all) => all.map((g, i) => (scan!.questions[i] !== q ? g : q.many ? toggle(g, choice) : [choice])))
    if (q.many) return
    going.current = true
    setTimeout(() => { going.current = false; go(here + 1) }, 180)
  }
  const save = (all: boolean) => write("scope", { ...answers(), all }).then(onClose, (e: Error) => setWhy(e.message))
  const next = (ready: boolean) => <Foot><Button size="lg" disabled={!ready} onClick={() => go(here + 1)} className="ms-auto px-3.5">Next</Button></Foot>
  const now = (all: boolean) => (scope.asked && scope.all === all ? "as it is now" : undefined)
  const view = () => {
    if (!scan) return null
    if (screen === "shown") return <Body>
      <Ask>The code shows {listed([...on.types, ...on.features])}. Is that right?</Ask>
      <Choices focus={moved.current} list={[{ id: "yes", label: "Yes" }, { id: "no", label: "No, change it" }]} onPick={(id) => { if (id === "yes") return go(here + 1); setChanging(true); go(0) }} />
    </Body>
    if (screen === "types" || screen === "features") return <>
      <Body key={screen}>
        <Ask many={screen === "types"}>{screen === "types" ? "What is it?" : "What does it have, or will it?"}</Ask>
        <Choices columns focus={moved.current} picked={on[screen]} list={scan[screen].map((w) => ({ id: w.word, label: named(w.word) }))} onPick={(word) => { setChanging(true); setOn({ ...on, [screen]: toggle(on[screen], word) }) }} />
      </Body>
      {next(screen === "features" || on.types.length > 0)}
    </>
    if (typeof screen === "object") return <>
      <Body key={screen.ask}>
        <Ask many={screen.many}>{screen.ask}</Ask>
        <Choices focus={moved.current} picked={given[scan.questions.indexOf(screen)]} list={screen.choices.map(([id]) => ({ id, label: id }))} onPick={(id) => answer(screen, id)} />
      </Body>
      {screen.many && next(given[scan.questions.indexOf(screen)].length > 0)}
    </>
    return <Body>
      <Choices focus={moved.current} onPick={(id) => (id === "again" ? go(0) : save(id === "all"))}
        list={[{ id: "fit", label: `Show only these ${fits.length}`, note: now(false) ?? "the others join as the project grows" }, { id: "all", label: `Keep all ${scope.total}`, note: now(true) ?? "your answers are kept" }, ...(scope.asked ? [{ id: "again", label: "Answer again" }] : [])]} />
    </Body>
  }
  // The first screen and the last are where someone new asks what the number counts.
  const defined = scan && (!here || screen === "result")
  return (
    <Card data-hold escape label="Which steps fit this project" icon={scan ? <ListFilter /> : <LoaderCircle className="animate-spin motion-reduce:animate-none" />} onClose={onClose}
      title={!scan ? "Reading the project" : <span className={cn("tabular-nums", screen === "result" && "text-[15px] font-medium text-foreground")}>{left ? "At most " : ""}{fits.length || scope.total} of {scope.total} steps fit</span>}
      at={here} of={screen === "result" ? 1 : screens.length - 1} onBack={scan && here ? () => go(here - 1) : undefined}>
      {defined && <p className="px-2 pb-1 leading-6 text-pretty text-muted-foreground">A step is one thing to get right, such as sign-in, backups or pricing.</p>}
      {view()}
      <Wrong>{why}</Wrong>
    </Card>
  )
}
