import type { Tab } from "@/dialogs"
import { createPortal } from "react-dom"
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { Check, ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, FolderX } from "lucide-react"
import { CircleAlert, CircleHelp, Copy, Download, FileCode, FileDown, FileText, FoldHorizontal, Frame, Hand, History, ImageDown, Invite, LayoutDashboard, LayoutGrid, Link, ListChecks, ListFilter, Maximize, Minimize2, Monitor, MousePointer2, Network, PanelLeft, Play, Plus, Power, Redo2, RefreshCw, Route, Search, Settings, SlidersHorizontal, Smile, Star, SunMoon, Target, Undo2, UnfoldHorizontal } from "@/icons"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Palette, type PaletteAction } from "@/palette"
import { AddPhaseDialog } from "@/add-phase"
import { GuestNote, Share } from "@/invite"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { AgentStrip, AgentsButton, lookAt, useActivity } from "@/agents"
import { FitCard, FitHint, canFit, fitCount, fitNow } from "@/fit"
import { LookCard } from "@/later"
import { Asked, RunCard, StartButton, StartCard, StartNote, closeStart, offers, start, tell, useStarting } from "@/run"
import { Tabs, TabsContent, TabsIndicator, TabsList, TabsTrigger } from "@/components/ui/tabs"
import banner from "@/banner.webp"
import { Separator } from "@/components/ui/separator"
import { Tip } from "@/tip"
import { fades, smooth, still } from "@/motion"
import { cn, plural } from "@/lib/utils"
import { StatusIcon } from "@/status"
import { Flower, IDEA, Idea, OpenInNoguess, canThink, hasIdea } from "@/idea"
import { System, hasSystem, inSystem } from "@/system"
import { AddInline, Canvas, Minimap, World, autoLayout, showIdle, useLayout, fitAll, goHere, isPhase, restoreView, reveal, stay, useHere, useZoom, viewport, zoomAt, zoomTo, type Filter, type Tool } from "@/canvas"
import { Details, Logo, type Open } from "@/dialogs"
import { Copied, Slide, Swap } from "@/swap"
import { AS, ExportDialog, downloadHtml, quickExport, scopeKind, type Kind } from "@/export"
import { isPhone, Segmented, SettingsPanel, useBeside } from "@/settings"
import { Home, useCompany } from "@/nod"
import { said } from "@/past"
import { usePrefs } from "@/prefs"
import { StatusLegend } from "@/legend"
import { CURRENT, DATA, OPEN, P, canWrite, guest, changedIn, derive, differsNow, idle, inWords, linkTo, load, server, stopServer, write, numbered, outOfScope, place, phaseById, phaseOf, reached, stage, stepById, statusOf, versionsOf, steps, useMap, useViewing, viewAt } from "@/data"
import { play } from "@/sound"
import { toggleTheme, useDark } from "@/theme"

const MOD = /Mac|iP/.test(navigator.platform) ? "⌘" : "Ctrl"
const SHIFT = MOD === "⌘" ? "⇧" : "Shift+"
const REDO = MOD === "⌘" ? [SHIFT, MOD, "Z"] : [MOD, "Y"]
const OPEN_KEY = "nomiss-open:" + location.pathname
const MIN_KEY = "nomiss-min"
const PAGE_KEY = "nomiss-page:" + location.pathname
const known = (id: string) => stepById.has(id) || isPhase(id)
const stageText = () => !P ? "The blueprint" : !stage ? "Not started" : <><span className="shrink-0">{place(stage)} / </span><span className="truncate">{stage.title}{stage !== reached && `, reached ${P.stage}`}</span></>

/** nomiss starts again on another version, and the page waits for it. */
let updating = false
const savedOpen = (): Open => JSON.parse(sessionStorage.getItem(OPEN_KEY) ?? "null")

// On a reload the hash is only the selection; what was open is in sessionStorage.
const reloaded = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload"
const linked = (hash: string) => !reloaded && known(hash) && (savedOpen() as { id?: string } | null)?.id !== hash

function initialOpen(hash: string | null): Open {
  const o = savedOpen()
  if (o && !(hash && linked(hash))) return o.kind !== "overview" && !known(o.id) ? null : o
  if (hash && stepById.has(hash)) return { kind: "step", id: hash, tab: P ? "decision" : "guidance" }
  if (hash && isPhase(hash)) return { kind: "phase", id: hash }
  return null
}

function phaseInView() {
  const { left, top, right, bottom } = viewport.inset
  let best: string | null = null, most = 0
  for (const ph of DATA.phases) {
    const r = document.getElementById("f:" + ph.id)?.getBoundingClientRect()
    if (!r) continue
    const area = Math.max(0, Math.min(r.right, innerWidth - right) - Math.max(r.left, left)) * Math.max(0, Math.min(r.bottom, innerHeight - bottom) - Math.max(r.top, top))
    if (area > most) { most = area; best = ph.id }
  }
  return best
}

/** Takes back what the page last changed in the map, or does it again. */
async function takeBack(which: "undo" | "redo") {
  if (!DATA[which]) return
  play(which === "undo" ? "down" : "up")
  try { await write(which, {}) } catch (error) { tell((error as Error).message); await load() }
}
/** The step or phase the link names. */
const named = () => { try { return decodeURIComponent(location.hash.slice(1)) } catch { return "" } }
const FILTERS = [["all", "All steps", LayoutGrid], ["open", "Still open", CircleAlert], ["key", "Key steps", Star]] as const
/** The pages of a map, and the one a step is opened on. */
type Page = "idea" | "system" | "map"
const pageOf = (id: string): Page => IDEA.includes(id) ? "idea" : inSystem(id) ? "system" : "map"

export function App() {
  const turn = useMap()
  const hash = named()
  const [picked, setSelected] = useState<string | null>(known(hash) ? hash : null)
  const [opened, setOpen] = useState<Open>(() => initialOpen(known(hash) && !reloaded ? hash : null))
  // A change can take away what is open or selected.
  const selected = picked && known(picked) ? picked : null, open = opened && (opened.kind === "overview" || known(opened.id)) ? opened : null
  const [cmd, setCmd] = useState(false)
  const dark = useDark()
  const [min, setMin] = useState(() => { const saved = sessionStorage.getItem(MIN_KEY); return saved ? saved === "1" : matchMedia("(width < 48rem)").matches })
  const [onPage, setPage] = useState<Page>(() => { const was = sessionStorage.getItem(PAGE_KEY) as Page | null; return was && (!linked(hash) || pageOf(hash) === was) ? was : "map" }), first = useRef(true)
  // The page someone is on, as long as the map has what it shows.
  const at: Page = onPage === "idea" && hasIdea() || onPage === "system" && hasSystem() ? onPage : "map", idea = at === "idea", away = at !== "map"
  useEffect(() => { first.current = false; sessionStorage.setItem(PAGE_KEY, at) }, [at])
  const [tool, setTool] = useState<Tool>("move")
  const [filter, setFilter] = useState<Filter>("all")
  const shown = filter === "all" ? fitNow() + steps.filter((s) => s.mine).length : steps.filter((s) => filter === "key" ? s.key : OPEN.has(s.status)).length
  const [copied, setCopied] = useState("")
  const [exporting, setExporting] = useState<boolean | Kind>(false)
  const [settings, setSettings] = useState(false)
  const [adding, setAdding] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [fitting, setFitting] = useState(false)
  const [filtering, setFiltering] = useState(false)
  /** The steps that fit, while the person finds out which do. */
  const [fits, setFits] = useState<Set<string> | null>(null)
  const [stopped, setStopped] = useState(false)
  const [gone, setGone] = useState<{ title: string; why: string } | null>(null)
  useEffect(() => {
    const tell = (e: Event) => setGone((e as CustomEvent<typeof gone>).detail)
    addEventListener("nomiss-gone", tell)
    return () => removeEventListener("nomiss-gone", tell)
  }, [])
  const [asking, setAsking] = useState(false), [refused, setRefused] = useState("")
  const stop = () => void stopServer().then(() => setStopped(true), (e: Error) => { setRefused(e.message); setAsking(true) })
  useEffect(() => {
    if (!server) return
    const project = () => fetch("/project").then((r) => r.text())
    const mine = project()
    // Asks until this project's server answers, then takes in what changed meanwhile. Another project's map can have
    // taken the address: what is written here must not end up there.
    const back = async () => {
      const same = (await project().catch(() => "")) === (await mine)
      setStopped(!same)
      if (!same) return void setTimeout(back, 2000)
      load()
      listen(new EventSource(server!.url))
    }
    // Not every browser tries the line again. A server that only started again answers within the half second.
    const listen = (line: EventSource) => {
      line.onmessage = (e) => {
        // An agent's report and its first file can come as one change.
        if (e.data === "change") load()
        dispatchEvent(new Event("nomiss-activity"))
      }
      line.onerror = () => { line.close(); if (!updating) setTimeout(back, 500) }
    }
    listen(server)
  }, [])
  const viewing = useViewing()
  const prefs = usePrefs()
  useCompany()
  const moved = Object.keys(useLayout()).length > 0
  const scope = selected ?? (open && "id" in open ? open.id : null)
  useEffect(() => lookAt(scope), [scope])
  const tab = useRef<Tab>(P ? "decision" : "guidance")
  if (open?.kind === "step") tab.current = open.tab

  useEffect(() => { sessionStorage.setItem(OPEN_KEY, JSON.stringify(open)) }, [open])
  useEffect(() => { sessionStorage.setItem(MIN_KEY, min ? "1" : "0") }, [min])
  useLayoutEffect(() => {
    const { left, top, right, bottom } = viewport.inset = { left: min ? 0 : 312, top: 64, right: 0, bottom: 72 }
    // What the browser's own search finds is not left under a panel.
    document.querySelector("main")!.style.scrollPadding = `${top}px ${right}px ${bottom}px ${left}px`
    stay()
  }, [min])

  useEffect(() => {
    if (!linked(hash) && restoreView()) return
    document.fonts.ready.then(() => (selected ? zoomTo(selected) : goHere()))
  }, [])
  // What the person is at stays in the room that is left, and is there again when they come back from the other page.
  useEffect(() => {
    const room = new ResizeObserver(() => stay())
    for (const el of [viewport.canvas, document.getElementById("above")]) if (el) room.observe(el)
    return () => room.disconnect()
  }, [])
  useEffect(() => { if (!away) stay() }, [away])

  const live = useRef({ open, cmd, selected, at })
  live.current = { open, cmd, selected, at }
  const select = useCallback((id: string | null, pan = false) => {
    setSelected(id)
    history.replaceState(null, "", id ? "#" + id : location.pathname + location.search)
    if (id && pan) requestAnimationFrame(() => reveal(id))
  }, [])
  // From one to the next in the dialog the page behind it stays as it is, and is there once it closes. Else a step is
  // opened on the page it is on.
  const openStep = useCallback((id: string, pan = true) => {
    const { open, at } = live.current
    if (!open && (at === "system" ? !inSystem(id) : pageOf(id) !== at)) setPage("map")
    select(id, pan && !open)
    setOpen(isPhase(id) ? { kind: "phase", id } : { kind: "step", id, tab: tab.current })
  }, [select])
  const openPerson = useCallback((who: string) => setOpen({ kind: "overview", tab: "people", who }), [])
  /** To what is on the map only, from the other page too. */
  const onMap = (run: () => void) => () => { setPage("map"); run() }
  const page = (to: Page) => { setPage(to); setFitting(false); if (isPhone()) setMin(true) }
  /** The map goes with an agent, behind the idea too: the page someone is on stays. */
  const follow = useCallback((id: string) => select(id, true), [select])
  // The hand tool (or holding Space) only moves the canvas: a click picks the card and shows its connections, no dialog.
  const onStep = useCallback((id: string) => (viewport.hand ? select(id) : openStep(id, false)), [openStep, select])
  const onPhase = useCallback((id: string) => (viewport.hand ? select(id) : openStep(id)), [openStep, select])
  const overview = () => setOpen({ kind: "overview" })
  const toggleMin = () => setMin((m) => !m)
  const flash = (t: string) => { setCopied(t); setTimeout(() => setCopied(""), 1200) }
  const made = (kind: Kind) => { setExporting(false); if (kind === "md") flash("Copied") }
  const quick = (kind: Kind) => void quickExport(kind, scope ?? "").then((done) => done ? made(kind) : setExporting(kind))
  // What Copy link would copy right now: the selected or open step or phase, else the phase in view.
  const linkTarget = () => selected ?? (open && "id" in open ? open.id : null) ?? phaseInView() ?? ""
  const [linkFor, setLinkFor] = useState("")
  const copy = async () => {
    const id = linkTarget()
    try { await navigator.clipboard.writeText(id ? linkTo(id) : location.href); setCopied("Copied") } catch { setCopied("Copy failed") }
    setTimeout(() => setCopied(""), 1200)
  }

  // An agent starts, or the card asks which one: out of its way, and to the step it goes to, on the page someone is on.
  useEffect(() => {
    const started = (e: Event) => {
      const { detail: id } = e as CustomEvent<string | undefined>
      setOpen(null)
      if (!id) return
      select(id)
      zoomTo(id)
    }
    addEventListener("nomiss-start", started)
    return () => removeEventListener("nomiss-start", started)
  }, [select])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && (e.key === "k" || e.key === "f")) { e.preventDefault(); setCmd((c) => !c); return }
      if (mod && !e.shiftKey && e.code === "KeyB") { e.preventDefault(); toggleMin(); return }
      const typing = e.target instanceof Element && e.target.closest("input, textarea")
      const { open, cmd, selected, at } = live.current
      if (canWrite && mod && !e.altKey && !typing && !cmd && /^[zy]$/i.test(e.key)) { e.preventDefault(); void takeBack(e.shiftKey || e.key === "y" ? "redo" : "undo"); return }
      if (open || cmd || mod || typing || at !== "map") return
      if (e.key === "Escape") select(null)
      else if (e.shiftKey && e.code === "Digit1") fitAll()
      else if (e.shiftKey && e.code === "Digit2") selected ? zoomTo(selected) : goHere()
      else if (e.shiftKey && e.code === "Digit0") zoomAt(1, undefined, undefined, true)
      else if (e.key === "+" || e.key === "=") zoomAt(viewport.z * 1.5, undefined, undefined, true)
      else if (e.key === "-") zoomAt(viewport.z / 1.5, undefined, undefined, true)
      else if (e.key === "v") setTool("move")
      else if (e.key === "h") setTool("hand")
    }
    const hashchange = () => { const id = named(); if (known(id)) openStep(id) }
    // A step named in guidance or a decision opens that step's guidance.
    const stepLink = (e: MouseEvent) => {
      const id = (e.target as Element).closest<HTMLAnchorElement>("a[data-step]")?.dataset.step
      if (!id || !stepById.has(id) || e.metaKey || e.ctrlKey) return
      e.preventDefault()
      tab.current = "guidance"
      openStep(id)
    }
    // Whoever shows somewhere by name or picture: what they did here. Before the button they are on hears of it.
    const person = (e: MouseEvent) => {
      const at = (e.target as Element).closest<HTMLElement>("[data-person]")
      if (!at || viewport.moved && at.closest("[data-hit]")) return
      e.preventDefault()
      e.stopPropagation()
      setInviting(false)
      openPerson(at.dataset.person!)
    }
    addEventListener("keydown", key)
    addEventListener("hashchange", hashchange)
    addEventListener("click", stepLink)
    addEventListener("click", person, true)
    return () => { removeEventListener("keydown", key); removeEventListener("hashchange", hashchange); removeEventListener("click", stepLink); removeEventListener("click", person, true) }
  }, [select, openStep])

  const openHistory = () => setOpen({ kind: "overview", tab: "history" })
  const places: PaletteAction[] = [
    { id: "p:overview", label: "Overview", icon: FileText, keys: "project summary", run: overview },
    ...(P ? [{ id: "p:history", label: "History", icon: History, keys: "log activity who did what changes past", run: openHistory }] : []),
    ...(hasIdea() ? [{ id: "p:idea", label: "Idea", icon: Flower, keys: "page flower problem noguess", run: () => page("idea") }] : []),
    ...(hasIdea() || hasSystem() ? [{ id: "p:map", label: "Lifecycle", icon: Route, keys: "page map phases steps", run: () => page("map") }] : []),
    ...(hasSystem() ? [{ id: "p:system", label: "System", icon: Network, keys: "page parts architecture design diagram needs data kept", run: () => page("system") }] : []),
    { id: "p:here", label: stage ? inWords(stage, "Phase") : "Start", icon: Target, keys: "current here you are", run: onMap(goHere) },
    { id: "p:fit", label: "Whole map", icon: Maximize, keys: "zoom fit all", shortcut: `${SHIFT}1`, run: onMap(fitAll) },
    { id: "p:open", label: "Still open", icon: CircleAlert, keys: "missed open filter", run: onMap(() => setFilter("open")) },
    { id: "p:key", label: "Key steps", icon: Star, keys: "key filter", run: onMap(() => setFilter("key")) },
    { id: "p:export", label: "Export", icon: Download, keys: "pdf png svg html markdown", run: () => setExporting(true) },
    { id: "p:settings", label: "Settings", icon: Settings, keys: "preferences theme", run: () => setSettings(true) },
    ...(guest ? [] : [{ id: "p:add", label: "Add a phase", icon: Plus, keys: "new phase", run: () => setAdding(true) }]),
    ...(canWrite ? [{ id: "p:invite", label: "Share", icon: Invite, keys: "invite people friend team guest link", run: () => setInviting(true) }] : []),
  ]
  const idleText = `${prefs.idle ? "Hide" : "Show"} ${idle.length} not yet ${idle.length === 1 ? "phase" : "phases"}`
  const actions: PaletteAction[] = [
    ...(idle.length ? [{ id: "a:idle", label: idleText, icon: prefs.idle ? FoldHorizontal : UnfoldHorizontal, keys: "toggle waiting later empty", run: onMap(() => showIdle(!prefs.idle)) }] : []),
    ...offers.map((o) => ({ id: `a:start:${o.title}`, label: o.hint ? `Start an agent: ${o.title}, ${o.hint}` : o.title, icon: Play, keys: "run work agent claude codex opencode", run: () => start(o) })),
    ...(canFit ? [{ id: "a:fit", label: "Which steps fit", icon: ListFilter, keys: "scan all reduce fewer questions scope", run: onMap(() => setFitting(true)) }] : []),
    ...(["undo", "redo"] as const).filter((which) => canWrite && DATA[which]).map((which) => ({ id: `a:${which}`, label: `${which === "undo" ? "Undo" : "Redo"}: ${said(DATA[which]!)}`, icon: which === "undo" ? Undo2 : Redo2, keys: "back mistake revert", run: () => void takeBack(which) })),
    { id: "a:theme", label: dark ? "Light theme" : "Dark theme", icon: SunMoon, keys: "theme mode toggle", run: () => toggleTheme() },
    ...(guest ? [] : [{ id: "a:link", label: "Copy link", icon: Link, keys: "url", run: copy }]),
    { id: "a:md", label: AS.md, icon: Copy, keys: "export", run: () => quick("md") },
    { id: "a:min", label: min ? "Expand UI" : "Minimize UI", icon: Minimize2, shortcut: `${MOD}B`, run: toggleMin },
    ...(moved ? [{ id: "a:layout", label: "Reset layout", icon: LayoutDashboard, keys: "reset moved phases ties", run: onMap(autoLayout) }] : []),
    { id: "a:all", label: "Show all steps", icon: LayoutGrid, keys: "filter clear", run: onMap(() => setFilter("all")) },
    ...(canWrite ? [{ id: "a:stop", label: "Stop the server", icon: Power, keys: "shut down quit close serve", run: stop }] : []),
  ]

  return (
    <div className="relative h-dvh overflow-hidden bg-muted text-sm dark:bg-background">
      <Canvas tool={tool} away={away} onBackground={() => { select(null); closeStart() }}>
        <World version={viewing.rev} selected={selected} filter={filter} onStep={onStep} onPhase={onPhase} fits={fits} turn={turn} />
      </Canvas>
      {idea && <Idea min={min} first={first.current} out={open?.kind === "step" ? open.id : null} onOpen={openStep} />}
      {at === "system" && <System min={min} onOpen={openStep} />}

      <Sidebar min={min} at={at} onPage={page} selected={selected} onToggle={toggleMin} onOverview={overview} onSearch={() => setCmd(true)} onSelect={openStep} settings={settings} onSettings={() => setSettings((s) => !s)} onAddPhase={() => setAdding(true)} />

      {/* Beside the open sidebar, as far as a text in it can give way: where the project is, from lg on, and what a guest may do. */}
      <header data-floor="" className={cn("absolute top-3 right-3 z-10 flex h-12 items-center gap-1 rounded-xl border bg-sidebar ps-3 pe-2 text-sidebar-foreground shadow-md lg:max-w-[calc(100vw-21rem)]", guest && "md:max-w-[calc(100vw-21rem)]")}>
        <span className="me-1 hidden min-w-0 max-w-72 text-sm whitespace-pre text-muted-foreground lg:flex">{stageText()}</span>
        <Slide on={!away} className={cn("shrink-0", away && "-ms-1")}><ZoomMenu selected={selected} /></Slide>
        <DropdownMenu>
          <Tip label="Export" side="bottom">
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Export" className="max-sm:hidden" />}><Download /></DropdownMenuTrigger>
          </Tip>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="truncate first-letter:uppercase">{scopeKind(scope ?? "")}</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => quick("pdf")}><FileDown />{AS.pdf}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => quick("png")}><ImageDown />{AS.png}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => quick("svg")}><ImageDown />{AS.svg}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => quick("md")}><Copy />{AS.md}</DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={downloadHtml}><FileCode />Download the page as HTML</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setExporting(true)}><SlidersHorizontal />More options…</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {/* A map somebody serves is shared with a link that opens elsewhere too. */}
        {!guest && !canWrite && <Tip label={copied === "Copied" ? `Link to ${scopeKind(linkFor)} copied` : copied || `Copy link to ${scopeKind(linkFor)}`} side="bottom">
          <Button variant="ghost" size="icon" onClick={copy} onPointerEnter={() => setLinkFor(linkTarget())} onFocus={() => setLinkFor(linkTarget())} aria-label={`Copy link to ${scopeKind(linkFor)}`}><Copied on={copied === "Copied"} chain={<Link />} className="size-[18px]" /></Button>
        </Tip>}
        <Versions />
        {canWrite && <Separator orientation="vertical" className="mx-1 h-6 self-center! max-sm:hidden" />}
        {guest && <><Separator orientation="vertical" className="mx-1 h-6 self-center! max-sm:hidden" /><GuestNote /></>}
        {canWrite && <AgentsButton onOpen={openStep} />}
        {canWrite && (
          <Popover open={asking} onOpenChange={setAsking}>
            <Tip label="Stop the server" side="bottom">
              <PopoverTrigger render={<Button variant="ghost" size="icon" aria-label="Stop the server" className="text-muted-foreground" />}><Power /></PopoverTrigger>
            </Tip>
            <PopoverContent side="bottom" align="end" className="w-80 gap-3 p-4">
              <p className="font-medium">Stop the server?</p>
              <p className="text-sm text-muted-foreground">Changes stop saving until you run <code className="rounded bg-muted px-1.5 py-0.5">nomiss serve</code> again.</p>
              {refused && <p role="alert" className="text-sm text-destructive">{refused}</p>}
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setAsking(false)}>Cancel</Button>
                <Button variant="destructive" size="sm" onClick={stop}>Stop</Button>
              </div>
            </PopoverContent>
          </Popover>
        )}
        {canWrite && <Share open={inviting} onOpen={setInviting} />}
      </header>
      <Viewing min={min} />
      <ExportDialog open={exporting} onClose={() => setExporting(false)} onMade={made} initial={scope} />
      <SettingsPanel open={settings} onClose={() => setSettings(false)} />
      {prefs.minimap && <Minimap away={away} />}
      {stopped
        ? <Cover icon={<Power />} title="The server is stopped">Run <code className="rounded bg-muted px-1.5 py-0.5">nomiss serve</code> again, and this page goes on where it was.</Cover>
        : gone && <Cover icon={<FolderX />} title={gone.title}>{gone.why}</Cover>}

      {/* Centred in the room beside the open sidebar (18rem plus its 0.75rem gap), so the two never overlap; what is above it has that room too. In a narrow window they do: a card that asks something lies over the sidebar, the bar alone under it. In a row, or in two where someone set their text large on a phone. */}
      <section aria-label="Tools" data-floor="" className={cn("absolute bottom-3 left-1/2 z-10 flex h-12 w-max max-w-(--room) -translate-x-1/2 items-center gap-2 sm:has-[#above>section]:z-20 max-sm:w-full max-sm:gap-1 max-[18rem]:h-auto max-[18rem]:flex-wrap rounded-xl border border-transparent p-2 text-sidebar-foreground transition-[left] duration-220 ease-spring motion-reduce:transition-none [--room:calc(100vw-1.5rem)]", !min && "md:left-[calc(50%+9.75rem)] md:[--room:calc(100vw-21rem)]")}>
        {/* Its glass is behind it: a blur on the bar itself would leave the cards above it, which are in it, nothing to blur. */}
        <div aria-hidden className="behind absolute -inset-px -z-10 rounded-xl border bg-sidebar shadow-md" />
        {/* Beside it where there is room, or else on it. */}
        {prefs.mascot !== "off" && <svg aria-hidden viewBox="-1 -1 2 2" className="pointer-events-none absolute right-4 bottom-full size-8.5 overflow-visible lg:right-auto lg:bottom-0 lg:left-full lg:ms-7 lg:size-10"><Home /></svg>}
        {canWrite && (
          <div id="above" data-edge="in" inert={filtering} className={cn("pointer-events-none absolute inset-x-0 bottom-full flex flex-col items-center transition-opacity duration-150 *:pointer-events-auto", filtering && "opacity-0")}>
            <Asked onOpen={openStep} />
            <Above fitting={fitting} onOpen={openStep} onFits={setFits} onFitted={() => setFitting(false)} />
            <AgentStrip idea={away} onOpen={openStep} onFollow={follow} />
            {canFit && !fitting && !away && <FitHint onOpen={() => setFitting(true)} />}
          </div>
        )}
        <Slide on={!away} className={cn(away && "-me-2 max-sm:-me-1")}>
          <span className="flex items-center gap-2">
            <Segmented label="Tool" value={tool} onChange={setTool} options={[["move", "Move", MousePointer2, ["V"]], ["hand", "Hand tool", Hand, ["H"]]]} className="max-sm:hidden" />
            <Separator orientation="vertical" className="mx-1 h-6 self-center! max-sm:hidden" />
            <GoButton />
          </span>
        </Slide>
        {canThink && <Slide on={idea && prefs.noguess} className={cn(!(idea && prefs.noguess) && "-me-2 max-sm:-me-1")}><OpenInNoguess /></Slide>}
        {canWrite && <StartButton quiet={fitting} />}
        <Separator orientation="vertical" className={cn("mx-1 h-6 self-center! max-sm:hidden", away && !DATA.undo && !DATA.redo && "hidden")} />
        {canWrite && ([["undo", "Undo", Undo2, [MOD, "Z"]], ["redo", "Redo", Redo2, REDO]] as const).map(([which, word, Icon, keys]) => (
          <Slide key={which} on={!!DATA[which]} className={cn(!DATA[which] && "-ms-2 max-sm:-ms-1")}>
            <Tip label={DATA[which] ? `${word}: ${said(DATA[which])}` : word} keys={[...keys]}>
              <Button variant="ghost" size="icon" aria-label={word} onClick={() => takeBack(which)} className="text-muted-foreground"><Icon /></Button>
            </Tip>
          </Slide>
        ))}
        {/* What stands above the toolbar makes room for the menu, and is there again after it. */}
        <Slide on={!away} className={cn(away && "-ms-2 max-sm:-ms-1")}><DropdownMenu open={filtering} onOpenChange={setFiltering}>
          <Tip label={filter === "all" ? "Filter" : `Filter: ${FILTERS.find(([v]) => v === filter)![1]}`}>
            <DropdownMenuTrigger render={<Button variant={filter === "all" ? "ghost" : "secondary"} aria-label={`Filter, ${plural(shown, "step")}`} className={cn("gap-1.5 px-2 tabular-nums", filter === "all" && "text-muted-foreground")} />}>
              <Swap on={filter !== "all"} from={<ListFilter />} to={filter === "open" ? <CircleAlert /> : <Star />} />
              <span className="max-[359px]:hidden">{shown}</span>
            </DropdownMenuTrigger>
          </Tip>
          <DropdownMenuContent side="top" align="center" sideOffset={14} className="w-60">
            <DropdownMenuRadioGroup value={filter} onValueChange={setFilter}>
              {FILTERS.map(([v, label, Icon]) => <DropdownMenuRadioItem key={v} value={v}><Icon />{label}</DropdownMenuRadioItem>)}
            </DropdownMenuRadioGroup>
            {(canFit || P) && <DropdownMenuSeparator />}
            {canFit && (
              <DropdownMenuItem onClick={() => setFitting(true)}><ListChecks />Which steps fit<span className="ms-auto text-xs text-muted-foreground tabular-nums">{fitCount()}</span></DropdownMenuItem>
            )}
            {P && <DropdownMenuItem onClick={openHistory}><History />History</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu></Slide>
        <Slide on={!away && idle.length > 0} className={cn("max-lg:hidden", (away || !idle.length) && "-ms-2")}>
          <Tip label={idleText}>
            <Button variant="ghost" aria-label={idleText} onClick={() => showIdle(!prefs.idle)} className="gap-0 px-2 text-muted-foreground tabular-nums">
              <Swap on={!prefs.idle} from={<FoldHorizontal />} to={<UnfoldHorizontal />} />
              <Slide on={!prefs.idle}><span className="ps-1.5 pe-0.5">{idle.length}</span></Slide>
            </Button>
          </Tip>
        </Slide>
        <Slide on={!away && moved} className={cn("max-lg:hidden", (away || !moved) && "-ms-2")}>
          <span className="flex items-center gap-2">
            <Separator orientation="vertical" className="mx-1 h-6 self-center!" />
            <Tip label="Put back what you moved">
              <Button variant="ghost" size="icon" aria-label="Reset layout" onClick={autoLayout}><LayoutDashboard /></Button>
            </Tip>
          </span>
        </Slide>
      </section>

      <Details
        open={open}
        onClose={() => { setOpen(null); if (selected) reveal(selected) }}
        onOpen={openStep}
        onOverview={overview}
        onTab={(t) => setOpen((o) => o && ({ ...o, tab: t, who: undefined } as Open))}
      />

      <Palette open={cmd} onClose={() => setCmd(false)} places={places} actions={actions} onStep={openStep} onPhase={openStep} onPerson={openPerson} />
      <AddPhaseDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  )
}

const HEARD = ["keydown", "keyup", "pointerdown", "mousedown", "touchstart", "click", "focusin", "focusout"]
/** Over everything while there is no map to write to. What is open or half written under it stays, and hears of nothing until it is back. */
function Cover({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!, hush = (e: Event) => {
      e.stopImmediatePropagation()
      if ((e as KeyboardEvent).key === "Escape") e.preventDefault() // the browser would close it
    }
    HEARD.forEach((what) => addEventListener(what, hush, true))
    dialog.showModal()
    return () => { dialog.close(); HEARD.forEach((what) => removeEventListener(what, hush, true)) }
  }, [])
  // On its own, as an open dialog hides the page it was opened from.
  return createPortal(
    <dialog ref={ref} aria-labelledby="cover" onClose={(e) => e.currentTarget.showModal()} className="animate-in fade-in-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-background/90 text-foreground outline-none backdrop-blur-sm">
      <div className="grid min-h-full place-items-center p-4">
        <div className="flex max-w-xl min-w-0 flex-col items-center gap-2 text-center [&>svg]:size-5 [&>svg]:text-muted-foreground">
          {icon}
          <p id="cover" className="text-base font-medium">{title}</p>
          <p className="wrap-anywhere text-muted-foreground select-text">{children}</p>
        </div>
      </div>
    </dialog>,
    document.body,
  )
}

/** One card at a time above the toolbar: what the person just asked for, then what an agent did. While an agent asks, none. */
function Above({ fitting, onOpen, onFits, onFitted }: { fitting: boolean; onOpen: (id: string) => void; onFits: (ids: Set<string> | null) => void; onFitted: () => void }) {
  const { run } = useActivity(), { note, card } = useStarting()
  if (run?.state === "asks") return null // its questions have the window, or wait in a line of their own
  const said = run && run.state !== "working" && <RunCard run={run} onOpen={onOpen} />
  if (note) return <StartNote />
  if (card === "look") return <LookCard onOpen={onOpen} onClose={closeStart} />
  if (card) return <StartCard />
  return fitting ? <FitCard onFits={onFits} onClose={onFitted} /> : said
}

let VERSIONS: ReturnType<typeof versionsOf>
derive(() => { VERSIONS = P ? versionsOf(steps) : [CURRENT] })
const day = (d: string) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short" })
function Versions() {
  const viewing = useViewing()
  if (VERSIONS.length < 2) return null
  const i = Math.max(0, VERSIONS.findIndex((v) => v.rev === viewing.rev))
  return (
    <DropdownMenu>
      <Tip label={viewing.rev ? `Showing the map on ${day(viewing.date!)}` : "Versions"} side="bottom">
        <DropdownMenuTrigger render={<Button variant={viewing.rev ? "secondary" : "ghost"} size={viewing.rev ? "default" : "icon"} aria-label="Versions" className={cn("max-sm:hidden", !viewing.rev && "text-muted-foreground")} />}>
          <History />{viewing.rev && day(viewing.date!)}
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent side="bottom" align="end" className="max-h-96 w-80">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Versions</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={String(i)} onValueChange={(v) => viewAt(VERSIONS[Number(v)])}>
            {VERSIONS.map((v, n) => (
              <DropdownMenuRadioItem key={v.rev ?? "now"} value={String(n)} closeOnClick className="items-start">
                <span className="grid min-w-0">
                  <span className="truncate">{v.rev ? v.subject : "Now"}</span>
                  {v.rev && <span className="text-xs text-muted-foreground tabular-nums">{day(v.date!)}, {plural(changedIn(v.rev), "step")} changed</span>}
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}


/** While an older version is on screen: which one, how many steps differ from now, and the way back. */
function Viewing({ min }: { min: boolean }) {
  const viewing = useViewing()
  if (!viewing.rev) return null
  const differ = steps.filter(differsNow).length
  return (
    <div ref={fades} role="status" className={cn("card-in absolute bottom-18 left-1/2 z-10 flex h-12 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-3 rounded-xl border bg-sidebar ps-4 pe-2 text-sm text-sidebar-foreground shadow-md", !min && "md:left-[calc(50%+9.75rem)]")}>
      <History className="size-4 text-muted-foreground" />
      <span className="truncate">The map on {day(viewing.date!)}: <span className="text-info">{differ ? `${plural(differ, "step")} differ from now` : "same as now"}</span></span>
      <Button variant="secondary" size="sm" onClick={() => viewAt(CURRENT)}>Back to now</Button>
    </div>
  )
}

const toHere = () => stage ? `Go to ${inWords(stage)}` : "See everything"
/** Back to the phase the project is in. There already, it is a lit icon, as in a maps app. */
function GoButton() {
  const here = useHere(), label = toHere()
  return (
    <Tip label={here ? `You are at ${inWords(stage!)}` : label}>
      <Button variant={canWrite || here ? "ghost" : "default"} aria-label={label} aria-current={here ? "location" : undefined} onClick={goHere} className={cn("gap-0 px-2", here && "text-info hover:text-info")}>
        <Target />
        <Slide on={!here} className={cn(canWrite && "max-sm:hidden")}><span className="block max-w-[45vw] truncate ps-2 pe-1 sm:max-w-56">{label}</span></Slide>
      </Button>
    </Tip>
  )
}

function ZoomMenu({ selected }: { selected: string | null }) {
  const pct = useZoom(), at = (z: () => number) => () => zoomAt(z(), undefined, undefined, true)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" aria-label={`Zoom, ${pct}%`} className="gap-1 px-2 tabular-nums max-sm:hidden" />}>
        {pct}%<ChevronDown className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={at(() => viewport.z * 1.5)}>Zoom in<DropdownMenuShortcut>+</DropdownMenuShortcut></DropdownMenuItem>
        <DropdownMenuItem onClick={at(() => viewport.z / 1.5)}>Zoom out<DropdownMenuShortcut>−</DropdownMenuShortcut></DropdownMenuItem>
        <DropdownMenuItem onClick={at(() => 1)}>Zoom to 100%<DropdownMenuShortcut>{SHIFT}0</DropdownMenuShortcut></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={fitAll}>See everything<DropdownMenuShortcut>{SHIFT}1</DropdownMenuShortcut></DropdownMenuItem>
        {(selected || stage) && <DropdownMenuItem onClick={() => selected ? zoomTo(selected) : goHere()}>{selected ? `Go to this ${isPhase(selected) ? "phase" : "step"}` : toHere()}<DropdownMenuShortcut>{SHIFT}2</DropdownMenuShortcut></DropdownMenuItem>}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Sidebar({ min, at, onPage, selected, onToggle, onOverview, onSearch, onSelect, settings, onSettings, onAddPhase }: {
  min: boolean
  at: Page
  onPage: (to: Page) => void
  selected: string | null
  onToggle: () => void
  onOverview: () => void
  onSearch: () => void
  onSelect: (id: string) => void
  settings: boolean
  onSettings: () => void
  onAddPhase: () => void
}) {
  const [expanded, setExpanded] = useState(() => new Set(stage ? [stage.id] : []))
  const allOpen = DATA.phases.every((p) => expanded.has(p.id))
  const fold = allOpen ? "Fold all phases" : "Unfold all phases"
  const current = selected ? phaseOf(selected).id : null
  useEffect(() => {
    if (current) setExpanded((s) => (s.has(current) ? s : new Set(s).add(current)))
    if (selected) {
      // Once its phase has unfolded.
      const t = setTimeout(() => document.getElementById("l:" + selected)?.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" }), 220)
      return () => clearTimeout(t)
    }
  }, [current, selected])
  const hover = (id: string, on: boolean) => document.getElementById((isPhase(id) ? "f:" : "n:") + id)?.toggleAttribute("data-hover", on)
  const label = min ? "Expand UI" : "Minimize UI"
  const row = "flex min-h-8 py-1.5 w-full min-w-0 items-center gap-2 rounded-md px-2 text-left text-sm outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sidebar-ring data-selected:bg-sidebar-accent data-selected:font-medium data-selected:text-sidebar-accent-foreground"

  return (
    <aside ref={smooth} aria-label="Layers" data-floor="" className={cn("absolute top-3 left-3 z-10 flex flex-col overflow-hidden rounded-xl border bg-sidebar text-sidebar-foreground shadow-md", min ? "h-12 max-w-80 max-sm:max-w-[calc(100vw-12.5rem)]" : "bottom-3 w-72 max-md:z-20 max-sm:right-3 max-sm:w-auto")}>
      <header className={cn("flex h-12 shrink-0 items-center gap-1 border-b px-2", min && "border-transparent")}>
        {/* First, so that it stays under the pointer when the panel opens and closes. */}
        <Tip label={label} keys={[MOD, "B"]} side="bottom">
          <Button variant="ghost" size="icon" aria-label={label} aria-expanded={!min} onClick={onToggle} className="text-muted-foreground"><PanelLeft /></Button>
        </Tip>
        <Button variant="ghost" onClick={onOverview} aria-label={`${P?.name ?? "nomiss"}, project overview`} className="min-w-0 shrink justify-start gap-2 px-2 text-sm font-semibold">
          <Logo className="max-[359px]:hidden" /><span dir="auto" className="truncate">{P?.name ?? "nomiss"}</span>
        </Button>
      </header>
      {!min && (
        <div ref={fades} className="flex min-h-0 flex-1 flex-col sm:w-71.5">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="flex flex-col gap-1 p-2">
              <div className="flex h-8 items-center justify-between ps-2">
                <h2 className="text-sm font-medium">Pages</h2>
                <Tip label="Search" keys={[MOD, "K"]} side="bottom">
                  <Button variant="ghost" size="icon-sm" aria-label="Search" onClick={onSearch} className="text-muted-foreground"><Search /></Button>
                </Tip>
              </div>
              {([["Idea", "idea", Flower, hasIdea()], ["Lifecycle", "map", Route, true], ["System", "system", Network, hasSystem()]] as const).map(([name, to, Icon, there]) => there && (
                <button key={name} type="button" onClick={() => onPage(to)} data-selected={at === to || undefined} aria-current={at === to ? "page" : undefined} className={row}><Icon className="size-4 text-muted-foreground" />{name}</button>
              ))}
            </div>
            <Separator />
            <nav aria-label="Phases and steps" className="flex flex-col gap-0.5 p-2">
              <div className="flex h-8 items-center justify-between ps-2">
                <h2 className="text-sm font-medium">Layers</h2>
                <Tip label={fold} side="bottom">
                  <Button variant="ghost" size="icon-sm" aria-label={fold} onClick={() => setExpanded(new Set(allOpen ? [] : DATA.phases.map((p) => p.id)))} className="text-muted-foreground">{allOpen ? <ChevronsDownUp /> : <ChevronsUpDown />}</Button>
                </Tip>
              </div>
              {DATA.phases.map((ph) => {
                const isOpen = expanded.has(ph.id)
                const toggle = () => setExpanded((s) => { const n = new Set(s); if (n.has(ph.id)) n.delete(ph.id); else n.add(ph.id); return n })
                return (
                  <Collapsible key={ph.id} open={isOpen} onOpenChange={toggle}>
                    <div className="flex items-center" onMouseEnter={() => hover(ph.id, true)} onMouseLeave={() => hover(ph.id, false)}>
                      <CollapsibleTrigger
                        aria-label={`${isOpen ? "Collapse" : "Expand"} ${ph.title}`}
                        className="grid size-6 shrink-0 place-items-center rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                      >
                        <ChevronRight className={cn("size-4 transition-transform motion-reduce:transition-none", isOpen && "rotate-90")} />
                      </CollapsibleTrigger>
                      <button type="button" id={"l:" + ph.id} data-selected={selected === ph.id || undefined} onClick={() => { onSelect(ph.id); if (!isOpen) toggle() }} className={cn(row, "ps-1", outOfScope(ph) && "text-muted-foreground")}>
                        {ph === stage ? <Smile className="size-4 shrink-0 text-info" /> : <Frame className="size-4 shrink-0 text-muted-foreground" />}
                        <span className="min-w-0 flex-1 text-pretty wrap-anywhere">{numbered(ph)}{ph === stage && <span className="sr-only">, you are here</span>}</span>
                      </button>
                    </div>
                    <CollapsibleContent><div className="flex flex-col gap-0.5 py-0.5">
                      {ph.items.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          id={"l:" + s.id}
                          data-selected={selected === s.id || undefined}
                          onClick={() => onSelect(s.id)}
                          onMouseEnter={() => hover(s.id, true)}
                          onMouseLeave={() => hover(s.id, false)}
                          className={cn(row, "ps-12", s.status === "unwritten" && "text-muted-foreground")}
                        >
                          <StatusIcon status={statusOf(s)} />
                          <span className="min-w-0 flex-1 text-pretty wrap-anywhere">{s.title}</span>
                        </button>
                      ))}
                    </div></CollapsibleContent>
                  </Collapsible>
                )
              })}
              {!guest && <button type="button" onClick={onAddPhase} className={cn(row, "ps-1 text-muted-foreground hover:text-foreground")}><Plus className="size-4" />Add phase</button>}
            </nav>
          </div>
          <footer className="flex shrink-0 items-center gap-1 border-t p-2">
            <Button id="settings" variant="ghost" aria-expanded={settings} onClick={onSettings} className="flex-1 justify-start px-2 text-muted-foreground"><Settings />Settings</Button>
            <Version />
            <Help />
          </footer>
        </div>
      )}
    </aside>
  )
}

type Note = { version: string; date?: string; html: string }
type Release = { version: string; latest?: string; newer?: boolean; run?: boolean; how?: string; problem?: string; releases?: Note[] }

const DAY = 24 * 3600e3
const ago = (date?: string) => {
  if (!date) return ""
  const days = Math.round((new Date(new Date().toDateString()).getTime() - new Date(date + "T00:00").getTime()) / DAY)
  return days <= 0 ? "today" : days === 1 ? "yesterday" : new Date(date + "T00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

const HOLD_MS = 1200
// Updating restarts the map, so it waits for a deliberate hold, not a stray click.
function HoldButton({ onDone, label, children }: { onDone: () => void; label: string; children: React.ReactNode }) {
  const [held, setHeld] = useState(false)
  const timer = useRef(0)
  const stop = (sound: "go" | "down" = "down") => { setHeld(false); if (timer.current) play(sound); clearInterval(timer.current); timer.current = 0 }
  // It clicks as it fills, a notch at a time.
  const start = () => { let notch = 0; setHeld(true); play("tick"); timer.current = window.setInterval(() => { if (++notch < 12) play("tick", notch); else { stop("go"); onDone() } }, HOLD_MS / 12) }
  const key = (e: React.KeyboardEvent) => e.key === " " || e.key === "Enter"
  return (
    <Button onPointerDown={start} onPointerUp={() => stop()} onPointerLeave={() => stop()} onPointerCancel={() => stop()}
      onKeyDown={(e) => { if (key(e)) { e.preventDefault(); if (!e.repeat) start() } }} onKeyUp={(e) => key(e) && stop()}
      aria-label={label} className="relative overflow-hidden select-none">
      <span aria-hidden className={cn("absolute inset-y-0 start-0 bg-primary-foreground/25", held ? "w-full transition-[width] ease-linear" : "w-0 transition-[width] duration-200")} style={held ? { transitionDuration: `${HOLD_MS}ms` } : undefined} />
      <span className="relative">{held ? "Keep holding…" : children}</span>
    </Button>
  )
}

// The version in the sidebar footer; served, it checks for a new release, lists what changed and can update to it.
function Version() {
  const [info, setInfo] = useState<Release | null>(null)
  const [state, setState] = useState<"" | "checking" | "updating" | "restarting" | "failed" | "gone">("")
  const [output, setOutput] = useState("")
  const head = useRef<HTMLParagraphElement>(null)
  const check = (fresh: boolean) => (navigator.onLine ? fetch(fresh ? "/update?fresh" : "/update", { signal: AbortSignal.timeout(20000) }).then((r) => r.json()) : Promise.reject())
    .catch(() => ({ problem: navigator.onLine ? "GitHub did not answer." : "You are offline." })).then((found: Partial<Release>) => setInfo((was) => ({ version: DATA.version, releases: was?.releases, ...found })))
  useEffect(() => { if (canWrite) check(false) }, [])
  const older = DATA.summary?.older ?? 0
  const olderText = `${plural(older, "step")} on this map ${older === 1 ? "was" : "were"} decided with a newer nomiss. Update it to see the check your teammates see.`
  const warn = older > 0 && <span aria-hidden className="size-1.5 rounded-full bg-warning" />
  const newer = info?.newer && `nomiss ${info.latest} is out, this is ${DATA.version}`
  const label = <span className="tabular-nums">{newer ? `Update to ${info.latest}` : `v${DATA.version}`}</span>
  if (!canWrite) return <Tip label={older ? olderText : `nomiss ${DATA.version}`} side="top"><span tabIndex={older ? 0 : undefined} className="flex items-center gap-1.5 px-2 text-xs text-muted-foreground">{label}{warn}</span></Tip>
  const busy = state === "checking" || state === "updating" || state === "restarting"
  const recheck = () => { setState("checking"); check(true).finally(() => setState("")) }
  const update = async () => {
    setState("updating")
    try {
      await write("update", {})
    } catch (error) {
      // No answer at all: another page's update came first, and this nomiss is gone.
      if (!(error instanceof TypeError)) {
        const text = error instanceof Error ? error.message : ""
        setOutput((() => { try { return JSON.parse(text).output } catch { return text } })() || "The update did not run.")
        return setState("failed")
      }
    }
    // The server starts again on the new version: reload once it answers with it.
    updating = true // away for a moment, not stopped
    setState("restarting")
    const since = Date.now()
    // A server too old to know /update answers 404: it is up, so reload.
    const wait = () => fetch("/update").then((r) => (r.status === 404 ? { version: "" } : r.json())).then((now: Release) => now.version !== DATA.version ? location.reload() : Promise.reject())
      .catch(() => (Date.now() - since > 60000 ? setState("gone") : setTimeout(wait, 1000)))
    setTimeout(wait, 1000)
  }
  const title = state === "checking" ? "Checking for updates…"
    : state === "updating" ? `Updating to ${info?.latest}…`
    : state === "restarting" ? `Starting nomiss ${info?.latest}…`
    : state === "failed" ? "The update failed"
    : state === "gone" ? "nomiss did not start again"
    : info?.problem ? "Could not check for updates"
    : info?.newer ? `nomiss ${info.latest} is out` : "Up to date"
  return (
    <Popover onOpenChange={(open) => { if (open && !busy) recheck() }}>
      <Tip label={older ? olderText : newer || "Check for updates"} side="top">
        <PopoverTrigger render={<Button variant="ghost" size="sm" aria-label={newer ? `Update to ${info.latest}, this is ${DATA.version}` : `v${DATA.version}, check for updates`} className="gap-1.5 px-2 text-xs text-muted-foreground" />}>
          {label}{warn || (newer && <span aria-hidden className="size-1.5 rounded-full bg-info" />)}
        </PopoverTrigger>
      </Tip>
      <PopoverContent {...useBeside()} initialFocus={head} className="w-96 gap-0 overflow-hidden rounded-xl p-0">
        <img src={banner} alt="nomiss" width={768} height={232} className="h-auto w-full bg-black" />
        <div className="flex items-baseline justify-between gap-3 px-4 pt-4 pb-3">
          <p ref={head} tabIndex={-1} className="font-semibold outline-none" aria-live="polite">{title}</p>
          <p className="text-xs text-muted-foreground tabular-nums">{DATA.version}</p>
        </div>
        <div className="max-h-[min(24rem,55vh)] overflow-y-auto px-4 pb-3">
          {state === "failed" && <pre className="mb-3 max-h-48 overflow-auto rounded-md bg-muted p-2 text-xs whitespace-pre-wrap">{output}</pre>}
          {state === "gone" && <p className="mb-3 text-sm">The update ran. Run <code className="rounded bg-muted px-1.5 py-0.5">nomiss serve</code> to open the map again.</p>}
          {older > 0 && <p className="mb-3 text-sm text-warning">{olderText}</p>}
          {info?.problem && <p className="mb-3 text-sm text-muted-foreground">{info.problem}</p>}
          {info?.newer && !info.run && <p className="mb-3 text-sm text-muted-foreground">Update it with: <code className="rounded bg-muted px-1.5 py-0.5 break-words">{info.how}</code></p>}
          <div className="grid gap-4">
            {info?.releases?.map((r, i, all) => (
              <section key={r.version} className="grid gap-1.5">
                <h3 className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <span className="font-semibold tabular-nums">{r.version}</span>
                  <span className="text-xs text-muted-foreground">{ago(r.date)}</span>
                  {r.version === DATA.version ? <span className="flex items-center gap-1 text-xs text-success"><Check className="size-3.5" />This one</span>
                    : i < all.findIndex((x) => x.version === DATA.version) && <span className="text-xs font-medium text-info">New</span>}
                </h3>
                <div className="text-sm leading-6 wrap-anywhere text-muted-foreground [&_b]:font-semibold [&_b]:text-foreground [&_li]:my-1 [&_ul]:list-disc [&_ul]:ps-5 [&_ul]:marker:text-muted-foreground/60" dangerouslySetInnerHTML={{ __html: r.html }} />
              </section>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t p-3">
          <a href="https://github.com/seifelesllamseif/nomiss" target="_blank" rel="noreferrer" className="me-auto rounded-md px-1 text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">GitHub</a>
          <Button variant="outline" disabled={busy} onClick={recheck}><RefreshCw className={cn(state === "checking" && "animate-spin motion-reduce:animate-none")} />Check now</Button>
          {info?.newer && info.run && !busy && state !== "gone" && <HoldButton onDone={update} label={`Hold to update to ${info.latest}`}>Hold to update</HoldButton>}
        </div>
      </PopoverContent>
    </Popover>
  )
}

const HELP_TAB = "h-full bg-transparent! data-active:border-transparent! data-active:shadow-none!"
const HELP_PANEL = "px-1 pb-1 transition-[opacity,visibility] duration-200 ease-in-out not-[[hidden]]:delay-150 [&[hidden]]:invisible [&[hidden]]:opacity-0"
function Help() {
  const rows: [string, string[][]][] = [
    ["Search", [[MOD, "K"]]],
    ["Move tool", [["V"]]],
    ["Hand tool", [["H"], ["Space"]]],
    ["Pan", [["Scroll"], ["Drag"]]],
    ["Tie wires", [[SHIFT, "Drag"]]],
    ["Untie them", [["Double-click"]]],
    ["Zoom", [[MOD, "Scroll"]]],
    ["Zoom in, out", [["+"], ["−"]]],
    ["Zoom to 100%", [[SHIFT, "0"]]],
    ["See everything", [[SHIFT, "1"]]],
    ["Go to where you are", [[SHIFT, "2"]]],
    ["Deselect, close", [["Esc"]]],
    ["Sidebar", [[MOD, "B"]]],
    ...(canWrite ? [["Undo, redo", [[MOD, "Z"], REDO]] as [string, string[][]]] : []),
  ]
  return (
    <Popover>
      <Tip label="What the icons mean, and shortcuts" side="top">
        <PopoverTrigger render={<Button variant="ghost" size="icon" aria-label="Help" className="text-muted-foreground" />}><CircleHelp /></PopoverTrigger>
      </Tip>
      <PopoverContent {...useBeside()} aria-label="Help" className="w-[25rem] rounded-xl p-3">
        <Tabs defaultValue="marks" className="gap-3">
        <TabsList className="relative isolate h-9 w-full">
          <TabsTrigger value="marks" className={HELP_TAB}>Marks</TabsTrigger>
          <TabsTrigger value="keys" className={HELP_TAB}>Keys</TabsTrigger>
          <TabsIndicator className="rounded-md bg-background shadow-sm dark:bg-input/60" />
        </TabsList>
        {/* Both in one place, so the panel is as high for the one as for the other. */}
        <div className="stacked grid grid-cols-1 *:col-start-1 *:row-start-1">
        <TabsContent value="marks" keepMounted className={HELP_PANEL}><StatusLegend /></TabsContent>
        <TabsContent value="keys" keepMounted className={HELP_PANEL}>
        <dl className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 text-[13px] [&_kbd]:h-5 [&_kbd]:min-w-5 [&_kbd]:text-[11px]">
          {rows.map(([label, combos]) => (
            <div key={label} className="contents">
              <dt>{label}</dt>
              <dd className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
                {combos.map((keys, i) => (
                  <span key={i} className="contents">
                    {i > 0 && "or"}
                    <KbdGroup>{keys.map((k) => <Kbd key={k}>{k}</Kbd>)}</KbdGroup>
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        </TabsContent>
        </div>
        </Tabs>
      </PopoverContent>
    </Popover>
  )
}
