import { useId, useLayoutEffect, useRef, useState } from "react"
import { Check } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { setPref, TONES, usePrefs, type Background, type Prefs, type Tone } from "@/prefs"
import { setTheme, useTheme, type Mode } from "@/theme"
import { local, saveLocal } from "@/data"
import { autoLayout, useLayout } from "@/canvas"
import { Tip } from "@/tip"
import { cn } from "@/lib/utils"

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

export function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  const row = useRef<HTMLDivElement>(null), [pill, setPill] = useState({ left: 0, width: 0 })
  useLayoutEffect(() => {
    const { offsetLeft, offsetWidth } = row.current!.querySelector<HTMLElement>("[aria-checked=true]")!
    setPill({ left: offsetLeft, width: offsetWidth })
  }, [value])
  return (
    <div ref={row} role="radiogroup" aria-label={label} className="relative inline-flex rounded-full bg-muted p-0.5">
      <span style={pill} className="absolute inset-y-0.5 rounded-full bg-background shadow-sm transition-[left,width] duration-300 ease-spring motion-reduce:transition-none dark:bg-input" />
      {options.map(([v, name]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={cn("relative rounded-full px-3 py-1 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", value === v && "text-foreground")}>
          {name}
        </button>
      ))}
    </div>
  )
}

function Swatches({ label, value, onChange }: { label: string; value: Tone; onChange: (t: Tone) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-2">
      {(Object.keys(TONES) as Tone[]).map((t) => (
        <Tip key={t} label={t[0].toUpperCase() + t.slice(1)} offset={6}>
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

export function Switch({ label, on, onChange, disabled }: { label: string; on: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={cn("flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50", on ? "bg-foreground" : "bg-muted-foreground/30")}>
      <span className={cn("size-5 rounded-full bg-background shadow-sm transition-transform duration-300 ease-spring motion-reduce:transition-none", on && "translate-x-4")} />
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
            <Button variant="outline" size="sm" disabled={!mine} onClick={() => confirm(`Remove the ${local.steps.length + local.phases.length} steps and phases you added, and show the ${local.hidden.length} you hid, in this browser?`) && saveLocal({ hidden: [], steps: [], phases: [] })}>Undo all</Button>
          </Line>
        </Group>
      </DialogContent>
    </Dialog>
  )
}
