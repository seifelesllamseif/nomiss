import { Check } from "lucide-react"
import { Popover, PopoverContent } from "@/components/ui/popover"
import { setPref, TONES, usePrefs, type Background, type Prefs, type Tone } from "@/prefs"
import { setTheme, useTheme, type Mode } from "@/theme"
import { Pill } from "@/pill"
import { Tip } from "@/tip"
import { cn } from "@/lib/utils"

function Mini({ dark }: { dark?: boolean }) {
  const bg = dark ? "#0a0a0a" : "#fafafa", card = dark ? "#1c1c1c" : "#fff", edge = dark ? "#2e2e2e" : "#e5e5e5", ink = dark ? "#3a3a3a" : "#d4d4d4"
  return (
    <svg viewBox="0 0 120 72" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden>
      <rect width="120" height="72" fill={bg} />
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

/** One choice of a few, on a pill that slides; a choice with an icon shows only it, and says its name and keys on hover. */
export function Segmented<T extends string>({ label, value, onChange, options, className }: { label: string; value: T; onChange: (v: T) => void; options: [T, string, React.ComponentType?, string[]?][]; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("relative isolate inline-flex rounded-full bg-muted p-0.5", className)}>
      <Pill className="rounded-full bg-background shadow-sm dark:bg-input" />
      {options.map(([v, name, Icon, keys]) => {
        const button = (
          <button key={v} type="button" role="radio" aria-checked={value === v} aria-label={Icon && name} onClick={() => onChange(v)}
            className={cn("relative rounded-full text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", Icon ? "grid size-8 place-items-center [&_svg]:size-4" : "px-3 py-1", value === v && "text-foreground")}>
            {Icon ? <Icon /> : name}
          </button>
        )
        return Icon ? <Tip key={v} label={name} keys={keys}>{button}</Tip> : button
      })}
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

const Line = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-1"><span>{name}</span>{children}</div>
)

/** Beside the open sidebar, so that what it lists stays in view. A phone has no room there: above its last row. */
export const beside = () => {
  const phone = innerWidth < 640
  return { side: phone ? "top" : "right", align: "end", sideOffset: 8, anchor: () => document.querySelector(phone ? "aside footer" : "aside") ?? document.querySelector("aside") } as const
}

/** Beside the map and not over it, so what is picked shows at once where it counts. */
export function SettingsPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const prefs = usePrefs()
  const mode = useTheme()
  const pref = <K extends keyof Prefs>(k: K) => (v: Prefs[K]) => setPref(k, v)
  return (
    // The button that opened it closes it by itself.
    <Popover open={open} onOpenChange={(o, { event }) => !o && !(event.target as Element | null)?.closest?.("#settings") && onClose()}>
      <PopoverContent {...beside()} aria-label="Settings" finalFocus={() => document.getElementById("settings")} className="w-96 max-w-[calc(100vw-1.5rem)] gap-4 rounded-xl p-4">
        <Tiles<Mode> label="Theme" value={mode} onChange={(m) => setTheme(m)} options={[
          ["light", "Light", <Mini key="l" />], ["dark", "Dark", <Mini key="d" dark />],
          ["system", "System", <span key="s" className="absolute inset-0 grid grid-cols-2"><Mini /><Mini dark /></span>],
        ]} />
        <div className="grid">
          <Line name="Corners"><Segmented label="Corners" value={prefs.corners} onChange={pref("corners")} options={[["round", "Round"], ["sharp", "Sharp"]]} /></Line>
          <Line name="Background"><Segmented label="Background" value={prefs.background} onChange={pref("background")} options={[["dots", "Dots"], ["noise", "Grain"], ["none", "Plain"]]} /></Line>
          <Line name="Moving arrows"><Segmented label="Moving arrows" value={prefs.animate} onChange={pref("animate")} options={[["off", "Off"], ["here", "Near you"], ["all", "All"]]} /></Line>
          <Line name="Phase arrows"><Swatches label="Phase arrow colour" value={prefs.flow} onChange={pref("flow")} /></Line>
          <Line name="Step connections"><Swatches label="Connection colour" value={prefs.links} onChange={pref("links")} /></Line>
          <Line name="Glass"><Switch label="Glass" on={prefs.glass} onChange={pref("glass")} /></Line>
          {/* Opens below Glass, pushing the rest down, and closes the same way. */}
          <div inert={!prefs.glass} className={cn("grid transition-[grid-template-rows,opacity] duration-300 ease-spring motion-reduce:transition-none", prefs.glass ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0")}>
            <div className="min-h-0 overflow-hidden"><Line name="Opacity"><input type="range" aria-label="Opacity" min={30} max={90} step={5} value={prefs.solid} onChange={(e) => setPref("solid", +e.target.value)} style={{ "--p": (prefs.solid - 30) / 60 } as React.CSSProperties} className="range w-40" /></Line></div>
          </div>
          <Line name="Minimap"><Switch label="Minimap" on={prefs.minimap} onChange={pref("minimap")} /></Line>
        </div>
      </PopoverContent>
    </Popover>
  )
}
