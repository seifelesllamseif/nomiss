import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, CircleEllipsis } from "lucide-react"
import { BookOpen, CircleAlert, FileText, Frame, History as HistoryIcon, Info, Link, ListChecks, Mic, Network, PencilLine, SkipForward, Smile, Star, Trash2, Undo2, Users, Zap } from "@/icons"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsIndicator, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Stack, ToolIcons, toolNames, Tools } from "@/stack"
import { Tip } from "@/tip"
import { useDark } from "@/theme"
import LiquidVoice from "@/components/pinui/LiquidVoice"
import { Face, Person, signed } from "@/avatar"
import { cn, compare, plural, stamped, stored } from "@/lib/utils"
import { Say } from "@/ask"
import { ForNow } from "@/later"
import { Switch } from "@/settings"
import { Past, Skills } from "@/past"
import { Who } from "@/invite"
import { StartHere } from "@/run"
import { play } from "@/sound"
import { StatusIcon } from "@/status"
import { Copied, More, Roll, Slide, TURNS } from "@/swap"
import { mascot } from "@/mascot"
import { grows, shows, still, swaps, unfolds } from "@/motion"
import { DATA, LOOK_BACK, OPEN, P, STATUS, canEdit, canWrite, guest, press, write, linkTo, links, isLocal, removeLocal, nowOf, num, phaseById, phaseOf, reached, settled, stage, stepById, statusOf, steps, waiting, waitsFor, written, type Phase, type Status, type Step, type Version } from "@/data"

export type Tab = "decision" | "guidance" | "connections" | "history" | "details"
export type Open =
  | { kind: "step"; id: string; tab: Tab }
  | { kind: "phase"; id: string; tab?: string }
  | { kind: "overview"; tab?: string; /** Whose deeds the people's tab shows, for one of them. */ who?: string }
  | null

const prose =
  "wrap-anywhere text-[15px] leading-7 text-foreground/90 *:[unicode-bidi:plaintext] [&_p]:mb-3 [&_p:last-child]:mb-0 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:ps-6 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:ps-6 [&_li]:my-1 [&_li]:ps-1 [&_b]:font-semibold [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:font-semibold [&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-sm [&_pre]:mb-3 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-sm [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:decoration-foreground/40 [&_a:hover]:decoration-foreground [&_a]:underline-offset-4 [&_a:hover]:underline"

/** Goes over each marked phrase like a highlighter in the hand, once it comes into view: there and back on every line, never quite straight. */
function highlight(host: HTMLElement) {
  const marks = host.querySelectorAll("mark"), seen = new Set<Element>()
  if (!marks.length) return
  const make = (tag: string, into: Element) => into.appendChild(document.createElementNS("http://www.w3.org/2000/svg", tag)) as SVGElement
  const sheet = make("svg", host)
  sheet.setAttribute("class", "strokes")
  const draw = (mark: Element, ms = 0) => {
    // The dialog may still be growing, and what is measured with it.
    const box = host.getBoundingClientRect(), k = host.offsetWidth / box.width, n = mark.textContent!.length
    const both = [...mark.getClientRects()].flatMap((r) => [{ r, from: r.left, to: r.right }, { r, from: r.right, to: r.left }])
    both.forEach(({ r, from, to }, i) => {
      // Crooked in the same way each time the same phrase is drawn, as when the window changes its size.
      const off = (by: number) => Math.sin(n + i * 5 + by) * 2.5
      const x = (at: number, by: number) => (at - box.left) * k + off(by), y = (by: number) => ((r.top + r.bottom) / 2 - box.top) * k + off(by)
      const stroke = make("path", sheet)
      stroke.setAttribute("d", `M${x(from, 1)} ${y(2)}Q${x((from + to) / 2, 0)} ${y(3) + off(3)} ${x(to, 4)} ${y(5)}`)
      stroke.setAttribute("pathLength", "1")
      stroke.style.strokeWidth = `${r.height * k * 0.95}px`
      stroke.animate({ strokeDashoffset: [1, 0] }, { duration: ms / both.length, delay: (i * ms) / both.length, fill: "backwards" })
    })
  }
  const looks = new IntersectionObserver((all) => all.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting || seen.has(target)) return
    seen.add(target)
    draw(target, still() ? 0 : 600)
  }))
  marks.forEach((m) => looks.observe(m))
  const fits = new ResizeObserver(() => { sheet.replaceChildren(); seen.forEach((m) => draw(m)) })
  fits.observe(host)
  return () => { looks.disconnect(); fits.disconnect(); sheet.remove() }
}
export function Html({ html, className, by }: { html: string; className?: string; /** The step whose notes these are: each says who wrote it. */ by?: Step }) {
  const ref = useRef<HTMLDivElement>(null), [people, setPeople] = useState<[at: Element, name: string][]>([])
  // A step id in the text reads as the step's title; one this map does not have stays plain text.
  useEffect(() => {
    for (const a of ref.current?.querySelectorAll<HTMLAnchorElement>("a[data-step]") ?? []) {
      const s = stepById.get(a.dataset.step!)
      if (s) { a.textContent = s.title; a.title = `Open ${s.title}` } else a.replaceWith(a.dataset.step!)
    }
  }, [html])
  useEffect(() => highlight(ref.current!), [html])
  useLayoutEffect(() => {
    if (by) setPeople([...ref.current!.querySelectorAll("li")].flatMap((li) => {
      const words = [...(li.querySelector("p") ?? li).childNodes].find((n) => n instanceof Text && n.data.trim()) as Text | undefined, said = words && signed(words.data, by)
      if (!said) return []
      const at = document.createElement("span")
      words.before(at)
      words.data = said[1]
      return [[at, said[0]]]
    }))
  }, [html])
  return <>
    <div ref={ref} className={cn(prose, "relative isolate [&_mark]:bg-transparent [&_mark]:text-inherit [&_mark_code]:bg-transparent", className)} dangerouslySetInnerHTML={{ __html: html }} />
    {people.map(([at, name], i) => createPortal(<Person name={name} className="[&_img]:mt-1 leading-7" />, at, String(i)))}
  </>
}
/** Its first paragraph, sentence by sentence, and what comes after that. */
function sentences(html: string): [said: string[], rest: string] {
  const [first = ""] = /^<p>[^]*?<\/p>/.exec(html) ?? [], said: string[] = []
  for (const part of first.slice(3, -4).split(/(?<=[.!?\u061f]\)?)(?<!\b(?:e\.g|i\.e|vs)\.)\s+(?![a-z])/)) {
    const last = said.at(-1)
    // Not one that is only a few letters, nor in the middle of bold words or a link.
    if (last !== undefined && (last.length < 20 || last.split(/<\w/).length !== last.split("</").length)) said[said.length - 1] = `${last} ${part}`
    else said.push(part)
  }
  return [said, html.slice(first.length)]
}
/** A decision to skim: its first sentence, then a point for each of the others where an agent wrote them all in one block. */
function pointed(html: string) {
  const [[lead, ...more], rest] = sentences(html)
  return lead ? `<p>${lead}</p>${more.length > 1 ? `<ul>${more.map((s) => `<li>${s}</li>`).join("")}</ul>` : more.map((s) => `<p>${s}</p>`).join("")}${rest}` : html
}
const TONE: Record<string, string> = {
  Risks: "[&_li]:marker:text-warning",
  "Done when": "[&_li]:marker:text-success",
}
export const Empty = ({ children }: { children: React.ReactNode }) => <p className="text-sm leading-6 text-muted-foreground">{children}</p>

export function StepLink({ id, onOpen, detail }: { id: string; onOpen: (id: string) => void; detail?: string }) {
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
        {detail && <span className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted-foreground">{detail}</span>}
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
const Body = ({ children, id }: { children: React.ReactNode; id: string }) => (
  <div key={id} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
    <div className="px-8 pt-6 pb-10">{children}</div>
  </div>
)

const TABS: [Tab, string, typeof FileText][] = [
  ["decision", "Decision", FileText],
  ["guidance", "Guidance", BookOpen],
  ["connections", "Connections", Network],
  ["history", "History", HistoryIcon],
  ["details", "Details", Info],
]
const navItem = "max-sm:w-auto max-sm:shrink-0 max-sm:py-2 flex h-auto w-full flex-none items-center justify-start gap-3 rounded-lg border-0 px-3 py-2.5 text-[15px] font-medium text-foreground/70 hover:bg-muted/60 hover:text-foreground data-active:bg-transparent dark:data-active:bg-transparent data-active:text-foreground data-active:shadow-none after:hidden [&_svg]:size-[18px]"

/** What the dialog shows of a step, a phase or the project. Each tab's pane: its title, what it holds, and what can be done there. */
type Page = {
  kind: string; id: string; icon: React.ReactNode; title: React.ReactNode; sub: React.ReactNode; foot?: React.ReactNode
  tabs: [value: string, label: string, icon: typeof FileText, count: number][]
  panes: Record<string, [title: string, body: React.ReactNode, action?: React.ReactNode]>
}

/** Looked up now and then: at the bottom, away from what is worked with. */
const ASIDE = ["history", "details", "about", "people"]

/** One frame for all of them, which stays: only the words that differ go and come. */
function Side({ kind, id, icon, title, sub, foot, tabs, panes, tab: asked, onTab }: Page & { tab?: string; onTab: (t: string) => void }) {
  const tab = asked && panes[asked] ? asked : tabs[0][0], [head, body, action] = panes[tab], aside = tabs.find(([v]) => ASIDE.includes(v))?.[0]
  return (
    <Tabs value={tab} onValueChange={onTab} orientation="vertical" className="relative flex min-h-0 flex-1 flex-row gap-0 max-sm:flex-col">
      <nav className="flex w-72 shrink-0 flex-col gap-6 overflow-y-auto border-e bg-popover px-4 pt-6 pb-4 max-sm:w-full max-sm:gap-3 max-sm:overflow-visible max-sm:border-e-0 max-sm:border-b max-sm:px-2 max-sm:pt-4 max-sm:pb-2">
        <div ref={grows}>
          <DialogHeader key={id} ref={swaps} className="gap-1 px-3">
            <div className="flex items-start gap-2.5 [&>svg]:mt-1 [&>svg]:size-5 [&>svg]:shrink-0">
              {icon}
              <DialogTitle className="text-lg leading-7 font-semibold wrap-anywhere">{title}</DialogTitle>
            </div>
            <DialogDescription render={<div />} className="ps-7.5 text-sm leading-6 text-muted-foreground">{sub}</DialogDescription>
          </DialogHeader>
        </div>
        <TabsList className="relative isolate h-auto w-full flex-[1_0_auto] flex-col items-stretch bg-transparent p-0 max-sm:flex-none max-sm:flex-row max-sm:justify-start max-sm:overflow-x-auto">
          <div key={kind} ref={swaps} className="flex flex-1 flex-col gap-1 max-sm:flex-row">{tabs.map(([v, label, Icon, n]) => (
            <TabsTrigger key={v} value={v} className={cn(navItem, v === aside && "sm:mt-auto")}><Icon />{label}{n > 0 && <span className="ms-auto text-xs text-muted-foreground tabular-nums">{n}</span>}</TabsTrigger>
          ))}</div>
          <TabsIndicator />
        </TabsList>
        {foot && <div key={kind} ref={swaps} className="grid gap-1 max-sm:flex max-sm:overflow-x-auto sm:-mt-5">{foot}</div>}
      </nav>
      <div className="relative min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain bg-muted/40 px-10 pt-12 pb-12 max-sm:px-5 max-sm:pt-6">
        <div ref={grows} className="@container border-b pb-6">
          <header key={head} ref={swaps} className="relative flex flex-wrap items-center gap-x-2 gap-y-3"><h2 className="me-auto text-2xl font-semibold tracking-tight">{head}</h2>{action}</header>
        </div>
        <TabsContent key={id + tab + head} ref={swaps} value={tab}><div ref={unfolds} className="divide-y">{body}</div></TabsContent>
      </div>
    </Tabs>
  )
}
/** What is there to look up is shut at first. The rest is what the step says and what is to be done. */
const SHUT = ["Compare", "Evidence", "Notes", "Rationale", "For the blueprint", "Skills", "Tools and websites", "Purpose", "Risks", "Deliverables", "Done when", "From experience"], FOLDS = "nomiss-folds"
/** Opens the section someone just wrote in, which may be shut, once what they wrote is in it. */
const wrote = (title: string) => setTimeout(() => dispatchEvent(new CustomEvent("nomiss-wrote", { detail: title })))
/** A section with its title. One that is stacked folds, and is as the person left it in every step; `open` is how it is at first where that is not kept. */
export function Row({ title, hint, children, stack, count, open }: { title: string; hint?: React.ReactNode; children: React.ReactNode; stack?: boolean; count?: React.ReactNode; open?: boolean }) {
  const [shown, setShown] = useState<boolean>(() => open ?? stored(FOLDS)[title] ?? !SHUT.includes(title))
  const fold = (to: boolean) => { setShown(to); if (open === undefined) localStorage.setItem(FOLDS, JSON.stringify({ ...stored(FOLDS), [title]: to })) }
  useEffect(() => {
    const show = (e: Event) => { if ((e as CustomEvent<string>).detail === title) setShown(true) }
    addEventListener("nomiss-wrote", show)
    return () => removeEventListener("nomiss-wrote", show)
  }, [title])
  if (stack && title) return (
    <Collapsible ref={unfolds} open={shown} onOpenChange={fold} render={<section />} className="scroll-mb-4">
      <h3><CollapsibleTrigger className="group/part flex w-full items-center gap-2.5 rounded-lg py-5 text-start text-[15px] leading-6 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <span className="min-w-0 truncate">{title}</span>{hint}
        <span className="text-[13px] font-normal whitespace-nowrap text-muted-foreground tabular-nums">{count}</span>
        <ChevronDown aria-hidden className={cn(TURNS, "ms-auto text-muted-foreground group-hover/part:text-foreground")} />
      </CollapsibleTrigger></h3>
      {/* Room at its sides for what stands out there, such as the ring of what has the focus. */}
      <CollapsibleContent onTransitionEnd={shows} className="-mx-3 px-3"><div className="pb-6">{children}</div></CollapsibleContent>
    </Collapsible>
  )
  return (
    <section ref={unfolds} className={cn("py-6", stack ? "grid grid-cols-1 gap-3" : "flex flex-wrap items-start justify-between gap-x-10 gap-y-3")}>
      {(title || hint) && <div className={cn("grid gap-1", !stack && "max-w-sm")}>
        {title && <h3 className="text-[15px] font-semibold">{title}</h3>}
        {hint && <p className="text-sm leading-6 text-muted-foreground">{hint}</p>}
      </div>}
      <div className={cn(!stack && "text-[15px] sm:text-right")}>{children}</div>
    </section>
  )
}
const when = (v: Version) => (v.date ? new Date(v.date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "")
const labelOf = (v: Version) => (v.rev ? `${when(v)} / ${v.subject}` : "Not committed yet")

function VersionPick({ versions, value, onChange, label }: { versions: Version[]; value: number; onChange: (i: number) => void; label: string }) {
  const items = versions.map((v, i) => ({ value: String(i), label: labelOf(v) }))
  return (
    <Select items={items} value={String(value)} onValueChange={(v) => onChange(Number(v))}>
      <SelectTrigger aria-label={label} className="w-72 max-w-full bg-background"><SelectValue /></SelectTrigger>
      <SelectContent>{items.map((it) => <SelectItem key={it.value} value={it.value}>{it.label}</SelectItem>)}</SelectContent>
    </Select>
  )
}

/** What one version says and the other does not, each time with a little of what is around it. */
function Changes({ old, now }: { old: Version; now: Version }) {
  const parts = useMemo(() => compare(old.text, now.text), [old, now]), last = parts.length - 1, NEAR = 160
  if (!last && !parts[0].sign) return <Empty>The same in both.</Empty>
  const near = (text: string, i: number) => text.length < NEAR * 2.5 ? text : `${i ? text.slice(0, NEAR).replace(/\S*$/, "") : ""}…${i < last ? text.slice(-NEAR).replace(/^\S*/, "") : ""}`
  return (
    <div className="rounded-lg border bg-background p-4 text-sm leading-6 break-words whitespace-pre-wrap">
      {parts.map((d, i) => (
        <span key={i} className={["rounded-sm bg-destructive/15 text-destructive line-through", "text-muted-foreground", "rounded-sm bg-success/20"][d.sign + 1]}>{d.sign ? d.text : near(i ? d.text : d.text.replace(/^---\n[^]*?\n---\n+/, ""), i)}</span>
      ))}
    </div>
  )
}
const by = (v: Version) => v.rev ? <span className="flex flex-wrap items-center gap-x-3 gap-y-1">{v.author && <Person name={v.author} className="text-foreground" />}<span className="tabular-nums">{when(v)}</span><span className="font-mono text-xs">{v.rev}</span></span> : undefined

function History({ versions }: { versions: Version[] }) {
  const [[a, b], setPair] = useState<[number, number]>([1, 0])
  if (versions.length < 2)
    return <Row title="One version so far" hint={versions[0] && by(versions[0])}><span /></Row>
  return (
    <>
      <Row title="Compare" stack>
        <div className="grid gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <VersionPick label="Older version" versions={versions} value={a} onChange={(i) => setPair([i, b])} />
          <ArrowRight className="size-4 text-muted-foreground" />
          <VersionPick label="Newer version" versions={versions} value={b} onChange={(i) => setPair([a, i])} />
        </div>
        {a === b ? <Empty>The same version on both sides.</Empty> : <Changes old={versions[a]} now={versions[b]} />}
        </div>
      </Row>
      {versions.map((v, i) => (
        <Collapsible key={v.rev ?? ""} render={<section />} className="scroll-mb-4 py-6">
          <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-3">
            <div className="grid max-w-md gap-1.5">
              <h3 title={v.subject} className="line-clamp-2 text-[15px] font-semibold wrap-anywhere">{v.rev ? v.subject : "Not committed yet"}</h3>
              {v.rev && <div className="text-sm leading-6 text-muted-foreground">{by(v)}</div>}
            </div>
            {i === 0 ? <span className="text-sm text-muted-foreground">Latest</span>
              : <CollapsibleTrigger render={<Button variant="outline" size="sm" className="group/part" />}>Compare with latest<ChevronDown aria-hidden className={TURNS} /></CollapsibleTrigger>}
          </div>
          {i > 0 && <CollapsibleContent onTransitionEnd={shows}><div className="pt-4"><Changes old={v} now={versions[0]} /></div></CollapsibleContent>}
        </Collapsible>
      ))}
    </>
  )
}

/** Saves, and says why when it could not. */
function useSave() {
  const [why, setWhy] = useState("")
  const save = (what: Promise<unknown>) => { setWhy(""); return what.then(() => true, (e: Error) => { setWhy(e.message); return false }) }
  return [save, why && <p role="alert" className="text-sm text-destructive">Not saved: {why}</p>] as const
}

/** What `check` says, without what it tells an agent to do about it. */
const forPeople = (gap: string) => gap.split("; ")[0]

/** What the person says of a step goes into it under their name. */
const me = () => DATA.me ?? "The user"

const canClose = (step: Step) => canWrite && !step.local && !step.broken && OPEN.has(nowOf(step)) && !!(step.tasks?.length || step.project?.sections.some(([k]) => k === "Decision"))
/** The person's own word that a step is done, whatever is left in it. */
function MarkDone({ step }: { step: Step }) {
  const [save, failed] = useSave()
  const done = () => { play("right"); void save(press("close", step.id, { note: stamped(`${me()} says this is done.`) }, { status: "done", forNow: [], tasks: step.tasks?.map((t) => ({ ...t, done: true })) })) }
  return <span className="flex items-center gap-2">{failed}<Button variant="outline" onClick={done}><Check />Mark as done</Button></span>
}

/** What is wrong in a step becomes its task, one after the other, and opens the step again. An agent can be started on it. */
function SayWrong({ step }: { step: Step }) {
  const [save, failed] = useSave()
  if (!canWrite || step.local || !step.project || step.broken) return null
  const send = (wrong: string) => {
    wrote("Tasks")
    mascot.does("oops", "Oops")
    return save(press("reopen", step.id, { wrong }, { status: "in-progress", tasks: [...step.tasks ?? [], { text: `${me()} says this is wrong: ${wrong}`, done: false }] }))
  }
  return <div className="mt-4 grid gap-2">{failed}<Say name="Something is wrong" label="What is wrong" icon={<CircleAlert />} className="justify-end" onSend={send} /></div>
}

/** With its last task a step is done, and with one that is open again so is the step: the program does the same with what the person ticks. */
function Tasks({ step }: { step: Step }) {
  const [save, failed] = useSave(), now = nowOf(step)
  const readOnly = !canEdit(step.id) || step.local
  const toggle = (i: number, done: boolean) => {
    const tasks = step.tasks!.map((t, k) => (k === i ? { ...t, done } : t))
    const status: Status = !canWrite ? now : done && OPEN.has(now) && tasks.every((t) => t.done) ? step.forNow?.length ? "for-now" : "done" : !done && ["done", "for-now"].includes(now) ? "in-progress" : now
    if (done) play("right")
    void save(press("task", step.id, { index: i, text: step.tasks![i].text, done }, { tasks, status }))
  }
  return (
    <div className="grid gap-2">
      {failed}
      <ul ref={unfolds} className="-mx-2 grid grid-cols-1">
        {step.tasks!.map((t, i) => {
          const by = signed(t.text, step)
          return (
          <li key={i} ref={unfolds}>
            <label className={cn("flex items-start gap-3 rounded-lg px-2 py-2 text-[15px] leading-6 transition-colors", !readOnly && "cursor-pointer hover:bg-muted/60")}>
              <input type="checkbox" checked={t.done} disabled={readOnly} onChange={(e) => toggle(i, e.target.checked)} className="peer sr-only" />
              {/* The tick draws itself: pathLength 1 makes the dash the whole stroke, and checked moves its offset to 0. */}
              <span aria-hidden className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] border-muted-foreground/50 text-white transition-[background-color,border-color] duration-200 peer-checked:border-success peer-checked:bg-success peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 peer-checked:[&_path]:[stroke-dashoffset:0] motion-reduce:transition-none">
                <svg viewBox="0 0 16 16" fill="none" className="size-3"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" pathLength={1} stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" className="transition-[stroke-dashoffset] delay-75 duration-200 ease-out [stroke-dasharray:1] [stroke-dashoffset:1] motion-reduce:transition-none" /></svg>
              </span>
              {/* The strike is a 1px gradient that grows across each line; clone repeats it on every wrapped line. */}
              <span className="min-w-0 wrap-anywhere">{by && <Person name={by[0]} className="[&_img]:mt-0.5" />}<span className={cn("bg-linear-to-r from-current to-current bg-no-repeat transition-[background-size,color] duration-300 ease-out [background-position:0_55%] [box-decoration-break:clone] motion-reduce:transition-none", t.done ? "bg-size-[100%_1px] text-muted-foreground" : "bg-size-[0%_1px]")}>{(by?.[1] ?? t.text).replace(/\*\*|`/g, "")}</span></span>
            </label>
          </li>
          )
        })}
      </ul>
    </div>
  )
}

// The file has the day of a note as 2026-12-23, and the page shows 26 Dec 23.
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const dated = (html: string) => html.replace(/(<li>(?:<p>)?)(\d\d(\d\d))-(\d\d)-(\d\d): /g, (all, li, yyyy, yy, m, d) =>
  MONTH[+m - 1] ? `${li}<time datetime="${yyyy}-${m}-${d}" class="me-2 text-muted-foreground tabular-nums">${yy} ${MONTH[+m - 1]} ${d}</time>` : all)

/** Takes a note, said or `written`. Words that could not be saved stay, to correct and save again. */
function Dictate({ id, open, written, onClose }: { id: string; open: boolean; written: boolean; onClose: () => void }) {
  const dark = useDark()
  const [failed, setKept] = useState<{ note: string; why: string } | null>(null)
  const kept = failed ?? (written ? { note: "", why: "" } : null)
  const done = () => { setKept(null); onClose() }
  const save = (note: string) => write("note", { id, note: stamped(note) }).then(() => wrote("Notes"))
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !kept?.note && done()} disablePointerDismissal>
      {/* No zoom: the glass measures itself as it opens. */}
      <DialogContent showCloseButton={!kept} className="gap-4 overflow-hidden p-0 data-open:zoom-in-100 sm:max-w-md [&_[data-slot=dialog-close]]:opacity-40 [&_[data-slot=dialog-close]]:transition-opacity [&_[data-slot=dialog-close]:hover]:opacity-100 [&_[data-slot=dialog-close]:focus-visible]:opacity-100">
        <DialogTitle className={kept ? "px-4 pt-4 text-base" : "sr-only"}>{written ? "Write a note" : "Dictate a note"}</DialogTitle>
        {kept ? (
          <form className="-mt-1 grid gap-3 px-4 pb-4" onSubmit={(e) => { e.preventDefault(); save(kept.note).then(done, (error: Error) => setKept({ ...kept, why: error.message })) }}>
            {kept.why && <p role="alert" className="text-sm text-destructive">Not saved: {kept.why}</p>}
            <Textarea autoFocus aria-label="Your note" placeholder="Your note" value={kept.note} onChange={(e) => setKept({ ...kept, note: e.target.value })} className="min-h-28" dir="auto" />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={done}>{failed?.note ? "Discard" : "Cancel"}</Button>
              <Button type="submit" disabled={!kept.note.trim()}>Save note</Button>
            </div>
          </form>
        ) : <LiquidVoice theme={dark ? "dark" : "light"} onCancel={done} onSend={async (note) => { await save(note); setTimeout(done, 900) }} onUnsaved={(note, why) => setKept({ note, why })} />}
      </DialogContent>
    </Dialog>
  )
}


/** The button for it, and what it opens, which outlives the button: the step can leave the map while someone speaks. */
function Dictation({ id, can }: { id: string; can: boolean }) {
  const [open, setOpen] = useState(false), [written, setWritten] = useState(false)
  const take = (by: boolean) => { setWritten(by); setOpen(true) }
  return <span ref={swaps} className="flex">
    {can && <Tip label="Write a note" side="bottom" offset={6}><Button variant="ghost" size="icon" aria-label="Write a note" onClick={() => take(true)}><PencilLine /></Button></Tip>}
    {can && <Tip label="Dictate a note" side="bottom" offset={6}><Button variant="ghost" size="icon" aria-label="Dictate a note" onClick={() => take(false)}><Mic /></Button></Tip>}
    <Dictate id={id} open={open} written={written} onClose={() => setOpen(false)} />
  </span>
}

function CopyLink({ id }: { id: string }) {
  const [says, setSays] = useState(""), last = useRef("Copied")
  const copy = async () => {
    last.current = await navigator.clipboard.writeText(linkTo(id)).then(() => { play("tie"); return "Copied" }, () => "Copy failed")
    setSays(last.current)
    setTimeout(() => setSays(""), 1600)
  }
  return <>
    <button type="button" aria-label={says || "Copy link"} onClick={copy} className={navItem}><Copied on={says === "Copied"} chain={<Link />} className="size-[18px]" /><Roll on={!!says} from="Copy link" to={last.current} /></button>
    <span role="status" className="sr-only">{says}</span>
  </>
}

function stepPage(step: Step, onOpen: (id: string) => void, onTab: (t: string) => void): Page {
  const ph = phaseOf(step.id), status = statusOf(step)
  const p = step.project
  const linked = step.linked?.map((l) => (
    <Row key={l.name} title={l.name} count={<span className="flex items-center gap-1.5"><StatusIcon status={l.status} />{STATUS[l.status]}</span>} stack><Html html={l.decision} /></Row>
  ))
  const conns = links(step).filter(([, ids]) => ids.length)
  const tools = step.tools ? <Row title="Tools and websites" count={toolNames(step.tools).length} stack><Tools html={step.tools} stack={stackAll()} className={prose} /></Row> : null
  const skills = step.skills.length ? <Row title="Skills" count={step.skills.length} stack><Skills skills={step.skills} step={step.id} /></Row> : null
  const readGuide = <Button variant="outline" onClick={() => onTab("guidance")}>Read the guidance</Button>
  const counts: Partial<Record<Tab, number>> = { connections: conns.reduce((n, [, ids]) => n + ids.length, 0), history: step.history.length > 1 ? step.history.length : 0 }
  const facts = [
    P && ["Status", <span key="s" className="inline-flex items-center gap-2"><StatusIcon status={step.status} />{STATUS[step.status]}</span>],
    ["Phase", <button key="p" type="button" onClick={() => onOpen(ph.id)} className={LINK}>{num(ph.num)} {ph.title}</button>],
    step.key && ["Key step", "Yes"],
    step.changeability && ["Change later", <span key="c" className={cn("capitalize", step.changeability === "hard" && "font-medium text-warning")}>{step.changeability}</span>],
    step.ongoing && ["Ongoing", "Yes"],
    step.written && ["Guidance version", `v${step.version ?? 1}${step.stale ? `, ${step.stale.replace(/[()]/g, "")}` : ""}`],
  ].filter(Boolean) as [string, React.ReactNode][]
  return {
    kind: "step", id: step.id, title: step.title,
    icon: <span className="relative mt-1 shrink-0"><span key={status} ref={swaps} className="block"><StatusIcon status={status} className="size-5" /></span></span>, sub: <span className="relative block"><span key={status} ref={swaps}>{STATUS[status]}</span></span>,
    tabs: TABS.map(([v, label, Icon]) => [v, label, Icon, counts[v] ?? 0]),
    foot: <>{!guest && <CopyLink id={step.id} />}{step.local && <button type="button" onClick={() => removeLocal(step.id)} className={navItem}><Trash2 />Delete step</button>}</>,
    panes: {
      decision: ["Decision", <>
            {step.broken && <Row title="Cannot be read" hint={`map/${step.id}.md: ${step.broken}`}><span /></Row>}
            {p?.sections.length ? <>
              {/* Only a note so far. */}
              {p.sections.every(([k]) => k === "Notes") && <Row title="Not decided yet">{readGuide}</Row>}
              {p.sections.filter(([k]) => k === "Decision").map(([k, v]) => (
                <Row key={k} title="" stack><Html html={pointed(v)} className="[&>p:first-child]:mb-4 [&>p:first-child]:text-xl [&>p:first-child]:leading-8 [&>p:first-child]:font-medium [&>p:first-child]:text-foreground" /><SayWrong key={step.id} step={step} /></Row>
              ))}
              {!!step.forNow?.length && <Row title="Decided for you" count={step.forNow.length} stack><ForNow step={step} /></Row>}
              {linked}
              {step.stack.length > 0 && <Row title="Stack" count={step.stack.length} stack><Stack names={step.stack} /></Row>}
              {!!step.tasks?.length && <Row title="Tasks" count={`${step.tasks.filter((t) => t.done).length} of ${step.tasks.length} done`} stack><Tasks step={step} /></Row>}
              {p.sections.filter(([k]) => k !== "Decision" && (k !== "Tasks" || !step.tasks?.length)).map(([k, v]) => <Row key={k} title={k} count={v.split("<li").length - 1 || undefined} stack><Html html={k === "Notes" ? dated(v) : v} by={k === "Notes" ? step : undefined} /></Row>)}
              {step.gaps.map((g) => <Row key={g} title="Evidence missing" hint={forPeople(g)}><span /></Row>)}
              {step.unreviewed && <Row key="unreviewed" title="Waits for a review" hint={step.unreviewed}><span /></Row>}
              {step.changed && <Row key="changed" title="Code changed" hint={step.changed}><span /></Row>}
              {step.stale && (
                <Row title="" stack>
                  <p className="text-sm leading-6 text-muted-foreground">
                    Decided against guidance version {step.stale.match(/v(\d+)/)?.[1] ?? "?"}; it is at version {step.version ?? "?"} now.{" "}
                    <button type="button" onClick={() => onTab("guidance")} className="font-medium text-foreground underline-offset-4 hover:underline">Read what changed</button>
                  </p>
                </Row>
              )}
            </> : (
              step.local ? (
                <Row title="Added by you, in this browser"><span /></Row>
              ) : step.waits ? <Row title="Not yet" hint={waitsFor(step)}>{readGuide}</Row> : !step.broken && <Row
                title={P ? "Not decided yet" : "No project here"}
              >
                {readGuide}
              </Row>
            )}
            {!step.waits && skills}
            {!step.waits && tools}
            {!p?.sections.length && linked}
      </>, <>
            <Dictation key={step.id} id={step.id} can={canEdit(step.id) && !step.local && !step.waits} />
            <div className="acts"><div className="flex min-h-0 flex-wrap gap-2 overflow-clip [overflow-clip-margin:4px]"><Slide on={canClose(step)} className={cn(!canClose(step) && "-me-2")}><MarkDone key={step.id} step={step} /></Slide><StartHere id={step.id} /></div></div>
      </>],
      guidance: ["Guidance", <>
            {!step.written ? <Row title="Not written yet"><span /></Row> : <>
              {step.story && <Row title="What breaks" stack><Html html={step.story} /></Row>}
              {step.purpose && <Row title="Purpose" stack><Html html={step.purpose} /></Row>}
              {step.guide.map(([k, v]) => (v || k === "From experience") && (
                <Fragment key={k}>
                  <Row title={k} count={v && k !== "Guidance" ? v.split("<li").length - 1 || undefined : undefined} stack>
                    {v ? <Html html={v} className={TONE[k]} /> : <Empty>Nothing yet.</Empty>}
                  </Row>
                  {k === "Guidance" && (tools ?? <Row title="Tools and websites" stack><Empty>None listed for this step yet.</Empty></Row>)}
                </Fragment>
              ))}
            </>}
      </>],
      connections: ["Connections", <>
            {conns.length ? conns.map(([label, ids]) => (
              <Row key={label} title={label}>
                <div className="-mx-2 grid min-w-64 text-left">{ids.map((id) => <StepLink key={id} id={id} onOpen={onOpen} />)}</div>
              </Row>
            )) : <Row title="None"><span /></Row>}
      </>],
      history: ["History", <History versions={step.history} />],
      details: ["Details", facts.map(([k, v]) => <Row key={k} title={k}>{v}</Row>)],
    },
  }
}

/** How far a phase is, in words. */
const stands = (ph: Phase) => {
  const { written: w, settled: n } = settled(ph)
  return ph.skipped != null ? "Skipped" : !P ? `${w} of ${ph.items.length} written` : w ? `${n} of ${w} settled` : ph.items.length ? "No guidance yet" : ph.waiting?.length ? `${ph.waiting.length} not yet` : "No steps yet"
}

function phasePage(ph: Phase, onOpen: (id: string) => void): Page {
  const later = ph.waiting ?? [], mine = isLocal(ph.id)
  // A phase where all of it waits opens on what waits.
  const now = ph.items.length > 0 || !later.length
  return {
    kind: "phase", id: ph.id, title: ph.title, icon: ph === stage ? <Smile className="text-info" /> : <Frame className="text-muted-foreground" />,
    sub: <>Phase {ph.num} of {DATA.phases.length} / {stands(ph)}{ph.skipped && `: ${ph.skipped}`}
      {P && ph === stage && <span className="block text-foreground">{P.name ? <bdi>{P.name}</bdi> : "The project"} is here</span>}</>,
    tabs: [
      now && ["steps", "Steps", ListChecks, ph.items.length],
      later.length > 0 && ["waiting", "Not yet", CircleEllipsis, later.length],
      ["about", "About", BookOpen, 0],
    ].filter(Boolean) as Page["tabs"],
    foot: (mine || canWrite) && <>
      {canWrite && <Who ph={ph} className={navItem} />}
      {canWrite && !ph.mine && <Skip id={ph.id} skipped={ph.skipped != null} />}
      {mine && <button type="button" onClick={() => removeLocal(ph.id)} className={navItem}><Trash2 />Delete phase</button>}
    </>,
    panes: {
      ...(now && { steps: ["Steps", <Row title="" stack>{ph.items.length ? <div className="-mx-2 grid grid-cols-1">{ph.items.map((s) => <StepLink key={s.id} id={s.id} onOpen={onOpen} detail={s.gist || new DOMParser().parseFromString(s.purpose, "text/html").body.textContent} />)}</div> : <Empty>Nothing here counts for this project yet.</Empty>}</Row>, ph.skipped == null && <StartHere id={ph.id} />] }),
      ...(later.length && { waiting: ["Not yet", <Row title="" stack><div className="-mx-2 grid grid-cols-1">{later.map((s) => <StepLink key={s.id} id={s.id} onOpen={onOpen} detail={waitsFor(s)} />)}</div></Row>] }),
      about: ["About this phase", <Row title="" stack>{ph.body ? <Html html={ph.body} /> : <Empty>Not written yet.</Empty>}</Row>],
    },
  }
}

function Skip({ id, skipped }: { id: string; skipped: boolean }) {
  const [save, failed] = useSave()
  return <><button type="button" className={navItem} onClick={() => void save(write("skip", { phase: id, ...(skipped && { reason: null }) }))}>{skipped ? <Undo2 /> : <SkipForward />}{skipped ? "Bring back" : "Skip this phase"}</button>{failed}</>
}

const PARTS: [string, Status, Status[], string][] = [
  ["Done", "done", ["done"], "bg-success"],
  ["Done for now", "for-now", ["for-now"], "bg-success/60"],
  ["In progress", "in-progress", ["in-progress"], "bg-info"],
  ["Missed", "missed", ["missed"], "bg-warning"],
  ["Blocked", "blocked", ["blocked"], "bg-destructive"],
  ["Cannot be read", "broken", ["broken"], "bg-destructive"],
  ["Deferred or n/a", "deferred", ["deferred", "n/a"], "bg-muted-foreground/50"],
  ["Not started", "not-started", ["not-started", "unwritten"], "bg-foreground/15"],
  ["Not yet", "not-yet", ["not-yet"], "border border-dashed border-muted-foreground/40"],
]

/** A number that counts up to where it stands, and on from there when it changes. */
function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null), shown = useRef(0)
  useLayoutEffect(() => {
    const from = shown.current, began = performance.now(), show = (n: number) => { ref.current!.textContent = String(shown.current = n) }
    if (still() || from === to) return show(to)
    let frame = 0
    const tick = () => {
      const t = Math.min((performance.now() - began) / 700, 1)
      show(Math.round(from + (to - from) * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [to])
  return <span ref={ref} className="inline-block" style={{ minWidth: `${String(to).length}ch` }}>{to}</span>
}

/** The project as a city: a tower for each phase, a block for each step, in the colour of how it stands. */
function Skyline({ onOpen }: { onOpen: (id: string) => void }) {
  const [lit, setLit] = useState<string | null>(null)
  const partOf = (s: Step) => PARTS.findIndex(([, , list]) => list.includes(s.status))
  const all = [...steps, ...waiting], open = written.filter((s) => OPEN.has(s.status)).length
  return (
    <section className="grid gap-6 py-6">
      <p className="flex items-baseline gap-2"><span className="text-5xl font-semibold tracking-tight tabular-nums"><Count to={written.length - open} /></span><span className="text-[15px] text-muted-foreground">of {written.length} settled</span></p>
      <div className="grid grid-cols-7 items-end gap-x-1 gap-y-3 sm:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
        {DATA.phases.map((ph, i) => {
          const blocks = [...ph.items, ...(ph.skipped == null ? ph.waiting ?? [] : [])].sort((a, b) => partOf(a) - partOf(b))
          return (
            <Tip key={ph.id} label={`${ph.title}, ${stands(ph).toLowerCase()}`} offset={6}>
              <button type="button" onPointerEnter={(e) => { if (e.pointerType !== "touch") play("pluck", i - 5) }} onClick={() => { play("pick", i - 4); onOpen(ph.id) }} aria-label={`${num(ph.num)} ${ph.title}, ${stands(ph).toLowerCase()}`} className="group/tower grid gap-2 self-end rounded-lg p-1 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
                <span className="grid grid-cols-3 gap-0.5 [direction:rtl] rotate-180">
                  {blocks.map((s) => { const [label, , , tone] = PARTS[partOf(s)]; return <span key={s.id} className={cn("aspect-square rounded-[2px] transition-opacity duration-200", tone, ph.skipped != null && "opacity-40", lit && lit !== label && "opacity-15")} /> })}
                </span>
                <span className={cn("justify-self-center rounded-full px-1.5 text-xs leading-5 text-muted-foreground tabular-nums", ph === stage && "bg-primary font-medium text-primary-foreground")}>{num(ph.num)}</span>
              </button>
            </Tip>
          )
        })}
      </div>
      <ul className="-mx-2 flex flex-wrap gap-x-1 gap-y-1">
        {PARTS.map(([label, icon, list]) => {
          const n = all.filter((s) => list.includes(s.status)).length
          return n > 0 && (
            <li key={label} onPointerEnter={() => setLit(label)} onPointerLeave={() => setLit(null)} className={cn("flex h-8 items-center gap-2 rounded-lg px-2 text-sm transition-colors", lit === label && "bg-muted")}>
              <StatusIcon status={icon} />{label}<span className="text-muted-foreground tabular-nums">{n}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

const WEEK = 7 * 24 * 3600e3
function authors() {
  const by = new Map<string, { n: number; at: number; last: string; login?: string | null }>()
  for (const s of steps) for (const v of s.history) if (v.author) {
    const at = v.date ? Date.parse(v.date) : Date.now(), a = by.get(v.author) ?? { n: 0, at: 0, last: s.id }
    by.set(v.author, { n: a.n + 1, at: Math.max(a.at, at), last: at >= a.at ? s.id : a.last, login: a.login ?? v.login })
  }
  return [...by].sort((a, b) => b[1].n - a[1].n).map(([name, a]) => ({
    name, login: a.login, n: a.n, active: Date.now() - a.at < WEEK,
    caption: `${plural(a.n, "change")}, last: ${stepById.get(a.last)?.title}`,
  }))
}

/** One of the people on this map: what is theirs, and everything they did here. */
function Someone({ who, onOpen }: { who: string; onOpen: (id: string) => void }) {
  const known = authors().find((p) => p.name === who), theirs = DATA.phases.filter((ph) => ph.who === who)
  return <>
    <section className="flex items-center gap-4 py-6">
      <Face name={who} className="size-14" />
      <div className="grid min-w-0 gap-0.5 text-sm leading-6">
        <p className="text-muted-foreground">{known ? plural(known.n, "change") : "On this map"}</p>
        {known?.login && <a href={`https://github.com/${known.login}`} target="_blank" rel="noreferrer" className="w-fit max-w-full truncate font-medium underline-offset-4 hover:underline">github.com/{known.login}</a>}
      </div>
    </section>
    {theirs.length > 0 && <Row title="Phases" count={theirs.length} stack open><div className="-mx-2 grid grid-cols-1">{theirs.map((ph) => <button key={ph.id} type="button" onClick={() => onOpen(ph.id)} className={OVERVIEW}><span className="w-6 text-muted-foreground tabular-nums">{num(ph.num)}</span>{ph.title}</button>)}</div></Row>}
    <Past onOpen={onOpen} who={who} />
  </>
}

const OVERVIEW = "flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm leading-5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"

const stackAll = () => [...new Map(steps.flatMap((s) => s.stack).map((n) => [n.toLowerCase(), n])).values()]

function overviewPage(onOpen: (id: string) => void, onTab: (t: string) => void, who?: string): Page {
  const missed = steps.filter((s) => s.status === "missed")
  const broken = steps.filter((s) => s.broken)
  const stale = steps.filter((s) => s.stale)
  const gaps = steps.filter((s) => s.gaps.length)
  const changed = steps.filter((s) => s.changed)
  const unreviewed = steps.filter((s) => s.unreviewed)
  const keys = steps.filter((s) => s.key)
  const stack = stackAll(), skills = [...new Map(steps.flatMap((s) => s.skills).map((k) => [k.name, k])).values()], tooled = steps.filter((s) => s.tools), tools = new Set(tooled.flatMap((s) => toolNames(s.tools))).size
  const people = authors()
  const attention: [string, Step[], (s: Step) => string | undefined][] = [
    ["Cannot be read", broken, (s) => s.broken ?? undefined],
    ["Missed or behind", missed, () => undefined],
    ["Guidance changed", stale, (s) => s.stale?.replace(/[()]/g, "")],
    ["Code changed", changed, (s) => s.changed ?? undefined],
    ["Wait for a review", unreviewed, (s) => s.unreviewed ?? undefined],
    ["Gaps", gaps, (s) => s.gaps.map(forPeople).join(" / ")],
  ]
  const needs = broken.length + missed.length + stale.length + changed.length + unreviewed.length + gaps.length
  const tabs = [
    ["summary", "Summary", Info, 0],
    P && ["attention", "Needs attention", CircleAlert, needs],
    ["phases", "Phases", Frame, DATA.phases.length],
    keys.length > 0 && ["key", "Key steps", Star, keys.length],
    skills.length + tools > 0 && ["tools", "Skills and tools", Zap, skills.length + tools],
    (P?.situation || waiting.length > 0) && ["waiting", "Not yet", CircleEllipsis, waiting.length],
    P && ["history", "History", HistoryIcon, 0],
    (people.length > 0 || who) && ["people", "People", Users, people.length],
  ].filter(Boolean) as Page["tabs"]
  return {
    kind: "overview", id: "overview", tabs, icon: <Logo />, title: <bdi>{P?.name ?? "nomiss"}</bdi>,
    sub: P ? (stage ? <>Phase {stage.num} of {DATA.phases.length}{stage !== reached && `, reached ${P.stage}`}<button type="button" onClick={() => onOpen(stage!.id)} className={cn(LINK, "block")}>{stage.title}</button></> : "Not started") : `The blueprint: ${DATA.phases.length} phases, ${written.length} of ${steps.length} steps written`,
    panes: {
      summary: ["Summary", <>
            {P && (
              <Skyline onOpen={onOpen} />
            )}
            {stack.length > 0 && <Row title="Stack" count={stack.length} stack><Stack names={stack} /></Row>}
            {P?.about && <Row title="About this project" stack><Html html={P.about} /></Row>}
      </>],
      attention: ["Needs attention", <>
            {needs === 0 ? <Row title="" stack><Empty>Nothing missed, changed or missing.</Empty></Row>
              : attention.filter(([, list]) => list.length).map(([title, list, detail], i) => (
                <Row key={title} title={title} count={list.length} open={!i} stack>
                  <div className="-mx-2 grid grid-cols-1">{list.map((s) => <StepLink key={s.id} id={s.id} onOpen={onOpen} detail={detail(s)} />)}</div>
                </Row>
              ))}
      </>],
      phases: ["Phases", <>
            <Row title="" stack>
              <div className="-mx-2 grid grid-cols-1">
                {DATA.phases.map((ph) => {
                  const { written: w, settled: n } = settled(ph)
                  return (
                    <button key={ph.id} type="button" onClick={() => onOpen(ph.id)} className={OVERVIEW}>
                      <span className="w-6 text-muted-foreground tabular-nums">{num(ph.num)}</span>
                      <span className="min-w-0 flex-1 truncate">{ph.title}</span>
                      {ph === stage && <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">Here</span>}
                      <span className="text-xs text-muted-foreground tabular-nums">{ph.skipped != null ? "Skipped" : !w && ph.waiting?.length ? "Not yet" : P ? `${n}/${w}` : `${w}/${ph.items.length}`}</span>
                    </button>
                  )
                })}
              </div>
            </Row>
      </>],
      key: ["Key steps", <>
            <Row title="" stack><div className="-mx-2 grid grid-cols-1">{keys.map((s) => <StepLink key={s.id} id={s.id} onOpen={onOpen} detail={s.gist || STATUS[s.status]} />)}</div></Row>
      </>],
      tools: ["Skills and tools", <>
            {skills.length > 0 && <Row title="Skills" count={skills.length} open stack><Skills skills={skills} /></Row>}
            <Row title="Tools and websites" count={tools} open={!skills.length} stack>
              <div className="-mx-2 grid grid-cols-1">
                {tooled.map((s) => (
                  <button key={s.id} type="button" onClick={() => onOpen(s.id)} className={OVERVIEW}>
                    <span className="w-6 shrink-0 text-muted-foreground tabular-nums">{s.id.slice(0, 2)}</span>
                    <span className="min-w-0 flex-1">{s.title}<ToolIcons html={s.tools!} /></span>
                    <span className="text-xs text-muted-foreground tabular-nums">{toolNames(s.tools).length}</span>
                  </button>
                ))}
              </div>
            </Row>
      </>],
      waiting: ["Not yet", <Waiting onOpen={onOpen} />],
      history: ["History", <Past onOpen={onOpen} />],
      people: who ? [who, <Someone who={who} onOpen={onOpen} />, <Button variant="outline" onClick={() => onTab("people")}><Users />Everyone</Button>] : ["People on this map", <>
            <Row title="" stack>
              <div className="-mx-2 grid grid-cols-1">
                {people.map((p) => (
                  <button key={p.name} type="button" data-person={p.name} className={OVERVIEW}>
                    <Face name={p.name} className="size-8" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{p.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{p.caption}</span>
                    </span>
                    {p.active && <span className="text-xs text-muted-foreground">This week</span>}
                  </button>
                ))}
              </div>
            </Row>
      </>],
    },
  }
}

function Grown({ word, means, on, disabled }: { word: string; means: string; on: boolean; disabled: boolean }) {
  const [save, failed] = useSave()
  return <div className="grid shrink-0 justify-items-end gap-2"><Switch label={means} on={on} disabled={disabled} onChange={(on) => void save(write("situation", { word, on }))} />{failed}</div>
}

/** What the project grows into: one row per thing that can be true of it, with the steps that wait for it. */
function Waiting({ onOpen }: { onOpen: (id: string) => void }) {
  const now = P?.situation
  const waitingFor = (word: string) => waiting.filter((s) => s.waits?.includes(word))
  const list = (these: Step[]) => these.length > 0 && (
    <More words="Show them"><div className="-mx-2 grid grid-cols-1 pt-2">{these.map((s) => <StepLink key={s.id} id={s.id} onOpen={onOpen} />)}</div></More>
  )
  const back = waitingFor(LOOK_BACK)
  return <>
    {now && DATA.situations.map(([word, means]) => {
      const on = now.includes(word), these = waitingFor(word)
      // Strangers, a client and a crowd are users too.
      const implied = word === "users" && now.some((w) => ["public", "client", "scale"].includes(w))
      return (
        <section key={word} className="grid gap-3 py-6">
          <div className="flex items-start justify-between gap-6">
            <div className="grid gap-1">
              <h3 className="text-[15px] font-semibold first-letter:uppercase">{means}</h3>
              <p className="text-sm leading-6 text-muted-foreground">{on ? "True now" : these.length ? `${plural(these.length, "step")} ${these.length === 1 ? "waits" : "wait"} for this` : "No step waits for this"}</p>
            </div>
            {canWrite && <Grown word={word} means={means} on={on} disabled={implied} />}
          </div>
          {list(these)}
        </section>
      )
    })}
    {back.length > 0 && <Row title="From phases passed before this map began" count={back.length} open={false} stack><div className="-mx-2 grid">{back.map((s) => <StepLink key={s.id} id={s.id} onOpen={onOpen} />)}</div></Row>}
  </>
}

const LINK = "rounded-sm text-start underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
const CRUMB = "relative flex h-8 min-w-0 items-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current]:font-medium aria-[current]:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground [&_svg]:size-4 [&_svg]:shrink-0"

/** A level of the path: its name goes there, its arrow lists what is beside it. Where you are, both list; with no name, it lists what is inside. */
function Crumb({ label, name, short, here, onGo, children }: { label: string; name?: string; short?: string; here?: boolean; onGo?: () => void; children: React.ReactNode }) {
  const title = <span key={`${short}${name ?? label}`} ref={swaps} className="truncate">{short}<span className={cn(short && !here && "max-sm:hidden")}>{short && " "}{name ?? label}</span></span>
  return <>
    <span aria-hidden className="mx-0.5 animate-in text-muted-foreground/50 duration-300 fade-in-0">/</span>
    <span className={cn("flex min-w-0 animate-in duration-300 fade-in-0", !here && "max-sm:shrink-0")}>
      {name && !here && <button ref={grows} type="button" onClick={onGo} className={cn(CRUMB, "pe-1")}>{title}</button>}
      <DropdownMenu>
        <DropdownMenuTrigger key={name && !here ? "arrow" : "name"} ref={grows} aria-label={here ? `${short ? short + " " : ""}${name}, ${label}` : label} aria-current={here ? "page" : undefined} className={cn(CRUMB, name && !here && "w-6 shrink-0 justify-center px-0")}>{(here || !name) && title}<ChevronDown className="size-3.5! opacity-60 transition-[rotate] duration-200 ease-spring in-aria-expanded:rotate-180 motion-reduce:transition-none" /></DropdownMenuTrigger>
        <DropdownMenuContent sideOffset={6} className="max-h-[min(32rem,var(--available-height))] w-max max-w-[min(24rem,calc(100vw-2rem))] min-w-44">{children}</DropdownMenuContent>
      </DropdownMenu>
    </span>
  </>
}
const Pick = ({ on, icon, onClick, children }: { on: boolean; icon: React.ReactNode; onClick: () => void; children: React.ReactNode }) => (
  <DropdownMenuItem aria-current={on || undefined} onClick={onClick} className="text-foreground/75 aria-[current]:font-medium aria-[current]:text-foreground">{icon}<span className="min-w-0 flex-1 pe-4">{children}</span>{on && <Check />}</DropdownMenuItem>
)

/** What comes before and after: steps go on into the next phase. */
function beside(open: NonNullable<Open>) {
  if (open.kind === "overview") return []
  const all: { id: string; title: string }[] = open.kind === "phase" ? DATA.phases : steps.some((s) => s.id === open.id) ? steps : phaseOf(open.id).waiting ?? []
  const i = all.findIndex((x) => x.id === open.id)
  return [all[i - 1], all[i + 1]]
}

/** On every dialog, in the same place: where this is, and the way to anything above, beside or inside it. */
function Path({ open, onOpen, onOverview }: { open: NonNullable<Open>; onOpen: (id: string) => void; onOverview: () => void }) {
  const ph = open.kind === "overview" ? undefined : open.kind === "phase" ? phaseById.get(open.id)! : phaseOf(open.id)
  const step = open.kind === "step" ? stepById.get(open.id) : undefined, [before, after] = beside(open)
  const pick = (s: Step) => <Pick key={s.id} on={s === step} icon={<StatusIcon status={statusOf(s)} />} onClick={() => onOpen(s.id)}>{s.title}</Pick>
  return (
    <nav aria-label="Where you are" className="flex h-11 shrink-0 items-center gap-0.5 border-b bg-popover ps-2 pe-11">
      <button type="button" onClick={onOverview} aria-current={ph ? undefined : "page"} aria-label={`${P?.name ?? "nomiss"}, project overview`} className={cn(CRUMB, ph && "max-sm:shrink-0")}><Logo /><bdi className={cn("truncate", ph && "max-sm:hidden")}>{P?.name ?? "nomiss"}</bdi></button>
      <Crumb label={ph ? "Other phases" : "Phases"} short={ph && num(ph.num)} name={ph?.title} here={open.kind === "phase"} onGo={() => onOpen(ph!.id)}>
        {DATA.phases.map((p) => <Pick key={p.id} on={p === ph} icon={<span className="w-5 text-muted-foreground tabular-nums">{num(p.num)}</span>} onClick={() => onOpen(p.id)}>{p.title}</Pick>)}
      </Crumb>
      {ph && <Crumb label={step ? "Other steps" : "Steps"} name={step?.title} here={!!step}>
        {ph.items.map(pick)}
        {!!ph.waiting?.length && <DropdownMenuGroup><DropdownMenuLabel>Not yet</DropdownMenuLabel>{ph.waiting.map(pick)}</DropdownMenuGroup>}
      </Crumb>}
      {ph && <span className="ms-auto flex shrink-0 animate-in ps-1 duration-300 fade-in-0">
        {([["Previous", before, ChevronLeft, "←"], ["Next", after, ChevronRight, "→"]] as const).map(([word, to, Icon, key]) => (
          <Tip key={word} label={to ? `${word}: ${to.title}` : `${word} ${open.kind}`} keys={[key]} side="bottom" offset={6}>
            <Button variant="ghost" size="icon-sm" aria-label={`${word} ${open.kind}`} disabled={!to} onClick={() => onOpen(to!.id)} className="text-muted-foreground"><Icon /></Button>
          </Tip>
        ))}
      </span>}
    </nav>
  )
}

export function Details({ open: now, onClose, onOpen, onOverview, onTab }: {
  open: Open
  onClose: () => void
  onOpen: (id: string) => void
  onOverview: () => void
  onTab: (t: string) => void
}) {
  // What it showed stays while it closes.
  const last = useRef(now)
  if (now) last.current = now
  const open = now ?? last.current, step = open?.kind === "step" ? stepById.get(open.id) : undefined
  const page = open?.kind === "overview" ? overviewPage(onOpen, onTab, open.who) : step ? stepPage(step, onOpen, onTab) : open?.kind === "phase" && phaseById.has(open.id) && phasePage(phaseById.get(open.id)!, onOpen)
  const popup = useRef<HTMLDivElement>(null)
  const at = open && (open.kind === "overview" ? open.kind : open.id)
  // What had the focus can be gone where one went.
  useEffect(() => { if (at && document.activeElement === document.body) popup.current?.focus() }, [at])
  const arrows = (e: React.KeyboardEvent) => {
    const i = ["ArrowLeft", "ArrowRight"].indexOf(e.key), from = e.target as Element
    // A menu is in here for React, but not on the page.
    if (i < 0 || !open || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || !popup.current?.contains(from) || from.closest("input, textarea, [role=combobox]")) return
    const to = beside(open)[i]
    if (to) { e.preventDefault(); onOpen(to.id) }
  }
  return (
    <Dialog open={!!now} onOpenChange={(o) => !o && onClose()}>
      <DialogContent ref={popup} initialFocus={popup} onKeyDown={arrows} className={cn("flex h-[min(90vh,60rem)] flex-col gap-0 overflow-hidden p-0", "rounded-2xl", "sm:max-w-[min(72rem,94vw)]")}>
        {open && (open.kind === "overview" || phaseById.has(open.id.split("/")[0])) && <Path open={open} onOpen={onOpen} onOverview={onOverview} />}
        {page && <Side {...page} tab={open!.tab} onTab={onTab} />}
      </DialogContent>
    </Dialog>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" fill="currentColor" className={cn("size-4.5", className)}>
      {[0, 90, 180, 270].map((r) => <path key={r} transform={`rotate(${r} 24 24)`} d="M24 21C20.6 15.5 21.4 6 24 1.5C26.6 6 27.4 15.5 24 21Z" />)}
      {[45, 135, 225, 315].map((r) => <path key={r} transform={`rotate(${r} 24 24)`} d="M24 18C22 15.5 22.3 10.8 24 8C25.7 10.8 26 15.5 24 18Z" />)}
      <circle cx="24" cy="24" r="2.4" />
    </svg>
  )
}
