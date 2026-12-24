import { useEffect, useMemo, useState } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { diffWords } from "diff"
import { Check } from "lucide-react"
import { Download, FileDown, ImageDown } from "@/icons"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectGroup, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select"
import { bloom as flower } from "@/bloom"
import { StatusIcon } from "@/status"
import { cn } from "@/lib/utils"
import { swaps } from "@/motion"
import { Swap } from "@/swap"
import { Switch } from "@/settings"
import { readPrefs, setPref, usePrefs } from "@/prefs"
import { CURRENT, DATA, OPEN, P, STATUS, at, fedBy, neededBy, num, phaseById, phaseOf, statusAt, stepById, steps, versionsOf, sentMap, server, type Phase, type Snap, type Status, type Step } from "@/data"

const scopeSteps = (scope: string) => (!scope ? steps : stepById.has(scope) ? [stepById.get(scope)!] : phaseById.get(scope)!.items)
const scopeName = (scope: string) => {
  if (!scope) return P ? `${P.name} map` : "Blueprint"
  const s = stepById.get(scope)
  if (s) return s.title
  const ph = phaseById.get(scope)!
  return `${num(ph.num)} ${ph.title}`
}
const brand = () => P?.name ?? "Blueprint"
const open = (s: Step, v: Snap) => OPEN.has(statusAt(s, v)) || statusAt(s, v) === "unwritten"
const settledText = (phases: Phase[], v: Snap) => { const all = phases.flatMap((ph) => ph.items); return `${all.filter((s) => !open(s, v)).length} of ${all.length} settled` }
const countText = (ph: Phase, v: Snap) =>
  ph.skipped != null ? "Skipped" : !P ? `${ph.items.length} steps` : ph.items.length || !ph.waiting?.length ? ph.items.length ? settledText([ph], v) : "No steps yet" : "Not yet"
const when = (v: Snap) => (v.date ? new Date(v.date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "")
const label = (v: Snap) => (v.rev ? `${when(v)} / ${v.subject}` : "Current")

const body = (text: string) => text.replace(/^---\n[\s\S]*?\n---\n/, "").trim()

const newest = (a: Snap, b: Snap) => (a.rev === null ? a : b.rev === null ? b : Date.parse(a.date!) >= Date.parse(b.date!) ? a : b)
const order = (v: Snap, base: Snap | null): [Snap, Snap] => (!base ? [v, v] : newest(v, base) === v ? [base, v] : [v, base])
const changedIn = (list: Step[], older: Snap, newer: Snap) =>
  new Set(list.filter((s) => body(at(s, older)?.text ?? "") !== body(at(s, newer)?.text ?? "") || statusAt(s, older) !== statusAt(s, newer)).map((s) => s.id))

const PAPER = { bg: "#fff", card: "#fff", ink: "#171717", muted: "#737373", line: "#d4d4d4", box: "#e5e5e5" }
const NIGHT = { bg: "#0a0a0a", card: "#171717", ink: "#fafafa", muted: "#a3a3a3", line: "#525252", box: "#333333" }
let C = PAPER
const pageDark = () => document.documentElement.classList.contains("dark")
const TONE: Record<Status, string> = {
  done: "#16a34a", "for-now": "#4ade80", "in-progress": "#2563eb", missed: "#d97706", blocked: "#dc2626",
  deferred: "#a3a3a3", "n/a": "#d4d4d4", "not-started": "#a3a3a3", "not-yet": "#d4d4d4", unwritten: "#d4d4d4", broken: "#dc2626",
}
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

function lines(t: string, max: number) {
  if (t.length <= max) return [t]
  const space = t.lastIndexOf(" ", max)
  const cut = space > 0 ? space : max
  const rest = t.slice(space > 0 ? cut + 1 : cut)
  return [t.slice(0, cut), rest.length > max ? rest.slice(0, max - 1) + "…" : rest]
}
const W = 220, GAP = 48, ROW = 8, FONT = `font-family="system-ui, -apple-system, Segoe UI, sans-serif"`

let drawn: Record<string, string> | undefined
/** The map's own status icons, as plain SVG. */
const icons = () => drawn ??= Object.fromEntries((Object.keys(STATUS) as Status[]).map((s) => {
  const at = document.createElement("div"), root = createRoot(at)
  flushSync(() => root.render(<StatusIcon status={s} />))
  const svg = at.innerHTML.replace(/ (class|width|height|aria-hidden)="[^"]*"/g, "").replace("<svg", `<svg width="16" height="16" color="${TONE[s]}"`)
  root.unmount()
  return [s, s === "in-progress" ? svg.replace("<path", '<path fill="currentColor"') : svg]
}))
const mark = (x: number, y: number, s: Status) => icons()[s].replace("<svg", `<svg x="${x}" y="${y}"`)

type Box = { id: string; x: number; y: number; h: number }
function box(s: Step, x: number, y: number, status: Status, changed: boolean): [string, Box] {
  const ls = lines(s.title, 30)
  const h = ls.length === 1 ? 30 : 46
  const text = ls.map((l, i) => `<text x="${x + 32}" y="${y + 19 + i * 16}" font-size="12" fill="${C.ink}">${esc(l)}</text>`).join("")
  return [
    `<rect x="${x}" y="${y}" width="${W}" height="${h}" rx="6" fill="${C.card}" stroke="${changed ? "#2563eb" : C.box}" stroke-width="${changed ? 2 : 1}"/>` +
      mark(x + 8, y + 7, status) + text,
    { id: s.id, x, y, h },
  ]
}
function heading(t: string, x: number, y: number, sub: string) {
  const ls = lines(t, 32)
  return ls.map((l, i) => `<text x="${x}" y="${y + i * 16}" font-size="13" font-weight="600" fill="${C.ink}">${esc(l)}</text>`).join("") +
    `<text x="${x}" y="${y + ls.length * 16 + 2}" font-size="11" fill="${C.muted}">${esc(sub)}</text>`
}
/** In as many lines as it takes to stay as wide as the picture. */
function legend(used: Set<Status>, y: number, extra: string[], max: number): [string, number] {
  let x = 0, out = ""
  const room = (w: number) => { if (x && x + w > max) { x = 0; y += 20 } }
  for (const s of Object.keys(STATUS) as Status[]) {
    if (!used.has(s)) continue
    room(22 + STATUS[s].length * 6)
    out += mark(x, y - 12, s) + `<text x="${x + 22}" y="${y}" font-size="11" fill="${C.muted}">${STATUS[s]}</text>`
    x += 40 + STATUS[s].length * 6
  }
  for (const e of extra) { room(e.length * 6.2); out += `<text x="${x}" y="${y}" font-size="11" fill="${C.muted}">${esc(e)}</text>`; x += 24 + e.length * 6.2 }
  return [out, y]
}

export function graphSvg(scope: string, v: Snap, changed: Set<string> | null, dark = false) {
  C = dark ? NIGHT : PAPER
  const used = new Set<Status>()
  const st = (s: Step) => { const x = statusAt(s, v); used.add(x); return x }
  let out = "", width = 0, height = 0
  const extra = changed ? ["Blue outline: changed"] : []

  const step = stepById.get(scope)
  if (step) {

    const left = [...new Set([...step.dependsOn, ...(fedBy[step.id] ?? [])])].filter((id) => stepById.has(id))
    const right = [...new Set([...(neededBy[step.id] ?? []), ...step.feeds])].filter((id) => stepById.has(id))
    const col = (ids: string[], x: number) => {
      let y = 40
      return ids.map((id) => { const [svg, b] = box(stepById.get(id)!, x, y, st(stepById.get(id)!), !!changed?.has(id)); y += b.h + ROW; out += svg; return b })
    }
    const caption = (t: string, x: number) => `<text x="${x}" y="14" font-size="11" fill="${C.muted}">${t}</text>`
    out += caption("Comes before it", 0) + caption("Comes after it", 2 * (W + GAP * 2))
    const L = col(left, 0), R = col(right, 2 * (W + GAP * 2))
    const tallest = Math.max(L.reduce((n, b) => b.y + b.h, 40), R.reduce((n, b) => b.y + b.h, 40))
    const [svg, c] = box(step, W + GAP * 2, Math.max(40, tallest / 2 - 15), st(step), !!changed?.has(step.id))
    const wire = (a: Box, b: Box, dashed: boolean) =>
      `<path d="M${a.x + W} ${a.y + a.h / 2} C${a.x + W + GAP} ${a.y + a.h / 2} ${b.x - GAP} ${b.y + b.h / 2} ${b.x} ${b.y + b.h / 2}" fill="none" stroke="${C.muted}" stroke-width="1.2"${dashed ? ` stroke-dasharray="5 4"` : ""}/>`
    L.forEach((b) => (out = wire(b, c, !step.dependsOn.includes(b.id)) + out))
    R.forEach((b) => (out = wire(c, b, step.feeds.includes(b.id)) + out))
    out += svg
    width = 3 * W + 4 * GAP
    height = Math.max(tallest, c.y + c.h) + 20
    extra.push("Dashed: feeds back")
  } else {

    const phases = scope ? [phaseById.get(scope)!] : DATA.phases
    // The whole map in two rows, as on the page: in one it is a strip nobody can read without zooming in on a phase.
    const across = phases.length > 7 ? Math.ceil(phases.length / 2) : phases.length
    let top = 0
    if (!scope) {
      out += `<text x="0" y="22" font-size="26" font-weight="600" fill="${C.ink}">${esc(brand())}</text>`
      if (P) out += `<text x="0" y="46" font-size="14" fill="${C.muted}">${settledText(phases, v)}</text>`
      top = height = 84
    }
    phases.forEach((ph, i) => {
      const x = (i % across) * (W + GAP), later = ph.skipped == null ? ph.waiting?.length ?? 0 : 0
      if (i && i % across === 0) top = height + 40
      out += heading(`${num(ph.num)} ${ph.title}`, x, top + 14, countText(ph, v))
      let y = top + 64
      for (const s of ph.items) { const [svg, b] = box(s, x, y, st(s), !!changed?.has(s.id)); out += svg; y += b.h + ROW }
      if (later) {
        out += `<rect x="${x}" y="${y}" width="${W}" height="30" rx="6" fill="none" stroke="${C.line}" stroke-dasharray="4 4"/><text x="${x + 14}" y="${y + 19}" font-size="12" fill="${C.muted}">${later} not yet</text>`
        y += 30 + ROW
      }
      height = Math.max(height, y)
      if (i % across) out += `<path d="M${x - GAP + 8} ${top + 10} H${x - 10}" stroke="${C.line}" stroke-width="1.5" marker-end="url(#a)"/>`
    })
    width = across * (W + GAP) - GAP
  }
  if (readPrefs().legend) {
    const [key, end] = legend(used, height + 24, extra, width)
    out += key
    height = end + 10
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 ${width + 40} ${height + 40}" width="${width + 40}" height="${height + 40}" ${FONT}>` +
    `<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="${C.line}"/></marker></defs>` +
    `<rect x="-20" y="-20" width="${width + 40}" height="${height + 40}" fill="${C.bg}"/>${out}</svg>`
}

function save(href: string, file: string) {
  const a = document.createElement("a")
  a.href = href
  a.download = file
  a.click()
}
async function downloadPng(svg: string, name: string) {
  const img = new Image()
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)
  await img.decode()
  const c = document.createElement("canvas")
  c.width = img.width * 2
  c.height = img.height * 2
  const g = c.getContext("2d")!
  g.scale(2, 2)
  g.drawImage(img, 0, 0)
  save(c.toDataURL("image/png"), name + ".png")
}

function markdown(scope: string) {
  const out = [`# ${scopeName(scope)}`]
  for (const ph of stepById.has(scope) ? [] : scope ? [phaseById.get(scope)!] : DATA.phases) {
    if (!scope) out.push(`\n## ${num(ph.num)} ${ph.title}`)
    for (const s of ph.items) out.push(`\n### ${s.title} (${STATUS[statusAt(s, CURRENT)]})`, body(at(s, CURRENT)?.text ?? ""))
  }
  const one = stepById.get(scope)
  if (one) out.push(`\n${STATUS[statusAt(one, CURRENT)]}\n`, body(at(one, CURRENT)?.text ?? one.guide.map(([h]) => h).join("\n")))
  return out.filter((l) => l.trim()).join("\n") + "\n"
}
export async function quickExport(kind: "md" | "png" | "svg" | "pdf" | "html", scope: string) {
  const name = scopeName(scope)
  if (kind === "html") return downloadHtml(scopeName(""))
  if (kind === "md") return navigator.clipboard.writeText(markdown(scope))
  if (kind === "pdf") return printDoc(scope, CURRENT, null)
  const svg = graphSvg(scope, CURRENT, null, pageDark())
  if (kind === "svg") return save(URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })), name + ".svg")
  return downloadPng(svg, name)
}
/** What a scope covers, for a label: "the Frontend step", "phase 10, Deployment and release", "the whole map". */
const scopeKind = (scope: string) => {
  if (!scope) return "the whole map"
  const s = stepById.get(scope)
  if (s) return `the ${s.title} step`
  const ph = phaseById.get(scope)!
  return `phase ${Math.floor(ph.num)}, ${ph.title}`
}
export { scopeKind }

const clean = (t: string) => t.replace(/\s*\n\s*/g, " ").split(/(\*\*.+?\*\*|==.+?==|`[^`]+`)/).map((x, i) =>
  x.startsWith("`") ? <code key={i}>{x.slice(1, -1)}</code> : i % 2 ? <b key={i}>{x.slice(2, -2)}</b> : x.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/(?<![\w/])\d\d-[a-z-]+\/[a-z0-9-]+(?![\w/-]|\.\w)/g, (id) => stepById.get(id)?.title ?? id))

function Md({ text }: { text: string }) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)
  return (
    <>
      {blocks.map((b, i) => {
        if (/^\|.*\|\n\|[-:| ]+\|/.test(b)) {
          const [head, , ...rows] = b.split("\n").map((l) => l.replace(/^\||\|\s*$/g, "").split("|"))
          return <table key={i}><thead><tr>{head.map((c, j) => <th key={j}>{clean(c)}</th>)}</tr></thead><tbody>{rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{clean(c)}</td>)}</tr>)}</tbody></table>
        }
        if (/^[-*] |^\d+\. /.test(b))
          return <ul key={i}>{b.split(/\n(?=[-*] |\d+\. )/).map((l, j) => {
            const [, tick, line] = /^(?:[-*]|\d+\.) (?:\[([ xX])\] )?([\s\S]*)$/.exec(l)!
            return <li key={j} data-tick={tick && (tick === " " ? "open" : "done")}>{clean(line)}</li>
          })}</ul>
        return <p key={i}>{clean(b.replace(/^#+ /, ""))}</p>
      })}
    </>
  )
}

/** A step's text as the page has it: what each part is called, and what it says. Parts with nothing in them are left out. */
const parts = (text: string) => text.replace(/<!--[\s\S]*?-->/g, "").split(/^## /m).slice(1)
  .map((t) => [t.split("\n", 1)[0].trim(), t.slice(t.indexOf("\n") + 1).trim()] as const).filter(([title, t]) => t && t !== title)

/** The first paragraph of what a phase is for. */
const lead = (html: string) => /<p>[\s\S]*?<\/p>/.exec(html)?.[0] ?? ""

/** A project's document opens on its cover, and each phase on a page of its own; one step, or what changed, opens with its name. `first`: only as much as its first page can hold. */
function Doc({ scope, v, base, first }: { scope: string; v: Snap; base: Snap | null; first?: boolean }) {
  const list = scopeSteps(scope), one = stepById.has(scope), pages = !one && !base
  const [older, newer] = order(v, base)
  const text = (s: Step, x: Snap) => body(at(s, x)?.text ?? "")
  const changed = base ? changedIn(list, older, newer) : null
  const shown = changed ? list.filter((s) => changed.has(s.id)) : list
  const phases = one ? [phaseOf(scope)] : scope ? [phaseById.get(scope)!] : DATA.phases
  const states = (Object.keys(STATUS) as Status[]).map((s) => [s, list.filter((x) => statusAt(x, newer) === s).length] as const).filter(([, n]) => n)
  /** Its project's flower, as far open as these steps are settled. */
  const bloom = (of: Step[], ink: string) => <img alt="" src={flower(brand(), ink, P ? of.filter((s) => !open(s, newer)).length / of.length : 1)} />
  const day = when(v) || new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })
  return (
    <article className="paper">
      {pages && !scope ? (
        <header className="cover">
          {bloom(list, "#fafafa")}
          <p className="top">{day}</p>
          <h1 dir="auto">{brand()}</h1>
          {P?.about && <div className="about" dir="auto" dangerouslySetInnerHTML={{ __html: lead(P.about) }} />}
          {P && (
            <>
              <p className="total"><strong>{list.filter((s) => !open(s, newer)).length}</strong> of {list.length} settled</p>
              <div className="towers">
                {phases.map((ph) => <span key={ph.id}><span>{ph.items.map((s) => { const x = statusAt(s, newer); return <i key={s.id} style={{ borderColor: TONE[x], background: x === "not-started" ? undefined : TONE[x] }} /> })}</span></span>)}
              </div>
              <p className="states">{states.map(([s, n]) => <span key={s}><StatusIcon status={s} />{STATUS[s]} <b>{n}</b></span>)}</p>
            </>
          )}
          <ol>{phases.map((ph) => <li key={ph.id}><b>{num(ph.num)}</b>{ph.title}<span>{countText(ph, newer)}</span></li>)}</ol>
        </header>
      ) : !pages && (
        <header>
          <p className="top">{scope ? `${brand()}, ` : ""}{day}{one && !base && <span><StatusIcon status={statusAt(list[0], newer)} />{STATUS[statusAt(list[0], newer)]}</span>}</p>
          <h1 dir="auto">{scope ? scopeName(scope) : brand()}</h1>
          {base && <p className="about">{changed!.size ? `${changed!.size} of ${list.length} steps changed` : "Nothing changed"}, from {label(older)} to {label(newer)}</p>}
          {one && <figure dangerouslySetInnerHTML={{ __html: graphSvg(scope, newer, changed) }} />}
        </header>
      )}
      {phases.map((ph) => {
        if (first && pages && !scope) return null
        const items = shown.filter((s) => phaseOf(s.id) === ph && (!first || pages || shown.indexOf(s) < 3))
        const full = first && pages ? [] : items.filter((s) => changed || one || (P ? parts(text(s, newer)).length > 0 : s.written))
        return items.length > 0 && (
          <section key={ph.id}>
            {pages && (
              <div className="opener">
                {bloom(items, "#171717")}
                <p className="number">{num(ph.num)}</p>
                <h2>{ph.title}</h2>
                <div className="about" dir="auto" dangerouslySetInnerHTML={{ __html: lead(ph.body) }} />
                <p className="count">{countText(ph, newer)}</p>
                <ul>{items.map((s) => <li key={s.id}><StatusIcon status={statusAt(s, newer)} />{s.title}</li>)}</ul>
              </div>
            )}
            {!pages && !one && <h2>{num(ph.num)} {ph.title}</h2>}
            {full.map((s) => (
              <div key={s.id} className="step">
                {(!one || base) && <h3><StatusIcon status={statusAt(s, newer)} />{s.title}<span>{base && statusAt(s, older) !== statusAt(s, newer) ? `${STATUS[statusAt(s, older)]} to ${STATUS[statusAt(s, newer)].toLowerCase()}` : STATUS[statusAt(s, newer)]}</span></h3>}
                {base ? (
                  <div className="diff">{diffWords(text(s, older), text(s, newer)).map((d, i) => <span key={i} className={d.added ? "add" : d.removed ? "del" : undefined}>{d.value}</span>)}</div>
                ) : P ? parts(text(s, newer)).map(([title, t]) => <div key={title} className="part"><h4>{title}</h4><div dir="auto"><Md text={t} /></div></div>)
                  : s.guide.map(([title, html]) => <div key={title} className="part"><h4>{title}</h4><div dangerouslySetInnerHTML={{ __html: html }} /></div>)}
              </div>
            ))}
          </section>
        )
      })}
    </article>
  )
}

async function downloadHtml(name: string) {
  // The map as it is now, as the server gives it for someone else: without its past, the code's address or other maps.
  const map = { ...(server ? await (await fetch("/data?others")).json() : sentMap()), guest: undefined }
  const page = document.documentElement.cloneNode(true) as HTMLElement
  const data = [...page.querySelectorAll("script")].find((s) => s.textContent!.startsWith("window.DATA = "))!
  data.textContent = `window.DATA = ${JSON.stringify(map).replace(/</g, "\\u003c")}`
  page.classList.remove("dark")
  page.querySelector("link[rel=manifest]")?.remove()
  for (const script of page.querySelectorAll("script")) script.setAttribute("nonce", script.nonce ?? "") // the browser hides it
  for (const el of [...page.querySelector("body")!.children]) {
    if (el.id === "root") el.replaceChildren()
    else if (el.tagName !== "SCRIPT" || el.textContent?.includes("EventSource")) el.remove()
  }
  const url = URL.createObjectURL(new Blob(["<!DOCTYPE html>\n" + page.outerHTML], { type: "text/html" }))
  save(url, name + ".html")
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function printDoc(scope: string, v: Snap, base: Snap | null) {
  icons() // before the document, which cannot draw while it is drawn itself
  const el = document.createElement("div")
  el.id = "paper"
  document.body.append(el)
  // The project's name and the page number under every page; a margin of its own also keeps the browser's address out.
  const foot = document.createElement("style")
  foot.textContent = `@media print { @page { @bottom-left { content: ${JSON.stringify(brand()).replace(/</g, "\\3c ")}; } @bottom-right { content: counter(page); } }${scope || base ? "" : " @page :first { margin: 0; @bottom-left { content: none; } @bottom-right { content: none; } }"} }`
  el.append(foot)
  const sheet = el.appendChild(document.createElement("div"))
  const root = createRoot(sheet)
  flushSync(() => root.render(<Doc scope={scope} v={v} base={base} />))
  const title = document.title
  document.title = scope ? `${brand()}, ${scopeName(scope)}` : brand()
  addEventListener("afterprint", () => { root.unmount(); el.remove(); document.title = title }, { once: true })
  print()
}

export const ExportDialog = ({ open, onClose, initial }: { open: boolean; onClose: () => void; initial: string | null }) => (
  <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
    <DialogContent className="rounded-2xl p-2 sm:max-w-3xl"><Export initial={initial ?? ""} /></DialogContent>
  </Dialog>
)

const PILL = "h-9! max-w-full min-w-0 *:data-[slot=select-value]:block *:data-[slot=select-value]:truncate data-placeholder:text-foreground border-transparent bg-muted ps-3 dark:bg-muted dark:hover:bg-accent"
const LIST = "max-h-80 w-max max-w-[calc(100vw-2rem)] min-w-(--anchor-width)"

/** One of the files there are to have: what it looks like, and all of it is the button that makes it. */
function Tile({ id, label, icon, onClick, children }: { id: string; label: string; icon: React.ReactNode; onClick: () => void; children: React.ReactNode }) {
  return (
    <div className="group relative grid min-w-0 rounded-xl bg-muted/50 transition-colors duration-150 hover:bg-muted">
      <div aria-hidden inert className="relative h-60 overflow-hidden rounded-t-xl [--k:0.17] max-[22rem]:[--k:0.13] sm:h-88 sm:[--k:0.27]">
        {children && <div key={id} ref={swaps} className="flex size-full animate-in fade-in-0 duration-300 items-center justify-center p-3 sm:p-5">{children}</div>}
      </div>
      <button type="button" onClick={onClick} className="flex min-h-11 items-center justify-center gap-2 px-1 pb-1 text-sm font-medium text-balance outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50 [&_svg]:size-4 [&_svg]:shrink-0">{icon}{label}</button>
    </div>
  )
}

function Export({ initial }: { initial: string }) {
  const [scope, setScope] = useState(initial)
  const [vi, setVi] = useState(0)
  const [bi, setBi] = useState(-1)
  const { legend } = usePrefs()
  const [saved, setSaved] = useState(false)
  const [ready, setReady] = useState(!!drawn)
  useEffect(() => { const t = setTimeout(() => { icons(); setReady(true) }); return () => clearTimeout(t) }, []) // they cannot be drawn while this is
  const versions = useMemo(() => versionsOf(scopeSteps(scope)), [scope])
  const v = versions[vi] ?? CURRENT, base = versions[bi] ?? null
  const picture = useMemo(() => {
    if (!ready) return ""
    const [older, newer] = order(v, base)
    return graphSvg(scope, newer, base && changedIn(scopeSteps(scope), older, newer), pageDark())
  }, [ready, scope, v, base, legend])
  const page = useMemo(() => ready && <Doc scope={scope} v={v} base={base} first />, [ready, scope, v, base, legend])

  const scopes = [
    { value: "", label: P ? "Whole map" : "Whole blueprint" },
    ...DATA.phases.flatMap((ph) => [{ value: ph.id, label: `${num(ph.num)} ${ph.title}` }, ...ph.items.map((s) => ({ value: s.id, label: s.title }))]),
  ]
  const vItems = versions.map((x, i) => ({ value: String(i), label: label(x) }))
  const bItems = [{ value: "-1", label: "Nothing" }, ...vItems.filter((x) => Number(x.value) !== vi)]
  const day = (i: string) => (versions[+i] ? when(versions[+i]) || "Current" : "Nothing") // what it was called is in the list
  const id = [scope, vi, bi].join(), key = id + legend
  const png = async () => {
    if (!picture) return
    await downloadPng(picture, scopeName(scope))
    setSaved(true)
    setTimeout(() => setSaved(false), 1200)
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <DialogTitle className="flex min-h-8 items-center gap-2 ps-3 pe-10 text-[13px] leading-5 font-normal text-muted-foreground"><Download aria-hidden className="size-4 shrink-0" />Export</DialogTitle>
      <div className="grid grid-cols-2 gap-2">
        <Tile id={stepById.has(scope) ? key : id} label="Save as PDF" icon={<FileDown />} onClick={() => printDoc(scope, v, base)}>
          {page && (
            <div className="relative h-[calc(1123px*var(--k))] w-[calc(794px*var(--k))] shrink-0 overflow-hidden rounded-[3px] bg-white shadow-lg ring-1 ring-black/10 dark:ring-white/15">
              <div className="sheet absolute top-0 left-0 h-[1123px] w-[794px] origin-top-left scale-(--k)">{page}</div>
            </div>
          )}
        </Tile>
        <Tile id={key} label="Download as PNG" icon={<Swap on={saved} from={<ImageDown />} to={<Check />} />} onClick={png}>
          {picture && <img alt="" src={"data:image/svg+xml;charset=utf-8," + encodeURIComponent(picture)} className="max-h-full max-w-full rounded-[3px] shadow-lg ring-1 ring-black/10 dark:ring-white/15" />}
        </Tile>
      </div>
      <div className="flex flex-wrap items-center gap-2 p-1 sm:flex-nowrap">
        <Select items={scopes} value={scope} onValueChange={(x) => { setScope(x as string); setVi(0); setBi(-1) }}>
          <SelectTrigger aria-label="What" className={PILL}><SelectValue /></SelectTrigger>
          <SelectContent className={LIST}>
            <SelectItem value="">{scopes[0].label}</SelectItem>
            {DATA.phases.map((ph) => (
              <SelectGroup key={ph.id}>
                <SelectSeparator />
                <SelectItem value={ph.id} className="font-medium">{num(ph.num)} {ph.title}</SelectItem>
                {ph.items.map((s) => <SelectItem key={s.id} value={s.id} className="ps-6">{s.title}</SelectItem>)}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
        {versions.length > 1 && (
          <>
            <Select items={vItems} value={String(vi)} onValueChange={(x) => { setVi(Number(x)); if (Number(x) === bi) setBi(-1) }}>
              <SelectTrigger aria-label="Version" className={cn(PILL, "sm:shrink-0")}><span className="text-muted-foreground">Version</span><SelectValue>{day}</SelectValue></SelectTrigger>
              <SelectContent className={LIST}>{vItems.map((x) => <SelectItem key={x.value} value={x.value}>{x.label}</SelectItem>)}</SelectContent>
            </Select>
            <Select items={bItems} value={String(bi)} onValueChange={(x) => setBi(Number(x))}>
              <SelectTrigger aria-label="Compare with" className={cn(PILL, "sm:shrink-0")}><span className="shrink-0 text-muted-foreground">Compare with</span><SelectValue>{day}</SelectValue></SelectTrigger>
              <SelectContent className={LIST}>{bItems.map((x) => <SelectItem key={x.value} value={x.value}>{x.label}</SelectItem>)}</SelectContent>
            </Select>
          </>
        )}
        <span className="ms-auto flex shrink-0 items-center gap-2 px-2 text-sm text-muted-foreground">Legend<Switch label="Legend" on={legend} onChange={(on) => setPref("legend", on)} /></span>
      </div>
    </div>
  )
}
