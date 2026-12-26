import { useEffect, useRef, useState } from "react"
import { LoaderCircle, X } from "lucide-react"
import { ListFilter } from "@/icons"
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
  said: { stage: number | null; types: string[]; features: string[] | null; situation: string[] | null; unsure: string[] }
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
/** An answer to every question: it counts with all it could be, and the map does not say that it is so. */
const UNSURE = "I don't know", unsure = (given: string[] = []) => !given.length || given.includes(UNSURE)
const DUNNO = { id: UNSURE, label: UNSURE, note: "keeps what it could need" }

/** How many of the blueprint's steps are on this map. */
export const fitNow = () => scope?.all ? scope.total : scope?.fit ?? steps.length
export const fitCount = () => scope.all ? `All ${scope.total}` : `${fitNow()} of ${scope.total}`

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

/** The answers a map already holds, as the choices that give them. None for a question it does not answer. What was written there since they did not know counts. */
function choicesIn({ types, features, questions, said }: Scan) {
  const { stage, situation, unsure } = said, found = (list: Word[]) => list.filter((w) => w.shown).map((w) => w.word)
  return {
    // Once it was asked, a map without an answer means that they do not know.
    types: said.types.length ? said.types : situation ? [UNSURE] : found(types),
    features: said.features?.length ? said.features : features.some((w) => unsure.includes(w.word)) ? [UNSURE] : said.features ?? found(features),
    given: questions.map(({ many, choices }) => {
      if (!situation) return []
      const true_ = choices.filter(([, at, words]) => at <= (stage ?? 0) && words.every((w) => situation.includes(w))), known = true_.filter(([, , words]) => words.length)
      if (!known.length && choices.some(([, , words]) => words.some((w) => unsure.includes(w)))) return [UNSURE]
      return (many && known.length ? known : true_.slice(-1)).map(([answer]) => answer)
    }),
  }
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
      const { given, ...on } = choicesIn(s)
      setScan(s)
      setOn(on)
      setGiven(given)
      setAt(s.said.situation ? -1 : 0)
    }, () => setWhy("The server did not answer."))
    return () => onFits(null)
  }, [onFits])

  // The history shows a team by itself.
  const asked = scan?.questions.filter((q) => !(scan.team && q.choices.some(([, , words]) => words.includes("team")))) ?? []
  const left = asked.filter((q) => unsure(given[scan!.questions.indexOf(q)])).length + [on.types, on.features].filter((words) => words.includes(UNSURE)).length
  const known = on.types.some((w) => w !== UNSURE)
  const screens = [...(known && !changing ? ["shown"] : ["types", "features"]), ...asked, "result"]
  const here = at < 0 ? screens.length - 1 : at, screen = screens[here]
  /** A question without an answer counts with all it could be, so the number only falls while someone answers. */
  const answers = () => {
    const { questions, team, said } = scan!
    // What a map says can be finer than these answers, so an answer left as it was leaves the map's own words.
    const before = choicesIn(scan!), as = (now: string[], was: string[]) => !!said.situation && now.join() === was.join(), same = (i: number) => as(given[i], before.given[i])
    const own = (said.situation ?? []).filter((w) => !questions.some((q) => q.choices.some(([, , words]) => words.includes(w))))
    const about = (q: Question) => q.choices.flatMap(([, , w]) => w), known = (words: string[]) => words.filter((w) => w !== UNSURE), types = known(on.types), features = known(on.features)
    const words = questions.flatMap((q, i) => same(i) ? said.situation!.filter((w) => about(q).includes(w)) : q.choices.filter(([answer]) => given[i].includes(answer)).flatMap(([, , w]) => w))
    const open = (words: string[], left: boolean, unknown: boolean) => left ? said.unsure.filter((w) => words.includes(w)) : unknown ? words : []
    const still = [
      // The first type there is says what it is: the others are open no more.
      ...(types.length ? [] : open(scan!.types.map((w) => w.word), as(on.types, before.types), true)), ...open(scan!.features.map((w) => w.word), as(on.features, before.features), on.features.includes(UNSURE)),
      ...questions.flatMap((q, i) => open(about(q), same(i), unsure(given[i]))),
    ]
    const stage = questions[0].choices.find(([answer]) => given[0].includes(answer))?.[1], situation = [...new Set([...words, ...(team ? ["team"] : []), ...own])]
    return { types, features, stage: same(0) ? said.stage : stage ?? null, situation, unsure: [...new Set(still)].filter((w) => ![...features, ...situation].includes(w)) }
  }
  const body = scan && JSON.stringify(answers())
  useEffect(() => {
    if (!body) return
    let late = false
    fetch("/api/fit", { method: "POST", headers: { "Content-Type": "application/json" }, body }).then((r) => (r.ok ? r.json() : Promise.reject())).then((ids: string[]) => { if (!late) { setWhy(""); setFits(ids); onFits(new Set(ids)) } }, () => { if (!late) setWhy("The server could not count them.") })
    return () => { late = true }
  }, [body, onFits])

  const go = (to: number) => { moved.current = true; setAt(to) }
  const toggle = (list: string[], word: string) => (word === UNSURE ? [UNSURE] : list.includes(word) ? list.filter((w) => w !== word) : [...list.filter((w) => w !== UNSURE), word])
  const answer = (q: Question, choice: string) => {
    if (going.current) return
    setGiven((all) => all.map((g, i) => (scan!.questions[i] !== q ? g : q.many ? toggle(g, choice) : [choice])))
    if (!q.many || choice === UNSURE) onward()
  }
  /** What was picked is seen, and then the next question. */
  const onward = () => { going.current = true; setTimeout(() => { going.current = false; go(here + 1) }, 180) }
  const save = (all: boolean) => write("scope", { ...answers(), all }).then(onClose, (e: Error) => setWhy(e.message))
  const next = (ready: boolean) => <Foot><Button size="lg" disabled={!ready} onClick={() => go(here + 1)} className="ms-auto px-3.5">Next</Button></Foot>
  const now = (all: boolean) => (scope.asked && scope.all === all ? "as it is now" : undefined)
  const view = () => {
    if (!scan) return null
    if (screen === "shown") return <Body>
      <Ask>The code shows {listed([...on.types, ...on.features].filter((w) => w !== UNSURE))}. Is that right?</Ask>
      <Choices focus={moved.current} list={[{ id: "yes", label: "Yes" }, { id: "no", label: "No, change it" }]} onPick={(id) => { if (id === "yes") return go(here + 1); setChanging(true); go(0) }} />
    </Body>
    if (screen === "types" || screen === "features") return <>
      <Body key={screen}>
        <Ask many={screen === "types"}>{screen === "types" ? "What is it?" : "What does it have, or will it?"}</Ask>
        <Choices columns focus={moved.current} picked={on[screen]} list={[...scan[screen].map((w) => ({ id: w.word, label: named(w.word) })), { id: UNSURE, label: UNSURE }]} onPick={(word) => { if (going.current) return; setChanging(true); setOn({ ...on, [screen]: toggle(on[screen], word) }); if (word === UNSURE) onward() }} />
      </Body>
      {next(screen === "features" || on.types.length > 0)}
    </>
    if (typeof screen === "object") return <>
      <Body key={screen.ask}>
        <Ask many={screen.many}>{screen.ask}</Ask>
        <Choices focus={moved.current} picked={given[scan.questions.indexOf(screen)]} list={[...screen.choices.map(([id]) => ({ id, label: id })), DUNNO]} onPick={(id) => answer(screen, id)} />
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
