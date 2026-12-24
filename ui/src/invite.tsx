import { useEffect, useRef, useState } from "react"
import { Check, ChevronDown, Eye, X } from "lucide-react"
import { Globe, Invite, Link, Trash2, UserRound } from "@/icons"
import { useActivity, type Person } from "@/agents"
import { Face } from "@/avatar"
import { Bloom, breathing } from "@/bloom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { DATA, guest, num, outOfScope, phaseById, stepById, useMap, write, type Phase } from "@/data"
import { cn } from "@/lib/utils"
import { fades, swaps, unfolds } from "@/motion"
import { Swap } from "@/swap"
import { Tip } from "@/tip"

// Who else may see this map: whoever has its link. They say themselves who they are, at the door it opens (join.html).

/** What someone may do. It opens `Phases` below its row, in the panel: nothing covers who has access. */
function May({ name, phases, open, onOpen }: { name: string; phases: string[]; open: boolean; onOpen: (open: boolean) => void }) {
  const says = phases.length > 1 ? `${phases.length} phases` : phases.length ? `Phase ${num(phaseById.get(phases[0])?.num ?? 0)}` : "Can view"
  return (
    <Button type="button" variant="ghost" size="sm" aria-expanded={open} aria-label={`${name}: ${says}`} onClick={() => onOpen(!open)} className="shrink-0 gap-1 px-2 font-normal text-muted-foreground tabular-nums">
      {says}<ChevronDown className={cn("size-3.5 transition-transform motion-reduce:transition-none", open && "rotate-180")} />
    </Button>
  )
}

/** The phases someone may work on. With none ticked they only look, as whoever has the link does (no `onChange`). */
function Phases({ name, phases, onChange, onRemove }: { name: string; phases: string[]; onChange?: (phases: string[]) => void; onRemove: () => void }) {
  const row = "[&>span:first-child]:w-5 [&>span:first-child]:shrink-0 [&>span:first-child]:place-items-center flex h-8 w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 text-start text-[13px] outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50"
  return (
    <div ref={unfolds} role="group" aria-label={`What ${name} may do`} className="my-1 grid grid-cols-2 gap-x-1 rounded-lg bg-muted/50 p-1">
      {onChange && <button type="button" aria-pressed={!phases.length} onClick={() => onChange([])} className={row}><Swap on={!phases.length} from={<Eye className="size-3.5 text-muted-foreground" />} to={<Check className="size-3.5" />} /><span className="min-w-0 flex-1 truncate">Can view</span></button>}
      <button type="button" onClick={onRemove} className={cn(row, "text-destructive")}><span className="grid"><Trash2 className="size-3.5" /></span><span className="min-w-0 flex-1 truncate">Remove</span></button>
      {onChange && DATA.phases.filter((ph) => !outOfScope(ph)).map((ph) => {
        const on = phases.includes(ph.id)
        return (
          <button key={ph.id} type="button" aria-pressed={on} title={ph.title} onClick={() => onChange(on ? phases.filter((id) => id !== ph.id) : [...phases, ph.id])} className={row}>
            <Swap on={on} from={<span className="text-muted-foreground tabular-nums">{num(ph.num)}</span>} to={<Check className="size-3.5" />} /><span className="min-w-0 flex-1 truncate">{ph.title.split(" and ")[0]}</span>{ph.who && !on && <Face name={ph.who} className="size-4" />}
          </button>
        )
      })}
    </div>
  )
}

/** Top bar: who is here from elsewhere, and the way to let someone in. */
export function Share({ open, onOpen }: { open: boolean; onOpen: (open: boolean) => void }) {
  const { people } = useActivity(), here = people.filter((p) => p.here)
  return (
    <Popover open={open} onOpenChange={onOpen}>
      {here.length > 0 && <span aria-hidden className="flex -space-x-1.5 ps-1 max-sm:hidden">{here.slice(0, 3).map((p) => <Tip key={p.name} label={p.name} side="bottom"><Face name={p.name} face={p.face ?? null} className="ring-2 ring-sidebar" /></Tip>)}</span>}
      <PopoverTrigger render={<Button size="sm" className="mx-1" />}><Invite className="sm:hidden" /><span className="max-sm:sr-only">Share</span></PopoverTrigger>
      <PopoverContent side="bottom" align="end" alignOffset={-12} aria-label="Share" className="max-h-(--available-height) w-[26rem] max-w-[calc(100vw-1.5rem)] gap-0 overflow-y-auto overscroll-contain rounded-xl p-2"><Invitation /></PopoverContent>
    </Popover>
  )
}

/** Everyone who has worked on this map, as far as git knows, or was given a phase. */
const known = () => [...new Set(DATA.phases.flatMap((p) => [p.who, ...p.items.flatMap((s) => s.history.map((v) => v.author))]).filter((n): n is string => !!n))]
const owned = (name: string) => DATA.phases.filter((ph) => ph.who === name).map((ph) => ph.id)
/** The link, for as long as this page is open: it can be copied the moment it is asked for. */
let kept = ""
/** The same while it is made, which takes up to two minutes and goes on when the panel closes. */
let making: Promise<string> | null = null

/** The invitation as one gives it: a press copies its link, and its flower is open for as long as that lets someone in. Below it, who came by it. */
function Invitation() {
  useMap()
  const { people, link } = useActivity(), called = DATA.project!.name
  const [state, setState] = useState<"coming" | "copied" | null>(null), [long, setLong] = useState(false), [why, setWhy] = useState(""), there = useRef(false)
  /** Whose rights are open below them. Whoever has the link has no name. */
  const [choosing, setChoosing] = useState<string | null>(null)
  const failed = (e: Error) => { setState(null); setWhy(e.message) }
  const send = async (...what: Parameters<typeof write>) => { const said = await write(...what); dispatchEvent(new Event("nomiss-activity")); return said }
  const copy = async () => {
    if (state === "coming") return
    setWhy("")
    const late = setTimeout(() => setLong(true), 4000)
    try { if (making || !link?.open || link.fresh || !kept) { setState("coming"); kept = await (making ??= send("invite", {}).finally(() => { making = null })) } } catch (e) { return failed(e as Error) } finally { clearTimeout(late); setLong(false) }
    // They closed the panel, and may have copied something else since.
    if (!there.current) return
    // Safari copies only right after a press: the next one finds the link here.
    await navigator.clipboard.writeText(kept).then(() => { setState("copied"); setTimeout(() => setState(null), 1500) }, () => failed(new Error("Press it once more to copy")))
  }
  useEffect(() => { there.current = true; if (making) void copy(); return () => { there.current = false } }, [])
  /** Phases to work on, or none: then they only look. Whoever came back under the name some are given to has those with them. */
  const give = (p: Person, next: string[]) => { if (p.works || next.length) void send("allow", { name: p.name, phases: p.works ? next : [...new Set([...owned(p.name), ...next])] }).catch(failed) }
  const remove = (name: string) => { setChoosing(null); void send("uninvite", name ? { name } : { anyone: true }).catch(failed) }
  const all: Person[] = link ? [{ name: "", works: false, seen: 0, here: false, at: null }, ...people] : []
  const line = long ? "About two minutes" : link?.until ? `Until ${new Date(link.until).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}` : called
  const says = state === "coming" ? "Making the link" : state === "copied" ? "Copied" : link && (link.fresh || !link.open) ? "Copy new link" : "Copy link"
  return (
    <div ref={unfolds} className="[--behind:var(--popover)]">
      <button type="button" onClick={() => void copy()} className="ticket dark w-full bg-background text-start text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring">
        <Bloom name={called} size={60} want={() => state === "coming" ? breathing() : link?.open ? 1 : 0} />
        <span className="grid min-w-0 flex-1 grid-cols-1">
          <bdi key={line} ref={swaps} className="max-w-full justify-self-start truncate text-[13px] leading-5 text-muted-foreground">{line}</bdi>
          <span key={says} ref={swaps} className={cn("w-fit text-[17px] leading-6 font-semibold tracking-tight whitespace-nowrap", state === "coming" && "shimmer")}>{says}</span>
        </span>
        <Swap on={state === "copied"} from={<Link className="size-5" />} to={<Check className="size-5" />} />
      </button>
      <p role="status" className="sr-only">{state === "copied" && "Copied"}</p>
      {why && <p ref={unfolds} role="alert" className="px-1 pt-2 text-destructive wrap-anywhere">{why}</p>}
      {all.length > 0 && (
        <ul ref={unfolds} aria-label="Who has access" className="mt-1.5">
          {all.map((p) => {
            const who = p.name || "Anyone with the link", phases = p.works ? owned(p.name) : [], at = p.here && (p.at ? stepById.get(p.at)?.title ?? phaseById.get(p.at)?.title : "Here")
            return (
              <li key={p.name} ref={unfolds}>
                <div className="flex h-10 items-center gap-1.5 ps-1">
                  {p.name ? <Face name={p.name} face={p.face ?? null} /> : <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted"><Globe className="size-3.5" /></span>}
                  <span className="flex min-w-0 flex-1 items-baseline gap-2"><bdi className="truncate">{who}</bdi>{at && <span className="min-w-7 truncate text-xs text-muted-foreground">{at}</span>}</span>
                  <May name={who} phases={phases} open={choosing === p.name} onOpen={(on) => setChoosing(on ? p.name : null)} />
                </div>
                {choosing === p.name && <Phases name={who} phases={phases} onChange={p.name ? (next) => give(p, next) : undefined} onRemove={() => remove(p.name)} />}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/** On a step card: a person who has it open. */
export function StepPerson({ id }: { id: string }) {
  const { people } = useActivity(), at = people.find((p) => p.at === id)
  return at ? (
    <span ref={fades} aria-hidden className="pointer-events-none absolute -top-2.5 right-2 flex items-center gap-1 rounded-full border bg-card py-0.5 ps-1 pe-2 text-[11px] leading-4 shadow-xs">
      <Face name={at.name} face={at.face ?? null} className="size-4" /><span className="max-w-24 truncate font-medium">{at.name}</span>
    </span>
  ) : null
}

/** Top bar of a guest: what they may do here. */
export function GuestNote() {
  useMap()
  const mine = DATA.phases.filter((ph) => DATA.guest!.phases.includes(ph.id)).map((ph) => num(ph.num)).join(", ")
  const choose = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0], pic = file && await createImageBitmap(file).catch(() => null)
    if (!pic) return
    // The middle of it, small enough for every page of the map to hold.
    const side = Math.min(pic.width, pic.height), at = Object.assign(document.createElement("canvas"), { width: 96, height: 96 })
    at.getContext("2d")!.drawImage(pic, (pic.width - side) / 2, (pic.height - side) / 2, side, side, 0, 0, 96, 96)
    await write("face", { face: at.toDataURL("image/jpeg", 0.85) }).catch(() => {})
  }
  return <span className="flex items-center gap-2 px-2 text-sm text-muted-foreground">
    <Tip label="Your picture" side="bottom"><label className="cursor-pointer rounded-full has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50"><input type="file" accept="image/*" aria-label="Your picture" className="sr-only" onChange={(e) => void choose(e)} /><Face name={guest!} face={DATA.guest!.face} /></label></Tip>
    <span className="max-sm:hidden tabular-nums">{mine || "View only"}</span></span>
}

/** In the dialog of a phase: whose it is. Agents of the others leave it to them. */
export function Who({ ph, className }: { ph: Phase; className: string }) {
  const [editing, setEditing] = useState(false), [error, setError] = useState("")
  const save = (name: string) => write("who", { who: { [ph.id]: name.trim() } }).then(() => { setEditing(false); setError("") }, () => setError("Use a name of up to 40 letters, without a comma or a bracket."))
  if (!editing) return <button type="button" aria-label={ph.who ? `Assigned to ${ph.who}` : "Assign"} onClick={() => setEditing(true)} className={className}>{ph.who ? <Face name={ph.who} className="size-[18px]" /> : <UserRound />}<span className="min-w-0 truncate">{ph.who || "Assign"}</span></button>
  return (
    <form className="grid gap-1 px-1 py-1" onSubmit={(e) => { e.preventDefault(); void save(new FormData(e.currentTarget).get("who") as string) }}>
      <span className="flex items-center gap-1">
        <Input name="who" autoFocus aria-label="Assign to" placeholder="Name" maxLength={40} dir="auto" list="people-here" defaultValue={ph.who ?? ""} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setEditing(false) } }} className="h-9" />
        <Button type="submit" variant="ghost" size="icon" aria-label="Save"><Check /></Button>
        {ph.who && <Button type="button" variant="ghost" size="icon" aria-label="Nobody" onClick={() => void save("")}><X /></Button>}
      </span>
      <datalist id="people-here">{known().map((n) => <option key={n} value={n} />)}</datalist>
      {error && <span role="alert" className="text-sm text-destructive">{error}</span>}
    </form>
  )
}
