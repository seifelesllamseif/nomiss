import { Fragment, useLayoutEffect, useMemo, useRef, useState } from "react"
import { FileText, Globe } from "@/icons"
import { P, derive, steps } from "@/data"
import { Home } from "@/nod"
import { usePrefs } from "@/prefs"
import { cn, plural } from "@/lib/utils"
import { fades } from "@/motion"
import { play } from "@/sound"
import { Logo, find } from "@/stack"

/**
 * The system as the map has it in lines, under headings of their own in the steps that decide it: `## Parts` with
 * `- Shop, web, Astro: where people buy`, `## Needs` with `- Shop > Orders: places an order` (`, later` for an answer that
 * comes back by itself), `## Remembers` with `- Order, personal, in Orders: when, total` and `## Belongs` with
 * `- Order > Customer`. An agent is told so with those steps (skills/nomiss/system.md and kept.md).
 */
interface Part { name: string; /** A type of the map, `database`, or `not ours`. */ kind: string; tool: string; job: string; /** The step that says so. */ at: string }
interface Need { from: string; to: string; later: boolean; says: string }
interface Kept { name: string; /** The part that keeps it, where the line says. */ by: string; personal: boolean; has: string[]; at: string }
interface Tie { from: string; to: string; says: string }
type At = [x: number, y: number]
interface Box { x: number; y: number; w: number; h: number }

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
export let system: { parts: Part[]; needs: Need[]; kept: Kept[]; ties: Tie[] }
export const hasSystem = () => system.parts.length > 0
/** A step that has lines of it is opened on this page. */
export const inSystem = (id: string) => [...system.parts, ...system.kept].some((line) => line.at === id)

derive(() => {
  /** The lines under a heading, in whichever steps have it: what stands before the colon, cut at its commas, and what stands after. */
  const lines = (title: string) => steps.flatMap((s) => (s.project?.sections ?? []).filter(([name]) => name === title).flatMap(([, html]) => {
    const page = new DOMParser().parseFromString(html, "text/html")
    page.querySelectorAll("li li").forEach((inner) => inner.remove())
    return [...page.querySelectorAll("li")].map((li) => {
      const text = li.textContent!.trim(), cut = text.search(/:( |$)/), [first, ...more] = (cut < 0 ? text : text.slice(0, cut)).split(",").map((word) => word.trim())
      return { first, more, says: cut < 0 ? "" : text.slice(cut + 1).trim(), at: s.id }
    })
  }))
  /** Each two that stand beside each other in `A > B > C`, where it is not the same one twice. A place with no name in it is passed over. */
  const ends = (first: string) => { const names = first.split(">").map((name) => name.trim()).filter(Boolean); return names.slice(1).flatMap((to, i) => same(names[i], to) ? [] : [{ from: names[i], to }]) }
  /** A name said twice is one thing, as its first line has it. */
  const once = <T extends { name: string }>(all: T[]) => all.filter((one, i) => all.findIndex((other) => same(other.name, one.name)) === i)
  const parts: Part[] = once(lines("Parts").filter((l) => l.first).map(({ first, more, says, at }) => ({ name: first, kind: (more[0] ?? "").toLowerCase().replace(/[-_]/g, " "), tool: more.slice(1).join(", "), job: says, at })))
  const kept: Kept[] = once(lines("Remembers").filter((l) => l.first).map(({ first, more, says, at }) => ({ name: first, by: more.find((word) => /^in /i.test(word))?.slice(3).trim() ?? "", personal: more.some((word) => same(word, "personal")), has: says ? says.split(",").map((word) => word.trim()) : [], at })))
  const needs = lines("Needs").flatMap(({ first, more, says, at }) => ends(first).map((pair) => ({ ...pair, later: more.some((word) => same(word, "later")), says, at })))
  const ties = lines("Belongs").flatMap(({ first, says, at }) => ends(first).map((pair) => ({ ...pair, says: says || "belongs to", at })))
  // A name no line of its own introduces is drawn all the same, bare: what is left out of the picture would not be missed.
  for (const { from, to, at } of needs) for (const name of [from, to]) if (!parts.some((p) => same(p.name, name))) parts.push({ name, kind: "", tool: "", job: "", at })
  for (const { by, at } of kept) if (by && !parts.some((p) => same(p.name, by))) parts.push({ name: by, kind: "database", tool: "", job: "", at })
  for (const { from, to, at } of ties) for (const name of [from, to]) if (!kept.some((k) => same(k.name, name))) kept.push({ name, by: "", personal: false, has: [], at })
  system = { parts, needs, kept, ties }
})

const COL = 230, LOW = 390, GAP = 78, BAR = 76, CARD = 144, PITCH = 160, LINE = 27, TAG = 50, TAB = 30, OUT = 310
/** What a part is for takes a second line where it stands over or under its part. ponytail: by a count of letters, the width of the words is not measured. */
const long = (p: Part) => p.job.length > 32
/** What people hold or look at, each as wide and as tall as it is drawn. Every other part of ours is a machine. */
const FACE: Record<string, [w: number, h: number]> = { mobile: [84, 152], desktop: [164, 126], web: [156, 112], cli: [156, 112], extension: [156, 112], game: [156, 112] }
const isOut = (p: Part) => p.kind === "not ours", isFace = (p: Part) => Object.hasOwn(FACE, p.kind)
/** Its tool's logo, the first where it names several, or its own where its name is one. */
const icon = (p: Part) => find(p.tool.split(",")[0] || p.name)
const within = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))
const TINTS = ["#dbeafe", "#fdecc8", "#e6dcfb", "#d5f2e0"]
/** Places along a cord, near enough to each other that no words fit between two of them. */
function along(d: string) {
  const places: At[] = []
  let [x, y] = [0, 0]
  for (const [, to, rest] of d.matchAll(/([MCL])([^MCL]*)/g)) {
    const n = rest.match(/-?[\d.]+/g)!.map(Number), [ex, ey] = n.slice(-2), steps = to === "M" ? 0 : Math.ceil(Math.hypot(ex - x, ey - y) / 12) + 2
    for (let i = 1; i < steps; i++) { const t = i / steps, u = 1 - t; places.push(to === "L" ? [x + (ex - x) * t, y + (ey - y) * t] : [u * u * u * x + 3 * u * u * t * n[0] + 3 * u * t * t * n[2] + t * t * t * ex, u * u * u * y + 3 * u * u * t * n[1] + 3 * u * t * t * n[3] + t * t * t * ey]) }
    ;[x, y] = [ex, ey]
  }
  return places
}

/** Where everything stands: what nothing of ours needs on top, what is needed below what needs it, what is kept hanging under its part, and what is not ours outside, on the side of the part that leans on it. */
function lay({ parts, needs, kept, ties }: typeof system) {
  const called = (name: string) => parts.find((p) => same(p.name, name))
  const links = needs.flatMap((n) => { const a = called(n.from), b = called(n.to); return a && b && a !== b ? [{ ...n, a, b }] : [] })
  type Link = (typeof links)[number]
  const ours = parts.filter((p) => !isOut(p)), faced = ours.some(isFace), leans = (p: Part) => links.some((l) => (l.a === p && isOut(l.b)) || (l.b === p && isOut(l.a)))
  // What people use stays above what runs without them, whichever needs the other: only another one of its kind stands over it.
  // ponytail: walks every way down to a part, fine for the dozen a system has. After a great many ways the rest stay as high as they are, so a system far larger than that is drawn and not waited for.
  let ways = 20000
  const deep = (p: Part, seen: Part[] = []): number => Math.max(isFace(p) ? 0 : +faced, ...(ways-- > 0 ? links.filter((l) => l.b === p && !l.later && !isOut(l.a) && (!isFace(p) || isFace(l.a)) && !seen.includes(l.a)).map((l) => deep(l.a, [...seen, p]) + 1) : []))
  const depth = new Map(ours.map((p) => [p, deep(p)]))
  const spot = new Map<Part, number>(), rows = [...new Set(depth.values())].sort((a, b) => a - b).map((d) => {
    // A part stands under those that need it. What leans on something outside stands at an end of its row, nearest to it: the first at the right, the next at the left.
    const under = (p: Part) => { const over = links.flatMap((l) => l.b === p && spot.has(l.a) ? [spot.get(l.a)!] : []); return over.length ? over.reduce((a, b) => a + b) / over.length : 0.5 }
    const row = ours.filter((p) => depth.get(p) === d), ends = row.filter(leans).sort((a, b) => under(b) - under(a)), right = Math.ceil(ends.length / 2)
    const order = [...ends.slice(right).reverse(), ...row.filter((p) => !leans(p)).sort((a, b) => under(a) - under(b)), ...ends.slice(0, right).reverse()]
    order.forEach((p, i) => spot.set(p, (i + 0.5) / order.length))
    return order
  })
  /** As wide as a face is with its words, over it in the first row and beside it below. A machine takes what is left. */
  const slot = (p: Part, r: number) => isFace(p) ? r ? LOW : COL : 0
  const home = (k: Kept) => called(k.by) ?? ours.find((p) => p.kind === "database") ?? ours.find((p) => !isFace(p)) ?? parts[0]
  // What belongs to another stands beside it: each thing, then what belongs to it, those with nothing of their own first.
  const owns = new Map(kept.map((k) => [k, kept.filter((c) => c !== k && ties.some((t) => same(t.from, c.name) && same(t.to, k.name)))])), beside: Kept[] = []
  const walk = (k: Kept) => { if (!beside.includes(k)) { beside.push(k); owns.get(k)!.sort((a, b) => owns.get(a)!.length - owns.get(b)!.length).forEach(walk) } }
  for (const k of [...kept.filter((k) => !ties.some((t) => same(t.from, k.name))), ...kept]) walk(k)
  /** What a part keeps. Of ours it hangs under it as cards; what is not ours has it in its words. */
  const keeps = (p: Part) => beside.filter((k) => home(k) === p)
  /** What a row of parts keeps hangs under it in columns: up to six things with a card each, more as small ones, five to a column or as many as eight columns take. */
  const hung = rows.map((row) => {
    const groups = row.map((p) => ({ p, ks: keeps(p) })).filter(({ ks }) => ks.length), small = groups.reduce((n, { ks }) => n + ks.length, 0) > 6
    let per = small ? 5 : 1
    const split = () => groups.flatMap(({ p, ks }) => { const n = Math.ceil(ks.length / per); return Array.from({ length: n }, (_, c) => ({ p, c, n, ks: ks.slice(Math.ceil(c * ks.length / n), Math.ceil((c + 1) * ks.length / n)) })) })
    while (small && split().length > Math.max(8, groups.length)) per++
    return { small, columns: split() }
  })
  // Never narrower than what stands under the drawing to say what its lines and signs mean. ponytail: each as wide as its words measure here, no font is asked.
  const legend = [needs.some((n) => !n.later) && 168, needs.some((n) => n.later) && 152, parts.some(isOut) && 78, kept.some((k) => k.personal) && 108].reduce<number>((sum, w) => sum + (w ? w + 24 : 0), 44)
  const W = Math.max(520, legend, ...rows.map((row, r) => row.reduce((sum, p) => sum + (slot(p, r) || 324), 56)), ...hung.map(({ columns }) => 56 + CARD + (columns.length - 1) * PITCH))

  /** Whether what is outside for this part stands at the right: it does, but for the left half of a row. */
  const rightward = (p: Part) => { const row = rows.find((row) => row.includes(p)); return !(row && row.length > 1 && row.indexOf(p) < row.length / 2) }
  const at = new Map<Part, Box>(), cards: (Kept & { /** Where it hangs from: its part, or the one over it in its column. */ from: At; /** The first of its column, on a string from its part. */ top: boolean; x: number; y: number; h: number; small: boolean; turn: number })[] = []
  let y = 0
  rows.forEach((row, r) => {
    const faces = row.filter(isFace), fixed = row.reduce((sum, p) => sum + slot(p, r), 0), share = (W - 56 - fixed) / (row.length - faces.length)
    const top = r ? y + GAP : faces.length ? 44 : 40, foot = top + (faces.length ? Math.max(...faces.map((p) => FACE[p.kind][1])) + (r ? 0 : faces.some(long) ? 70 : 52) : BAR)
    let x = faces.length < row.length ? 28 : (W - fixed) / 2
    for (const p of row) {
      const [w, h] = FACE[p.kind] ?? [0, 0], wide = slot(p, r) || share
      // Below the first row a face has its words beside it, away from what is outside.
      at.set(p, isFace(p) ? { x: !r ? x + (wide - w) / 2 : rightward(p) ? x + wide - 20 - w : x + 20, y: foot - h, w, h } : { x: x + 12, y: foot - BAR, w: wide - 24, h: BAR })
      x += wide
    }
    y = foot
    // Each column hangs under its part where there is room, and the next row begins below the longest.
    const { small, columns } = hung[r]
    if (!columns.length) return
    const h = small ? TAG : 40 + LINE * within(Math.max(...columns.map(({ ks }) => ks[0].has.length)), 3, 6)
    const xs = columns.map(({ p, c, n }) => { const box = at.get(p)!; return box.x + box.w / 2 + (c - (n - 1) / 2) * within((box.w - CARD) / (n - 1 || 1), PITCH, 200) })
    xs.forEach((x, i) => { xs[i] = Math.max(x, i ? xs[i - 1] + PITCH : 28 + CARD / 2) })
    for (let i = xs.length - 1; i >= 0; i--) xs[i] = Math.min(xs[i], i < xs.length - 1 ? xs[i + 1] - PITCH : W - 28 - CARD / 2)
    columns.forEach(({ p, ks }, i) => ks.forEach((k, j) => { const box = at.get(p)!, y = foot + 98 + j * (h + 14); cards.push({ ...k, from: j ? [xs[i], y - 14] : [within(xs[i], box.x + 14, box.x + box.w - 14), foot], top: !j, x: xs[i] - CARD / 2, y, h, small, turn: small ? 0 : [-1.2, 0.8, -0.7, 1.1][i % 4] }) }))
    y = foot + 124 + Math.max(...columns.map(({ ks }) => ks.length)) * (h + 14)
  })
  // What is not ours stands outside, level with the first part it has to do with and on its side of the row.
  const low = [20, 20]
  const outs = parts.filter(isOut).map((p) => {
    const l = links.find((l) => l.a === p || l.b === p), near = l && (l.a === p ? l.b : l.a), box = near && at.get(near)
    return { p, near, want: box ? box.y + box.h / 2 - 38 : 0, right: +(!near || rightward(near)) }
  })
  // Several of one part: above and below its middle.
  const wants = outs.map((o) => { const group = outs.filter((x) => x.near === o.near && x.right === o.right); return o.want + (group.indexOf(o) - (group.length - 1) / 2) * 160 })
  outs.forEach((o, i) => { o.want = wants[i] })
  for (const { p, want, right } of outs.sort((a, b) => a.want - b.want)) { const top = Math.max(want, low[right]); at.set(p, { x: right ? W + 172 : -248, y: top, w: 76, h: 76 }); low[right] = top + 160 + (long(p) ? 18 : 0) + (keeps(p).length ? 18 : 0) }

  const rowOf = (p: Part) => rows.findIndex((row) => row.includes(p)), middle = (b: Box) => b.x + b.w / 2
  /** How many of its row stand between a part and a place, its own words with them: below the first row a face has them beside it. */
  const amid = (p: Part, x: number, but?: Part) => {
    const from = middle(at.get(p)!), r = rowOf(p)
    return rows[r].filter((q) => q !== p && q !== but && (middle(at.get(q)!) - from) * (middle(at.get(q)!) - x) < 0).length + +(r > 0 && isFace(p) && (rightward(p) ? -1 : 1) === Math.sign(x - from))
  }
  /** How each cord runs. Side by side with nothing between, or to what is outside from the end of a row: it lies. With something between, it hangs under that row. From one row to the next it hangs down, and past a row it goes round. */
  const way = new Map(links.map((l) => {
    const a = at.get(l.a)!, b = at.get(l.b)!, ra = rowOf(l.a), rb = rowOf(l.b)
    if (ra >= 0 && rb >= 0 && ra !== rb) return [l, { kind: Math.abs(ra - rb) > 1 ? "round" : "hang", n: 0 }]
    const n = ra < 0 && rb < 0 ? 0 : ra < 0 ? amid(l.b, middle(a)) : rb < 0 ? amid(l.a, middle(b)) : Math.max(amid(l.a, middle(b), l.b), amid(l.b, middle(a), l.a))
    return [l, { kind: n ? "under" : "flat", n }]
  }))
  const other = (l: Link, p: Part) => at.get(l.a === p ? l.b : l.a)!
  /** Where a lying cord meets a part: those of one side spread over that edge, in the order of where they go. What is outside takes there what comes from under a row too. */
  const edge = (p: Part, l: Link): At => {
    const box = at.get(p)!, right = other(l, p).x > box.x, all = links.filter((o) => (way.get(o)!.kind === "flat" || isOut(p) && way.get(o)!.kind === "under") && (o.a === p || o.b === p) && other(o, p).x > box.x === right).sort((m, n) => other(m, p).y - other(n, p).y)
    return [right ? box.x + box.w : box.x, box.y + (box.h * (all.indexOf(l) + 1)) / (all.length + 1)]
  }
  /** Its words go where nothing else is, neither other words nor a part, a card with its string, a face's own words or a cord: the first of these places that is free. */
  const taken: Box[] = [...at.values(), ...outs.map(({ p }) => { const box = at.get(p)!; return { x: box.x - 62, y: box.y + 84, w: 200, h: 58 } }), ...cards.flatMap((c) => [{ x: c.x, y: c.y, w: CARD, h: c.h }, { x: c.x + CARD / 2 - 3, y: c.from[1], w: 6, h: c.y - c.from[1] }]), ...rows.slice(1).flat().filter(isFace).map((p) => { const box = at.get(p)!; return { x: rightward(p) ? box.x - LOW + 40 + box.w : box.x + box.w + 16, y: box.y + box.h / 2 - 30, w: LOW - 56 - box.w, h: 60 } })]
  type Spots = [x: number, y: number, /** Ends there, is in the middle of it, or begins there. */ to: -1 | 0 | 1, most: number][]
  const words = (says: string, spots: Spots) => {
    // Where none of its places is free it tries lower, line by line; with none there either it waits until its part is pointed at.
    spots = [...spots, ...[1, 2, 3, 4, 5, 6].map((k): Spots[number] => [spots[0][0], spots[0][1] + 20 * k, spots[0][2], spots[0][3]])]
    const boxes = spots.map(([x, y, to, most]) => { const w = Math.min(most, says.length * 6.6 + 6); return { x: x - (to < 0 ? w : to ? 0 : w / 2), y, w, h: 18 } })
    const free = boxes.findIndex((b) => !taken.some((t) => b.x < t.x + t.w && t.x < b.x + b.w && b.y < t.y + t.h && t.y < b.y + b.h)), i = Math.max(0, free)
    if (free >= 0) taken.push(boxes[i])
    // With room for less than half of them they wait, whole, until what they belong to is pointed at.
    return { left: spots[i][0], top: spots[i][1], maxWidth: free < 0 || spots[i][3] < says.length * 3.3 ? undefined : spots[i][3], translate: ["-100%", "-50%", "0"][spots[i][2] + 1] }
  }
  /** Where each cord that goes down a row leaves the upper part and meets the lower. Straight where one stands over the other, in the middle of what the two share, and two between the same parts side by side; else at the end of each that is nearest the other. */
  const drops = new Map(links.filter((l) => way.get(l)!.kind === "hang").map((l, _, all) => {
    const a = at.get(l.a)!, b = at.get(l.b)!, up = a.y < b.y ? a : b, lo = up === a ? b : a, twin = all.filter((o) => o.a === l.a && o.b === l.b || o.a === l.b && o.b === l.a), off = (twin.indexOf(l) - (twin.length - 1) / 2) * 28
    const left = Math.max(a.x, b.x) + 20, right = Math.min(a.x + a.w, b.x + b.w) - 20, straight = left <= right, x = within((left + right) / 2 + off, left, right)
    const aside = (box: Box, to: Box) => within(middle(to), box.x + 20, box.x + box.w - 20) + off / 2
    return [l, { up, lo, straight, xu: straight ? x : aside(up, lo), xl: straight ? x : aside(lo, up) }]
  }))
  // No two meet a part at one place: along its edge they keep apart, in the order of where they come from, and a straight one stays as it is.
  for (const box of at.values()) for (const [end, other, x] of [["up", "lo", "xu"], ["lo", "up", "xl"]] as const) {
    const group = [...drops.values()].filter((d) => d[end] === box).sort((m, n) => middle(m[other]) - middle(n[other]) || m[x] - n[x])
    group.forEach((d, i) => { if (i && !d.straight) d[x] = Math.max(d[x], group[i - 1][x] + 24) })
    for (let i = group.length - 1; i >= 0; i--) if (!group[i].straight) group[i][x] = within(Math.min(group[i][x], i + 1 < group.length ? group[i + 1][x] - 24 : Infinity), box.x + 8, box.x + box.w - 8)
  }
  const gone = new Set<number>()
  const runs = links.map((l) => {
    const a = at.get(l.a)!, b = at.get(l.b)!, { kind, n } = way.get(l)!, out = isOut(l.a) ? a : isOut(l.b) ? b : undefined
    let from: At, to: At, d: string, spots: Spots, deep = 0
    if (kind === "flat") {
      [from, to] = [edge(l.a, l), edge(l.b, l)]
      const [x1, y1] = from, [x2, y2] = to, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, room = Math.abs(x2 - x1) - 16, [ox, oy] = out === a ? from : to, near = out && out.x > 0 ? -1 : 1
      d = `M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`
      // At the end of one to what is outside, on the side it does not leave to. Over or under one between two parts, and where there is no room for half of them, over the two or under them once one is pointed at.
      spots = (out && (out === a ? y2 : y1) < oy - 8 ? [6, -24] : [-24, 6]).map((dy, i) => out ? [ox + near * 12, oy + dy, near as -1 | 1, Math.max(150, Math.abs(x2 - x1) - 24)] : room < l.says.length * 3.3 ? [mx, i ? Math.max(a.y + a.h, b.y + b.h) + 4 : Math.min(a.y, b.y) - 22, 0, 0] : [mx, my + dy, 0, room])
    } else if (kind === "under") {
      // From the foot, lower the more it passes, and up to what is outside past the edge of the folder.
      const mine = out === a ? b : a, foot = mine.y + mine.h, dip = Math.min(30 + 14 * n, hung[rowOf(out === a ? l.b : l.a)].columns.length ? 78 : 44), low = foot + dip / 0.75
      const end = (p: Part, box: Box, toward: Box): [At, At] => { const x = middle(box) + 14 * Math.sign(middle(toward) - middle(box)); return isOut(p) ? [edge(p, l), [box.x > 0 ? W + 24 : -24, low]] : [[x, foot], [x, low]] }
      const [pa, ca] = end(l.a, a, b), [pb, cb] = end(l.b, b, a), mx = out ? middle(mine) + 70 * Math.sign(out.x) : (pa[0] + pb[0]) / 2
      from = pa; to = pb; d = `M${pa}C${ca} ${cb} ${pb}`
      spots = [[mx, foot + dip + 4, 0, 190], [mx, foot + dip - 23, 0, 110]]; deep = foot + dip + 24
    } else if (kind === "round") {
      // Past a row: out to the nearer edge of the folder, down beside what stands between, and in again. ponytail: three lanes at an edge, more of them share one.
      const up = a.y < b.y ? a : b, lo = up === a ? b : a, side = middle(a) + middle(b) < W ? -1 : 1, lane = links.filter((o) => way.get(o)!.kind === "round").indexOf(l) % 3
      const m = side < 0 ? 8 + 7 * lane : W - 8 - 7 * lane, xu = side < 0 ? up.x + 20 : up.x + up.w - 20, xl = side < 0 ? lo.x + 20 : lo.x + lo.w - 20, y1 = up.y + up.h, y2 = lo.y
      const run: At[] = [[xu, y1], [xu, y1 + 40], [m, y1 + 10], [m, y1 + 60], [m, y2 - 60], [m, y2 - 10], [xl, y2 - 40], [xl, y2]]
      if (up !== a) run.reverse()
      from = run[0]; to = run[7]; d = `M${run[0]}C${run[1]} ${run[2]} ${run[3]}L${run[4]}C${run[5]} ${run[6]} ${run[7]}`
      spots = [y1 + 56, y2 - 76].map((y) => [m - side * 10, y, -side as -1 | 1, 150])
    } else {
      // From one row down to the next, from where the two meet their parts.
      const { up, lo } = drops.get(l)!, down = lo === b, y1 = up.y + up.h, y2 = lo.y
      let { xu, xl } = drops.get(l)!
      // Past cards that hang between them it turns over the cards and goes down the gap between two of their columns, or beside them: one cord to a gap.
      const hangs = cards.filter((c) => c.y > up.y && c.y < lo.y), columns = [...new Set(hangs.map((c) => c.x))].sort((m, n) => m - n)
      if (columns.some((c) => xl > c - 6 && xl < c + CARD + 6)) {
        const gap = [columns[0] - 12, ...columns.slice(1).map((x, i) => (columns[i] + CARD + x) / 2), columns[columns.length - 1] + CARD + 12].filter((x) => x >= lo.x + 6 && x <= lo.x + lo.w - 6 && !gone.has(x)).sort((m, n) => Math.abs(m - xl) - Math.abs(n - xl))[0]
        if (gap !== undefined) { gone.add(gap); xl = gap; xu = within(gap, up.x + 6, up.x + up.w - 6) }
      }
      const turn = hangs.length ? Math.min(...hangs.map((c) => c.y)) - 12 : y2, my = (y1 + turn) / 2, dir = Math.sign(xl - xu) as -1 | 0 | 1, mx = (xu + xl) / 2, inner = mx <= W / 2 ? 1 : -1
      from = down ? [xu, y1] : [xl, y2]; to = down ? [xl, y2] : [xu, y1]
      d = down ? `M${xu} ${y1}C${xu} ${my} ${xl} ${my} ${xl} ${turn}L${xl} ${y2}` : `M${xl} ${y2}L${xl} ${turn}C${xl} ${my} ${xu} ${my} ${xu} ${y1}`
      // Its words: beside its way down where it turned over cards. Where it leans more than it hangs, beside the end it leaves from on the side it does not go to, over its middle, beside its other end, or under its middle. Else along it, on the side of the middle first.
      spots = hangs.length && dir ? [inner, -inner].map((side): Spots[number] => [xl + side * 14, y2 - 34, side as -1 | 1, 190])
        : Math.abs(xl - xu) > (y2 - y1) / 2 ? [[xu - 10 * dir, y1 + 5, -dir as -1 | 1, 190], [mx + 6 * dir, my - 22, dir as -1 | 1, 190], [xl + 10 * dir, y2 - 23, dir as -1 | 1, 190], [mx - 6 * dir, my + 6, -dir as -1 | 1, 190]]
        : [inner, -inner].flatMap((side) => [0.5, 0.3, 0.7, 0.16, 0.84].map((t): Spots[number] => [xu + (xl - xu) * t * t * (3 - 2 * t) + side * 14, y1 + (y2 - y1) * (1.5 * t - 1.5 * t * t + t * t * t) - 9, side as -1 | 1, 190]))
    }
    taken.push(...along(d).map(([x, y]) => ({ x: x - 3, y: y - 3, w: 6, h: 6 })))
    return { ...l, kind, from, to, d, spots, deep }
  })
  const mid = (c: (typeof cards)[number]) => c.x + CARD / 2
  const cords = runs.map(({ spots, ...c }) => ({ ...c, words: c.says ? words(c.says, spots) : undefined }))
  const threads = ties.flatMap((t) => {
    const a = cards.find((c) => same(c.name, t.from)), b = cards.find((c) => same(c.name, t.to))
    if (!a || !b || a === b) return []
    const lean = Math.sign(mid(b) - mid(a)), mx = (mid(a) + mid(b)) / 2, between = cards.filter((c) => c.y === a.y && (c.x - a.x) * (c.x - b.x) < 0).length
    let from: At, to: At, d: string, spots: Spots
    // So are two that hang under different rows: what stands between them is not drawn over for good.
    if (a.small || b.small || [...at.values()].some((box) => (box.y - a.y) * (box.y - b.y) < 0)) {
      // Small ones are tied from side to side, and it shows while one of the two is held: its words are in what that one says of itself.
      const ya = a.y + a.h / 2, yb = b.y + b.h / 2, bend = lean ? mx : mid(a) + CARD / 2 + 26
      from = [mid(a) + (lean || 1) * CARD / 2, ya]; to = [mid(b) - (lean || -1) * CARD / 2, yb]
      return [{ ...t, a, b, from, to, d: `M${from}C${bend} ${ya} ${bend} ${yb} ${to}`, words: undefined }]
    }
    if (a.y !== b.y) {
      // On two lines: from the foot of the upper one to the head of the lower, beside the string that holds it.
      from = [mid(a) + 34 * (lean || 1), a.y < b.y ? a.y + a.h : a.y]; to = [mid(b) - 34 * (lean || -1), a.y < b.y ? b.y : b.y + b.h]
      const my = (from[1] + to[1]) / 2
      d = `M${from}C${from[0]} ${my} ${to[0]} ${my} ${to}`; spots = [[(from[0] + to[0]) / 2 + 12, my - 9, 1, 150], [(from[0] + to[0]) / 2 - 12, my - 9, -1, 150]]
    } else if (between) {
      // With others between them it hangs under them from foot to foot: lower the more it passes, and below the words of those beside each other.
      const foot = a.y + a.h, deep = 44 + 16 * between
      from = [mid(a) + 14 * lean, foot]; to = [mid(b) - 14 * lean, foot]
      d = `M${from}C${from[0]} ${foot + deep / 0.75} ${to[0]} ${foot + deep / 0.75} ${to}`; spots = [[mx, foot + deep + 4, 0, 150], [mx, foot + deep + 22, 0, 150]]
    } else {
      // Beside each other: from side to side, its words in the gap where they fit and under the cards where not.
      const y = a.y + a.h * 0.66, gap = Math.abs(a.x - b.x) - CARD, under: Spots = [[mx, a.y + a.h + 8, 0, 150], [mx - 12, a.y + a.h + 8, -1, 150], [mx + 12, a.y + a.h + 8, 1, 150], [mx, a.y + a.h + 26, 0, 150]]
      from = [lean > 0 ? a.x + CARD : a.x, y]; to = [lean > 0 ? b.x : b.x + CARD, y]
      d = `M${from}Q${mx} ${y + 20} ${to}`; spots = gap > t.says.length * 6.6 + 18 ? [[mx, y + 14, 0, gap - 12], ...under] : under
    }
    return [{ ...t, a, b, from, to, d, words: words(t.says, spots) as ReturnType<typeof words> | undefined }]
  })
  const H = Math.max(y, 150, ...low.map((foot) => foot - 18), ...threads.map((t) => t.words ? t.words.top + 22 : 0), ...cords.map((c) => Math.max(c.deep, c.words && c.words.maxWidth ? c.words.top + 22 : 0))) + 60, lefts = outs.some((o) => !o.right)
  return { W, H, wide: W + (lefts ? OUT : 0) + (outs.some((o) => o.right) ? OUT : 0), shift: lefts ? OUT : 0, rows, at, rightward, keeps, cards, outs: outs.map((o) => o.p), cords, threads }
}

const Chip = ({ children, className }: { children: React.ReactNode; className: string }) => <span dir="auto" className={cn("rounded-md bg-muted px-1.5 text-xs leading-5 font-normal text-muted-foreground", className)}>{children}</span>
const Lock = () => <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-3.5 shrink-0"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
const Named = ({ p, chip = p.tool, wraps }: { p: Part; chip?: string; /** What it is for may take a second line. */ wraps?: boolean }) => (
  <>
    <span dir="auto" className="flex min-w-0 items-center justify-center gap-2"><b className="truncate text-[15px] leading-5.5 font-semibold">{p.name}</b>{chip && <Chip className="max-w-[55%] shrink-0 truncate">{chip}</Chip>}</span>
    {p.job && <span dir="auto" className={cn("text-[13px] leading-4.5 text-muted-foreground first-letter:uppercase", wraps ? "line-clamp-2" : "block truncate")}>{p.job}</span>}
  </>
)
/** One of the list a narrow window has in place of the drawing. As large as the reader's text, and nothing cut: a list has the room a drawing lacks. */
const Item = ({ icon, dashed, onClick, children }: { icon: React.ReactNode; dashed?: boolean; onClick: () => void; children: React.ReactNode }) => (
  <li>
    <button type="button" onClick={onClick} className="flex w-full items-start gap-3 rounded-xl border bg-card p-3 text-start shadow-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg border bg-background", dashed && "border-dashed")}>{icon}</span>
      <span className="grid min-w-0 flex-1 gap-0.5 text-[0.8125rem] leading-4.5 wrap-anywhere">{children}</span>
    </button>
  </li>
)
/** A cord with its ends: it leaves at a stud and is plugged in at a ring. */
const Ends = ({ from, to }: { from: At; to: At }) => <><circle className="stud" cx={from[0]} cy={from[1]} r="3" /><circle className="ring" cx={to[0]} cy={to[1]} r="4.5" /></>

/** The system as a drawing, and as a list where a window is too narrow for one. A press opens the step that says so. */
export function System({ min, onOpen }: { min: boolean; onOpen: (id: string) => void }) {
  const ref = useRef<HTMLElement>(null), [room, setRoom] = useState(0), [lit, setLit] = useState<Part | null>(null), [held, setHeld] = useState(""), lively = usePrefs().mascot !== "off"
  const { parts, needs, kept } = system, { W, H, wide, shift, rows, at, rightward, keeps, cards, outs, cords, threads } = useMemo(() => lay(system), [system])
  useLayoutEffect(() => {
    const el = ref.current!, gone = fades(el), above = document.getElementById("above")
    const measure = () => {
      const { paddingLeft, paddingRight } = getComputedStyle(el)
      setRoom(el.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight))
      // The toolbar and what stands on it cover nothing of the page for good.
      el.style.setProperty("--foot", (above ? above.offsetHeight + above.parentElement!.offsetHeight : 48) + "px")
    }
    const seen = new ResizeObserver(measure)
    for (const part of [above, above?.parentElement, el]) if (part) seen.observe(part)
    measure()
    return () => { seen.disconnect(); gone() }
  }, [])
  // As large as the reader's text, as wide as the room beside the sidebar, and never too small to read: then it scrolls.
  const text = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16, zoom = text * within(room / wide / text || 1, 0.66, 1)
  // What was pointed at when the map changed is gone with no word of leaving: only what is still there dims the rest.
  const point = (p: Part | null) => { if (p && p !== lit) play("pluck", parts.indexOf(p)); setLit(p) }
  // What a drawing shows with its cords is said in words to whoever hears the page: in the name of a part with no words in it, and after the words of one that has them.
  const asks = (p: Part) => needs.filter((n) => same(n.from, p.name)).map((n) => `. ${n.later ? `answers ${n.to} later` : `needs ${n.to}`}${n.says ? `: ${n.says}` : ""}`).join("")
  const says = (p: Part) => `${p.name}${p.tool ? `, ${p.tool}` : ""}${p.job ? `: ${p.job}` : ""}${asks(p)}`
  const press = (p: Part, i: number) => ({ type: "button" as const, onClick: () => onOpen(p.at), onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType !== "touch") point(p) }, onPointerLeave: () => point(null), onFocus: () => setLit(p), onBlur: () => setLit(null), style: { "--i": i, ...place(at.get(p)!) } as React.CSSProperties })
  const place = ({ x, y, w, h }: Box) => ({ left: x, top: y, width: w, height: h })
  const has = (p: Part) => keeps(p).map((k) => k.name).join(", ")
  /** A thing kept that is pointed at shows what it is tied to: those light up, and the rest steps back. */
  const tied = (t: (typeof threads)[number], name = held) => !!held && (t.a.name === held || t.b.name === held) && (t.a.name === name || t.b.name === name)
  /** What a thing kept is another's, in the words of its lines. */
  const owes = (name: string) => system.ties.filter((t) => same(t.from, name)).map((t) => `${t.says} ${t.to}`).join(", ")
  // A card too small for all it keeps says it above its column while it is held, with what it is tied to: nothing stands there but strings.
  const told = cards.find((c) => c.name === held && (c.small || c.has.length > 6))
  const hold = (name: string) => ({ onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType !== "touch") setHeld(name) }, onPointerLeave: () => setHeld(""), onFocus: () => setHeld(name), onBlur: () => setHeld("") })
  const logo = (p: Part, size: string) => { const its = icon(p); return its && <Logo icon={its} className={size} /> }
  return (
    <main ref={ref} aria-label="System" className={cn("absolute inset-0 overflow-auto scroll-pt-18 px-3 pt-18 pb-[calc(2rem+var(--foot,3rem))] transition-[padding] duration-220 ease-spring motion-reduce:transition-none", !min && "md:ps-81")}>
      <div className="grid min-h-full place-items-center-safe max-md:items-start">
        <div className="sys relative shrink-0 max-md:hidden" data-lit={lit && parts.includes(lit) ? "" : undefined} data-held={cards.some((c) => c.name === held) ? "" : undefined} style={{ width: wide, height: H + TAB, zoom }}>
          <div className="tab" style={{ left: shift }}>
            <b dir="auto" className="truncate font-semibold">{P!.name}</b><span className="whitespace-nowrap opacity-70">{plural(parts.length, "part")}{kept.length > 0 && `, ${plural(kept.length, "thing")} kept`}</span>
            {lively && <svg aria-hidden viewBox="-1 -1 2 2" className="pointer-events-none absolute right-3 bottom-full size-9 overflow-visible"><Home /></svg>}
          </div>
          <div className="folder" style={{ left: shift, top: TAB, width: W, height: H }} />
          <div className="absolute" style={{ left: shift, top: TAB }}>
            <svg aria-hidden className="pointer-events-none absolute top-0 left-0 overflow-visible" width={W} height={H} fill="none">
              {cards.map((c) => <path key={c.name} className="string" d={`M${c.from}L${c.x + CARD / 2} ${c.y + 4}`} />)}
              {cords.map((c, i) => <path key={i} className={cn("cord", c.later ? "later" : "draws")} pathLength={c.later ? undefined : 1} data-lit={c.a === lit || c.b === lit || undefined} style={{ "--i": i } as React.CSSProperties} d={c.d} />)}
            </svg>
            {rows.flat().map((p, i) => {
              const box = at.get(p)!, top = rows[0].includes(p)
              return isFace(p) ? (
                <Fragment key={p.name}>
                  {/* Its words: over it in the first row, where nothing comes from above, and beside it below. */}
                  {top ? <div className="absolute w-55 -translate-x-1/2 text-center" style={{ left: box.x + box.w / 2, top: 44 }}><Named p={p} wraps /></div>
                    : <div className={cn("absolute -translate-y-1/2", rightward(p) ? "text-right *:[justify-content:right]" : "*:justify-start")} style={{ left: rightward(p) ? box.x - LOW + 40 + box.w : box.x + box.w + 16, top: box.y + box.h / 2, width: LOW - 56 - box.w }}><Named p={p} wraps /></div>}
                  <button {...press(p, i)} aria-label={says(p)} className={cn("face", p.kind)} style={{ ...press(p, i).style, height: box.h - (p.kind === "desktop" ? 22 : 0), "--turn": `${top ? within((rows[0].indexOf(p) - (rows[0].length - 1) / 2) * 2.2, -3, 3) : 0}deg` } as React.CSSProperties}>{logo(p, "size-9")}</button>
                </Fragment>
              ) : (
                <button key={p.name} {...press(p, i)} className="bar">
                  {icon(p) && <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted">{logo(p, "size-6")}</span>}
                  <span className="min-w-0 flex-1 text-start *:justify-start"><Named p={p} /><span className="sr-only">{asks(p).slice(2)}</span></span>
                  <span aria-hidden className="vents" />
                </button>
              )
            })}
            {outs.map((p, i) => {
              const box = at.get(p)!
              return (
                <Fragment key={p.name}>
                  <button {...press(p, rows.flat().length + i)} aria-label={says(p) + (has(p) && `. keeps ${has(p)}`)} className="tile">{logo(p, "size-7") ?? <Globe className="size-6 text-muted-foreground" />}</button>
                  <div className="absolute w-50 -translate-x-1/2 text-center" style={{ left: box.x + 38, top: box.y + 84 }}>
                    <Named p={p} chip="Not ours" wraps />
                    <span dir="auto" className={cn("block truncate text-[13px] leading-4.5", !p.tool && "text-muted-foreground")}>{p.tool || "Not chosen yet"}</span>
                    {has(p) && <span dir="auto" className="block truncate text-[13px] leading-4.5 text-muted-foreground">Keeps {has(p)}</span>}
                  </div>
                </Fragment>
              )
            })}
            {cards.map((c, i) => {
              const few = c.has.length > 6 ? [...c.has.slice(0, 5), `${c.has.length - 5} more`] : c.has
              return (
                <button key={c.name} type="button" className={cn("kept day", c.small && "small")} data-lit={c.name === held || threads.some((t) => tied(t, c.name)) || undefined} onClick={() => onOpen(c.at)} {...hold(c.name)} style={{ left: c.x, top: c.y, height: c.h, "--turn": `${c.turn}deg`, "--tint": TINTS[i % 4], "--i": i } as React.CSSProperties}>
                  <span dir="auto" className="head">{c.personal && <Lock />}<b className="truncate">{c.name}</b>{c.personal && <span className="sr-only">personal data</span>}</span>
                  {c.small ? <span dir="auto" className="line">{c.has.join(", ")}</span> : Array.from({ length: (c.h - 40) / LINE }, (_, row) => <span key={row} dir="auto" className="line">{few[row]}</span>)}
                  <span className="sr-only">{owes(c.name)}</span>
                </button>
              )
            })}
            <svg aria-hidden className="pointer-events-none absolute top-0 left-0 overflow-visible" width={W} height={H} fill="none">
              {cards.map((c) => c.top && <circle key={c.name} className="ring" cx={c.from[0]} cy={c.from[1]} r="4.5" />)}
              {cords.map((c, i) => <g key={i} className="ends" data-lit={c.a === lit || c.b === lit || undefined}><Ends from={c.from} to={c.to} /></g>)}
              {threads.map((t, i) => <g key={i} className={cn("ends paper", !t.words && "loose")} data-lit={tied(t) || undefined}><path className="cord" d={t.d} /><Ends from={t.from} to={t.to} /></g>)}
            </svg>
            {cords.map((c, i) => c.words && <span key={i} dir="auto" className={cn("words", !c.words.maxWidth && "tucked")} data-lit={c.a === lit || c.b === lit || undefined} style={c.words}>{c.says}</span>)}
            {told && <p key={told.name} dir="auto" className="note" style={{ left: within(told.x + CARD / 2 - 170, 28, W - 368), top: (cards.filter((c) => c.x === told.x && c.y < told.y).length < 6 ? Math.min(...cards.filter((c) => c.x === told.x).map((c) => c.y)) : told.y) - 10 }}><span className="line-clamp-4"><b>{told.name}</b>{owes(told.name) && ` ${owes(told.name)}.`} {told.has.join(", ").replace(/^./, (first) => first.toUpperCase())}</span></p>}
            {threads.map((t, i) => t.words && <span key={i} dir="auto" className={cn("words paper text-muted-foreground", !t.words.maxWidth && "tucked")} data-lit={tied(t) || undefined} style={t.words}>{t.says}</span>)}
            <div className="absolute flex items-center gap-6 text-[13px] leading-5 whitespace-nowrap text-muted-foreground" style={{ left: 40, top: H - 42 }}>
              {needs.some((n) => !n.later) && <span className="flex items-center gap-2"><svg aria-hidden width="42" height="10" fill="none"><path className="cord" d="M3 5H37" /><Ends from={[3, 5]} to={[37, 5]} /></svg>Needs it, and waits</span>}
              {needs.some((n) => n.later) && <span className="flex items-center gap-2"><svg aria-hidden width="42" height="10" fill="none"><path className="cord later" d="M3 5H37" /><Ends from={[3, 5]} to={[37, 5]} /></svg>Hears back later</span>}
              {outs.length > 0 && <span className="flex items-center gap-2"><i aria-hidden className="size-4 rounded-[5px] border-[1.5px] border-dashed border-current opacity-70" />Not ours</span>}
              {kept.some((k) => k.personal) && <span className="flex items-center gap-2"><Lock />Personal data</span>}
            </div>
          </div>
        </div>
        <ul className="grid w-full max-w-md gap-2 md:hidden">
          {parts.map((p) => (
            <Item key={p.name} dashed={isOut(p)} icon={logo(p, "size-5") ?? <Globe className="size-5 text-muted-foreground" />} onClick={() => onOpen(p.at)}>
              <span dir="auto" className="flex flex-wrap items-center gap-x-2"><b className="text-[0.9375rem] leading-5.5 font-semibold">{p.name}</b>{(isOut(p) || p.tool) && <Chip className="min-w-0">{isOut(p) ? "Not ours" : p.tool}</Chip>}</span>
              {p.job && <span dir="auto" className="text-muted-foreground first-letter:uppercase">{p.job}</span>}
              {needs.filter((n) => same(n.from, p.name)).map((n, i) => <span key={i} dir="auto">{n.later ? `Answers ${n.to} later` : `Needs ${n.to}`}{n.says && `: ${n.says}`}</span>)}
              {has(p) && <span dir="auto" className="text-muted-foreground">Keeps {has(p)}</span>}
            </Item>
          ))}
          {kept.map((k) => (
            <Item key={k.name} icon={<FileText className="size-5 text-muted-foreground" />} onClick={() => onOpen(k.at)}>
              <span dir="auto" className="flex flex-wrap items-center gap-x-2"><b className="text-[0.9375rem] leading-5.5 font-semibold">{k.name}</b>{k.personal && <Chip className="min-w-0">Personal data</Chip>}</span>
              {k.has.length > 0 && <span dir="auto" className="text-muted-foreground first-letter:uppercase">{k.has.join(", ")}</span>}
              {owes(k.name) && <span dir="auto" className="first-letter:uppercase">{owes(k.name)}</span>}
            </Item>
          ))}
        </ul>
      </div>
    </main>
  )
}
