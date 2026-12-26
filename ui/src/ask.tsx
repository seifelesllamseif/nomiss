import { useEffect, useRef, useState } from "react"
import { Check, ChevronLeft, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { grows, smooth, swaps } from "@/motion"
import { play } from "@/sound"

/** The one card above the toolbar: what an agent asks or did, or which steps fit. */
export function Card({ label, icon, title, at = 0, of = 1, escape, aside, onBack, onClose, children, ...rest }: {
  label: string
  icon: React.ReactNode
  title: React.ReactNode
  /** Which question this is, of how many. */
  at?: number
  of?: number
  /** The person opened it: Escape closes it, and gives the focus back. */
  escape?: boolean
  /** Before the buttons at its end. */
  aside?: React.ReactNode
  onBack?: () => void
  onClose?: () => void
  children?: React.ReactNode
  "data-hold"?: boolean
}) {
  const close = useRef(onClose), from = useRef(document.activeElement)
  close.current = onClose
  useEffect(() => {
    if (!escape) return
    const key = (e: KeyboardEvent) => {
      // A field goes away by itself, and leaves the card.
      if (e.key !== "Escape" || e.target instanceof Element && e.target.closest("textarea") || document.querySelector("[role=dialog], [role=menu]")) return
      e.stopImmediatePropagation()
      close.current?.()
      if (from.current instanceof HTMLElement) from.current.focus()
    }
    addEventListener("keydown", key, true)
    return () => removeEventListener("keydown", key, true)
  }, [escape])
  return (
    <section ref={smooth} aria-label={label} aria-live="polite" {...rest} className="card-in mb-2 flex overflow-clip max-h-[min(38rem,calc(100dvh-9rem))] w-[min(34rem,var(--room))] flex-col gap-1 rounded-2xl border bg-popover p-2 text-popover-foreground shadow-lg">
      <header className="flex min-h-8 shrink-0 items-center gap-3 ps-2 text-[13px] leading-5 text-muted-foreground">
        <span className="grid size-6 shrink-0 place-items-center [&_svg]:size-4">{icon}</span>
        <p className="min-w-0 flex-1 text-pretty wrap-anywhere">{title}</p>
        <span className="flex shrink-0 items-center gap-1">
          {aside}
          {onBack && <Button variant="ghost" size="icon-sm" aria-label="The question before" onClick={onBack}><ChevronLeft /></Button>}
          {of > 1 && <span className={cn("tabular-nums", !onClose && "pe-2")}>{at + 1} of {of}</span>}
          {onClose && <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}><X /></Button>}
        </span>
      </header>
      {children}
    </section>
  )
}

/** The part of the card that scrolls, so that its header and its buttons stay in reach. */
export const Body = ({ children }: { children: React.ReactNode }) => <div className="grid min-h-0 grid-cols-1 overflow-y-auto overscroll-contain">{children}</div>

export const Ask = ({ children, many }: { children: React.ReactNode; many?: boolean }) => (
  <h2 className="agent-strip-text px-2 pt-0.5 pb-2 text-[15px] leading-6 font-medium text-pretty">{children}{many && <span className="font-normal text-muted-foreground"> More than one can be true.</span>}</h2>
)

export const ROW = "group/row flex min-h-10 w-full items-start gap-3 rounded-lg p-2 text-start leading-6 transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset pointer-coarse:py-2.5"
const MARK = "grid size-6 shrink-0 place-items-center rounded-md border text-xs text-muted-foreground tabular-nums transition-colors group-aria-pressed/row:border-primary group-aria-pressed/row:bg-primary group-aria-pressed/row:text-primary-foreground [&_svg]:size-3.5"

interface Choice { id: string; label: string; note?: string }

/** Answers to pick from, by pointer or by the number they show. A long list goes in columns, without numbers. */
export function Choices({ list, picked = [], columns, focus, onPoint, onPick }: { list: Choice[]; picked?: string[]; columns?: boolean; focus?: boolean; /** The one someone is about to pick. */ onPoint?: (id: string) => void; onPick: (id: string) => void }) {
  // One tap can start an agent: the second click of a double one, however slow (its `detail` is 2), or a key held down,
  // is no answer to what has just come up.
  const [since] = useState(() => performance.now())
  const pick = (id: string) => { if (performance.now() - since < 300) return; play("pick", list.findIndex((c) => c.id === id)); onPick(id) }
  useEffect(() => {
    if (columns) return
    const key = (e: KeyboardEvent) => {
      const choice = /^[1-9]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat ? list[Number(e.key) - 1] : undefined
      if (choice && !(e.target instanceof Element && e.target.closest("input, textarea")) && !document.querySelector("[role=dialog], [role=menu]")) pick(choice.id)
    }
    addEventListener("keydown", key)
    return () => removeEventListener("keydown", key)
  })
  return (
    <ul onKeyDown={(e) => { if (e.repeat && e.key === "Enter") e.preventDefault() }} className={cn("agent-strip-text grid", columns ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-1")}>
      {list.map(({ id, label, note }, i) => (
        <li key={id} onFocus={() => onPoint?.(id)} onPointerEnter={(e) => e.pointerType !== "touch" && onPoint?.(id)}>
          <button type="button" autoFocus={focus && !i} aria-pressed={picked.includes(id)} onClick={(e) => e.detail < 2 && pick(id)} className={cn(ROW, columns && "gap-2.5 leading-5")}>
            <span aria-hidden className={cn(MARK, columns && "size-5 border-muted-foreground/60")}>{picked.includes(id) ? <Check /> : !columns && i + 1}</span>
            <span className="min-w-0 wrap-anywhere first-letter:uppercase">{label}{note && <span className="text-muted-foreground"> {note}</span>}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/** The person's own words: Enter sends them, Escape puts the field away. */
export function Field({ label, action = "Send", value, focus = true, onChange, onSend, onAway }: {
  label: string; action?: string; value: string; focus?: boolean; onChange: (text: string) => void; onSend: () => void; onAway?: () => void
}) {
  return (
    <form ref={swaps} className="flex min-w-0 flex-[1_1_10rem] items-end gap-2 p-1" onSubmit={(e) => { e.preventDefault(); if (value.trim()) onSend() }}>
      <Textarea aria-label={label} placeholder={label} autoFocus={focus} rows={1} value={value} onChange={(e) => onChange(e.target.value)} maxLength={4000} dir="auto" className="max-h-40 min-h-9 min-w-0 resize-none overscroll-contain"
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form!.requestSubmit() }
          if (e.key === "Escape" && onAway) { e.stopPropagation(); onAway() }
        }} />
      <Button type="submit" size="lg" disabled={!value.trim()} className="px-3.5">{action}</Button>
    </form>
  )
}

/** A button that asks for words. It stays, and sends them: the field comes out from behind it, and goes back there. */
export function Say({ name, label, action = "Send", icon, className, onSend }: {
  name: string; /** What the field is for. */ label: string; action?: string; icon?: React.ReactNode; className?: string; /** Says whether it was taken. */ onSend: (text: string) => Promise<boolean>
}) {
  const [text, setText] = useState(""), [open, setOpen] = useState(false), field = useRef<HTMLTextAreaElement>(null), button = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (open) { field.current!.style.minWidth = ""; field.current!.focus({ preventScroll: true }) } }, [open])
  useEffect(() => grows(button.current), [])
  // As it goes, its words stay in the lines they are in: narrower, they would take more of them, and push the page down.
  const away = () => { field.current!.style.minWidth = field.current!.offsetWidth + "px"; setOpen(false) }
  // Put away at once, so a second Enter does not send it twice. Words that were not taken are there again.
  const send = async () => { play("down"); away(); if (await onSend(text.trim())) setText(""); else setOpen(true) }
  return (
    <div className={cn("flex min-w-0 items-end gap-2", className)}>
      <div inert={!open} className={cn("-m-1 min-w-0 shrink basis-0 overflow-hidden p-1 transition-[flex-grow,max-height,margin,opacity] duration-280 ease-spring motion-reduce:transition-none", open ? "max-h-42 grow" : "-me-3 max-h-10 grow-0 opacity-0")}>
        <Textarea ref={field} aria-label={label} placeholder={label} rows={1} value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} dir="auto" className="max-h-40 min-h-8 min-w-40 resize-none overscroll-contain py-[3px] leading-6"
          // Nothing written, and the person is at something else: it goes back by itself. Not where they only look at another window.
          onBlur={(e) => { if (!text.trim() && document.activeElement !== e.currentTarget) away() }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (text.trim()) void send() }
            if (e.key === "Escape") { e.stopPropagation(); play("down"); button.current!.focus(); away() }
          }} />
      </div>
      <Button ref={button} type="button" variant="outline" disabled={open && !text.trim()} onClick={() => { if (open) void send(); else { play("up"); setOpen(true) } }} className="relative justify-start overflow-clip">{icon}<span key={String(open)} ref={swaps}>{open ? action : name}</span></Button>
    </div>
  )
}

/** The card's last line: quiet ways out at the start, the one thing to do at the end. */
export const Foot = ({ children }: { children: React.ReactNode }) => <div ref={swaps} className="flex shrink-0 flex-wrap items-center gap-2 p-1">{children}</div>

export const Wrong = ({ children }: { children: React.ReactNode }) => (children ? <p role="alert" className="px-2 py-1 text-destructive first-letter:uppercase">{children}</p> : null)
