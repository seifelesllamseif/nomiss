import { useState } from "react"
import { Frame } from "@/icons"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { OneOf } from "@/one-of"
import { DATA, addPhase, canWrite, num, stage, write } from "@/data"

export const AddPhaseDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) => (
  <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
    <DialogContent className="rounded-2xl p-2 sm:max-w-xl"><NewPhase onClose={onClose} /></DialogContent>
  </Dialog>
)

function NewPhase({ onClose }: { onClose: () => void }) {
  const AFTER = DATA.phases.filter((p) => !p.mine)
  const [title, setTitle] = useState("")
  const [after, setAfter] = useState((stage ?? AFTER.at(-1)!).id)
  const [about, setAbout] = useState("")
  const [error, setError] = useState("")
  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    if (!canWrite) { addPhase(title.trim(), after, about.trim() || undefined); return onClose() }
    try { await write("phase", { title: title.trim(), after, about }); onClose() } catch (err) { setError((err as Error).message) }
  }
  return (
        <form onSubmit={add} className="grid">
          <DialogTitle className="flex min-h-8 items-center gap-2 ps-3 pe-10 text-[13px] leading-5 font-normal text-muted-foreground"><Frame aria-hidden className="size-4 shrink-0" />{canWrite ? "New phase" : "New phase, kept in this browser"}</DialogTitle>
          <div data-lists>
          <input aria-label="Name" value={title} onChange={(e) => { setTitle(e.target.value); setError("") }} placeholder="Phase name" maxLength={80} dir="auto" className="w-full bg-transparent px-3 pt-3 pb-1 text-xl font-medium outline-none placeholder:text-muted-foreground" />
          <textarea aria-label="What it is for" value={about} onChange={(e) => setAbout(e.target.value)} placeholder="What it is for" maxLength={2000} dir="auto" className="field-sizing-content max-h-[40dvh] min-h-49 w-full resize-none overscroll-contain bg-transparent px-3 py-1 text-base leading-6 outline-none placeholder:text-muted-foreground md:text-[15px]" />
          </div>
          {error && <p role="alert" className="px-3 py-1 text-destructive first-letter:uppercase">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2 p-1">
            <OneOf before="After" list={AFTER.map((p) => ({ value: p.id, label: `${num(p.num)} ${p.title}` }))} value={after} onPick={setAfter} />
            <Button type="submit" size="lg" disabled={!title.trim()} className="ms-auto px-3.5">Add phase</Button>
          </div>
        </form>
  )
}
