import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { Check, Square } from "lucide-react"
import { Auto, Bot, CircleAlert, PencilLine, Play } from "@/icons"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { AgentStar, AutoButton, activity, followAgents, isBusy, nameOf, setAuto, stepName, useActivity, type Run } from "@/agents"
import { Ask, Body, Card, Choices, Field, Foot, ROW, Wrong } from "@/ask"
import { reveal, spot } from "@/canvas"
import { mascot } from "@/mascot"
import { fades, smooth, swaps } from "@/motion"
import { StatusIcon } from "@/status"
import { Segmented, Switch } from "@/settings"
import { play } from "@/sound"
import { More, Slide } from "@/swap"
import { later } from "@/later"
import { clock, cn, plural, stored, tokens } from "@/lib/utils"
import { DATA, OPEN, P, STATUS, canWrite, derive, isAuto, key, num, phaseById, phaseOf, nowOf, stage, stepById, steps, useMap, write, type Step } from "@/data"

/** A step an agent can do something about: open, or decided and no longer sure to hold. */
const canStart = (s: Step) => canWrite && !!P && !s.local && (OPEN.has(nowOf(s)) || (!!s.project && !!(s.stale || s.changed)))

const label = (s: Step) => `${num(phaseOf(s.id).num)} ${s.title}`

/** Something an agent can be started on. */
interface Offer { title: string; hint?: string; steps?: string[]; job?: "map" | "questions"; /** The steps it comes to, where those are not the ones it starts with. */ on?: string[] }
const ids = (all: Step[]) => all.map((s) => s.id)

const forStep = (s: Step): Offer => ({ title: "Next step", hint: label(s), steps: [s.id] })
function forPhase(id: string): Offer {
  const { num, items } = phaseById.get(id)!, open = items.filter(canStart)
  return { title: `All of phase ${Math.floor(num)}`, hint: plural(open.length, "open step"), steps: ids(open) }
}

/** The steps after this one that an agent can do something about: not those that wait for a fact only the person knows. */
const rest = (from?: Step) => inOrder.filter((s) => {
  const left = s.tasks?.filter((t) => !t.done) ?? []
  return s !== from && nowOf(s) !== "blocked" && !(left.length && left.every((t) => /^ask the user/i.test(t.text)))
})

/** Of those, the ones this run was not on yet. */
const fresh = (from?: Step) => { const run = activity().run; return rest(from).filter((s) => s.id !== run?.step && !run?.before.some(([id]) => id === s.id)) }

/** What an agent could do for this map, the best first. */
export let offers: Offer[] = []
let inOrder: Step[], next: Step | undefined
/** Nobody was asked about this project yet, so the map is as `nomiss init` made it. */
let isNew: boolean
derive(() => {
  // What check says comes first, else the first open step of the phase the work is in, then of any.
  const named = stepById.get(DATA.next ?? "")
  inOrder = [...new Set([...(named ? [named] : []), ...(stage?.items ?? []), ...steps])].filter(canStart)
  next = inOrder[0]
  isNew = !!DATA.scope && !DATA.scope.asked
  if (!canWrite || !P) return
  if (isNew) { offers = [{ title: "Fill the map", job: "map" }]; return }
  // Steps of phases gone by that nobody opened: read out of the code all in one go, for a fraction of what one agent each costs.
  const untouched = steps.filter((s) => nowOf(s) === "missed" && !s.project), behind = [...untouched, ...steps.filter((s) => s.stale || s.changed || s.gaps.length)]
  const waits = steps.flatMap((s) => ((OPEN.has(nowOf(s)) && s.tasks) || []).filter((t) => !t.done && /^(ask|confirm with) the user/i.test(t.text)).map(() => s))
  const phase = next && forPhase(phaseOf(next.id).id), every = next ? [next, ...rest(next)] : []
  const map: Offer[] = behind.length ? [{ title: "The whole map", hint: `${plural(behind.length, "step")} behind`, job: "map", on: ids(behind) }] : []
  offers = [
    ...(untouched.length > 5 ? map : []),
    ...(next ? [isAuto() ? { ...forStep(next), title: "Every open step", hint: `from ${label(next)}`, on: ids(every) } : forStep(next)] : []),
    ...(phase && phase.steps!.length > 1 ? [phase] : []),
    ...(untouched.length > 5 ? [] : map),
    // It stops only for a question. On auto a single step goes on like this by itself.
    ...(!isAuto() && every.length > (phase ? phase.steps!.length : 0) + 1 ? [{ title: "Every open step", hint: String(every.length), steps: ids(every) }] : []),
    ...(waits.length ? [{ title: isAuto() ? "Close what waits for you" : "Your open questions", hint: String(waits.length), job: "questions" as const, on: ids(waits) }] : []),
  ]
})

/** The same work for an agent the person runs elsewhere, which asks them there. */
const prompt = (offer: Offer) => task(offer) + (isAuto() && !isNew ? " Ask me nothing: `nomiss working` prints how to decide by yourself." : "")
const task = ({ steps: ids = [], job }: Offer) => job === "questions" ? "Ask me the questions that wait for me in this project's nomiss map (`grep -rnE '(Ask|Confirm with) the user' map/`), one at a time with likely answers to pick from, and write each answer into its step."
  : isNew ? "Fill this project's nomiss map: run `nomiss skill fill` and follow what it prints."
  : job ? "Bring this project's nomiss map up to date: run `nomiss check` and work through what it lists."
  : ids.length === 1 ? `Finish the step ${ids[0]} of this project's nomiss map: run \`nomiss working ${ids[0]} "finish this step" --as <your name>\` and do what is open in it, in the code as well as on the map.`
  : `Finish these steps of this project's nomiss map, one after another: ${ids.join(", ")}. Before each, run \`nomiss working <step> "finish this step" --as <your name>\`, then do what is open in it, in the code as well as on the map.`

// Which agent the work goes to, as the person said: one is suggested, none is assumed. The card is what they are asked now,
// and the offer what a start waits with until they have said which agent.
const AGENT = "nomiss-agent", MODEL = "nomiss-model", COPY = "copy", LOOK = "Look over what was decided"
interface Starting { agent: string | null; card: "start" | "agent" | "look" | null; offer: Offer | null; note: string; wrong: boolean }
let starting: Starting = { agent: localStorage.getItem(AGENT), card: null, offer: null, note: "", wrong: false }
const watching = new Set<() => void>()
const set = (now: Partial<Starting>) => { starting = { ...starting, ...now }; watching.forEach((l) => l()) }
export const useStarting = () => useSyncExternalStore((l) => (watching.add(l), () => { watching.delete(l) }), () => starting)
/** The one the person picked works from now on. */
export const setAgent = (agent: string) => { localStorage.setItem(AGENT, agent); set({ agent }) }
export const closeStart = () => { if (starting.card) set({ card: null, offer: null }) }

const programOf = (id: string | null) => activity().programs.find((p) => p.id === id)
/** Someone else's agent at work: two can write over each other. */
const another = () => activity().agents.find((a) => a.name !== activity().run?.agent && (a.state === "thinking" || a.state === "writing"))
/** Tells the page to get out of the way, and which step is next. */
const show = (step?: string) => dispatchEvent(new CustomEvent("nomiss-start", { detail: step }))

/** Asks nothing on a page whose link cannot start an agent: it says so first. A prompt to copy needs no such link. */
async function ask(now: Partial<Starting>) {
  try {
    if (starting.agent !== COPY) await write("key", { key: key() })
    set({ ...now, note: "" })
  } catch (error) {
    set({ card: null, offer: null, note: (error as Error).message, wrong: true })
  }
  show()
}

/** Starts the agent at once, once the person has said which one works in this project. */
export function start(offer: Offer) {
  const known = starting.agent === COPY || programOf(starting.agent) && !another()
  return known ? go(offer) : ask({ card: "agent", offer })
}

async function go(offer: Offer) {
  const agent = starting.agent
  spot([], false) // the view is where it goes to work
  set({ card: null, offer: null, note: "", wrong: false })
  try {
    if (agent === COPY) {
      const words = prompt(offer), copied = "Prompt copied. Give it to your agent in this project."
      set({ note: await navigator.clipboard.writeText(words).then(() => copied, () => words) })
      setTimeout(() => starting.note === copied && set({ note: "" }), 6000)
      return show()
    }
    const only = offer.steps?.length === 1 ? stepById.get(offer.steps[0]) : undefined
    await write("run", { key: key(), agent, steps: offer.steps, job: offer.job, then: only && fresh(only).map((s) => s.id), models: modelsOf(programOf(agent)) })
    play("go")
    followAgents()
    show(offer.steps?.[0])
  } catch (error) {
    set({ note: (error as Error).message, wrong: true })
  }
}

// The model each agent works on, as the person chose it: a name, FIT for the ones its maker has for words and for code, or
// nothing for what is set in the agent itself.
const FIT = "fit"
export type Program = NonNullable<ReturnType<typeof programOf>>
const chosen = (): Record<string, string> => stored(MODEL)
const modelOf = (p?: Program) => (p && chosen()[p.id]) ?? (p?.fits ? FIT : "")
export const modelsOf = (p?: Program) => { const model = modelOf(p); return model === FIT && p?.fits ? p.fits : [model, model] }
const big = (name: string) => name[0].toUpperCase() + name.slice(1)
const modelName = (p: Program | undefined, model = modelOf(p)) => model === FIT && p?.fits ? `${big(p.fits[0])}, ${big(p.fits[1])} for code` : p?.fits?.includes(model) ? big(model) : model || `As set in ${p?.name}`

/** In the cards where an agent is started: whether it will ask. */
function AutoRow() {
  useMap()
  return <div className={cn(ROW, "items-center hover:bg-transparent")}><span className="grid size-6 shrink-0 place-items-center text-muted-foreground"><Auto className="size-4" /></span><span className="min-w-0 flex-1">Auto, asks nothing</span><Switch label="Auto, asks nothing" on={isAuto()} onChange={setAuto} /></div>
}

/** Which agent does it, and on which model: both in one step, asked once in a project, since one that starts works as the person. The likely one is looked at first. */
function AgentCard({ offer, likely }: { offer: Offer | null; likely: string }) {
  const { programs } = useActivity(), [at, setAt] = useState(likely), [text, setText] = useState<string | null>(null), touched = useRef(false)
  const p = programOf(at), now = modelOf(p), other = another()
  const pick = (model: string) => {
    if (p) localStorage.setItem(MODEL, JSON.stringify({ ...chosen(), [p.id]: model }))
    setAgent(at)
    if (offer) go(offer); else set({ card: "start" })
  }
  const models = p ? [...new Set([...(p.fits ? [FIT, p.fits[1], p.fits[0]] : []), "", now])].map((id) => ({ id, label: modelName(p, id) })) : [{ id: COPY, label: "Copy the prompt" }]
  return (
    <Card escape label="Which agent" icon={<Bot />} title={offer ? [offer.title, offer.hint].filter(Boolean).join(", ") : "Start an agent"} onClose={offer ? closeStart : () => set({ card: "start" })}>
      <Body>
        <Ask>Which agent should do it?</Ask>
        <div className="px-2 pb-2"><Segmented label="Agent" value={at} onChange={(to) => { touched.current = true; setText(null); setAt(to) }} options={[...programs.map((p) => [p.id, p.name] as [string, string]), [COPY, "Another one"]]} className="max-w-full flex-wrap rounded-[1.125rem]" /></div>
        <div className="relative"><div key={at} ref={swaps}>
          <Choices focus={!touched.current} list={models} picked={starting.agent === at ? [now] : []} onPick={pick} />
          {p && <div className="relative flex min-h-11 items-center">{text === null ? <button ref={swaps} type="button" onClick={() => setText("")} className={ROW}><span className="grid size-6 shrink-0 place-items-center text-muted-foreground"><PencilLine className="size-4" /></span>Another model</button>
            : <Field label="Its name" action="Use" value={text} onChange={setText} onSend={() => pick(text.trim())} onAway={() => setText(null)} />}</div>}
        </div></div>
        {offer && <><Separator className="my-1.5" /><AutoRow /></>}
        {other && <p title={stepName(other.step)} className="truncate px-2 pt-1.5 pb-2 text-[13px] leading-5 text-warning">{other.name === "agent" ? "Another agent" : nameOf(other.name)} is at work on {stepName(other.step)}</p>}
      </Body>
    </Card>
  )
}

/** What to start an agent on, and under it how it works. The map shows which steps each of them comes to. */
export function StartCard() {
  const { card, offer, agent } = useStarting(), { programs, recommended } = useActivity()
  const [at, setAt] = useState("")
  useMap()
  const mine = programOf(agent), named = agent === COPY ? "Another one" : mine?.name
  const looked = later.length > 0 && at === LOOK, about = offer ?? offers.find((o) => o.title === at) ?? offers[0], lit = (looked ? later.map((l) => l.step.id) : about?.on ?? about?.steps ?? []).join(" ")
  useEffect(() => spot(lit ? lit.split(" ") : []), [lit])
  useEffect(() => () => spot(), [])
  if (card === "agent") return <AgentCard offer={offer} likely={named ? agent! : programOf(recommended)?.id ?? programs[0]?.id ?? COPY} />
  return (
    <Card escape label="Start an agent" icon={<Play />} title="Start an agent" onClose={closeStart}>
      <Body>
        <Choices focus list={[...offers.map((o) => ({ id: o.title, label: o.title, note: o.hint })), ...(later.length ? [{ id: LOOK, label: LOOK, note: String(later.length) }] : [])]} onPoint={setAt} onPick={(id) => (id === LOOK ? set({ card: "look" }) : start(offers.find((o) => o.title === id)!))} />
        <Separator className="my-1.5" />
        <AutoRow />
        <button type="button" onClick={() => set({ card: "agent", offer: null })} className={ROW}>
          <span className="grid size-6 shrink-0 place-items-center text-muted-foreground"><Bot className="size-4" /></span>
          <span className="min-w-0 flex-1 truncate">{named ?? "Which agent"}{mine && <span className="text-muted-foreground"> {modelName(mine)}</span>}</span><span className="text-muted-foreground">{named ? "Change" : "Pick"}</span>
        </button>
      </Body>
    </Card>
  )
}

/** In the toolbar: starts an agent, and stops the one at work. Quiet while a card above it has the thing to do next. */
export function StartButton({ quiet }: { quiet: boolean }) {
  const { run } = useActivity(), { card } = useStarting()
  const look = "max-w-full overflow-clip px-4 max-sm:ms-auto max-sm:px-3"
  if (isBusy(run)) return <Button ref={smooth} variant="secondary" onClick={halt} className={look}><Square className="fill-current" /><span>Stop<span className="max-lg:hidden"> {run!.name}</span></span></Button>
  if (!offers.length && !later.length) return null
  return (
    <Button ref={smooth} id="start" variant={quiet || card || run ? "secondary" : "default"} aria-expanded={isNew ? undefined : !!card} onClick={() => (card ? closeStart() : isNew ? start(offers[0]) : ask({ card: "start" }))} className={look}>
      <Play /><span className="truncate">{isNew ? offers[0].title : "Start an agent"}</span>
    </Button>
  )
}

/** In the dialog of a step or a phase. */
export function StartHere({ id }: { id: string }) {
  const { run } = useActivity()
  const step = stepById.get(id), offer = step ? forStep(step) : forPhase(id), n = offer.steps!.length
  const on = !isBusy(run) && (step ? canStart(step) : n > 0), label = n > 1 ? `Start on all ${n} open steps` : "Start an agent"
  return <Slide on={on} className={cn(!on && "-ms-2")}><Button key={label} ref={swaps} onClick={() => start(offer)}><Play />{label}</Button></Slide>
}

/** On a step's card: always on the step that comes next, on the others while the pointer is there. */
export function StartPill({ step, moved }: { step: Step; moved: () => boolean }) {
  const { agents, run } = useActivity()
  if (!canStart(step) || isBusy(run) || agents.some((a) => a.step === step.id)) return null
  return (
    <button ref={fades} type="button" data-hit data-next={step === next || undefined} tabIndex={step === next ? 0 : -1} aria-label={`Start an agent on ${step.title}`} onClick={() => !moved() && start(forStep(step))}
      className={cn("absolute -top-2.5 right-2 flex items-center gap-1 rounded-full border bg-card py-1 ps-1.5 pe-2 text-[11px] leading-4 font-medium text-card-foreground opacity-0 shadow-xs outline-none transition-[opacity,color,background-color,border-color] group-hover/step:opacity-100 hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50 data-next:opacity-100", step === next && "agent-pill")}>
      <Play aria-hidden className="size-2.5" />Start
    </button>
  )
}

/** Why something asked for on the map did not happen, on the card above the toolbar. */
export const tell = (why: string) => { set({ note: why, wrong: true }); mascot.does("oops", "Oops") }
/** Stops the agent at work, or puts away what it did. A page whose link is old may not, and says so. */
const halt = () => void write("halt", {}).catch((error: Error) => tell(error.message))

/** What became of a start: a prompt to give away, or why it did not work. */
export function StartNote() {
  const { note, wrong } = useStarting()
  return <Card label={wrong ? "It did not work" : "Start an agent"} icon={wrong ? <CircleAlert className="text-warning" /> : <Check className="text-success" />} title={<span className="block text-sm text-foreground select-text first-letter:uppercase">{note}</span>} onClose={() => set({ note: "" })} />
}

const PROSE = "px-2 pb-2 leading-6 text-pretty select-text wrap-anywhere [&_a]:underline [&_code]:rounded [&_code]:bg-foreground/8 [&_code]:px-1 [&_li]:my-0.5 [&_ol]:list-decimal [&_ol]:ps-5 [&_p+p]:mt-2 [&_ul]:list-disc [&_ul]:ps-5"
const Prose = ({ html }: { html: string }) => html ? <div className={PROSE} dangerouslySetInnerHTML={{ __html: html }} /> : null

const TITLE = document.title
/** Once the agent started here stops working: what it asks, what it did, or why it could not. */
export function RunCard({ run, onOpen }: { run: Run; onOpen: (id: string) => void }) {
  const asks = run.state === "asks"
  useEffect(() => {
    if (!asks) return
    document.title = `Asks you: ${TITLE}`
    if (run.step) reveal(run.step)
    return () => { document.title = TITLE }
  }, [asks, run.step])
  const at = run.step && <button type="button" onClick={() => onOpen(run.step!)} className="rounded-sm text-start font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">{stepName(run.step)}</button>
  return asks ? <Questions key={JSON.stringify(run.asks)} run={run} about={at} /> : <Finished run={run} at={at} />
}

const say = (text: string) => write("reply", { key: key(), text })

function Finished({ run, at }: { run: Run; at: React.ReactNode }) {
  const [text, setText] = useState("")
  const [writing, setWriting] = useState(false)
  const [why, setWhy] = useState("")
  const failed = run.state === "failed", step = run.step ? stepById.get(run.step) : undefined
  const then = failed ? step : fresh()[0]
  const left = step?.tasks?.filter((t) => !t.done).length ?? 0
  useMap()
  return (
    <Card label={`What ${run.name} did`} onClose={halt} aside={<>{run.tokens > 0 && <span title={run.again ? `and ${tokens(run.again)} read again from its cache` : undefined} className="me-1 tabular-nums max-sm:hidden">{tokens(run.tokens)}</span>}{then && !failed && <AutoButton named then={() => start(forStep(then))} />}</>}
      icon={failed ? <CircleAlert className="text-warning" /> : step ? <StatusIcon status={nowOf(step)} /> : <AgentStar state="done" />}
      title={failed ? <>{run.name} stopped{at && <> at {at}</>}</> : step ? <>{at} <span className="ms-1">{STATUS[nowOf(step)]}{left > 0 && `, ${plural(left, "task")} left`}</span></> : <span className="font-medium text-foreground">{run.name} is done</span>}>
      <Body>
        <Prose html={run.said} />
        {run.before.length > 0 && (
          <More words={`${plural(run.before.length, "step")} before this`} className="px-2 pb-2">
            <dl className="grid grid-cols-1 gap-2 pt-2">{run.before.map(([id, words, used, took]) => <div key={id}><dt className="font-medium">{stepName(id)}<span className="font-normal text-muted-foreground tabular-nums"> {clock(took)}{used > 0 && `, ${tokens(used)}`}</span></dt><dd className="-mx-2"><Prose html={words} /></dd></div>)}</dl>
          </More>
        )}
      </Body>
      <Wrong>{why}</Wrong>
      <div className="relative shrink-0">{writing ? <Field label="Your reply" value={text} onChange={setText} onSend={() => say(text.trim()).catch((e: Error) => setWhy(e.message))} onAway={() => setWriting(false)} /> : (run.talks || then || later.length > 0) && (
        <Foot>
          {run.talks && <Button variant="ghost" size="lg" onClick={() => setWriting(true)} className="-ms-1.5 text-muted-foreground">Reply</Button>}
          {later.length > 0 && <Button variant="secondary" size="lg" onClick={() => set({ card: "look" })} className="ms-auto">Look over {later.length}</Button>}
          {then && <Button size="lg" onClick={() => start(forStep(then))} className={cn("h-auto min-h-9 min-w-0 shrink px-3.5 py-1.5 text-start whitespace-normal", !later.length && "ms-auto")}><Play />{failed ? "Try again" : `Next: ${label(then)}`}</Button>}
        </Foot>
      )}</div>
    </Card>
  )
}

const KEPT = "nomiss-answers"
const YOURS = "You decide"
interface Given { picked: string[]; text: string }
const words = ({ picked, text }: Given) => [...picked, text.trim()].filter(Boolean).join("; ")
/** "A link by email (suggested)": what it is, and the note. */
const parts = (answer: string) => { const [, label, note] = /^(.*\S)\s*\(([^()]*)\)\.?$/s.exec(answer) ?? [, answer]; return { id: answer, label: label!, note } }

/** The agent's questions, one at a time, sent as one message. What is chosen lives through a reload of the page. */
function Questions({ run, about }: { run: Run; about: React.ReactNode }) {
  const asked = JSON.stringify(run.asks)
  const [kept] = useState(() => { const k = JSON.parse(sessionStorage.getItem(KEPT) ?? "null"); return k?.asked === asked ? k as { at: number; given: Given[] } : null })
  const [given, setGiven] = useState<Given[]>(kept?.given ?? run.asks.map(() => ({ picked: [], text: "" })))
  const [at, setAt] = useState(kept?.at ?? 0)
  const [writing, setWriting] = useState(false)
  const [reply, setReply] = useState("")
  const [why, setWhy] = useState("")
  const moved = useRef(false), going = useRef(false)
  useEffect(() => sessionStorage.setItem(KEPT, JSON.stringify({ asked, at, given })), [asked, at, given])
  const card = { label: `${run.name} asks you`, icon: <AgentStar state="asks" />, title: <>{run.name} asks{about && <> about {about}</>}</> }
  const send = (text: string) => say(text).then(() => sessionStorage.removeItem(KEPT), (e: Error) => setWhy(e.message))

  // It asked in its own words.
  if (!run.asks.length) return <Card {...card} aside={<AutoButton named />}><Body><Prose html={run.said} /></Body><Wrong>{why}</Wrong><Field label="Your answer" focus={false} value={reply} onChange={setReply} onSend={() => send(reply.trim())} /></Card>

  const question = run.asks[at], mine = given[at], last = at === run.asks.length - 1, open = !question.answers.length
  const keep = (answer: Given) => { const all = given.map((g, i) => (i === at ? answer : g)); setGiven(all); return all }
  const go = (to: number) => { moved.current = true; setWriting(false); setAt(to) }
  /** What nobody answered is the agent's to decide. */
  const sendAll = (all: Given[]) => send(run.asks.map((q, i) => `Question: ${q.ask}\nAnswer: ${words(all[i]) || YOURS}`).join("\n\n"))
  const settle = (answer: Given) => { const all = keep(answer); if (last) sendAll(all); else go(at + 1) }
  const pick = (answer: string) => {
    if (going.current) return
    if (question.many && answer !== YOURS) return void keep({ ...mine, picked: mine.picked.includes(answer) ? mine.picked.filter((a) => a !== answer) : [...mine.picked.filter((a) => a !== YOURS), answer] })
    const answered = { picked: [answer], text: "" }
    keep(answered)
    going.current = true
    setTimeout(() => { going.current = false; settle(answered) }, 180)
  }
  const field = open || writing || !!mine.text, forward = last ? "Send" : "Next"
  return (
    <Card {...card} aside={<AutoButton named />} at={at} of={run.asks.length} onBack={at ? () => go(at - 1) : undefined}>
      <Body key={at}>
        {!at && <Prose html={run.said} />}
        <Ask many={question.many && !/more than one/i.test(question.ask)}>{question.ask}</Ask>
        {open && <Field label="Your answer" action={forward} focus={moved.current} value={mine.text} onChange={(text) => keep({ picked: [], text })} onSend={() => settle(mine)} />}
        <Choices list={[...new Set([...question.answers, YOURS])].map(parts)} picked={mine.picked} focus={moved.current && !open} onPick={pick} />
        <div className="relative flex min-h-11 flex-wrap items-center empty:hidden">
          {!open && field && <Field label="In your own words" action={forward} value={mine.text} onChange={(text) => keep({ picked: question.many ? mine.picked : [], text })} onSend={() => settle(mine)} onAway={() => { keep({ ...mine, text: "" }); setWriting(false) }} />}
          {!field && <button ref={swaps} type="button" onClick={() => setWriting(true)} className={cn(ROW, "w-auto flex-[1_1_10rem]")}><span className="grid size-6 shrink-0 place-items-center text-muted-foreground"><PencilLine className="size-4" /></span>Something else</button>}
          {!last && (open || !field) && <Button ref={swaps} variant="ghost" size="lg" onClick={() => sendAll(given)} className="ms-auto text-muted-foreground">You decide the rest</Button>}
        </div>
      </Body>
      <Wrong>{why}</Wrong>
      {question.many && !field && <Foot><Button size="lg" disabled={!mine.picked.length} onClick={() => settle(mine)} className="ms-auto px-3.5">{forward}</Button></Foot>}
    </Card>
  )
}
