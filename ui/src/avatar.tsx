import { useState, useSyncExternalStore } from "react"
import { DATA, derive, guest, type Step } from "@/data"
import { cn } from "@/lib/utils"

const HUES = [210, 260, 330, 20, 45, 150, 185]
function avatar(name: string) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0]).join("").toUpperCase() || "?"
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const hue = HUES[h % HUES.length]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="hsl(${hue} 70% 82%)"/><text x="32" y="41" text-anchor="middle" font-family="system-ui,sans-serif" font-size="24" font-weight="600" fill="hsl(${hue} 45% 28%)">${initials.replace(/[<&]/g, "")}</text></svg>`
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)
}

// Where each person's picture is, by every name they go by here: who they are in git, its first word while nobody else
// has it, and their GitHub username. The page has that username, never an address.
const readers = new Set<() => void>()
/** Everyone who worked on this map, as far as git knows, or was given a phase. */
export let names: string[]
let known = new Map<string, string>(), here: { name: string; face?: string | null; works: boolean }[] = []
const low = (name: string) => name.toLowerCase()
function gather() {
  known = new Map()
  names = [...new Set([DATA.me, ...DATA.phases.flatMap((p) => [p.who, ...[...p.items, ...p.waiting ?? []].flatMap((s) => s.history.map((v) => v.author))])].filter((n): n is string => !!n))]
  const first = new Map<string, Set<string>>()
  for (const ph of DATA.phases) for (const s of [...ph.items, ...ph.waiting ?? []]) for (const v of s.history) if (v.author && v.login) {
    const at = `https://avatars.githubusercontent.com/${encodeURIComponent(v.login)}?s=64`, word = low(v.author.split(/\s/)[0])
    known.set(low(v.author), at).set(low(v.login), at)
    first.set(word, (first.get(word) ?? new Set()).add(at))
  }
  for (const [word, all] of first) if (all.size === 1 && !known.has(word)) known.set(word, [...all][0])
  // Who comes by the link says any name. It is taken for that person's once they were given a phase.
  for (const p of here) if (p.face && p.works) known.set(low(p.name), p.face)
  if (guest && DATA.guest?.face && DATA.guest.phases.length) known.set(low(guest), DATA.guest.face)
  readers.forEach((l) => l())
}
derive(gather)
/** The people let in, with the pictures they came with or chose. */
export function faces(people: typeof here) { here = people; gather() }

/** A person's picture, or their initials where there is none, or it does not load. `face`: only what they brought, whoever else has their name. */
export function Face({ name, face, className }: { name: string; face?: string | null; className?: string }) {
  const at = useSyncExternalStore((l) => (readers.add(l), () => { readers.delete(l) }), () => face === undefined ? known.get(low(name)) : face)
  const [missing, setMissing] = useState("")
  return <img src={at && at !== missing ? at : avatar(name)} alt="" referrerPolicy="no-referrer" onError={() => at && setMissing(at)} className={cn("size-6 shrink-0 rounded-full bg-muted object-cover outline-1 -outline-offset-1 outline-foreground/15", className)} />
}

/** Someone, by picture and name. A press on whatever says `data-person` shows what they did here (app.tsx). */
export const Person = ({ name, className }: { name: string; className?: string }) => (
  <button type="button" data-person={name} className={cn("inline-flex max-w-full items-center gap-1.5 rounded-sm align-top font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50", className)}><Face name={name} className="size-5" /><bdi className="truncate">{name}</bdi></button>
)

/** Who a note or a task is by, and what they say: it begins with their name. One of before calls them the user, and is by whoever wrote it into the map.
 *  A guest's name can be any words, "Sam says" too: all that stands before it is theirs. */
export function signed(text: string, step: Step): [who: string, says: string] | null {
  const by = /^([^,]+), a guest:/.exec(text)?.[1]
  const name = by ? [...names, ...here.map((p) => p.name)].find((n) => n === by) : ["The user", ...names].find((n) => text.startsWith(n) && /^ (says|kept|changed)\b/.test(text.slice(n.length)))
  const who = name === "The user" ? step.history.findLast((v) => v.text.includes(text))?.author ?? DATA.me : name
  return name && who ? [who, text.slice(name.length)] : null
}
