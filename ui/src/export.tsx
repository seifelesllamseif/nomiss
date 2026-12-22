import { useMemo, useState } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { diffWords } from "diff"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { CURRENT, DATA, P, STATUS, at, fedBy, neededBy, num, phaseById, phaseOf, statusAt, stepById, steps, versionsOf, type Snap, type Status, type Step } from "@/data"

type Format = "pdf" | "image" | "both"

const scopeSteps = (scope: string) => (!scope ? steps : stepById.has(scope) ? [stepById.get(scope)!] : phaseById.get(scope)!.items)
const scopeName = (scope: string) => {
  if (!scope) return P ? `${P.name} map` : "Blueprint"
  const s = stepById.get(scope)
  if (s) return s.title
  const ph = phaseById.get(scope)!
  return `${num(ph.num)} ${ph.title}`
}
const when = (v: Snap) => (v.date ? new Date(v.date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "")
const label = (v: Snap) => (v.rev ? `${when(v)} · ${v.subject}` : "Current")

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
  done: "#16a34a", "in-progress": "#2563eb", missed: "#d97706", blocked: "#dc2626",
  deferred: "#a3a3a3", "n/a": "#a3a3a3", "not-started": "#a3a3a3", "not-yet": "#d4d4d4", unwritten: "#d4d4d4",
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

type Box = { id: string; x: number; y: number; h: number }
function box(s: Step, x: number, y: number, status: Status, changed: boolean): [string, Box] {
  const ls = lines(s.title, 30)
  const h = ls.length === 1 ? 30 : 46
  const filled = !["not-started", "not-yet", "unwritten", "deferred", "n/a"].includes(status)
  const text = ls.map((l, i) => `<text x="${x + 28}" y="${y + 19 + i * 16}" font-size="12" fill="${C.ink}">${esc(l)}</text>`).join("")
  return [
    `<rect x="${x}" y="${y}" width="${W}" height="${h}" rx="6" fill="${C.card}" stroke="${changed ? "#2563eb" : C.box}" stroke-width="${changed ? 2 : 1}"/>` +
      `<circle cx="${x + 14}" cy="${y + 15}" r="4.5" fill="${filled ? TONE[status] : C.card}" stroke="${TONE[status]}" stroke-width="1.5"${status === "unwritten" ? ` stroke-dasharray="2 2"` : ""}/>` + text,
    { id: s.id, x, y, h },
  ]
}
function heading(t: string, x: number, y: number, sub: string) {
  const ls = lines(t, 32)
  return ls.map((l, i) => `<text x="${x}" y="${y + i * 16}" font-size="13" font-weight="600" fill="${C.ink}">${esc(l)}</text>`).join("") +
    `<text x="${x}" y="${y + ls.length * 16 + 2}" font-size="11" fill="${C.muted}">${esc(sub)}</text>`
}
function legend(used: Set<Status>, y: number, extra: string[]) {
  let x = 0, out = ""
  for (const s of Object.keys(STATUS) as Status[]) {
    if (!used.has(s)) continue
    out += `<circle cx="${x + 5}" cy="${y - 4}" r="4.5" fill="${TONE[s]}"/><text x="${x + 15}" y="${y}" font-size="11" fill="${C.muted}">${STATUS[s]}</text>`
    x += 24 + STATUS[s].length * 6.5
  }
  for (const e of extra) { out += `<text x="${x}" y="${y}" font-size="11" fill="${C.muted}">${esc(e)}</text>`; x += 24 + e.length * 6.2 }
  return out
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
    phases.forEach((ph, i) => {
      const x = i * (W + GAP)
      const n = ph.items.filter((s) => !["not-started", "in-progress", "missed", "blocked", "unwritten"].includes(statusAt(s, v))).length
      out += heading(`${num(ph.num)} ${ph.title}`, x, 14, ph.skipped != null ? "Skipped" : P ? `${n} of ${ph.items.length} settled` : `${ph.items.length} steps`)
      let y = 64
      for (const s of ph.items) { const [svg, b] = box(s, x, y, st(s), !!changed?.has(s.id)); out += svg; y += b.h + ROW }
      height = Math.max(height, y)
      if (i) out += `<path d="M${x - GAP + 8} 10 H${x - 10}" stroke="${C.line}" stroke-width="1.5" marker-end="url(#a)"/>`
    })
    width = phases.length * (W + GAP) - GAP
  }
  height += 24
  out += legend(used, height, extra)
  height += 10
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

function Md({ text }: { text: string }) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)
  const clean = (t: string) => t.replace(/\*\*|`/g, "")
  return (
    <>
      {blocks.map((b, i) => {
        if (b.startsWith("## ")) return <h4 key={i}>{b.slice(3)}</h4>
        if (b.startsWith("<!--")) return null
        if (/^[-*] |^\d+\. /.test(b))
          return <ul key={i}>{b.split(/\n(?=[-*] |\d+\. )/).map((l, j) => <li key={j}>{clean(l.replace(/^[-*] |^\d+\. /, "").replace(/\s*\n\s*/g, " "))}</li>)}</ul>
        return <p key={i}>{clean(b.replace(/\s*\n\s*/g, " "))}</p>
      })}
    </>
  )
}

function Doc({ scope, v, base }: { scope: string; v: Snap; base: Snap | null }) {
  const list = scopeSteps(scope)
  const [older, newer] = order(v, base)
  const text = (s: Step, x: Snap) => body(at(s, x)?.text ?? "")
  const changed = base ? changedIn(list, older, newer) : null
  const shown = changed ? list.filter((s) => changed.has(s.id)) : list
  const opened = (s: Step) => (P ? !!at(s, v) : s.written)
  const sub = base ? `Changes from ${label(older)} to ${label(newer)}` : label(v) === "Current" ? (P ? `Stage: phase ${P.stage} of ${DATA.phases.length}` : "Guidance") : `As of ${label(v)}`
  return (
    <article className="nomiss-print">
      <h1>{scopeName(scope)}</h1>
      <p className="sub">{scope && !stepById.has(scope) && P ? `${P.name} · ` : ""}{sub}</p>
      <figure dangerouslySetInnerHTML={{ __html: graphSvg(scope, newer, changed) }} />
      {changed && <p className="sub">{changed.size ? `${changed.size} of ${list.length} steps changed.` : "Nothing changed between these versions."}</p>}
      {(stepById.has(scope) ? [phaseOf(scope)] : scope ? [phaseById.get(scope)!] : DATA.phases).map((ph) => {
        const items = shown.filter((s) => phaseOf(s.id) === ph)
        if (!items.length) return null
        const full = items.filter((s) => changed || opened(s))
        const rest = items.filter((s) => !changed && !opened(s))
        return (
          <section key={ph.id}>
            {!stepById.has(scope) && <h2>{num(ph.num)} {ph.title}</h2>}
            {full.map((s) => (
              <div key={s.id} className="step">
                <h3>{s.title}</h3>
                <p className="meta">
                  {base && statusAt(s, older) !== statusAt(s, newer) ? `${STATUS[statusAt(s, older)]} → ${STATUS[statusAt(s, newer)]}` : STATUS[statusAt(s, newer)]}
                  {s.key ? " · Key step" : ""}
                </p>
                {base ? (
                  <div className="diff">{diffWords(text(s, older), text(s, newer)).map((d, i) => <span key={i} className={d.added ? "add" : d.removed ? "del" : undefined}>{d.value}</span>)}</div>
                ) : P ? <Md text={text(s, v)} /> : s.guide.map(([h, html]) => <div key={h}><h4>{h}</h4><div dangerouslySetInnerHTML={{ __html: html }} /></div>)}
              </div>
            ))}
            {rest.length > 0 && <p className="meta">Not started: {rest.map((s) => s.title).join(", ")}.</p>}
          </section>
        )
      })}
    </article>
  )
}

function downloadHtml(name: string) {
  const page = document.documentElement.cloneNode(true) as HTMLElement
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
  const el = document.createElement("div")
  el.id = "nomiss-print"
  document.body.append(el)
  const root = createRoot(el)
  flushSync(() => root.render(<Doc scope={scope} v={v} base={base} />))
  const title = document.title
  document.title = scopeName(scope)
  addEventListener("afterprint", () => { root.unmount(); el.remove(); document.title = title }, { once: true })
  print()
}

export function ExportDialog({ open, onClose, initial }: { open: boolean; onClose: () => void; initial: string | null }) {
  const [scope, setScope] = useState(initial ?? "")
  const [vi, setVi] = useState(0)
  const [bi, setBi] = useState(-1)
  const [format, setFormat] = useState<Format>("pdf")
  const versions = useMemo(() => versionsOf(scopeSteps(scope)), [scope])
  const v = versions[vi] ?? CURRENT
  const base = bi >= 0 && bi !== vi ? versions[bi] : null

  const scopes = [
    { value: "", label: P ? "Whole map" : "Whole blueprint" },
    ...DATA.phases.flatMap((ph) => [{ value: ph.id, label: `${num(ph.num)} ${ph.title}` }, ...ph.items.map((s) => ({ value: s.id, label: s.title }))]),
  ]
  const vItems = versions.map((x, i) => ({ value: String(i), label: label(x) }))
  const bItems = [{ value: "-1", label: "Nothing" }, ...vItems.filter((x) => Number(x.value) !== vi)]
  const pick = (s: string) => { setScope(s); setVi(0); setBi(-1) }

  const go = async () => {
    const name = scopeName(scope)
    onClose()
    if (format !== "pdf") {
      const [older, newer] = order(v, base)
      await downloadPng(graphSvg(scope, newer, base ? changedIn(scopeSteps(scope), older, newer) : null, pageDark()), name)
    }
    if (format !== "image") setTimeout(() => printDoc(scope, v, base), 150)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Export</DialogTitle>
          <DialogDescription>For someone who can't run the map: a PDF with the graph and the details, or the graph as an image.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-[6rem_1fr] items-center gap-x-4 gap-y-3 py-2">
          <span className="text-muted-foreground">What</span>
          <Select items={scopes} value={scope} onValueChange={(x) => pick(x as string)}>
            <SelectTrigger aria-label="What" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent className="max-h-80">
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

          {P && (
            <>
              <span className="text-muted-foreground">Version</span>
              <Select items={vItems} value={String(vi)} onValueChange={(x) => { setVi(Number(x)); if (Number(x) === bi) setBi(-1) }}>
                <SelectTrigger aria-label="Version" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{vItems.map((x) => <SelectItem key={x.value} value={x.value}>{x.label}</SelectItem>)}</SelectContent>
              </Select>
              <span className="text-muted-foreground">Compare with</span>
              <Select items={bItems} value={String(bi)} onValueChange={(x) => setBi(Number(x))} disabled={versions.length < 2}>
                <SelectTrigger aria-label="Compare with" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="-1">Nothing</SelectItem>
                  {bItems.length > 1 && <SelectLabel>Show what changed since</SelectLabel>}
                  {bItems.slice(1).map((x) => <SelectItem key={x.value} value={x.value}>{x.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </>
          )}

          <span className="text-muted-foreground">Format</span>
          <ToggleGroup value={[format]} onValueChange={(x) => x[0] && setFormat(x[0] as Format)} variant="outline" spacing={0} aria-label="Format">
            <ToggleGroupItem value="pdf">PDF</ToggleGroupItem>
            <ToggleGroupItem value="image">Image</ToggleGroupItem>
            <ToggleGroupItem value="both">Both</ToggleGroupItem>
          </ToggleGroup>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={go}>Export</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
