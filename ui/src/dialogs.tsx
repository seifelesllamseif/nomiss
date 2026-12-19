// What opens over the canvas: a step, a phase, the project overview.
import { useEffect, useRef, useState } from "react"
import { annotate } from "rough-notation"
import { ArrowRight, BookOpen, Check, ChevronRight, FileText, Frame, History as HistoryIcon, Info, Link, Mic, Network, SkipForward, Star, Trash2, Undo2 } from "lucide-react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { diffWords } from "diff"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Stack } from "@/stack"
import { Tip } from "@/tip"
import { useDark } from "@/theme"
import ReaderCard from "@/components/pinui/ReaderCard"
import TaskCard from "@/components/pinui/TaskCard"
import LiquidVoice from "@/components/pinui/LiquidVoice"
import PromptComposer from "@/components/pinui/PromptComposer"
import Chips from "@/components/pinui/Chips"
import LiquidTabs from "@/components/pinui/LiquidTabs"
import ChatRoom from "@/components/pinui/ChatRoom"
import SelectionList from "@/components/pinui/SelectionList"
import { avatar } from "@/avatar"
import { cn } from "@/lib/utils"
import { StatusIcon } from "@/status"
import { DATA, P, STATUS, canWrite, write, linkTo, links, local, removeLocal, num, phaseById, phaseOf, settled, stage, stepById, statusOf, steps, written, type Status, type Step, type Version } from "@/data"

export type Tab = "decision" | "guidance" | "connections" | "history" | "details"
export type Open =
  | { kind: "step"; id: string; tab: Tab }
  | { kind: "phase"; id: string }
  | { kind: "overview" }
  | null

// The markdown view.mjs renders, styled from here: no stylesheet of its own.
// Each paragraph takes its direction from its own text, for Arabic notes.
const prose =
  "text-[15px] leading-7 text-foreground/90 *:[unicode-bidi:plaintext] [&_p]:mb-3 [&_p:last-child]:mb-0 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:ps-6 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:ps-6 [&_li]:my-1 [&_li]:ps-1 [&_b]:font-semibold [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:font-semibold [&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-sm [&_code]:break-words [&_pre]:mb-3 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-sm [&_a]:font-medium [&_a]:break-words [&_a]:text-info [&_a]:underline-offset-4 [&_a:hover]:underline"

// ==phrase== in a step is the one thing a scanning reader must not miss: drawn
// over by hand (rough-notation, as magicui's Highlighter) once it scrolls into view.
function Html({ html, className }: { html: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const marks = [...(ref.current?.querySelectorAll("mark") ?? [])]
    if (!marks.length) return
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const color = getComputedStyle(ref.current!).getPropertyValue("--mark").trim()
    const drawn: { remove(): void }[] = []
    const io = new IntersectionObserver((seen) => {
      for (const e of seen) if (e.isIntersecting) {
        io.unobserve(e.target)
        const a = annotate(e.target as HTMLElement, { type: "highlight", color, multiline: true, animate: !still, animationDuration: 600, padding: 2 })
        a.show(); drawn.push(a)
      }
    })
    marks.forEach((m) => io.observe(m))
    return () => { io.disconnect(); drawn.forEach((a) => a.remove()) }
  }, [html])
  return <div ref={ref} className={cn(prose, "[&_mark]:bg-transparent [&_mark]:text-inherit", className)} dangerouslySetInnerHTML={{ __html: html }} />
}
function Section({ title, children, tone }: { title: string; children: React.ReactNode; tone?: string }) {
  return (
    <section className={cn("grid gap-2.5", tone)}>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {children}
    </section>
  )
}
// Marker colours per guidance section, so risks and checks read at a glance.
const TONE: Record<string, string> = {
  Risks: "[&_li]:marker:text-warning",
  "Done when": "[&_li]:marker:text-success",
}
const Empty = ({ children }: { children: React.ReactNode }) => <p className="text-sm leading-6 text-muted-foreground">{children}</p>

// A step in a list: its status, phase number and title. Opens it.
function StepLink({ id, onOpen, detail }: { id: string; onOpen: (id: string) => void; detail?: string }) {
  const s = stepById.get(id)
  return (
    <button
      type="button"
      onClick={() => onOpen(s ? id : id.split("/")[0])}
      className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-sm leading-5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <StatusIcon status={s ? statusOf(s) : "unwritten"} className="mt-0.5" />
      <span className="min-w-0 flex-1">
        <span className="text-muted-foreground tabular-nums">{id.slice(0, 2)}</span> {s?.title ?? id.split("/")[1]}
        {detail && <span className="mt-0.5 line-clamp-2 block text-xs leading-5 text-muted-foreground">{detail}</span>}
      </span>
    </button>
  )
}

function Head({ icon, title, children }: { icon: React.ReactNode; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <DialogHeader className="gap-2 border-b px-6 pt-5 pb-5 pe-14">
      <div className="flex items-center gap-3">
        <span className="[&_svg]:size-6">{icon}</span>
        <DialogTitle className="min-w-0 text-2xl leading-8 font-semibold tracking-tight">{title}</DialogTitle>
      </div>
      {children && <DialogDescription render={<div />} className="flex flex-wrap items-center gap-2">{children}</DialogDescription>}
    </DialogHeader>
  )
}
// A plain scrolling column: the dialog has a fixed height, so this one scrolls.
const Body = ({ children, id }: { children: React.ReactNode; id: string }) => (
  <div key={id} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
    <div className="px-8 pt-6 pb-10">{children}</div>
  </div>
)

// A step opens like a settings dialog: side tabs on the left, one pane on the right.
const TABS: [Tab, string, typeof FileText][] = [
  ["decision", "Decision", FileText],
  ["guidance", "Guidance", BookOpen],
  ["connections", "Connections", Network],
  ["history", "History", HistoryIcon],
  ["details", "Details", Info],
]
const navItem = "flex h-auto w-full flex-none items-center justify-start gap-3 rounded-lg border-0 px-3 py-2.5 text-[15px] font-medium text-foreground/70 hover:bg-muted/60 hover:text-foreground data-active:bg-muted data-active:text-foreground data-active:shadow-none after:hidden [&_svg]:size-[18px]"

// A pane: a large title, then rows divided by lines.
function Pane({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="px-10 pt-12 pb-12">
      <div className="flex items-center justify-between gap-4 border-b pb-6">
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      <div className="divide-y">{children}</div>
    </div>
  )
}
// One row: a title (and a line of what it means) on the left, the value on the right.
function Row({ title, hint, children, stack }: { title: string; hint?: React.ReactNode; children: React.ReactNode; stack?: boolean }) {
  return (
    <section className={cn("py-6", stack ? "grid gap-3" : "flex flex-wrap items-start justify-between gap-x-10 gap-y-3")}>
      {title && <div className={cn("grid gap-1", !stack && "max-w-sm")}>
        <h3 className="text-[15px] font-semibold">{title}</h3>
        {hint && <p className="text-sm leading-6 text-muted-foreground">{hint}</p>}
      </div>}
      <div className={cn(!stack && "text-[15px] sm:text-right")}>{children}</div>
    </section>
  )
}
const HINTS: Record<string, string> = {
  "Depends on": "Decide these first: this step builds on them.",
  "Feeds back to": "What this step finds here sends work back to these.",
  "Needed by": "These steps build on this one.",
  "Fed by": "Findings in these steps can send work back here.",
}

// Versions come from git: each commit that changed the step's file.
const when = (v: Version) => (v.date ? new Date(v.date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "")
const labelOf = (v: Version) => (v.rev ? `${when(v)} · ${v.subject}` : "Not committed yet")

function VersionPick({ versions, value, onChange, label }: { versions: Version[]; value: number; onChange: (i: number) => void; label: string }) {
  const items = versions.map((v, i) => ({ value: String(i), label: labelOf(v) }))
  return (
    <Select items={items} value={String(value)} onValueChange={(v) => onChange(Number(v))}>
      <SelectTrigger aria-label={label} className="w-72 max-w-full bg-background"><SelectValue /></SelectTrigger>
      <SelectContent>{items.map((it) => <SelectItem key={it.value} value={it.value}>{it.label}</SelectItem>)}</SelectContent>
    </Select>
  )
}

function History({ versions }: { versions: Version[] }) {
  const [[a, b], setPair] = useState<[number, number]>([1, 0]) // [older, newer]; 0 is the newest
  if (versions.length < 2)
    return <Row title="One version so far" hint="Each committed change to this step's file shows here, so an old plan stays to compare against. Commit the map along with the work."><span /></Row>
  const parts = diffWords(versions[a].text, versions[b].text)
  return (
    <>
      <Row title="Compare" stack>
        <div className="grid gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <VersionPick label="Older version" versions={versions} value={a} onChange={(i) => setPair([i, b])} />
          <ArrowRight className="size-4 text-muted-foreground" />
          <VersionPick label="Newer version" versions={versions} value={b} onChange={(i) => setPair([a, i])} />
        </div>
        {a === b ? <Empty>The same version on both sides.</Empty> : (
          <div className="rounded-lg border bg-background p-4 text-sm leading-6 break-words whitespace-pre-wrap">
            {parts.map((d, i) => (
              <span key={i} className={cn(d.removed && "rounded-sm bg-destructive/15 text-destructive line-through", d.added && "rounded-sm bg-success/20")}>{d.value}</span>
            ))}
          </div>
        )}
        </div>
      </Row>
      {versions.map((v, i) => (
        <Row key={i} title={v.rev ? v.subject : "Not committed yet"} hint={v.rev ? `${when(v)} · ${v.rev}` : "Edits to the file that are newer than the last commit."}>
          {i === 0 ? <span className="text-sm text-muted-foreground">Latest</span>
            : <Button variant="outline" size="sm" onClick={() => setPair([i, 0])}>Compare with latest</Button>}
        </Row>
      ))}
    </>
  )
}

const TONE_OF: Partial<Record<Status, "red" | "orange" | "blue" | "gray" | "amber" | "violet" | "green">> = {
  done: "green", "in-progress": "blue", blocked: "red", missed: "orange", deferred: "violet", "not-started": "gray", "n/a": "gray",
}
// The step's ## Tasks as a checklist. Under `nomiss serve` a tick is written
// straight into the map file; elsewhere it is read-only.
function Tasks({ step }: { step: Step }) {
  const dark = useDark()
  const people = [...new Set(step.history.map((v) => v.author).filter((a): a is string => !!a))].map((name) => ({ name }))
  const status = statusOf(step)
  return (
    <TaskCard theme={dark ? "dark" : "light"} title="Tasks" people={people}
      status={{ name: STATUS[status], tone: TONE_OF[status] ?? "gray" }}
      subtasks={step.tasks!.map((t) => ({ label: t.text.replace(/\*\*|`/g, ""), done: t.done }))}
      readOnly={!canWrite || step.local}
      onToggle={(index, done) => {
        step.tasks![index].done = done // so the card reopens as ticked
        write("task", { id: step.id, index, done }).catch(() => location.reload()) // the file wins
      }} />
  )
}

// Speak a note; it is added under ## Notes in the step's map file, and the
// page reloads with it (the dialog reopens where it was).
function Dictate({ id, onClose }: { id: string; onClose: () => void }) {
  const dark = useDark()
  return (
    <div className="absolute inset-y-0 start-72 end-0 z-20 grid place-items-center bg-background/80 backdrop-blur-sm" onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), onClose())}>
      <div className="w-full max-w-xl">
        <LiquidVoice theme={dark ? "dark" : "light"} onCancel={onClose} onSend={(note) => write("note", { id, note }).catch(onClose)} />
      </div>
    </div>
  )
}

// A prompt for the user's own agent, which has the nomiss skill: copied, never sent.
const ASKS = [
  { id: "decide", label: "Decide it", placeholder: "Anything the agent should know first", verb: "Decide" },
  { id: "tasks", label: "Do the tasks", placeholder: "Which tasks, or all of them", verb: "Work through the Tasks of" },
  { id: "review", label: "Check it", placeholder: "What looks wrong to you", verb: "Check the recorded decision and evidence of" },
  { id: "done", label: "Is it done?", placeholder: "Anything you already know", verb: "Check against Done when, and set the status of" },
]
function Handoff({ step }: { step: Step }) {
  const dark = useDark()
  return (
    <PromptComposer theme={dark ? "dark" : "light"} actions={ASKS} sendLabel="Copy the prompt" sentLabel="Copied. Paste it to your agent."
      onSend={({ text, action }) => {
        const ask = ASKS.find((a) => a.id === action)
        navigator.clipboard.writeText([`Using nomiss: ${ask?.verb ?? "Look at"} the step "${step.title}" (${step.id}).`, "Read its blueprint step and map/" + step.id + ".md first.", text.trim()].filter(Boolean).join(" "))
      }} />
  )
}

// The whole guidance as one page to read, over the body of the step dialog.
function Reader({ step, onClose }: { step: Step; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const dark = useDark()
  const ph = phaseOf(step.id)
  const html = [["What breaks", step.story], ["Purpose", step.purpose], ...step.guide.filter(([k, v]) => v && k !== "From experience")]
    .map(([k, v]) => v && `<h3>${k}</h3>${v}`).join("")
  // Straight into the reader: the card is only the doorway it grows from.
  useEffect(() => { box.current?.querySelector<HTMLButtonElement>(".prc__open")?.click() }, [])
  return (
    <div ref={box} className="absolute inset-y-0 start-72 end-0 z-20">
      <ReaderCard fill theme={dark ? "dark" : "light"} title={step.title} kicker={`${num(ph.num)} ${ph.title} · Guidance v${step.version ?? 1}`}
        excerpt={step.story.replace(/<[^>]+>/g, "")} html={html}
        onOpenChange={(open) => { if (!open) setTimeout(onClose, 450) }} />
    </div>
  )
}

function StepView({ step, tab, onTab, onOpen }: { step: Step; tab: Tab; onTab: (t: Tab) => void; onOpen: (id: string) => void }) {
  const ph = phaseOf(step.id)
  const p = step.project
  const [copied, setCopied] = useState("")
  const copy = async () => {
    try { await navigator.clipboard.writeText(linkTo(step.id)); setCopied("Copied") } catch { setCopied("Copy failed") }
    setTimeout(() => setCopied(""), 1200)
  }
  const conns = links(step).filter(([, ids]) => ids.length)
  const [reading, setReading] = useState(false)
  const [talking, setTalking] = useState(false)
  const readGuide = <Button variant="outline" onClick={() => onTab("guidance")}>Read the guidance</Button>
  const counts: Partial<Record<Tab, number>> = { connections: conns.reduce((n, [, ids]) => n + ids.length, 0), history: step.history.length > 1 ? step.history.length : 0 }
  const facts = [
    P && ["Status", "Where this project stands on it.", <span key="s" className="inline-flex items-center gap-2"><StatusIcon status={step.status} />{STATUS[step.status]}</span>],
    ["Phase", "The part of the lifecycle it belongs to.", <button key="p" type="button" onClick={() => onOpen(ph.id)} className="underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">{num(ph.num)} {ph.title}</button>],
    step.key && ["Key decision", "Shapes the rest of the project.", "Yes"],
    step.changeability && ["Change later", "How painful it is to change once built.", <span key="c" className={cn("capitalize", step.changeability === "hard" && "font-medium text-warning")}>{step.changeability}</span>],
    step.ongoing && ["Ongoing", "Set up once, then keeps running after it is done.", "Yes"],
    step.written && ["Guidance version", step.stale ? `This project decided against an older version (${step.stale.replace(/[()]/g, "")}).` : "The version of the guidance in the blueprint.", `v${step.version ?? 1}`],
  ].filter(Boolean) as [string, string, React.ReactNode][]
  return (
    <Tabs value={tab} onValueChange={(v) => onTab(v as Tab)} orientation="vertical" className="relative flex h-full min-h-0 flex-row gap-0">
      {reading && <Reader step={step} onClose={() => setReading(false)} />}
      {talking && <Dictate id={step.id} onClose={() => setTalking(false)} />}
      <nav className="flex w-72 shrink-0 flex-col gap-6 overflow-y-auto border-e bg-popover px-4 pt-6 pb-4">
        <DialogHeader className="gap-1 px-3">
          <div className="flex items-start gap-2.5">
            <StatusIcon status={statusOf(step)} className="mt-1 size-5" />
            <DialogTitle className="text-lg leading-7 font-semibold">
              {step.title}
              {step.key && <Star aria-label="Key decision" className="ms-1.5 inline size-4 fill-current align-[-2px] text-muted-foreground" />}
            </DialogTitle>
          </div>
          <DialogDescription render={<div />} className="grid justify-items-start ps-7.5 text-sm leading-6 text-muted-foreground">
            <button type="button" onClick={() => onOpen(ph.id)} className="rounded-sm text-start underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">{num(ph.num)} {ph.title}</button>
          </DialogDescription>
        </DialogHeader>
        <TabsList className="h-auto w-full flex-col items-stretch gap-1 bg-transparent p-0">
          {TABS.map(([v, label, Icon]) => (
            <TabsTrigger key={v} value={v} className={navItem}><Icon />{label}{(counts[v] ?? 0) > 0 && <span className="ms-auto text-xs text-muted-foreground tabular-nums">{counts[v]}</span>}</TabsTrigger>
          ))}
        </TabsList>
        <div className="mt-auto grid gap-1">
          <button type="button" onClick={() => onOpen(ph.id)} className={navItem}><Frame />Open phase</button>
          <button type="button" onClick={copy} className={navItem}>{copied === "Copied" ? <Check /> : <Link />}{copied || "Copy link"}</button>
          <button type="button" onClick={() => removeLocal(step.id)} className={navItem}><Trash2 />{step.local ? "Delete step" : "Hide in this browser"}</button>
        </div>
      </nav>
      <div key={tab} className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain bg-muted/40">
        <TabsContent value="decision">
          <Pane title="Decision" action={canWrite && p && !step.local && <Tip label="Dictate a note"><Button variant="ghost" size="icon" aria-label="Dictate a note" onClick={() => setTalking(true)}><Mic /></Button></Tip>}>
            {p?.sections.length ? <>
              {/* The decision itself leads, large: the rest is detail. */}
              {p.sections.filter(([k]) => k === "Decision").map(([k, v]) => (
                <Row key={k} title="" stack><Html html={v} className="text-lg leading-8 text-foreground [&_p:first-child]:text-xl [&_p:first-child]:leading-9 [&_p:first-child]:font-medium" /></Row>
              ))}
              {step.stack.length > 0 && <Row title="Stack" stack><Stack names={step.stack} /></Row>}
              {p.sections.filter(([k]) => k !== "Decision").map(([k, v]) => k === "Tasks" && step.tasks?.length
                ? <Row key={k} title="" stack><Tasks step={step} /></Row>
                : <Row key={k} title={k} stack><Html html={v} /></Row>)}
              {step.gaps.map((g) => <Row key={g} title="Evidence missing" hint={g}><span /></Row>)}
              {/* Done or not, a decision made against older guidance is worth a second look. */}
              {step.stale && (
                <Row title="" stack>
                  <p className="text-sm leading-6 text-muted-foreground">
                    Decided against guidance version {step.stale.match(/v(\d+)/)?.[1] ?? "?"}; it is at version {step.version ?? "?"} now.{" "}
                    <button type="button" onClick={() => onTab("guidance")} className="font-medium text-foreground underline-offset-4 hover:underline">Read what changed</button>
                  </p>
                </Row>
              )}
              <Row title="Hand it to your agent" hint="Pick what to ask, add anything it should know, and the prompt is copied for your agent." stack><Handoff step={step} /></Row>
            </> : (
              step.local ? (
                <Row title="Added by you" hint="This step lives in this browser only. To share it, write it into the map as a file, and the agent will keep it."><span /></Row>
              ) : <Row
                title={P ? "Not decided yet" : "No project here"}
                hint={!P ? "This is the blueprint on its own." : step.status === "missed" ? <><bdi>{P.name}</bdi> is already at phase {P.stage}. Decide it, defer it or mark it n/a, with a reason.</> : "The guidance says what to decide and what done looks like."}
              >
                {readGuide}
              </Row>
            )}
          </Pane>
        </TabsContent>
        <TabsContent value="guidance">
          <Pane title="Guidance" action={step.written && <Tip label="Read it all, without the rest"><Button variant="ghost" size="icon" aria-label="Read it all" onClick={() => setReading(true)}><BookOpen /></Button></Tip>}>
            {!step.written ? <Row title="Not written yet" hint="This step has no guidance in the blueprint yet."><span /></Row> : <>
              {step.story && <Row title="What breaks" stack><Html html={step.story} /></Row>}
              {step.purpose && <Row title="Purpose" stack><Html html={step.purpose} /></Row>}
              {step.guide.map(([k, v]) => (v || k === "From experience") && (
                <Row key={k} title={k} stack>
                  {v ? <Html html={v} className={TONE[k]} /> : <Empty>Nothing yet. Real incidents and near misses go here, in your own words.</Empty>}
                </Row>
              ))}
            </>}
          </Pane>
        </TabsContent>
        <TabsContent value="connections">
          <Pane title="Connections">
            {conns.length ? conns.map(([label, ids]) => (
              <Row key={label} title={label} hint={HINTS[label]}>
                <div className="-mx-2 grid min-w-64 text-left">{ids.map((id) => <StepLink key={id} id={id} onOpen={onOpen} />)}</div>
              </Row>
            )) : <Row title="None" hint="This step stands on its own."><span /></Row>}
          </Pane>
        </TabsContent>
        <TabsContent value="history">
          <Pane title="History"><History key={step.id} versions={step.history} /></Pane>
        </TabsContent>
        <TabsContent value="details">
          <Pane title="Details">
            {facts.map(([k, hint, v]) => <Row key={k} title={k} hint={hint}>{v}</Row>)}
          </Pane>
        </TabsContent>
      </div>
    </Tabs>
  )
}

function PhaseView({ id, onOpen }: { id: string; onOpen: (id: string) => void }) {
  const ph = phaseById.get(id)!
  const { written: w, settled: n } = settled(ph)
  const dark = useDark()
  const [only, setOnly] = useState<string | null>(null)
  const kinds = [...new Set(ph.items.map(statusOf))]
  const shown = ph.items.filter((s) => !only || statusOf(s) === only)
  return (
    <>
      <Head
        icon={<Frame className="text-muted-foreground" />}
        title={ph.title}
      >
        <span className="text-sm text-muted-foreground">
          Phase {ph.num} of {DATA.phases.length} · {ph.skipped != null ? `Skipped${ph.skipped ? ": " + ph.skipped : ""}` : ph.later ? "Not in v1: the map is engineering only" : P ? `${n} of ${w} settled` : `${w} of ${ph.items.length} written`}
          {P && ph.num === P.stage && <> · <span className="text-foreground">{P.name ? <bdi>{P.name}</bdi> : "The project"} is here</span></>}
        </span>
      </Head>
      <Body id={id}>
        <div className="grid gap-6">
          <Section title={`Steps (${ph.items.length})`}>
            {kinds.length > 1 && <div className="-ms-2"><Chips theme={dark ? "dark" : "light"} value={only} onChange={setOnly}
              items={kinds.map((k) => ({ id: k, label: STATUS[k], icon: <StatusIcon status={k} />, count: ph.items.filter((s) => statusOf(s) === k).length }))} /></div>}
            <div className="-mx-2 grid">{shown.map((s) => <StepLink key={s.id} id={s.id} onOpen={onOpen} />)}</div>
          </Section>
          <Section title="About this phase">{ph.body ? <Html html={ph.body} /> : <Empty>Not written yet.</Empty>}</Section>
          <div className="flex flex-wrap items-center gap-1">
            {canWrite && !ph.mine && !ph.later && <Skip id={ph.id} skipped={ph.skipped != null} />}
            <Button variant="ghost" className="-ms-2.5 text-muted-foreground" onClick={() => removeLocal(ph.id)}>
              <Trash2 />{local.phases.some((p) => p.id === ph.id) ? "Delete phase" : "Hide phase in this browser"}
            </Button>
          </div>
        </div>
      </Body>
    </>
  )
}

// Skipping writes map/<phase>/_phase.md, so the check and the agent see it.
function Skip({ id, skipped }: { id: string; skipped: boolean }) {
  const [asking, setAsking] = useState(false)
  const [reason, setReason] = useState("")
  if (skipped) return <Button variant="ghost" className="-ms-2.5 text-muted-foreground" onClick={() => write("skip", { phase: id, reason: null })}><Undo2 />Bring back</Button>
  if (!asking) return <Button variant="ghost" className="-ms-2.5 text-muted-foreground" onClick={() => setAsking(true)}><SkipForward />Skip this phase</Button>
  return (
    <form className="flex w-full gap-2" onSubmit={(e) => { e.preventDefault(); if (reason.trim()) write("skip", { phase: id, reason: reason.trim() }) }}>
      <Input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why it does not matter here" onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), setAsking(false))} />
      <Button type="submit" disabled={!reason.trim()}>Skip</Button>
    </form>
  )
}

const PARTS: [string, Status, Status[], string][] = [
  ["Done", "done", ["done"], "bg-success"],
  ["In progress", "in-progress", ["in-progress"], "bg-info"],
  ["Missed or behind", "missed", ["missed"], "bg-warning"],
  ["Blocked", "blocked", ["blocked"], "bg-destructive"],
  ["Deferred or n/a", "deferred", ["deferred", "n/a"], "bg-muted-foreground/50"],
  ["Not started", "not-started", ["not-started"], "bg-transparent"],
]

// Everyone who changed a map file (git authors), busiest first.
const WEEK = 7 * 24 * 3600e3
function authors() {
  const by = new Map<string, { n: number; at: number; last: string }>()
  for (const s of steps) for (const v of s.history) if (v.author) {
    const at = v.date ? Date.parse(v.date) : Date.now(), a = by.get(v.author) ?? { n: 0, at: 0, last: s.id }
    by.set(v.author, { n: a.n + 1, at: Math.max(a.at, at), last: at >= a.at ? s.id : a.last })
  }
  return [...by].sort((a, b) => b[1].n - a[1].n).map(([name, a]) => ({
    id: name, name, src: avatar(name).src, last: a.last, active: Date.now() - a.at < WEEK,
    caption: `${a.n} change${a.n === 1 ? "" : "s"} · last: ${stepById.get(a.last)?.title}`,
  }))
}
// One colour per phase, round the hue wheel, as the list wants hex.
const hex = (h: number, s: number, l: number) => {
  const f = (n: number) => { const k = (n + h / 30) % 12, c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(c * 255).toString(16).padStart(2, "0") }
  return `#${f(0)}${f(8)}${f(4)}`
}
const PHASE_ITEMS = DATA.phases.map((ph, i) => {
  const h = (i * 360) / DATA.phases.length
  return { label: `${num(ph.num)} ${ph.title}`, accent: hex(h, 0.85, 0.72), dark: hex(h, 0.5, 0.25), activeText: hex(h, 0.6, 0.12) }
})

function Overview({ onOpen }: { onOpen: (id: string) => void }) {
  const parts = PARTS.map(([label, icon, list, tone]) => ({ label, icon, tone, n: written.filter((s) => list.includes(s.status)).length }))
  const missed = steps.filter((s) => s.status === "missed")
  const stale = steps.filter((s) => s.stale)
  const gaps = steps.filter((s) => s.gaps.length)
  const keys = steps.filter((s) => s.key)
  const stackAll = [...new Map(steps.flatMap((s) => s.stack).map((n) => [n.toLowerCase(), n])).values()]
  const dark = useDark()
  const theme = dark ? "dark" : "light"
  const row = (s: Step, subtitle?: string) => ({ id: s.id, title: s.title, subtitle: subtitle ?? phaseOf(s.id).title, time: num(phaseOf(s.id).num) })
  const attention = [
    { id: "missed", label: `Missed ${missed.length}`, items: missed.map((s) => row(s)) },
    { id: "stale", label: `Changed ${stale.length}`, items: stale.map((s) => row(s, s.stale?.replace(/[()]/g, ""))) },
    { id: "gaps", label: `Gaps ${gaps.length}`, items: gaps.map((s) => row(s, s.gaps.join(" · "))) },
  ]
  const people = authors()
  return (
    <>
      <Head icon={<Logo />} title={<bdi>{P?.name ?? "nomiss"}</bdi>}>
        <span className="text-sm text-muted-foreground">
          {P ? (stage ? `Phase ${P.stage} of ${DATA.phases.length} · ${stage.title}` : "Not started") : `The blueprint: ${DATA.phases.length} phases, ${written.length} of ${steps.length} steps written`}
        </span>
      </Head>
      <Body id="overview">
        <div className="grid gap-6">
          {P?.about && (
            <Collapsible>
              <CollapsibleTrigger className="group/about flex items-center gap-1.5 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                About this project<ChevronRight className="size-4 text-muted-foreground transition-transform group-data-panel-open/about:rotate-90" />
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-2.5"><Html html={P.about} /></CollapsibleContent>
            </Collapsible>
          )}
          {stackAll.length > 0 && <Section title="Stack"><Stack names={stackAll} /></Section>}
          {P && (
            <Section title="Progress">
              <div role="img" aria-label={parts.map((p) => `${p.n} ${p.label}`).join(", ")} className="flex h-2 overflow-hidden rounded-full bg-muted">
                {parts.filter((p) => p.n).map((p) => <span key={p.label} className={p.tone} style={{ width: `${(p.n / written.length) * 100}%` }} />)}
              </div>
              <dl className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
                {[...parts.filter((p) => p.n || p.icon === "missed").map((p) => [p.label, p.n, <StatusIcon key="i" status={p.icon} />] as const),
                  ["Planned, not written", steps.length - written.length, <StatusIcon key="i" status="unwritten" />] as const,
                ].map(([label, n, icon]) => (
                  <div key={label} className="flex h-8 items-center gap-2.5 text-base">
                    {icon}
                    <dt className="flex-1">{label}</dt>
                    <dd className="text-muted-foreground tabular-nums">{n}</dd>
                  </div>
                ))}
              </dl>
            </Section>
          )}
          {P && (
            <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_18.75rem]">
              <Section title="Needs attention">
                <LiquidTabs theme={theme} tabs={attention} rows={5} emptyText="Nothing here." onSelect={(item) => onOpen(item.id)} />
              </Section>
              {people.length > 0 && (
                <Section title="People on this map">
                  <ChatRoom theme={theme} rows={2} title="People on this map" people={people} onPick={(id) => onOpen(people.find((p) => p.id === id)!.last)} />
                </Section>
              )}
            </div>
          )}
          <Section title="Phases">
            <SelectionList theme={theme} label="Phases" items={PHASE_ITEMS} defaultValue={stage ? DATA.phases.indexOf(stage) : null}
              onChange={(i) => i !== null && setTimeout(() => onOpen(DATA.phases[i].id), 350)} />
          </Section>
          {keys.length > 0 && (
            <Section title={`Key decisions (${keys.length})`}>
              <div className="-mx-2 grid">{keys.map((s) => <StepLink key={s.id} id={s.id} onOpen={onOpen} detail={s.gist} />)}</div>
            </Section>
          )}
        </div>
      </Body>
    </>
  )
}

export function Details({ open, onClose, onOpen, onTab }: {
  open: Open
  onClose: () => void
  onOpen: (id: string) => void
  onTab: (t: Tab) => void
}) {
  const step = open?.kind === "step" ? stepById.get(open.id) : undefined
  const popup = useRef<HTMLDivElement>(null)
  return (
    <Dialog open={!!open} onOpenChange={(o) => !o && onClose()}>
      {/* Focus the dialog itself, not its first link: Tab still walks in. */}
      <DialogContent ref={popup} initialFocus={popup} className={cn("flex h-[min(90vh,60rem)] flex-col gap-0 overflow-hidden p-0", "rounded-2xl", step ? "sm:max-w-[min(72rem,94vw)]" : "sm:max-w-[min(60rem,94vw)]")}>
        {step && open?.kind === "step" && <StepView step={step} tab={open.tab} onTab={onTab} onOpen={onOpen} />}
        {open?.kind === "phase" && <PhaseView id={open.id} onOpen={onOpen} />}
        {open?.kind === "overview" && <Overview onOpen={onOpen} />}
      </DialogContent>
    </Dialog>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.3" className={cn("size-4.5", className)}>
      <circle cx="4" cy="4" r="2" /><circle cx="14" cy="4" r="2" /><circle cx="4" cy="14" r="2" /><circle cx="14" cy="14" r="2" />
      <path d="M6 4h6M4 6v6M14 6v6M6 14h6" />
    </svg>
  )
}
