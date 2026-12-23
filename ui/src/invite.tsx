import { useState } from "react"
import { Check, ChevronDown, Eye, LoaderCircle, X } from "lucide-react"
import { Globe, Invite, Link, Lock, Trash2, UserRound } from "@/icons"
import { useActivity, type Person } from "@/agents"
import { Face } from "@/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { DATA, guest, key, num, outOfScope, phaseById, stepById, useMap, write, type Phase } from "@/data"
import { cn } from "@/lib/utils"
import { fades, grows } from "@/motion"
import { Switch } from "@/settings"
import { Swap } from "@/swap"
import { Tip } from "@/tip"

/** What was typed for a person, as a name and where their picture is: `@name` is GitHub's, an address may have one at Gravatar. */
async function person(typed: string) {
  const at = typed.match(/^@([A-Za-z0-9-]{1,39})$/)?.[1]
  if (at) return { name: at, face: `https://avatars.githubusercontent.com/${at}?s=64` }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(typed)) return { name: typed }
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(typed.toLowerCase()))
  return { name: typed.split("@")[0], face: `https://gravatar.com/avatar/${[...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("")}?s=64&d=404` }
}

/** What someone may do. It opens `Phases` below its row, in the panel: nothing covers who has access. */
function May({ name, phases, open, onOpen }: { name: string; phases: string[]; open: boolean; onOpen: (open: boolean) => void }) {
  const says = phases.length > 1 ? `${phases.length} phases` : phases.length ? `Phase ${num(phaseById.get(phases[0])?.num ?? 0)}` : "Can view"
  return (
    <Button type="button" variant="ghost" size="sm" aria-expanded={open} aria-label={`${name || "They"} ${says}`} onClick={() => onOpen(!open)} className="w-24 shrink-0 justify-end gap-1 px-2 font-normal text-muted-foreground">
      {says}<ChevronDown className={cn("size-3.5 transition-transform motion-reduce:transition-none", open && "rotate-180")} />
    </Button>
  )
}

/** The phases someone may work on. With none ticked they only look. */
function Phases({ name, phases, onChange, onRemove }: { name: string; phases: string[]; onChange: (phases: string[]) => void; onRemove?: () => void }) {
  const row = "[&>span:first-child]:w-5 [&>span:first-child]:shrink-0 [&>span:first-child]:place-items-center flex h-8 w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 text-start text-[13px] outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50"
  return (
    <div ref={fades} role="group" aria-label={`What ${name || "they"} may do`} className="my-1 grid grid-cols-2 gap-x-1 rounded-lg bg-muted/50 p-1">
      <button type="button" aria-pressed={!phases.length} onClick={() => onChange([])} className={row}><Swap on={!phases.length} from={<Eye className="size-3.5 text-muted-foreground" />} to={<Check className="size-3.5" />} /><span className="min-w-0 flex-1 truncate">Can view</span></button>
      {onRemove ? <button type="button" onClick={onRemove} className={cn(row, "text-destructive")}><span className="grid"><Trash2 className="size-3.5" /></span><span className="min-w-0 flex-1 truncate">Remove</span></button> : <span />}
      {DATA.phases.filter((ph) => !outOfScope(ph)).map((ph) => {
        const on = phases.includes(ph.id)
        return (
          <button key={ph.id} type="button" aria-pressed={on} title={ph.title} onClick={() => onChange(on ? phases.filter((id) => id !== ph.id) : [...phases, ph.id])} className={row}>
            <Swap on={on} from={<span className="text-muted-foreground tabular-nums">{num(ph.num)}</span>} to={<Check className="size-3.5" />} /><span className="min-w-0 flex-1 truncate">{ph.title.split(" and ")[0]}</span>{ph.who && ph.who !== name && <Face name={ph.who} className="size-4" />}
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
      {here.length > 0 && <span aria-hidden className="flex -space-x-1.5 ps-1">{here.slice(0, 3).map((p) => <Tip key={p.name} label={p.name} side="bottom"><Face name={p.name} className="ring-2 ring-sidebar" /></Tip>)}</span>}
      <PopoverTrigger render={<Button size="sm" className="mx-1" />}><Invite className="sm:hidden" /><span className="max-sm:sr-only">Share</span></PopoverTrigger>
      <PopoverContent side="bottom" align="end" alignOffset={-12} aria-label="Share" className="max-h-(--available-height) w-[26rem] max-w-[calc(100vw-1.5rem)] gap-0 overflow-y-auto overscroll-contain rounded-xl p-2"><People /></PopoverContent>
    </Popover>
  )
}

/** Everyone who has worked on this map, as far as git knows, or was given a phase. */
const known = () => [...new Set(DATA.phases.flatMap((p) => [p.who, ...p.items.flatMap((s) => s.history.map((v) => v.author))]).filter((n): n is string => !!n))]
const owned = (name: string) => DATA.phases.filter((ph) => ph.who === name).map((ph) => ph.id)
/** The links of this page's time, by name, so that one can be copied the moment it is asked for. The one for anyone has no name. */
const links = new Map<string, string>()

function People() {
  useMap()
  const { people, anyone } = useActivity()
  const [name, setName] = useState(""), [phases, setPhases] = useState<string[]>([])
  /** Whose phases are open below them; the one being invited has no name yet. */
  const [choosing, setChoosing] = useState<string | null>(null)
  const [coming, setComing] = useState<string | null>(null), [copied, setCopied] = useState<string | null>(null), [error, setError] = useState("")
  /** Lets them in, or changes what they may do, and gives their link. */
  const let_in = async (who: string, may: string[], face?: string) => {
    setError("")
    try {
      const link = await write("invite", { key: key(), ...(who ? { name: who, phases: may.length ? may : null, face } : { anyone: true }) })
      // A new way in: the links through the old one lead nowhere.
      if ([...links.values()].some((old) => new URL(old).host !== new URL(link).host)) links.clear()
      links.set(who, link)
      dispatchEvent(new Event("nomiss-activity"))
      return true
    } catch (e) { setError((e as Error).message); return false }
  }
  const copy = async (p: { name: string; open: boolean }) => {
    if (!p.open || !links.has(p.name)) { setComing(p.name); const got = await let_in(p.name, owned(p.name)); setComing(null); if (!got) return }
    // Safari copies only right after a press: the next one finds the link here.
    await navigator.clipboard.writeText(links.get(p.name)!).then(() => { setCopied(p.name); setTimeout(() => setCopied(null), 1500) }, () => setError("Press it once more to copy."))
  }
  const invite = async (e: React.FormEvent) => {
    e.preventDefault()
    const { name: who, face } = await person(name.trim())
    // Their link and what they may do are theirs: another address that starts the same is somebody else.
    if (people.some((p) => p.name.toLowerCase() === who.toLowerCase())) return setError("Someone here has that name.")
    setComing(who)
    const got = await let_in(who, phases, face)
    setComing(null)
    if (got) { setName(""); setPhases([]); setChoosing(null); void copy({ name: who, open: true }) }
  }
  const remove = (who: string) => { links.delete(who); void write("uninvite", who ? { name: who } : { anyone: true }).then(() => dispatchEvent(new Event("nomiss-activity")), (e: Error) => setError(e.message)) }
  const open = async (to: boolean) => {
    if (!to) return remove("")
    setComing("")
    await let_in("", [])
    setComing(null)
  }
  const all = !!anyone || coming === ""
  const list: Person[] = coming && !people.some((p) => p.name === coming) ? [...people, { name: coming, works: false, seen: 0, here: false, at: null, open: true }] : people
  return (
    <div ref={grows}>
      <form className="flex items-center gap-2" onSubmit={invite}>
        <span className="flex h-9 min-w-0 flex-1 items-center rounded-lg border border-input pe-1 transition-colors has-[input:focus]:border-ring has-[input:focus]:ring-3 has-[input:focus]:ring-ring/50 dark:bg-input/30">
          <input autoFocus aria-label="Name" placeholder="Name, @github or email" maxLength={80} dir="auto" autoComplete="off" list="people-known" value={name} onChange={(e) => { setName(e.target.value); setError("") }} className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-base outline-none text-ellipsis placeholder:text-muted-foreground md:text-sm" />
          <May name={name.trim()} phases={phases} open={choosing === ""} onOpen={(on) => setChoosing(on ? "" : null)} />
        </span>
        <Button type="submit" className="h-9 px-3" disabled={!name.trim() || coming !== null}>Invite</Button>
        <datalist id="people-known">{known().filter((n) => !people.some((p) => p.name === n)).map((n) => <option key={n} value={n} />)}</datalist>
      </form>
      {choosing === "" && <Phases name={name.trim()} phases={phases} onChange={setPhases} />}
      {error && <p role="alert" className="px-1 pt-2 text-destructive wrap-anywhere">{error}</p>}
      <h2 className="px-1 pt-3 pb-1 text-xs text-muted-foreground">Who has access</h2>
      <div className="flex h-10 items-center gap-2 ps-1">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted"><Swap on={all} from={<Lock className="size-3.5" />} to={<Globe className="size-3.5" />} /></span>
        <span className="min-w-0 flex-1 truncate">Anyone with the link</span>
        {all && <Button ref={fades} variant="ghost" size="sm" className="shrink-0 px-2 text-info hover:text-info" disabled={coming !== null} onClick={() => void copy({ name: "", open: !!anyone?.open })}>
          {coming === "" ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <Swap on={copied === ""} from={<Link />} to={<Check />} />}{copied === "" ? "Copied" : "Copy link"}
        </Button>}
        <span className="flex w-10 shrink-0 justify-end pe-1"><Switch label="Anyone with the link" on={all} disabled={coming !== null} onChange={(on) => void open(on)} /></span>
      </div>
      {list.length > 0 && (
        <ul aria-label="People" className="grid grid-cols-1 gap-0.5">
          {list.map((p) => {
            const at = p.here && (p.at ? stepById.get(p.at)?.title ?? phaseById.get(p.at)?.title : "Here")
            return (
              <li key={p.name}><div className="flex h-10 items-center gap-2 ps-1">
                <Face name={p.name} />
                <span className="flex min-w-0 flex-1 items-baseline gap-2"><span className="truncate" dir="auto">{p.name}</span>{at && <span className="truncate text-xs text-muted-foreground">{at}</span>}</span>
                <Tip label={copied === p.name ? "Copied" : "Copy link"}>
                  <Button variant="ghost" size="icon-sm" aria-label={`Copy link for ${p.name}`} disabled={coming !== null} onClick={() => void copy(p)}>{coming === p.name ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <Swap on={copied === p.name} from={<Link />} to={<Check />} />}</Button>
                </Tip>
                {coming === p.name && !people.includes(p) ? null : <May name={p.name} phases={p.works ? owned(p.name) : []} open={choosing === p.name} onOpen={(on) => setChoosing(on ? p.name : null)} />}
                </div>
                {choosing === p.name && <Phases name={p.name} phases={p.works ? owned(p.name) : []} onChange={(may) => void let_in(p.name, may)} onRemove={() => { setChoosing(null); remove(p.name) }} />}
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
      <Face name={at.name} className="size-4" /><span className="max-w-24 truncate font-medium">{at.name}</span>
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
    <Tip label="Your picture" side="bottom"><label className="cursor-pointer rounded-full has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50"><input type="file" accept="image/*" aria-label="Your picture" className="sr-only" onChange={(e) => void choose(e)} /><Face name={guest!} /></label></Tip>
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
