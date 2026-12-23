import { cn } from "@/lib/utils"
import { still } from "@/motion"

/**
 * The icons that are nomiss's own: one round line, few details, corners as soft as the cards. What has a `data-m` moves when
 * its button is pressed. Small signs (a tick, a cross, arrows, the marks of a step) are Lucide's, as thick as these.
 */
type Props = React.SVGProps<SVGSVGElement>
export type Icon = React.ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean }>
const drawn = (parts: React.ReactNode) => ({ className, ...props }: Props) => (
  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" {...props} className={cn("drawn", className)}>{parts}</svg>
)
/** A line that draws itself. */
const Draw = ({ d }: { d: string }) => <path data-m="draw" pathLength="1" d={d} />

const PAGE = <path d="M13 3H8.5A3.5 3.5 0 0 0 5 6.5v11A3.5 3.5 0 0 0 8.5 21h7a3.5 3.5 0 0 0 3.5-3.5V9L13 3v3.5A2.5 2.5 0 0 0 15.5 9H19" />
const HEAD = <path data-m="drop" d="M12 4v11M7.6 10.7 12 15.1l4.4-4.4" />

export const Settings = drawn(<g data-m="turn"><path d="M10.33 3.61Q12.00 1.70 13.67 3.61Q14.72 5.44 16.75 4.89Q19.28 4.72 19.11 7.25Q18.56 9.28 20.39 10.33Q22.30 12.00 20.39 13.67Q18.56 14.72 19.11 16.75Q19.28 19.28 16.75 19.11Q14.72 18.56 13.67 20.39Q12.00 22.30 10.33 20.39Q9.28 18.56 7.25 19.11Q4.72 19.28 4.89 16.75Q5.44 14.72 3.61 13.67Q1.70 12.00 3.61 10.33Q5.44 9.28 4.89 7.25Q4.72 4.72 7.25 4.89Q9.28 5.44 10.33 3.61Z" /><circle cx="12" cy="12" r="2.9" /></g>)
export const CircleHelp = drawn(<><path d="M7.2 3.5h9.6a3.7 3.7 0 0 1 3.7 3.7v7.9a3.7 3.7 0 0 1-3.7 3.7h-2.3L12 21l-2.5-2.2H7.2a3.7 3.7 0 0 1-3.7-3.7V7.2a3.7 3.7 0 0 1 3.7-3.7Z" /><path data-m="wave" d="M9.7 9a2.3 2.3 0 1 1 3.5 2c-.8.5-1.2 1-1.2 1.8M12 15.5v.01" /></>)
export const History = drawn(<><path data-m="back" d="M3.9 8.2A9 9 0 1 1 3 12M3.6 3.8v4.6h4.6" /><path d="M12 7.3V12l3.1 1.9" /></>)
export const FileText = drawn(<>{PAGE}<Draw d="M9 13.2h6" /><Draw d="M9 17h3.6" /></>)
export const BookOpen = drawn(<><path data-m="open" d="M12 6.6C10.2 5.1 7.8 4.4 4.9 4.4A1.9 1.9 0 0 0 3 6.3v10.3a1.9 1.9 0 0 0 1.9 1.9c2.9 0 5.3.5 7.1 1.9 1.8-1.4 4.2-1.9 7.1-1.9a1.9 1.9 0 0 0 1.9-1.9V6.3a1.9 1.9 0 0 0-1.9-1.9c-2.9 0-5.3.7-7.1 2.2Z" /><path d="M12 6.6v13.6" /></>)
export const Network = drawn(<><Draw d="M12 8.2v3.4" /><Draw d="M6 15.8v-1a3.2 3.2 0 0 1 3.2-3.2h5.6a3.2 3.2 0 0 1 3.2 3.2v1" /><circle data-m="grow" cx="12" cy="5.6" r="2.6" /><circle data-m="grow" cx="6" cy="18.4" r="2.6" /><circle data-m="grow" cx="18" cy="18.4" r="2.6" /></>)
export const Link = drawn(<><path data-m="up" d="M10 13.7a4.1 4.1 0 0 0 6.2.4l2.6-2.6A4.2 4.2 0 0 0 12.9 5.6l-1.2 1.2" /><path data-m="down" d="M14 10.3a4.1 4.1 0 0 0-6.2-.4l-2.6 2.6a4.2 4.2 0 0 0 5.9 5.9l1.2-1.2" /></>)
export const Info = drawn(<><circle cx="12" cy="12" r="9" /><path data-m="hop" d="M12 11.4v4.8M12 7.9v.01" /></>)
export const CircleAlert = drawn(<><circle cx="12" cy="12" r="9" /><path data-m="wave" d="M12 7.6v5M12 16.2v.01" /></>)
export const Target = drawn(<><circle data-m="grow" cx="12" cy="12" r="1.4" fill="currentColor" /><circle data-m="grow" cx="12" cy="12" r="5.2" /><circle data-m="grow" cx="12" cy="12" r="9" /></>)
export const LocateFixed = drawn(<><circle cx="12" cy="12" r="6.4" /><circle data-m="grow" cx="12" cy="12" r="1.6" fill="currentColor" /><path data-m="turn" d="M12 2.8v2.8M12 18.4v2.8M2.8 12h2.8M18.4 12h2.8" /></>)
export const Users = drawn(<><g data-m="hop"><circle cx="9" cy="8.2" r="3.6" /></g><path d="M2.9 19.6c.5-3.3 2.9-5.3 6.1-5.3s5.6 2 6.1 5.3M18.2 14.8c1.6.9 2.6 2.5 2.9 4.8" /><path data-m="hop" d="M15.9 4.9a3.6 3.6 0 0 1 0 6.6" /></>)
export const UserRound = drawn(<><circle data-m="hop" cx="12" cy="8" r="4.1" /><path d="M4.7 20.4c.7-3.8 3.5-6 7.3-6s6.6 2.2 7.3 6" /></>)
export const Star = drawn(<path data-m="point" d="M12 3.4c.5 0 .9.3 1.1.7l2.1 4.3 4.7.7c1 .1 1.4 1.4.7 2.1l-3.4 3.3.8 4.7c.2 1-.9 1.8-1.8 1.3L12 18.3l-4.2 2.2c-.9.5-2-.3-1.8-1.3l.8-4.7-3.4-3.3c-.7-.7-.3-2 .7-2.1l4.7-.7 2.1-4.3c.2-.4.6-.7 1.1-.7Z" />)
/** A phase, as it stands on the map: its title above its card. */
export const Frame = drawn(<><Draw d="M5.5 3.6h6.8" /><rect data-m="grow" x="3.4" y="7.6" width="17.2" height="13" rx="3.6" /></>)
export const Search = drawn(<g data-m="wave"><circle cx="10.8" cy="10.8" r="7" /><path d="m20.4 20.4-4.5-4.5" /></g>)
export const Plus = drawn(<path data-m="turn" d="M12 5v14M5 12h14" />)
export const Play = drawn(<path data-m="go" d="M7.5 6.3v11.4c0 1.4 1.5 2.2 2.7 1.5l9-5.7c1.1-.7 1.1-2.3 0-3l-9-5.7c-1.2-.7-2.7.1-2.7 1.5Z" />)
export const SkipForward = drawn(<><path data-m="go" d="M4.5 6.7v10.6c0 1.4 1.5 2.2 2.7 1.4l7.9-5.3c1-.7 1-2.1 0-2.8L7.2 5.3c-1.2-.8-2.7 0-2.7 1.4Z" /><path d="M19.3 5.5v13" /></>)
export const Undo2 = drawn(<path data-m="left" d="M8.6 4.4 4 9l4.6 4.6M4.2 9h10a5.4 5.4 0 0 1 0 10.8h-3.4" />)
export const Redo2 = drawn(<path data-m="right" d="M15.4 4.4 20 9l-4.6 4.6M19.8 9h-10a5.4 5.4 0 0 0 0 10.8h3.4" />)
export const ListFilter = drawn(<><path data-m="wide" d="M3.8 6.5h16.4" /><path data-m="wide" d="M7 12h10" /><path data-m="wide" d="M10.2 17.5h3.6" /></>)
export const SlidersHorizontal = drawn(<><path d="M3.8 7.5h16.4M3.8 16.5h16.4" /><circle data-m="right" cx="9" cy="7.5" r="2.6" className="fill-popover" /><circle data-m="left" cx="15" cy="16.5" r="2.6" className="fill-popover" /></>)
export const ListChecks = drawn(<><Draw d="m3.6 6.9 1.8 1.8 3.4-3.8" /><Draw d="m3.6 16.7 1.8 1.8 3.4-3.8" /><path d="M12.6 7h7.8M12.6 16.8h7.8" /></>)
export const LayoutGrid = drawn(<>{[[3.6, 3.6], [13.4, 3.6], [3.6, 13.4], [13.4, 13.4]].map(([x, y]) => <rect key={x + "," + y} data-m="grow" x={x} y={y} width="7" height="7" rx="2.3" />)}</>)
export const LayoutDashboard = drawn(<><rect data-m="grow" x="3.6" y="3.6" width="7" height="16.8" rx="2.3" /><rect data-m="grow" x="13.4" y="3.6" width="7" height="5.6" rx="2.3" /><rect data-m="grow" x="13.4" y="12.2" width="7" height="8.2" rx="2.3" /></>)
export const PanelLeft = drawn(<><rect x="3.2" y="4.4" width="17.6" height="15.2" rx="3.8" /><path data-m="left" d="M9.4 4.6v14.8" /></>)
export const Monitor = drawn(<><rect data-m="grow" x="3" y="3.8" width="18" height="12.8" rx="3.4" /><path d="M12 16.8v3.6M8.4 20.4h7.2" /></>)
export const Maximize = drawn(<path data-m="grow" d="M3.8 8.8V7.3a3.5 3.5 0 0 1 3.5-3.5h1.5M15.2 3.8h1.5a3.5 3.5 0 0 1 3.5 3.5v1.5M20.2 15.2v1.5a3.5 3.5 0 0 1-3.5 3.5h-1.5M8.8 20.2H7.3a3.5 3.5 0 0 1-3.5-3.5v-1.5" />)
export const Minimize2 = drawn(<><path data-m="down" d="M20 4l-6.2 6.2M13.8 5.4v4.8h4.8" /><path data-m="up" d="m4 20 6.2-6.2M10.2 18.6v-4.8H5.4" /></>)
export const FoldHorizontal = drawn(<><path d="M12 3.8v16.4" /><path data-m="right" d="M2.8 12h5.4M5.8 9.4 8.4 12l-2.6 2.6" /><path data-m="left" d="M21.2 12h-5.4M18.2 9.4 15.6 12l2.6 2.6" /></>)
export const UnfoldHorizontal = drawn(<><path d="M12 3.8v16.4" /><path data-m="left" d="M8.4 12H3M5.6 9.4 3 12l2.6 2.6" /><path data-m="right" d="M15.6 12H21M18.4 9.4 21 12l-2.6 2.6" /></>)
export const Download = drawn(<>{HEAD}<path d="M3.8 16.4v.4a3.7 3.7 0 0 0 3.7 3.7h9a3.7 3.7 0 0 0 3.7-3.7v-.4" /></>)
export const FileDown = drawn(<>{PAGE}<path data-m="drop" d="M12 12v5.4M9.5 15l2.5 2.5 2.5-2.5" /></>)
export const FileCode = drawn(<>{PAGE}<path data-m="left" d="m10.2 12.6-2.1 2.2 2.1 2.2" /><path data-m="right" d="m13.8 12.6 2.1 2.2-2.1 2.2" /></>)
export const ImageDown = drawn(<><rect x="3.4" y="4.2" width="17.2" height="15.6" rx="3.8" /><circle data-m="rise" cx="8.6" cy="9.3" r="1.6" /><path d="m4.2 17.6 3.9-3.5a2.2 2.2 0 0 1 2.9 0l1.7 1.5 1.5-1.3a2.2 2.2 0 0 1 2.8 0l3.2 2.7" /></>)
export const Copy = drawn(<><path d="M5.7 15.4a2.7 2.7 0 0 1-2.2-2.7V7A3.5 3.5 0 0 1 7 3.5h5.7a2.7 2.7 0 0 1 2.7 2.2" /><rect data-m="apart" x="8.6" y="8.6" width="12" height="12" rx="3.4" /></>)
export const Power = drawn(<><path data-m="drop" d="M12 3.4v8" /><path d="M7.2 6.3a8.2 8.2 0 1 0 9.6 0" /></>)
export const RefreshCw = drawn(<path data-m="half" d="M4 10.6a8.2 8.2 0 0 1 14.6-3.5l1.6 2M20.3 4.2v5h-5M20 13.4a8.2 8.2 0 0 1-14.6 3.5l-1.6-2M3.7 19.8v-5h5" />)
export const SunMoon = drawn(<path data-m="wave" d="M20.4 14.3A8.6 8.6 0 1 1 9.7 3.6a.6.6 0 0 1 .7.9 6.9 6.9 0 0 0 9.1 9.1.6.6 0 0 1 .9.7Z" />)
export const MousePointer2 = drawn(<path data-m="press" d="M5.6 4 19 9c1.2.4 1.1 2.1 0 2.5l-4.8 1.6a1.8 1.8 0 0 0-1.1 1.1L11.5 19c-.4 1.2-2.1 1.2-2.5 0L4 5.6C3.6 4.6 4.6 3.6 5.6 4Z" />)
export const Hand = drawn(<path data-m="wave" d="M7.9 13.8V6.4a1.6 1.6 0 0 1 3.2 0v4.4M11.1 10.6V4.7a1.6 1.6 0 0 1 3.2 0v5.9M14.3 10.8V6.2a1.6 1.6 0 0 1 3.2 0v5.2M17.5 9.6a1.6 1.6 0 0 1 3.2 0v4.6a6.9 6.9 0 0 1-6.9 6.9h-1a6.9 6.9 0 0 1-5.2-2.4l-4-4.5a1.7 1.7 0 0 1 2.4-2.4l1.9 1.8" />)
export const Trash2 = drawn(<><path data-m="rise" d="M4.2 6.8h15.6M8.8 6.6V5.4a2 2 0 0 1 2-2h2.4a2 2 0 0 1 2 2v1.2" /><path d="m6 6.9.8 10.7a3.2 3.2 0 0 0 3.2 3h4a3.2 3.2 0 0 0 3.2-3L18 6.9" /></>)
export const Mic = drawn(<><rect data-m="hop" x="8.6" y="2.9" width="6.8" height="11.6" rx="3.4" /><path d="M4.9 11.2a7.1 7.1 0 0 0 14.2 0M12 18.3v2.8" /></>)
export const Globe = drawn(<><circle cx="12" cy="12" r="9" /><path data-m="open" d="M12 3c2.5 2.5 3.7 5.6 3.7 9s-1.2 6.5-3.7 9c-2.5-2.5-3.7-5.6-3.7-9S9.5 5.5 12 3Z" /><path d="M3.2 12h17.6" /></>)
export const PencilLine = drawn(<><path data-m="wave" d="m14.7 5.1-9.7 9.7a3 3 0 0 0-.8 1.5l-.7 3.5 3.5-.7a3 3 0 0 0 1.5-.8l9.7-9.7a2.48 2.48 0 0 0-3.5-3.5Z" /><Draw d="M13.6 20.2h6.8" /></>)
export const Bot = drawn(<><rect x="3.8" y="8" width="16.4" height="12" rx="4.2" /><path data-m="rise" d="M12 8V4.6M12 3.8v.01" /><path data-m="blink" d="M9 13v1.8M15 13v1.8" /></>)
export const Route = drawn(<><Draw d="M15.3 5.5H9.2a3.25 3.25 0 0 0 0 6.5h5.6a3.25 3.25 0 0 1 0 6.5H8.7" /><circle data-m="grow" cx="6" cy="18.5" r="2.6" /><circle data-m="grow" cx="18" cy="5.5" r="2.6" /></>)
export const Layers2 = drawn(<><path data-m="rise" d="M10.7 4 4.2 7.5a1.4 1.4 0 0 0 0 2.5l6.5 3.5c.8.4 1.800.4 2.6 0l6.5-3.5a1.4 1.4 0 0 0 0-2.5L13.3 4c-.8-.4-1.8-.4-2.6 0Z" /><path d="m3.7 14.8 7 3.8c.8.4 1.800.4 2.6 0l7-3.8" /></>)
export const GitCommitVertical = drawn(<><path d="M12 3v5.4M12 15.6V21" /><circle data-m="grow" cx="12" cy="12" r="3.6" /></>)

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
