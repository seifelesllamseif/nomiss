// ⌘K: search the map and run anything, after reelhouse's palette. Empty, it's short: the steps last opened here, the
// main places as tiles, a few actions. Typed, every step, phase, place, action and person is found, grouped, best
// group first. A prefix narrows it: > steps, # phases, / go to, ! actions, @ people.
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { CornerDownLeft, Layers2, Search, type LucideIcon } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { avatar } from "@/avatar"
import { StatusIcon } from "@/status"
import { DATA, P, STATUS, num, phaseOf, settled, stepById, steps, statusOf, type Status, type Step } from "@/data"

export type PaletteAction = { id: string; label: string; icon: LucideIcon; keys?: string; shortcut?: string; hint?: string; run: () => void }

type Scope = "all" | "steps" | "phases" | "go" | "do" | "people"
type Group = "Recent" | "Places" | "Steps" | "Go to" | "Phases" | "Actions" | "People"
type Bars = { word: string; n: number; tone: string }
type Row = {
  id: string; label: string; hint?: string; icon?: LucideIcon; lead?: ReactNode; group: Group; scope: Scope; keys?: string
  shortcut?: string; bars?: Bars; when?: string; score?: number; more?: Scope; step?: string; run: () => void
}

const PREFIX: [string, Scope, string][] = [[">", "steps", "steps"], ["#", "phases", "phases"], ["/", "go", "go to"], ["!", "do", "actions"], ["@", "people", "people"]]
const ORDER: Group[] = ["Recent", "Places", "Steps", "Go to", "Phases", "Actions", "People"]
const COLS = 4
const CAP = 5

const parseQuery = (raw: string): { scope: Scope; term: string } => {
  const text = raw.trimStart()
  const hit = PREFIX.find(([p]) => text.startsWith(p))
  return hit ? { scope: hit[1], term: text.slice(1).trim() } : { scope: "all", term: text.trim() }
}
const byGroup = <T,>(items: T[], groupOf: (t: T) => Group): [Group, T[]][] => {
  const out = new Map<Group, T[]>()
  for (const t of items) out.set(groupOf(t), [...(out.get(groupOf(t)) ?? []), t])
  return [...out]
}
// Every word must match: the start of the label beats a word in it, beats anywhere in it, beats the hint or keys.
function scoreOf(label: string, more: string, query: string): number {
  const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean)
  const l = label.toLocaleLowerCase()
  const m = more.toLocaleLowerCase()
  let total = 0
  for (const w of words) {
    const s = l.startsWith(w) ? 4 : ` ${l}`.includes(` ${w}`) ? 3 : l.includes(w) ? 2 : m.includes(w) ? 1 : 0
    if (!s) return 0
    total += s
  }
  return l === query.trim().toLocaleLowerCase() ? total + 2 : total
}
const since = (ms: number) => {
  const m = Math.max(0, Math.round((Date.now() - ms) / 60_000))
  return m < 1 ? "now" : m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`
}

// Steps opened from here, newest first.
const RECENT_KEY = "nomiss-recent"
const recent = (): string[] => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") } catch { return [] } }
const remember = (id: string) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...recent().filter((x) => x !== id)].slice(0, 4))) } catch { /* private mode */ } }

// The newest dated change; an uncommitted edit has no date.
const changed = (s: Step) => { const d = s.history.find((v) => v.date)?.date; return d ? Date.parse(d) : 0 }
const TONE: Partial<Record<Status, string>> = { done: "bg-success", "in-progress": "bg-info", missed: "bg-warning", blocked: "bg-destructive" }
const WORD: Partial<Record<Status, string>> = { done: "text-success", "in-progress": "text-info", missed: "text-warning", blocked: "text-destructive" }
const BY_STATUS: Partial<Record<Status, number>> = { done: 4, "in-progress": 2, missed: 0, blocked: 0, "not-started": 0 }
// Tasks done out of four; with no tasks, how far the status says it is (n/a, deferred, unwritten: no bars).
const barsOf = (s: Step): Bars | undefined => {
  const st = statusOf(s)
  const n = s.tasks?.length ? Math.round((s.tasks.filter((t) => t.done).length / s.tasks.length) * 4) : BY_STATUS[st]
  return n === undefined ? undefined : { word: STATUS[st], n, tone: st }
}

function StageBars({ bars }: { bars: Bars }) {
  const st = bars.tone as Status
  return (
    <span className="inline-grid w-20 shrink-0 gap-1.5">
      <span className={cn("truncate text-xs leading-none", WORD[st] ?? "text-muted-foreground")}>{bars.word}</span>
      <span aria-hidden className="flex gap-1">
        {[0, 1, 2, 3].map((i) => <span key={i} className={cn("h-[3px] flex-1 rounded-full", i < bars.n ? TONE[st] ?? "bg-foreground" : "bg-foreground/10")} />)}
      </span>
    </span>
  )
}

export function Palette({ open, onClose, places, actions, onStep, onPhase }: {
  open: boolean; onClose: () => void; places: PaletteAction[]; actions: PaletteAction[]; onStep: (id: string) => void; onPhase: (id: string) => void
}) {
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => { if (open) { setQuery(""); setActive(0) } }, [open])
  const { scope, term } = parseQuery(query)
  const home = !term && scope === "all"

  const rows = useMemo<Row[]>(() => {
    if (!open) return []
    const step = (s: Step, group: Group): Row => {
      const ph = phaseOf(s.id)
      const at = changed(s)
      return {
        id: `${group}:${s.id}`, label: s.title, hint: `${num(ph.num)} ${ph.title}`, lead: <StatusIcon status={statusOf(s)} />, group, scope: "steps",
        keys: s.id, bars: barsOf(s), when: at ? since(at) : undefined, step: s.id, run: () => onStep(s.id),
      }
    }
    const act = (a: PaletteAction, group: Group, scope: Scope): Row => ({ ...a, group, scope })
    const newest = [...steps].sort((a, b) => changed(b) - changed(a))

    if (home) {
      const seen = recent().filter((id) => stepById.has(id)).map((id) => stepById.get(id)!)
      return [
        ...(seen.length ? seen : newest.filter(changed).slice(0, 4)).map((s) => step(s, "Recent")),
        ...places.map((a) => act(a, "Places", "go")),
        ...actions.slice(0, 4).map((a) => act(a, "Actions", "do")),
      ]
    }

    // who changed what: their count, and the step they last touched
    const people = new Map<string, { n: number; at: number; step: string }>()
    for (const s of steps) for (const v of s.history) {
      if (!v.author) continue
      const at = v.date ? Date.parse(v.date) : 0
      const p = people.get(v.author) ?? { n: 0, at: -1, step: s.id }
      people.set(v.author, { n: p.n + 1, ...(at > p.at ? { at, step: s.id } : { at: p.at, step: p.step }) })
    }
    const all: Row[] = [
      ...newest.map((s) => step(s, "Steps")),
      ...places.map((a) => act(a, "Go to", "go")),
      ...DATA.phases.map((ph): Row => {
        const n = settled(ph)
        return { id: `phase:${ph.id}`, label: `${num(ph.num)} ${ph.title}`, hint: P && n.written ? `${n.settled}/${n.written} settled` : undefined, keys: ph.id, icon: Layers2, group: "Phases", scope: "phases", run: () => onPhase(ph.id) }
      }),
      ...actions.map((a) => act(a, "Actions", "do")),
      ...[...people].map(([name, p]): Row => ({
        id: `person:${name}`, label: name, hint: `${p.n} ${p.n === 1 ? "change" : "changes"}`, group: "People", scope: "people",
        lead: <img src={avatar(name).src} alt="" className="size-5 shrink-0 rounded-full" />, run: () => onStep(p.step),
      })),
    ]
    const found = all.filter((r) => scope === "all" || r.scope === scope)
      .map((r) => ({ ...r, score: term ? scoreOf(r.label, `${r.hint ?? ""} ${r.keys ?? ""}`, term) : 1 }))
      .filter((r) => r.score > 0)
    const groups = byGroup(found, (r) => r.group).map(([g, items]) => [g, [...items].sort((a, b) => b.score - a.score)] as const)
    groups.sort(([ga, a], [gb, b]) => b[0].score - a[0].score || ORDER.indexOf(ga) - ORDER.indexOf(gb))
    // unscoped, each group shows its best few and a way to see the rest under its prefix
    return groups.flatMap(([g, items]) => {
      if (scope !== "all" || items.length <= CAP) return items
      return [...items.slice(0, CAP), { id: `more:${g}`, label: `Show all ${items.length}`, icon: Search, group: g, scope: items[0].scope, more: items[0].scope, run: () => {} } satisfies Row]
    })
  }, [open, home, term, scope, places, actions, onStep, onPhase])

  useEffect(() => setActive(0), [query])
  useEffect(() => { list.current?.querySelector(`[data-row="${active}"]`)?.scrollIntoView({ block: "nearest" }) }, [active])
  const groups = byGroup(rows.map((row, idx) => ({ row, idx })), ({ row }) => row.group)
  const label = scope !== "all" ? PREFIX.find(([, s]) => s === scope)?.[2] : null
  const prefixOf = (s: Scope) => PREFIX.find(([, x]) => x === s)?.[0]
  const run = (r?: Row) => {
    if (!r) return
    if (r.more) return setQuery(`${prefixOf(r.more)} ${term}`)
    if (r.step && r.scope === "steps") remember(r.step)
    onClose()
    r.run()
  }
  // the first screen's tiles move as a grid with the arrows
  const tiles = rows.flatMap((r, i) => (r.group === "Places" ? [i] : []))
  const [first, last] = [tiles[0] ?? -1, tiles[tiles.length - 1] ?? -1]
  const inTiles = first >= 0 && active >= first && active <= last
  const wrap = (i: number) => (rows.length ? (i + rows.length) % rows.length : 0)
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    const go = (i: number) => { e.preventDefault(); setActive(i) }
    const starts = groups.map(([, items]) => items[0].idx)
    const at = starts.findLastIndex((s) => s <= active)
    if (e.key === "ArrowDown") go(inTiles ? (active + COLS <= last ? active + COLS : last + 1 < rows.length ? last + 1 : first) : wrap(active + 1))
    else if (e.key === "ArrowUp") go(inTiles ? (active - COLS >= first ? active - COLS : wrap(first - 1)) : wrap(active - 1))
    else if (inTiles && e.key === "ArrowRight") go(Math.min(last, active + 1))
    else if (inTiles && e.key === "ArrowLeft") go(Math.max(first, active - 1))
    else if (e.key === "Tab") go(starts.length ? starts[(at + (e.shiftKey ? -1 : 1) + starts.length) % starts.length] : 0)
    else if (e.key === "Enter") { e.preventDefault(); run(rows[active]) }
    else if (e.key === "Backspace" && label && !term) { e.preventDefault(); setQuery("") }
  }
  const groupName = (g: Group) => (g === "Places" ? "Go to" : g)
  const total = (g: Group, items: { row: Row }[]) => { const more = items.find(({ row }) => row.more); return more ? Number(more.row.label.replace(/\D/g, "")) : items.length }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent showCloseButton={false} aria-describedby={undefined} className="top-[10vh] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogTitle className="sr-only">Search and run</DialogTitle>
        {/* its own layer: on the panel, cn would take bg-noise for a colour and drop bg-popover */}
        <span aria-hidden className="bg-noise pointer-events-none absolute inset-0 before:opacity-[0.035]!" />
        <div className="flex items-center gap-2.5 border-b px-4">
          <Search className="size-[18px] shrink-0 text-muted-foreground" />
          {label && <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">{label}</span>}
          {/* scoped, the box holds the words only; the prefix shows as the chip */}
          <input autoFocus value={label ? query.trimStart().slice(1).trimStart() : query} onChange={(e) => setQuery(label ? `${prefixOf(scope)} ${e.target.value}` : e.target.value)} onKeyDown={keys} dir="auto"
            role="combobox" aria-expanded aria-controls="palette-list" aria-activedescendant={rows[active] ? `palette-${active}` : undefined} aria-label="Search and run"
            placeholder={label ? `Search ${label}…` : "Search steps, or run…"}
            className="h-14 w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground" />
          <kbd className="hidden rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline">Esc</kbd>
        </div>
        <div ref={list} id="palette-list" role="listbox" aria-label="Results" className="max-h-[min(72vh,660px)] overflow-y-auto px-2 py-2">
          {!rows.length ? <p className="px-4 py-10 text-center text-sm text-muted-foreground">Nothing found.</p> : groups.map(([group, items]) => (
            <div key={group} role="group" aria-label={groupName(group)} className="pb-2 last:pb-0">
              <p className="flex items-baseline gap-2 px-2.5 pt-1.5 pb-1 text-xs font-medium text-muted-foreground">
                <span className="truncate">{groupName(group)}</span>
                {!home && <span className="tabular-nums text-muted-foreground/70">{total(group, items)}</span>}
              </p>
              {group === "Places" ? (
                <div className="grid grid-cols-2 gap-1 px-0.5 sm:grid-cols-4">
                  {items.map(({ row, idx }) => row.icon && (
                    <button key={row.id} id={`palette-${idx}`} role="option" aria-selected={idx === active} type="button" data-row={idx} onMouseMove={() => setActive(idx)} onClick={() => run(row)}
                      className={cn("flex h-16 cursor-pointer flex-col items-start justify-between rounded-lg border px-3 py-2.5 text-left text-[13px] font-medium transition-colors", idx === active ? "border-ring/60 bg-accent text-foreground" : "border-border bg-muted/40 text-foreground/80")}>
                      <row.icon className={cn("size-[18px]", idx === active ? "text-foreground" : "text-muted-foreground")} strokeWidth={1.7} />
                      <span dir="auto" className="w-full truncate">{row.label}</span>
                    </button>
                  ))}
                </div>
              ) : items.map(({ row, idx }) => (
                <button key={row.id} id={`palette-${idx}`} role="option" aria-selected={idx === active} type="button" data-row={idx} onMouseMove={() => setActive(idx)} onClick={() => run(row)}
                  className={cn("flex min-h-9 w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors", idx === active ? "bg-accent text-foreground" : "text-foreground/85", row.more && "text-muted-foreground")}>
                  {row.lead ? <span className="grid size-6 shrink-0 place-items-center">{row.lead}</span> : row.icon && <span className={cn("grid size-6 shrink-0 place-items-center", idx === active ? "text-foreground" : "text-muted-foreground")}><row.icon className="size-4" strokeWidth={1.7} /></span>}
                  <span dir="auto" className="min-w-0 flex-1 truncate">{row.label}</span>
                  {row.hint && <span dir="auto" className="max-w-40 shrink-0 truncate text-xs text-muted-foreground">{row.hint}</span>}
                  {row.shortcut && <kbd className="shrink-0 rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground">{row.shortcut}</kbd>}
                  {row.group === "Steps" || row.group === "Recent" ? (row.bars ? <StageBars bars={row.bars} /> : <span className="w-20 shrink-0" />) : null}
                  {(row.group === "Steps" || row.group === "Recent") && <span className="w-8 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{row.when}</span>}
                  <CornerDownLeft aria-hidden className={cn("size-3.5 shrink-0 text-muted-foreground", idx !== active && "invisible")} />
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 border-t px-3 py-2 text-[11px] text-muted-foreground">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
            {PREFIX.map(([p, s, name]) => (
              <button key={p} type="button" onClick={() => setQuery(scope === s ? "" : `${p} `)} aria-pressed={scope === s}
                className={cn("cursor-pointer rounded-md px-1.5 py-0.5 hover:bg-muted hover:text-foreground", scope === s && "bg-muted text-foreground")}>
                <span className="me-1 font-medium text-foreground/70">{p}</span>{name}
              </button>
            ))}
          </div>
          <span className="hidden shrink-0 items-center gap-2.5 md:flex">
            <span><kbd className="me-1 rounded border px-1">↑↓</kbd>move</span>
            <span><kbd className="me-1 rounded border px-1">Tab</kbd>group</span>
            <span><kbd className="me-1 rounded border px-1">↵</kbd>open</span>
          </span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
