import { cn } from "@/lib/utils"
import { still } from "@/motion"
import { usePrefs } from "@/prefs"

/**
 * The icons that are nomiss's own: flat ends, sharp corners, a line that is cut somewhere, and one solid piece. What has a
 * `data-m` moves when its button is pressed. Small signs (a tick, a cross, arrows, the marks of a step) are Lucide's.
 * With round corners, as Settings says, `soft` bends every corner of the same drawing, and index.css rounds the ends of both.
 */
type Props = React.SVGProps<SVGSVGElement>
export type Icon = React.ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean }>
const drawn = (parts: React.ReactNode) => ({ className, ...props }: Props) => (
  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props} className={cn("drawn", className)}>{parts}</svg>
)
type Point = [x: number, y: number, arc?: string]
/** The same path with each corner between two straight lines bent by `r`, or by half the shorter line. */
function soft(path: string, r: number) {
  const lines: { points: Point[]; closed: boolean }[] = []
  let x = 0, y = 0
  for (const [, command, rest] of path.matchAll(/([a-z])([^a-z]*)/gi)) {
    const n = rest.match(/-?\d*\.?\d+/g)?.map(Number) ?? [], kind = command.toUpperCase(), from = command !== kind
    if (kind === "Z") { const line = lines.at(-1)!; line.closed = true; [x, y] = line.points[0]; continue }
    const size = kind === "A" ? 7 : kind === "H" || kind === "V" ? 1 : 2
    for (let i = 0; i < n.length; i += size) {
      const end = n.slice(i, i + size), [ox, oy] = from ? [x, y] : [0, 0]
      if (kind === "H") x = ox + end[0]
      else if (kind === "V") y = oy + end[0]
      else [x, y] = [ox + end.at(-2)!, oy + end.at(-1)!]
      if (kind === "M" && !i) lines.push({ points: [], closed: false })
      lines.at(-1)!.points.push([x, y, kind === "A" ? end.slice(0, 5).join(" ") : undefined])
    }
  }
  return lines.map(({ points: all, closed }) => {
    const first = all[0], last = all.at(-1)!
    const points = closed && !last[2] && first[0] === last[0] && first[1] === last[1] ? all.slice(0, -1) : all, n = points.length
    return points.map((at, i) => {
      const before = points[(i + n - 1) % n], after = points[(i + 1) % n], go = i ? at[2] ? `A${at[2]} ` : "L" : "M"
      if (!closed && (!i || i === n - 1) || at[2] || after[2]) return `${go}${at[0]} ${at[1]}`
      const [a, b] = [before, after].map((to) => { const far = Math.hypot(to[0] - at[0], to[1] - at[1]), part = Math.min(r, far / 2) / far; return [at[0] + (to[0] - at[0]) * part, at[1] + (to[1] - at[1]) * part].join(" ") })
      return `${go}${a}Q${at[0]} ${at[1]} ${b}`
    }).join("") + (closed ? "Z" : "")
  }).join("")
}
const cache = new Map<string, string>()
function Path({ d, r = 2.4, ...props }: { d: string; r?: number; "data-m"?: string; pathLength?: string; fill?: string; stroke?: string; strokeWidth?: string; strokeLinejoin?: "bevel" }) {
  const round = usePrefs().corners === "round", key = r + d
  if (round && !cache.has(key)) cache.set(key, soft(d, r))
  return <path {...props} d={round ? cache.get(key) : d} />
}
/** A line that draws itself. */
const Draw = ({ d }: { d: string }) => <Path data-m="draw" pathLength="1" d={d} />
/** The solid piece: a shape, or a square about a point. */
const Solid = ({ d, m }: { d: string; m?: string }) => <Path data-m={m} r={1.6} d={d} fill="currentColor" stroke="none" />
const Dot = ({ x, y, s = 3, m }: { x: number; y: number; s?: number; m?: string }) => <Solid m={m} d={`M${x - s / 2} ${y - s / 2}h${s}v${s}h${-s}z`} />
/** A ring cut in `n` places, `gap` tenths of a piece wide. */
const Ring = ({ x = 12, y = 12, r, n, gap, at = 0, m }: { x?: number; y?: number; r: number; n: number; gap: number; at?: number; m?: string }) =>
  <circle data-m={m} cx={x} cy={y} r={r} pathLength={n * 10} strokeDasharray={`${10 - gap} ${gap}`} strokeDashoffset={-gap / 2 - at} />

const PAGE = <><Path d="M12.4 3H5v18h14V9.6" /><Solid d="M14.6 2 20 7.4h-5.4z" /></>

export const Settings = drawn(<g data-m="turn"><Path d="M9.3 5.6h5.4l3.7 3.7v5.4l-3.7 3.7H9.3l-3.7-3.7V9.3z" /><Path strokeWidth="3.6" d="M12 4.8V1.6M12 19.2v3.2M4.8 12H1.6M19.2 12h3.2M17.1 6.9l2.2-2.2M17.1 17.1l2.2 2.2M6.9 17.1l-2.2 2.2M6.9 6.9 4.7 4.7" /><Dot x={12} y={12} s={3.6} /></g>)
export const CircleHelp = drawn(<><Path d="M8.5 18H4V4h12.5L20 7.5V18h-7.5l-4 3.6z" /><g data-m="wave"><Path d="M9.2 9.7V8h5.4v3.4H12v1.9" /><Dot x={12} y={15.3} s={2} /></g></>)
export const History = drawn(<><Path data-m="back" d="M4.7 7.6A8.5 8.5 0 1 1 3.6 13.4M4 2.8v5.4h5.4" /><Path d="M12 7v6h4.4" /></>)
export const FileText = drawn(<>{PAGE}<Draw d="M8.5 13h7" /><Draw d="M8.5 17h4" /></>)
export const BookOpen = drawn(<><Path data-m="open" d="M9.8 7.2 3 4.8v12.9l6.8 2.4M14.2 7.2 21 4.8v12.9l-6.8 2.4" /><Path d="M12 8v14" /></>)
export const Network = drawn(<><Solid m="grow" d="M9 2h6v6H9z" /><Draw d="M12 9.5V12" /><Draw d="M6 14.5V12h12v2.5" /><Path data-m="grow" d="M3.5 16.5h5v4.5h-5z" /><Path data-m="grow" d="M15.5 16.5h5v4.5h-5z" /></>)
export const Link = drawn(<g transform="rotate(-45 12 12)"><Path data-m="right" d="M9.5 7.5H4.7L1.9 10.3v3.4l2.8 2.8h4.8" /><Path data-m="left" d="M14.5 7.5h4.8l2.8 2.8v3.4l-2.8 2.8h-4.8" /><Path d="M7.5 12h9" /></g>)
export const Info = drawn(<><Ring r={9} n={2} gap={1.5} at={-2.5} /><g data-m="hop"><Path d="M9.5 11.3h2.9v5.9" /><Dot x={12.4} y={7.6} s={2.4} /></g></>)
export const CircleAlert = drawn(<><Path d="M12.5 3H8.3L3 8.3v7.4L8.3 21h7.4l5.3-5.3V8.3L17.5 4.8" /><g data-m="wave"><Path strokeWidth="2.4" d="M12 7v6" /><Dot x={12} y={16} s={2.4} /></g></>)
export const Target = drawn(<><Dot m="grow" x={12} y={12} s={3.4} /><Ring m="grow" r={5} n={2} gap={2} at={2.5} /><Ring m="grow" r={9} n={4} gap={2} /></>)
export const LocateFixed = drawn(<><Ring r={6.2} n={4} gap={4} /><Dot m="grow" x={12} y={12} s={3.4} /><Path data-m="turn" d="M12 1.8v5.4M12 16.8v5.4M1.8 12h5.4M16.8 12h5.4" /></>)
export const Users = drawn(<><Path data-m="hop" d="M5.5 4h4.6l2.2 2.2V11H5.5z" /><Path d="M2.5 20.5v-3L5.5 15h6.8l3 2.5v3" /><Path data-m="hop" d="M15 4h3.5v7H15" /><Path d="m17.3 15 4.2 2.5v3" /></>)
export const Invite = drawn(<><Path data-m="hop" d="M5.5 3.5h4.6l2.4 2.4v5.2h-7z" /><Path d="M2.5 20.5v-3L6 14.5h6l3.5 3v3" /><Path data-m="hop" d="M19 7v7M15.5 10.5h7" /></>)
export const UserRound = drawn(<><Path data-m="hop" d="M8 3.5h5.2L16 6.3v5.2H8z" /><Path d="M4 21v-3.2L7.5 15h9l3.5 2.8V21" /></>)
export const Star = drawn(<g data-m="point"><Path strokeLinejoin="bevel" d="M12 3 9.65 9.36l-6.78.27 5.33 4.21-1.84 6.53L12 16.6l5.64 3.77-1.84-6.53 5.33-4.21-6.78-.27z" /><Solid d="M12 3v13.6l5.64 3.77-1.84-6.53 5.33-4.21-6.78-.27z" /></g>)
/** A phase, as it stands on the map: its title above its card. */
export const Frame = drawn(<><Draw d="M7 3v18M17 3v18" /><Draw d="M3 7h18" /><Draw d="M3 17h18" /></>)
/** The phase the project is in: it winks. */
export const Smile = drawn(<><Draw d="M3.5 8.5 6.5 5.5 9.5 8.5" /><Dot m="hop" x={17} y={7} s={4} /><Path data-m="grow" d="M3.5 13.5h17v1.5L15.5 20.5h-7L3.5 15z" /></>)
export const Lock = drawn(<><Path data-m="hop" d="M7.5 10V6.5L10 4h4l2.5 2.5V10" /><Path d="M4.5 10.5h15v10h-15z" /><Dot x={12} y={15.5} s={2.6} /></>)
export const Search = drawn(<g data-m="wave"><Ring x={10.2} y={10.2} r={7} n={1} gap={1.3} at={-1.25} /><Path strokeWidth="3.4" d="m16.6 16.6 5 5" /></g>)
export const Plus = drawn(<Path data-m="turn" strokeWidth="2.4" d="M12 3.5v17M3.5 12h17" />)
export const Play = drawn(<><Solid d="m5 3 7.5 4.5v9L5 21z" /><Solid m="go" d="M14.6 8.8 20 12l-5.4 3.2z" /></>)
export const Auto = drawn(<><Solid m="go" d="m3.5 4.5 8 5.3v4.4l-8 5.3z" /><Solid m="go" d="m12.5 4.5 8 5.3v4.4l-8 5.3z" /></>)
export const SkipForward = drawn(<><Solid d="m3.5 4 5.8 3.7v8.6L3.5 20z" /><Solid m="go" d="m11.2 8.9 4.8 3.1-4.8 3.1z" /><Path strokeWidth="3" d="M19.5 4v16" /></>)
export const Undo2 = drawn(<Path data-m="left" d="M9.5 3.5 4 9l5.5 5.5M4.5 9h12L20 12.5v4M17 20H9.5" />)
export const Redo2 = drawn(<Path data-m="right" d="M14.5 3.5 20 9l-5.5 5.5M19.5 9h-12L4 12.5v4M7 20h7.5" />)
export const ListFilter = drawn(<><Path data-m="wide" d="M2.5 6h12.5M18 6h3.5" /><Path data-m="wide" d="M6 12h3.5M12.5 12H18" /><Path data-m="wide" strokeWidth="3" d="M10.2 18h3.6" /></>)
export const SlidersHorizontal = drawn(<><Path d="M2.5 7H6M15 7h6.5M2.5 17H9M18 17h3.5" /><Solid m="right" d="M7.5 4H13.5v6H7.5z" /><Path data-m="left" d="M11.5 14.5h4.5v5h-4.5z" /></>)
export const ListChecks = drawn(<><Draw d="M2.8 7 5.4 9.6 10 4.4" /><Path data-m="grow" d="M4 14.5h5v5H4z" /><Path d="M13 7h8.5M13 17h5" /></>)
export const LayoutGrid = drawn(<><Path data-m="grow" d="M4 4h5.5v5.5H4z" /><Solid m="grow" d="m17.2 1.9 4.9 4.9-4.9 4.9-4.9-4.9z" /><Path data-m="grow" d="M4 14.5h5.5V20H4z" /><Path data-m="grow" d="M14.5 14.5H20V20h-5.5z" /></>)
export const LayoutDashboard = drawn(<><Path data-m="grow" d="M4 4h5.5v16H7l-3-3z" /><Solid m="grow" d="M13 3h8v6h-8z" /><Path data-m="grow" d="M14 13h6v7h-6z" /></>)
export const PanelLeft = drawn(<><Path d="M13 5H3v14h18V5h-4.5" /><Solid m="left" d="M6 8h4v8H6z" /></>)
export const Monitor = drawn(<><Path data-m="grow" d="M9 16.5H3V4h14.5L21 7.5v9h-6" /><Path d="M12 14.8v5.7M7.5 20.5h9" /></>)
export const Maximize = drawn(<><Path data-m="grow" d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /><Dot m="grow" x={12} y={12} s={3.4} /></>)
export const Minimize2 = drawn(<><Path data-m="down" d="M14 3.5V10h6.5M21 3l-5 5" /><Path data-m="up" d="M10 20.5V14H3.5M3 21l5-5" /></>)
export const FoldHorizontal = drawn(<><Path d="M12 2.5v5M12 10.5v3M12 16.5v5" /><g data-m="right"><Path d="M1.5 12H5" /><Solid d="M4.8 7.5 9.8 12l-5 4.5z" /></g><g data-m="left"><Path d="M22.5 12H19" /><Solid d="M19.2 7.5 14.2 12l5 4.5z" /></g></>)
export const UnfoldHorizontal = drawn(<><Path d="M12 2.5v5M12 10.5v3M12 16.5v5" /><g data-m="left"><Path d="M9.5 12H6" /><Solid d="M6.5 7.5 1.5 12l5 4.5z" /></g><g data-m="right"><Path d="M14.5 12H18" /><Solid d="m17.5 7.5 5 4.5-5 4.5z" /></g></>)
export const Download = drawn(<><g data-m="drop"><Path d="M12 2.5v3M12 7v3" /><Solid d="M6 9.5h12l-6 6z" /></g><Path d="M4 15.5v5h16v-5" /></>)
export const FileDown = drawn(<>{PAGE}<g data-m="drop"><Path d="M12 10.5v3" /><Solid d="M8 13h8l-4 4.5z" /></g></>)
export const FileCode = drawn(<>{PAGE}<Path data-m="left" d="M10.5 11.8 7.7 14.8l2.8 3" /><Path data-m="right" d="m13.5 11.8 2.8 3-2.8 3" /></>)
export const ImageDown = drawn(<><Path d="M12.5 4H4v16h16v-8.5" /><Dot m="rise" x={18} y={6} s={5} /><Path d="m4.5 17.5 5-5 3.5 3.5 2.5-2.5 4 4" /></>)
export const Copy = drawn(<><Path d="M6 15.5H3.5v-12h12V6" /><Path data-m="apart" d="M9 9h11.5v7.7l-3.8 3.8H9z" /></>)
export const Power = drawn(<><Path data-m="drop" strokeWidth="2.6" d="M12 2v9.5" /><Path d="M8 5.2 4 9.2v6.6L8.7 20.5h6.6L20 15.8V9.2l-4-4" /></>)
export const RefreshCw = drawn(<g data-m="half"><Path d="M4 11.5V6h11M20 12.5V18H9" /><Solid d="M14.5 1.5 20 6l-5.5 4.5zM9.5 13.5 4 18l5.5 4.5z" /></g>)
export const SunMoon = drawn(<><Path data-m="wave" d="M20 14.7A8.6 8.6 0 1 1 9.3 4a7.4 7.4 0 0 0 10.7 10.7z" /><Solid m="grow" d="m17.5 2 3 3-3 3-3-3z" /></>)
export const MousePointer2 = drawn(<g data-m="press"><Path d="M4.5 4.5 19 10l-6.2 2.8L10 19z" /><Path strokeWidth="3" d="m15.3 15.3 5.4 5.4" /></g>)
export const Hand = drawn(<g data-m="wave"><Path strokeWidth="2.4" d="M8.3 11.5V5M12 10.5V2.5M15.7 10.5V4M19.4 11.5V7" /><Path d="M8.3 16 5 12.7 3.3 14.4 9.6 21h6.3l3.5-3.6V14" /></g>)
export const Trash2 = drawn(<><Path data-m="rise" d="M3.5 6.5h17M9 3h6" /><Path d="m5.7 9.5 1 11h10.6l1-11M12 11.5v5" /></>)
export const Mic = drawn(<><Solid m="hop" d="M8.5 1.5h7v3.7h-7zM8.5 7h7v7.5h-7z" /><Path d="M5 10.5v3.7L8.3 17.5h7.4l3.3-3.3v-3.7M12 17.5v5" /></>)
export const Globe = drawn(<><Ring r={9} n={2} gap={1.5} at={-2.5} /><Path data-m="open" strokeLinejoin="bevel" d="M12 3 8 8v8l4 5 4-5V8z" /><Path d="M3 12h18" /></>)
export const PencilLine = drawn(<><Path data-m="wave" d="M15.5 3.5l5 5L9 20H4v-5zM12 7l5 5" /><Draw d="M13.5 20h8" /></>)
export const Bot = drawn(<><Path d="M3.5 8.5H16l4.5 4.5v7.5h-17z" /><g data-m="rise"><Path d="M12 8.5V5.5" /><Dot x={12} y={3.5} /></g><Path data-m="blink" strokeWidth="2.4" d="M8.5 12.5v4M14.5 12.5v4" /></>)
export const Cpu = drawn(<><Path d="M9.5 6H6v12h12V6h-4.5M9 2.8V6M15 2.8V6M9 18v3.2M15 18v3.2M2.8 9H6M2.8 15H6M18 9h3.2M18 15h3.2" /><Solid m="grow" d="M9.8 9.8h4.4v4.4H9.8z" /></>)
export const Route = drawn(<><Draw d="M10 18.5h9.5V12h-15V5.5h9" /><Dot m="grow" x={5.5} y={18.5} s={6} /><Path data-m="grow" d="M16 3h5v5h-5z" /></>)
export const Layers2 = drawn(<><Path data-m="rise" d="m12 3 8.5 4.8-8.5 4.7-8.5-4.7z" /><Path d="m3 13.5 9 5 3.5-1.95M18 15.2l3-1.7" /></>)
/** A skill an agent follows. */
export const Zap = drawn(<Path data-m="wave" d="M13.5 2.5 5 13.5h6.5l-1 8L19 10.5h-6.5z" />)
export const GitCommitVertical = drawn(<><Path d="M12 1.5v4M12 18.5v4" /><Path data-m="grow" d="m12 7.5 4.5 4.5-4.5 4.5L7.5 12z" /></>)

const MOVES: Record<string, Keyframe[]> = {
  turn: [{ rotate: "0deg" }, { rotate: "90deg" }],
  half: [{ rotate: "0deg" }, { rotate: "180deg" }],
  back: [{ rotate: "0deg" }, { rotate: "-360deg" }],
  point: [{ rotate: "0deg", scale: "0.7" }, { rotate: "72deg", scale: "1" }],
  wave: [{ rotate: "0deg" }, { rotate: "-14deg" }, { rotate: "10deg" }, { rotate: "0deg" }],
  hop: [{ translate: "0 0" }, { translate: "0 -2px" }, { translate: "0 0" }],
  rise: [{ translate: "0 0" }, { translate: "0 -1.8px" }, { translate: "0 0" }],
  drop: [{ translate: "0 -4px", opacity: 0 }, { translate: "0 0", opacity: 1 }],
  go: [{ translate: "0 0" }, { translate: "2.5px 0" }, { translate: "0 0" }],
  left: [{ translate: "0 0" }, { translate: "-2.5px 0" }, { translate: "0 0" }],
  right: [{ translate: "0 0" }, { translate: "2.5px 0" }, { translate: "0 0" }],
  up: [{ translate: "0 0" }, { translate: "1.6px -1.6px" }, { translate: "0 0" }],
  down: [{ translate: "0 0" }, { translate: "-1.6px 1.6px" }, { translate: "0 0" }],
  apart: [{ translate: "-3px -3px" }, { translate: "0 0" }],
  press: [{ translate: "0 0", scale: "1" }, { translate: "-1px -1px", scale: "0.86" }, { translate: "0 0", scale: "1" }],
  open: [{ scale: "1 1" }, { scale: "0.72 1" }, { scale: "1 1" }],
  wide: [{ scale: "0.2 1" }, { scale: "1 1" }],
  blink: [{ scale: "1 1" }, { scale: "1 0.1" }, { scale: "1 1" }],
  grow: [{ scale: "0.7" }, { scale: "1" }],
  draw: [{ strokeDasharray: "1 1", strokeDashoffset: 1 }, { strokeDasharray: "1 1", strokeDashoffset: 0 }],
}

// Before the click does its work: a menu closes on it.
addEventListener("click", (e) => {
  if (still() || !(e.target instanceof Element)) return
  const parts = e.target.closest("button, a, [role^=menuitem], [role=tab], [role=option], [role=switch]")?.querySelector(".drawn")?.querySelectorAll<SVGElement>("[data-m]") ?? []
  parts.forEach((part, i) => part.animate(MOVES[part.dataset.m!], { duration: 380, delay: i * 50, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "backwards" }))
}, true)
