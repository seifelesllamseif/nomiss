import { Fragment, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { Check, Square } from "lucide-react"
import { Download, FileDown, ImageDown } from "@/icons"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectGroup, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useActivity } from "@/agents"
import { Wrong } from "@/ask"
import { bloom as flower } from "@/bloom"
import { StatusIcon } from "@/status"
import { blocks, bullets, isCode, sections } from "@/lib/text"
import { cn, compare } from "@/lib/utils"
import { swaps } from "@/motion"
import { Swap } from "@/swap"
import { setAgent, useStarting } from "@/run"
import { Fold, Segmented, Switch } from "@/settings"
import { readPrefs, setPref, usePrefs } from "@/prefs"
import { called, codeOf, lacks, loadWords, outOf, own, setOut, spoken, tongues, translate, translator, translators, type Tongue } from "@/words"
import { CURRENT, DATA, OPEN, P, STATUS, at, fedBy, neededBy, num, phaseById, phaseOf, statusAt, stepById, steps, useMap, versionsOf, sentMap, server, type Phase, type Snap, type Status, type Step } from "@/data"

const scopeSteps = (scope: string) => (!scope ? steps : stepById.has(scope) ? [stepById.get(scope)!] : phaseById.get(scope)!.items)
const scopeName = (scope: string, on: Tongue) => {
  if (!scope) return P ? on.t("{0} map", P.name) : "Blueprint"
  const s = stepById.get(scope)
  if (s) return on.name(s)
  const ph = phaseById.get(scope)!
  return `${num(ph.num)} ${on.name(ph)}`
}
const brand = () => P?.name ?? "Blueprint"
const open = (s: Step, v: Snap) => OPEN.has(statusAt(s, v)) || statusAt(s, v) === "unwritten"
const settledText = (list: Step[], v: Snap, on: Tongue) => on.t("{0} of {1} settled", list.filter((s) => !open(s, v)).length, list.length)
const countText = (ph: Phase, v: Snap, on: Tongue) =>
  ph.skipped != null ? on.t("Skipped") : !P ? `${ph.items.length} steps` : ph.items.length ? settledText(ph.items, v, on) : on.t(ph.waiting?.length ? "Not yet" : "No steps yet")
const when = (v: Snap, on: Tongue) => (v.date ? on.day(v.date) : "")
/** Words that keep their own order between those of another language, whichever way each is read. */
const apart = (text: string) => `\u2068${text}\u2069`
const label = (v: Snap, on: Tongue) => (v.rev ? `${when(v, on)} / ${apart(v.subject!)}` : on.t("Current"))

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

const W = 220, GAP = 48, ROW = 8, FONT = "system-ui, -apple-system, Segoe UI, sans-serif"
/** What the picture says it in. It is drawn the other way round for a language that is read from the right. */
let says: Tongue[], back = false
let pen: CanvasRenderingContext2D | undefined
function wide(text: string, size: number, weight = 400) {
  pen ??= document.createElement("canvas").getContext("2d")!
  pen.font = `${weight} ${size}px ${FONT}`
  return pen.measureText(text).width
}
/** In lines no wider than `max`: cut between two words, or inside one that is wider than that. */
function wrap(text: string, max: number, size: number, weight?: number) {
  const lines = [""]
  const add = (bit: string) => { const next = lines.at(-1) + bit; if (next === bit || wide(next.trimEnd(), size, weight) <= max) lines[lines.length - 1] = next; else lines.push(bit) }
  for (const word of text.split(/(?<=\s)/)) if (wide(word.trimEnd(), size, weight) > max) [...word].forEach(add); else add(word)
  return lines
}
/** One line from `x` on, or, where it is read from the other side than the picture, from the far end of its `room`. */
function write(line: string, x: number, y: number, size: number, { fill = C.ink, weight = 400, rtl = back, room = 0 } = {}) {
  if (rtl !== back) x += room
  return `<text x="${back ? -x : x}" y="${y}"${back ? ` transform="scale(-1 1)"` : ""}${rtl ? ` direction="rtl"` : ""} font-size="${size}"${weight === 400 ? "" : ` font-weight="${weight}"`} fill="${fill}">${esc(line)}</text>`
}
/** The same in each language, once where they say it alike: in one line, and in lines under each other. */
const both = (of: (on: Tongue) => string, on = says) => [...new Set(on.map(of))].map((said, _, all) => all.length > 1 ? apart(said) : said).join(" / ")
type Line = [text: string, size: number, look: Parameters<typeof write>[4]]
const lines = (of: (on: Tongue) => string, room: number, size: number, look: { weight?: number; fill?: string } = {}) => says.flatMap((on, i): Line[] => {
  const said = of(on)
  return i && said === of(says[0]) ? [] : wrap(said, room, size, look.weight).map((line) => [line, size, { ...(i && { fill: C.muted }), ...look, rtl: on.dir(said) === "rtl", room }])
})
const stack = (all: Line[], x: number, y: number) => all.map(([line, size, look], i) => write(line, x, y + i * 16, size, look)).join("")

let drawn: Record<string, string> | undefined
/** The map's own status icons, as plain SVG. */
const icons = () => drawn ??= Object.fromEntries((Object.keys(STATUS) as Status[]).map((s) => {
  const at = document.createElement("div"), root = createRoot(at)
  flushSync(() => root.render(<StatusIcon status={s} />))
  const svg = at.innerHTML.replace(/ (class|width|height|aria-hidden)="[^"]*"/g, "").replace("<svg", `<svg width="16" height="16" color="${TONE[s]}"`)
  root.unmount()
  return [s, s === "in-progress" ? svg.replace("<path", '<path fill="currentColor"') : svg]
}))
const mark = (x: number, y: number, s: Status) => { const svg = icons()[s].replace("<svg", `<svg x="${x}" y="${y}"`); return back ? `<g transform="translate(${2 * x + 16} 0) scale(-1 1)">${svg}</g>` : svg }

type Box = { id: string; x: number; y: number; h: number }
function box(s: Step, x: number, y: number, status: Status, changed: boolean): [string, Box] {
  const names = lines((on) => on.name(s), W - 42, 12), h = 14 + names.length * 16
  return [
    `<rect x="${x}" y="${y}" width="${W}" height="${h}" rx="6" fill="${C.card}" stroke="${changed ? "#2563eb" : C.box}" stroke-width="${changed ? 2 : 1}"/>` + mark(x + 8, y + 7, status) + stack(names, x + 32, y + 19),
    { id: s.id, x, y, h },
  ]
}
/** In as many lines as it takes to stay as wide as the picture. */
function legend(used: Set<Status>, y: number, extra: string[], max: number): [string, number] {
  let x = 0, out = ""
  const put = (name: string, s?: Status) => {
    const label = both((on) => on.t(name)), sized = s ? 22 : 0, w = sized + wide(label, 11)
    if (x && x + w > max) { x = 0; y += 20 }
    out += (s ? mark(x, y - 12, s) : "") + write(label, x + sized, y, 11, { fill: C.muted })
    x += w + 20
  }
  for (const s of Object.keys(STATUS) as Status[]) if (used.has(s)) put(STATUS[s], s)
  extra.forEach((name) => put(name))
  return [out, y]
}

function graphSvg(scope: string, v: Snap, changed: Set<string> | null, on: Tongue[], dark = false) {
  C = dark ? NIGHT : PAPER
  says = on
  back = on[0].rtl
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
    const caption = (t: string, x: number) => write(both((on) => on.t(t)), x, 14, 11, { fill: C.muted })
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
      out += write(brand(), 0, 22, 26, { weight: 600 })
      if (P) out += write(both((on) => settledText(steps, v, on)), 0, 46, 14, { fill: C.muted })
      top = height = 84
    }
    const heads = phases.map((ph) => [...lines((on) => `${num(ph.num)} ${on.name(ph)}`, W, 13, { weight: 600 }), ...lines((on) => countText(ph, v, on), W, 11, { fill: C.muted })])
    phases.forEach((ph, i) => {
      const x = (i % across) * (W + GAP), later = ph.skipped == null ? ph.waiting?.length ?? 0 : 0, first = i - (i % across)
      if (i && i === first) top = height + 40
      out += stack(heads[i], x, top + 14)
      let y = top + 16 + 16 * Math.max(3, ...heads.slice(first, first + across).map((h) => h.length))
      for (const s of ph.items) { const [svg, b] = box(s, x, y, st(s), !!changed?.has(s.id)); out += svg; y += b.h + ROW }
      if (later) {
        out += `<rect x="${x}" y="${y}" width="${W}" height="30" rx="6" fill="none" stroke="${C.line}" stroke-dasharray="4 4"/>` + write(both((on) => on.t("{0} not yet", later)), x + 14, y + 19, 12, { fill: C.muted })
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
  // Shown small, Safari and Firefox set the letters wider than they were measured, and a long name ran to the edge of its card.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 ${width + 40} ${height + 40}" width="${width + 40}" height="${height + 40}" font-family="${FONT}" text-rendering="geometricPrecision">` +
    `<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="${C.line}"/></marker></defs>` +
    `<rect x="-20" y="-20" width="${width + 40}" height="${height + 40}" fill="${C.bg}"/>${back ? `<g transform="translate(${width} 0) scale(-1 1)">${out}</g>` : out}</svg>`
}
function picture(scope: string, v: Snap, base: Snap | null, on: Tongue[]) {
  const [older, newer] = order(v, base)
  return graphSvg(scope, newer, base && changedIn(scopeSteps(scope), older, newer), on, pageDark())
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

const markdown = (scope: string, says: Tongue[]) => says.map((on) => {
  const out = [`# ${scopeName(scope, on)}`], state = (s: Step) => on.t(STATUS[statusAt(s, CURRENT)])
  for (const ph of stepById.has(scope) ? [] : scope ? [phaseById.get(scope)!] : DATA.phases) {
    if (!scope) out.push(`\n## ${num(ph.num)} ${on.name(ph)}`)
    for (const s of ph.items) out.push(`\n### ${on.name(s)} (${state(s)})`, whole(body(at(s, CURRENT)?.text ?? ""), on))
  }
  const one = stepById.get(scope)
  if (one) out.push(`\n${state(one)}\n`, at(one, CURRENT) ? whole(body(at(one, CURRENT)!.text), on) : one.guide.map(([h]) => on.t(h)).join("\n"))
  return out.filter((l) => l.trim()).join("\n") + "\n"
}).join("\n---\n\n")

/** What it goes out as, and how the menus call that. */
export const AS = { md: "Copy as Markdown", pdf: "Save as PDF", png: "Save as PNG", svg: "Save as SVG" }
export type Kind = keyof typeof AS
/** Makes one of them, unless some of it was never said in its languages: `lack` holds that then. */
async function make(kind: Kind, scope: string, v: Snap, base: Snap | null, on: Tongue[]) {
  const put = kind === "pdf" ? lay(scope, v, base, on) : undefined, made = put ? "" : kind === "md" ? markdown(scope, on) : picture(scope, v, base, on), name = scopeName(scope, on[0])
  if (lacks(on)) { put?.(false); return false }
  // It may have taken a while: a browser prints and copies for someone who is there.
  while (!document.hasFocus()) await new Promise((back) => addEventListener("focus", back, { once: true }))
  if (put) put(true)
  else if (kind === "md") await navigator.clipboard.writeText(made)
  else if (kind === "png") await downloadPng(made, name)
  else save(URL.createObjectURL(new Blob([made], { type: "image/svg+xml" })), name + ".svg")
  return true
}
/** In a map that is not in English, the person is asked which language they want before the first one goes out. */
const asksFirst = () => translators().length > 0 && !outOf() && own() !== "en"
/** One of them right away, in the languages of the last one; false where something has to be asked or said first. */
export async function quickExport(kind: Kind, scope: string) {
  if (asksFirst()) return false
  const out = translators().length ? outOf() : undefined
  if (out?.length) await loadWords()
  return make(kind, scope, CURRENT, null, tongues(out))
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

const clean = (t: string, on: Tongue) => t.replace(/\s*\n\s*/g, " ").split(/(\*\*.+?\*\*|==.+?==|`[^`]+`)/).map((x, i) =>
  x.startsWith("`") ? <code key={i}>{x.slice(1, -1)}</code> : i % 2 ? <b key={i}>{x.slice(2, -2)}</b> : x.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/(?<![\w/])\d\d-[a-z-]+\/[a-z0-9-]+(?![\w/-]|\.\w)/g, (id) => { const step = stepById.get(id); return step ? on.name(step) : id }))

function Md({ text, on }: { text: string; on: Tongue }) {
  return (
    <>
      {blocks(text).map((b, i) => {
        if (isCode(b)) return <pre key={i} dir="ltr">{b.replace(/^.*\n|\n?[ \t]*(?:```|~~~)$/g, "")}</pre>
        if (/^\|.*\|\n\|[-:| ]+\|/.test(b)) {
          const [head, , ...rows] = b.split("\n").map((l) => l.replace(/^\||\|\s*$/g, "").split("|"))
          return <table key={i}><thead><tr>{head.map((c, j) => <th key={j}>{clean(c, on)}</th>)}</tr></thead><tbody>{rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{clean(c, on)}</td>)}</tr>)}</tbody></table>
        }
        const all = bullets(b), list = all.filter((l) => ITEM.test(l)), above = clean(all[0].replace(/^#+ |^(?:> ?)+/gm, ""), on)
        return (
          <Fragment key={i}>
            {list.length < all.length && <p>{b.startsWith("#") ? <b>{above}</b> : above}</p>}
            {list.length > 0 && <ul>{list.map((l, j) => {
              const [, tick, line] = ITEM.exec(l)!
              return <li key={j} data-tick={tick && (tick === " " ? "open" : "done")}>{clean(line, on)}</li>
            })}</ul>}
          </Fragment>
        )
      })}
    </>
  )
}
const ITEM = /^(?:[-*+]|\d+[.)]) (?:\[([ xX])\] )?([\s\S]*)$/

/** A step's text as the page has it: what each part is called, and what it says. Parts with nothing in them are left out. */
const parts = (text: string) => sections(text.replace(/<!--[\s\S]*?-->/g, "")).flatMap((title, i, all) => i % 2 && all[i + 1].trim() ? [[title, all[i + 1].trim()] as const] : [])
/** The headings that are the same in every map: the others are the project's own. */
const OURS = ["Decision", "For now", "Rationale", "Tasks", "Evidence", "Notes", "From experience", "For the blueprint"]
const headed = (title: string, on: Tongue) => (OURS.includes(title) ? on.t : on.say)(title)
/** All of a step's text, its headings too. */
const whole = (text: string, on: Tongue) => sections(text).map((bit, i) => (i % 2 ? `## ${headed(bit, on)}` : on.say(bit))).join("")

/** The first paragraph of what a phase, or the project, is for. In another language it is plain words: what an agent answered is never read as a page. */
function Lead({ html, on, say = on.say }: { html: string; on: Tongue; say?: (line: string) => string }) {
  const first = /<p>[\s\S]*?<\/p>/.exec(html)?.[0] ?? "", words = on.lang && new DOMParser().parseFromString(first, "text/html").body.textContent!.trim().replace(/\s+/g, " ")
  return words ? <p className="about" dir={say === on.say ? on.dir(words) : undefined}>{say(words)}</p> : first && <div className="about" dir="auto" dangerouslySetInnerHTML={{ __html: first }} />
}

/** A project's document opens on its cover, and each phase on a page of its own; one step, or what changed, opens with its name. `first`: only as much as its first page can hold. */
function Doc({ scope, v, base, says, first }: { scope: string; v: Snap; base: Snap | null; says: Tongue[]; first?: boolean }) {
  const list = scopeSteps(scope), one = stepById.has(scope), pages = !one && !base, two = says.length > 1
  const [older, newer] = order(v, base)
  const text = (s: Step, x: Snap) => body(at(s, x)?.text ?? "")
  const changed = base ? changedIn(list, older, newer) : null
  const shown = changed ? list.filter((s) => changed.has(s.id)) : list
  const phases = one ? [phaseOf(scope)] : scope ? [phaseById.get(scope)!] : DATA.phases
  const states = (Object.keys(STATUS) as Status[]).map((s) => [s, list.filter((x) => statusAt(x, newer) === s).length] as const).filter(([, n]) => n)
  /** Its project's flower, as far open as these steps are settled. */
  const bloom = (of: Step[], ink: string) => <img alt="" src={flower(brand(), ink, P ? of.filter((s) => !open(s, newer)).length / of.length : 1)} />
  /** The same in each language, beside each other. */
  const row = (each: (on: Tongue) => ReactNode, look?: string, key?: string) => <div key={key} className={cn("row", look)}>{says.map((on, i) => <div key={i} lang={on.lang} dir={on.lang && (on.rtl ? "rtl" : "ltr")}>{each(on)}</div>)}</div>
  const day = (on: Tongue) => when(v, on) || on.day(Date.now())
  const change = (s: Step, on: Tongue) => {
    const [was, is] = [older, newer].map((x) => on.t(STATUS[statusAt(s, x)]))
    return !base || was === is ? is : on.t("{0} to {1}", was, on.lang ? is : is.toLowerCase())
  }
  /** A list: in one language it runs on beside itself, and in two each of its lines stays beside the other. */
  const rows = <T extends { id: string }>(all: T[], each: (x: T, on: Tongue) => ReactNode) =>
    (two ? all.map((x) => [x]) : [all]).map((some) => row((on) => <ul>{some.map((x) => <li key={x.id}>{each(x, on)}</li>)}</ul>, undefined, some[0]?.id))
  const contents = pages && !scope && <div className="phases">{rows(phases, (ph, on) => <><b>{num(ph.num)}</b>{on.name(ph)}<span>{countText(ph, newer, on)}</span></>)}</div>
  return (
    <article className={cn("paper", two && "two")} dir={says[0].rtl ? "rtl" : undefined}>
      {pages && !scope ? (
        <header className="cover">
          {bloom(list, "#fafafa")}
          <p className="top">{both(day, says)}</p>
          <h1><bdi>{brand()}</bdi></h1>
          {P?.about && row((on) => <Lead html={P!.about} on={on} />)}
          {P && <>
            {row((on) => { const [before, after] = on.t("{0} of {1} settled", "\n", list.length).split("\n"); return <p className="total">{before}<strong>{list.filter((s) => !open(s, newer)).length}</strong>{after}</p> }, "stands")}
            <div className="towers">
              {phases.map((ph) => <span key={ph.id}><span>{ph.items.map((s) => { const x = statusAt(s, newer); return <i key={s.id} style={{ borderColor: TONE[x], background: x === "not-started" ? undefined : TONE[x] }} /> })}</span></span>)}
            </div>
            {row((on) => <p className="states">{states.map(([s, n]) => <span key={s}><StatusIcon status={s} />{on.t(STATUS[s])} <b>{n}</b></span>)}</p>)}
          </>}
          {!two && contents}
        </header>
      ) : !pages && (
        <header>
          {row((on) => <>
            <p className="top">{scope && `${apart(brand())}${on.rtl ? "،" : ","} `}{day(on)}{one && !base && <span><StatusIcon status={statusAt(list[0], newer)} />{on.t(STATUS[statusAt(list[0], newer)])}</span>}</p>
            <h1>{scope ? scopeName(scope, on) : <bdi>{brand()}</bdi>}</h1>
            {base && <p className="about">{changed!.size ? on.t("{0} of {1} steps changed, from {2} to {3}", changed!.size, list.length, label(older, on), label(newer, on)) : on.t("Nothing changed, from {0} to {1}", label(older, on), label(newer, on))}</p>}
          </>)}
          {one && <figure dangerouslySetInnerHTML={{ __html: graphSvg(scope, newer, changed, says) }} />}
        </header>
      )}
      {two && contents}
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
                {row((on) => <>
                  <h2>{on.name(ph)}</h2>
                  <Lead html={ph.body} on={on} say={ph.mine ? on.say : on.t} />
                </>)}
                {row((on) => countText(ph, newer, on), "count")}
                {rows(items, (s, on) => <><StatusIcon status={statusAt(s, newer)} />{on.name(s)}</>)}
              </div>
            )}
            {!pages && !one && row((on) => <h2>{num(ph.num)} {on.name(ph)}</h2>)}
            {full.map((s) => (
              <div key={s.id} className="step">
                {(!one || base) && row((on) => <h3><StatusIcon status={statusAt(s, newer)} />{on.name(s)}<span>{change(s, on)}</span></h3>)}
                {base ? row((on) => <div className="diff" dir={on.dir(text(s, newer).replace(/^## .*/gm, ""))}>{compare(whole(text(s, older), on), whole(text(s, newer), on)).map((d, i) => <span key={i} className={["del", undefined, "add"][d.sign + 1]}>{d.text}</span>)}</div>)
                  // Beside each other, item by item: a long part would run apart.
                  : P ? parts(text(s, newer)).flatMap(([title, t]) => (two ? blocks(t).flatMap(bullets) : [t]).map((bit, i) => row((on) => <><h4>{!i && headed(title, on)}</h4><div dir={on.dir(bit)}><Md text={on.say(bit)} on={on} /></div></>, "part", title + i)))
                  : s.guide.map(([title, html]) => row(() => <><h4>{title}</h4><div dangerouslySetInnerHTML={{ __html: html }} /></>, "part", title))}
              </div>
            ))}
          </section>
        )
      })}
    </article>
  )
}

export async function downloadHtml() {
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
  save(url, scopeName("", tongues()[0]) + ".html")
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Lays the document out for printing, where nobody sees it. What it gives back prints it or not, and puts it away. */
function lay(scope: string, v: Snap, base: Snap | null, says: Tongue[]) {
  icons() // before the document, which cannot draw while it is drawn itself
  const el = document.createElement("div"), [on] = says, [start, end] = on.rtl ? ["right", "left"] : ["left", "right"]
  el.id = "paper"
  document.body.append(el)
  // The project's name and the page number under every page; a margin of its own also keeps the browser's address out.
  const foot = document.createElement("style")
  foot.textContent = `@media print { @page { @bottom-${start} { content: ${JSON.stringify(brand()).replace(/</g, "\\3c ")}; } @bottom-${end} { content: counter(page); } }${scope || base ? "" : " @page :first { margin: 0; @bottom-left { content: none; } @bottom-right { content: none; } }"} }`
  el.append(foot)
  const sheet = el.appendChild(document.createElement("div"))
  const root = createRoot(sheet)
  flushSync(() => root.render(<Doc scope={scope} v={v} base={base} says={says} />))
  const title = document.title, away = () => { root.unmount(); el.remove(); document.title = title }
  return (go: boolean) => {
    if (!go) return away()
    document.title = scope ? `${brand()}, ${scopeName(scope, on)}` : brand()
    addEventListener("afterprint", away, { once: true })
    print()
  }
}

/** `open` with one of the files: that one is wanted, and goes out as soon as the person said in which language. */
export const ExportDialog = ({ open, onClose, onMade, initial }: { open: boolean | Kind; onClose: () => void; onMade: (kind: Kind) => void; initial: string | null }) => (
  <Dialog open={!!open} onOpenChange={(o) => !o && onClose()}>
    <DialogContent className="rounded-2xl p-2 sm:max-w-3xl"><Export initial={initial ?? ""} wants={typeof open === "string" ? open : undefined} onMade={onMade} /></DialogContent>
  </Dialog>
)

const PILL = "h-9! max-w-full min-w-0 *:data-[slot=select-value]:block *:data-[slot=select-value]:truncate data-placeholder:text-foreground border-transparent bg-muted ps-3 dark:bg-muted dark:hover:bg-accent"
const LIST = "max-h-80 w-max max-w-[calc(100vw-2rem)] min-w-(--anchor-width)"

/** One of the files there are to have: what it looks like, and all of it is the button that makes it, once all of it is said. */
function Tile({ id, label, icon, off, dim, onClick, children }: { id?: string; label: string; icon: ReactNode; off: boolean; dim: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <div className={cn("group relative grid min-w-0 rounded-xl bg-muted/50 transition-colors duration-150", !off && "hover:bg-muted")}>
      <div aria-hidden inert className={cn("relative h-60 overflow-hidden rounded-t-xl transition-opacity duration-300 [--k:0.17] max-[22rem]:[--k:0.13] sm:h-88 sm:[--k:0.27]", dim && "opacity-35")}>
        {children && <div key={id} ref={swaps} className="flex size-full animate-in fade-in-0 duration-300 items-center justify-center p-3 sm:p-5">{children}</div>}
      </div>
      <button type="button" disabled={off} onClick={onClick} className="flex min-h-11 items-center justify-center gap-2 px-1 pb-1 text-sm font-medium text-balance outline-none transition-opacity after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50 disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0">{icon}{label}</button>
    </div>
  )
}

function Export({ initial, wants, onMade }: { initial: string; wants?: Kind; onMade: (kind: Kind) => void }) {
  const [scope, setScope] = useState(initial)
  const [vi, setVi] = useState(0)
  const [bi, setBi] = useState(-1)
  const { legend } = usePrefs(), { agent } = useStarting(), map = useMap()
  useActivity()
  const [saved, setSaved] = useState(false)
  const [ready, setReady] = useState(!!drawn)
  const versions = useMemo(() => versionsOf(scopeSteps(scope)), [scope])
  const v = versions[vi] ?? CURRENT, base = versions[bi] ?? null

  // The languages it goes out in, what an agent is asked to say in them, and why that stopped: "" where the person did it.
  const by = translator(agent), [out, putOut] = useState(outOf), [turn, again] = useReducer((n: number) => n + 1, 0)
  const [far, setFar] = useState<number>(), [stuck, setStuck] = useState<string>(), job = useRef<AbortController>(null)
  const asks = !!by && !out && own() !== "en"
  // The sheets are another pair where one of these changes, and lack only what is on them.
  const id = [scope, vi, bi, out].join(), key = id + legend, says = useMemo(() => tongues(by && out), [!by, id, turn, map])
  // They cannot be drawn while this is; and what was said before is at hand before it asks for more.
  useEffect(() => { const t = setTimeout(async () => { icons(); if (by) await loadWords().catch(() => {}); again(); setReady(true) }); return () => clearTimeout(t) }, [])
  useEffect(() => () => job.current?.abort(), [])

  // The sheets as they are once all on them was said. Until then the ones from before stay, dim.
  const sheets = useMemo(() => ready ? { id, key, picture: picture(scope, v, base, says), page: <Doc scope={scope} v={v} base={base} says={says} first /> } : undefined, [ready, scope, v, base, legend, says])
  const [seen, setSeen] = useState(sheets), short = !!sheets && seen !== sheets, at = seen ?? sheets
  useLayoutEffect(() => { if (!lacks(says)) setSeen(sheets) }, [sheets])

  const work = async (what: (say: (on: Tongue[], soon?: boolean) => Promise<void>) => Promise<unknown>) => {
    job.current?.abort()
    const { signal } = job.current = new AbortController()
    setStuck(undefined)
    try { await what((on, soon = false) => { setFar(0); return translate(on, by, soon, signal, (share) => { if (!signal.aborted) setFar(share) }) }) } catch (e) { if (!signal.aborted) setStuck((e as Error).message) }
    if (signal.aborted) return
    job.current = null
    setFar(undefined)
    again()
  }
  const have = (kind: Kind) => work(async (say) => {
    for (let on; !await make(kind, scope, v, base, on = tongues(by && out));) await say(on)
    if (kind === "png") { setSaved(true); setTimeout(() => setSaved(false), 1200) }
    if (wants) onMade(kind)
  })
  const stop = (why?: string) => { job.current?.abort(); job.current = null; setFar(undefined); setStuck(why) }
  useEffect(() => stop(), [id]) // what was asked for before is no longer wanted
  // By itself for what one sees, and for the one file that was asked for, once it is known what was said before.
  useEffect(() => {
    if (!turn || !sheets || stuck !== undefined || asks) return
    if (lacks(says)) void work((say) => say(says, true))
    else if (wants && !job.current) queueMicrotask(() => void have(wants))
  }, [sheets, stuck])

  const [plain] = useMemo(() => tongues(), [])
  const scopes = [
    { value: "", label: P ? "Whole map" : "Whole blueprint" },
    ...DATA.phases.flatMap((ph) => [{ value: ph.id, label: `${num(ph.num)} ${ph.title}` }, ...ph.items.map((s) => ({ value: s.id, label: s.title }))]),
  ]
  const vItems = versions.map((x, i) => ({ value: String(i), label: label(x, plain) }))
  const bItems = [{ value: "-1", label: "Nothing" }, ...vItems.filter((x) => Number(x.value) !== vi)]
  const day = (i: string) => (versions[+i] ? when(versions[+i], plain) || "Current" : "Nothing") // what it was called is in the list
  const tile = { off: short || far !== undefined, dim: short }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <DialogTitle className="flex min-h-8 items-center gap-2 ps-3 pe-10 text-[13px] leading-5 font-normal text-muted-foreground"><Download aria-hidden className="size-4 shrink-0" />{wants ? AS[wants] : "Export"}</DialogTitle>
      <div className="grid grid-cols-2 gap-2">
        <Tile {...tile} id={at && (stepById.has(scope) ? at.key : at.id)} label={AS.pdf} icon={<FileDown />} onClick={() => void have("pdf")}>
          {at && (
            <div className="relative h-[calc(1123px*var(--k))] w-[calc(794px*var(--k))] shrink-0 overflow-hidden rounded-[3px] bg-white shadow-lg ring-1 ring-black/10 dark:ring-white/15">
              <div className="sheet absolute top-0 left-0 h-[1125px] w-[796px] origin-top-left scale-(--k)">{at.page}</div>
            </div>
          )}
        </Tile>
        <Tile {...tile} id={at?.key} label={AS.png} icon={<Swap on={saved} from={<ImageDown />} to={<Check />} />} onClick={() => void have("png")}>
          {at && <img alt="" src={"data:image/svg+xml;charset=utf-8," + encodeURIComponent(at.picture)} className="max-h-full max-w-full rounded-[3px] shadow-lg ring-1 ring-black/10 dark:ring-white/15" />}
        </Tile>
      </div>
      {/* Drawn where nobody sees it: that is how it is known what it lacks. */}
      {short && seen && <div hidden>{sheets.page}</div>}
      <div className="grid grid-cols-[minmax(0,1fr)] p-1">
        {by && <Speaks out={out} asks={asks} far={far} stuck={stuck} by={by.id} can={translators().map((p) => [p.id, p.name])} onPick={(to) => { setOut(to); putOut(to) }} onStop={() => stop("")} go={short ? "Translate" : wants && AS[wants]} onGo={() => setStuck(undefined)} />}
        <Fold open={!wants && !asks}>
          <div className={cn("flex flex-wrap items-center gap-2 sm:flex-nowrap", by && "pt-2")}>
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
        </Fold>
      </div>
    </div>
  )
}

/** Which language it goes out in: as it is, in the map's own, in another one, or in both. Asked first where the map is not in ours. */
function Speaks({ out, asks, far, stuck, by, can, go, onPick, onStop, onGo }: { out?: string[]; asks: boolean; far?: number; stuck?: string; by: string; can: [string, string][]; go?: string; onPick: (out: string[]) => void; onStop: () => void; onGo: () => void }) {
  const [typing, setTyping] = useState(false), [name, setName] = useState(""), last = useRef<string>(null), mine = own()
  // The other one: the one picked last, else what this map was put into before, else ours. No language is offered that they neither wrote it in nor picked for it.
  const second = [...(out ?? []), last.current, ...spoken().reverse(), "en"].find((lang) => lang && lang !== mine), known = (lang: string) => called(lang) ?? lang
  useEffect(() => { last.current = out?.find((lang) => lang !== mine) ?? last.current }, [out])
  // What is no language starts with a space, which none that is typed does.
  const value = typing ? " more" : !out ? mine === "en" ? mine : "" : !out.length ? " as is" : out.length > 1 ? " both" : out[0]
  const pick = (to: string) => { setTyping(to === " more"); if (to !== " more") onPick(to === " as is" ? [] : to === " both" ? [mine, second!] : [to]) }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] ps-2 text-sm text-muted-foreground">
      <Fold open={asks}><p className="pt-1 pb-3 text-[15px] leading-6 font-medium text-foreground">Which language do you want?</p></Fold>
      <div className="flex min-h-9 flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="shrink-0">Language</span>
        {/* On a phone below the rest, so that nothing moves once it translates. */}
        <div className="max-w-full max-sm:order-1 max-sm:basis-full">
          <Segmented label="Language" value={value} onChange={pick} className="max-w-full overflow-x-auto max-[22rem]:[&_button]:px-1 max-[22rem]:[&_button]:text-[13px]"
            options={[...(mine === "en" ? [] : [[" as is", "As is"] as [string, string]]), [mine, known(mine)], ...(second ? [[second, known(second)], [" both", "Both"]] as [string, string][] : []), [" more", "Other…"]]} />
        </div>
        {far !== undefined
          ? <span className="ms-auto flex animate-in items-center gap-2 duration-200 fade-in-0"><span role="status" className="shimmer">Translating</span>{far > 0 && <span className="tabular-nums">{Math.round(far * 100)}%</span>}<Button variant="ghost" size="sm" onClick={onStop}><Square className="size-3 fill-current" />Stop</Button></span>
          : stuck !== undefined && go && <Button variant="secondary" size="sm" onClick={onGo} className="ms-auto animate-in duration-200 fade-in-0">{go}</Button>}
      </div>
      <Fold open={typing}>
        <form className="flex gap-2 p-1 pt-2 ps-0" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { pick(codeOf(name.trim())); setName("") } }}>
          <input aria-label="Which language?" placeholder="Which language?" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} ref={(el) => { if (typing) el?.focus() }} autoComplete="off" className="h-9 min-w-0 flex-1 rounded-lg border bg-transparent px-3 text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30" />
          <Button type="submit" size="lg" disabled={!name.trim()} className="px-3.5">Translate</Button>
        </form>
      </Fold>
      <Fold open={can.length > 1 && (asks || typing || !!out?.length && (mine !== "en" || out.some((lang) => lang !== "en")))}>
        <div className="flex min-h-9 items-center gap-2.5 pt-1"><span className="shrink-0">With</span><Segmented label="With" value={by} onChange={setAgent} options={can} className="max-w-full overflow-x-auto" /></div>
      </Fold>
      <Wrong>{stuck}</Wrong>
    </div>
  )
}
