// Settings: one quiet page of choices, each shown as what it looks like.
// Everything here is this browser's own (prefs.ts, theme.ts).
import { useId } from "react"
import { motion } from "motion/react"
import { Check } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { setPref, TONES, usePrefs, type Background, type Prefs, type Tone } from "@/prefs"
import { setTheme, useTheme, type Mode } from "@/theme"
import { local, saveLocal } from "@/data"
import { autoLayout, useLayout } from "@/canvas"
import { Tip } from "@/tip"
import { cn } from "@/lib/utils"

const spring = { type: "spring", visualDuration: 0.3, bounce: 0.15 } as const

// A small picture of the canvas: page, a few cards, a line between.
function Mini({ dark, pattern }: { dark?: boolean; pattern?: Background }) {
  const bg = dark ? "#0a0a0a" : "#fafafa", card = dark ? "#1c1c1c" : "#fff", edge = dark ? "#2e2e2e" : "#e5e5e5", ink = dark ? "#3a3a3a" : "#d4d4d4"
  const id = useId()
  return (
    <svg viewBox="0 0 120 72" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden>
      <defs>
        <pattern id={id + "d"} width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="0.7" fill={ink} /></pattern>
        <filter id={id + "g"}><feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="2" /><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.22 0" /></filter>
      </defs>
      <rect width="120" height="72" fill={bg} />
      {pattern === "dots" && <rect width="120" height="72" fill={`url(#${CSS.escape(id + "d")})`} />}
      {pattern === "noise" && <rect width="120" height="72" filter={`url(#${CSS.escape(id + "g")})`} />}
      <path d="M50 23 H70" stroke={ink} strokeWidth="1.5" />
      {[[14, 18], [14, 32], [70, 18], [70, 32], [70, 46]].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="36" height="10" rx="2.5" fill={card} stroke={edge} strokeWidth="0.75" />
      ))}
    </svg>
  )
}

function Tiles<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string, React.ReactNode][] }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-3 gap-3">
      {options.map(([v, name, pic]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)} className="group grid gap-2 text-start outline-none">
          <span className={cn("relative block aspect-[2/1] overflow-hidden rounded-lg ring-1 ring-border transition-shadow group-hover:ring-foreground/30 group-focus-visible:ring-3 group-focus-visible:ring-ring/50", value === v && "ring-2 ring-foreground group-hover:ring-foreground")}>
            {pic}
          </span>
          <span className={cn("text-sm text-muted-foreground transition-colors group-hover:text-foreground", value === v && "text-foreground")}>{name}</span>
        </button>
      ))}
    </div>
  )
}

// A few words to pick from; the thumb slides to the one picked.
function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  const id = useId()
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full bg-muted p-0.5">
      {options.map(([v, name]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={cn("relative rounded-full px-3 py-1 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", value === v && "text-foreground")}>
          {value === v && <motion.span layoutId={id} transition={spring} className="absolute inset-0 rounded-full bg-background shadow-sm dark:bg-input" />}
          <span className="relative">{name}</span>
        </button>
      ))}
    </div>
  )
}

function Swatches({ label, value, onChange }: { label: string; value: Tone; onChange: (t: Tone) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-2">
      {(Object.keys(TONES) as Tone[]).map((t) => (
        <Tip key={t} label={t[0].toUpperCase() + t.slice(1)}>
          <button type="button" role="radio" aria-checked={value === t} aria-label={t} onClick={() => onChange(t)}
            className={cn("grid size-6 place-items-center rounded-full outline-none ring-offset-2 ring-offset-popover transition-shadow focus-visible:ring-3 focus-visible:ring-ring/50", value === t && "ring-2 ring-foreground")}
            style={{ background: TONES[t] }}>
            {value === t && <Check className="size-3.5 text-white" strokeWidth={3} />}
          </button>
        </Tip>
      ))}
    </div>
  )
}

function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={cn("flex h-6 w-10 items-center rounded-full p-0.5 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50", on ? "justify-end bg-foreground" : "justify-start bg-muted-foreground/30")}>
      <motion.span layout transition={spring} className="size-5 rounded-full bg-background shadow-sm" />
    </button>
  )
}

const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="grid gap-3">
    <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
    {children}
  </section>
)
const Line = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <div className="flex min-h-9 items-center justify-between gap-6 text-sm"><span>{name}</span>{children}</div>
)

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const prefs = usePrefs()
  const mode = useTheme()
  const moved = Object.keys(useLayout()).length
  const mine = local.steps.length + local.phases.length + local.hidden.length
  const pref = <K extends keyof Prefs>(k: K) => (v: Prefs[K]) => setPref(k, v)
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[min(54rem,94vh)] gap-6 overflow-y-auto p-7 sm:max-w-xl">
        <DialogTitle className="text-base font-semibold">Settings</DialogTitle>
        <Group title="Theme">
          <Tiles<Mode> label="Theme" value={mode} onChange={(m) => setTheme(m)} options={[
            ["light", "Light", <Mini key="l" pattern="dots" />],
            ["dark", "Dark", <Mini key="d" dark pattern="dots" />],
            ["system", "System", <span key="s" className="absolute inset-0 grid grid-cols-2"><Mini pattern="dots" /><Mini dark pattern="dots" /></span>],
          ]} />
        </Group>
        <Group title="Canvas">
          <Tiles<Background> label="Canvas background" value={prefs.background} onChange={pref("background")} options={[
            ["dots", "Dots", <Mini key="a" pattern="dots" />], ["noise", "Grain", <Mini key="b" pattern="noise" />], ["none", "Plain", <Mini key="c" />],
          ]} />
          <Line name="Minimap"><Switch label="Minimap" on={prefs.minimap} onChange={pref("minimap")} /></Line>
        </Group>
        <Group title="Arrows">
          <Line name="Phase to phase"><Swatches label="Phase arrow colour" value={prefs.flow} onChange={pref("flow")} /></Line>
          <Line name="A step's connections"><Swatches label="Connection colour" value={prefs.links} onChange={pref("links")} /></Line>
          <Line name="Moving">
            <Segmented label="Moving arrows" value={prefs.animate} onChange={pref("animate")} options={[["off", "Off"], ["here", "Where you are"], ["all", "All"]]} />
          </Line>
        </Group>
        <Group title="This browser">
          <Line name={moved ? `${moved} phase${moved === 1 ? "" : "s"} moved` : "Phases in their places"}>
            <Button variant="outline" size="sm" disabled={!moved} onClick={autoLayout}>Auto layout</Button>
          </Line>
          <Line name={mine ? `${local.steps.length + local.phases.length} added, ${local.hidden.length} hidden` : "Nothing added or hidden"}>
            <Button variant="outline" size="sm" disabled={!mine} onClick={() => saveLocal({ hidden: [], steps: [], phases: [] })}>Undo all</Button>
          </Line>
        </Group>
      </DialogContent>
    </Dialog>
  )
}
