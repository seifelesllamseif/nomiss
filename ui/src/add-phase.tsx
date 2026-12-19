// Add a phase of the project's own: a name, where it sits, what it is for.
// Under `nomiss serve` it is written into the map, so the agent sees it;
// in a static page it stays in this browser.
import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DATA, addPhase, canWrite, num, stage, write } from "@/data"

// After a blueprint phase only: the map places its own phases by those.
const AFTER = DATA.phases.filter((p) => !p.mine)

export function AddPhaseDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [title, setTitle] = useState("")
  const [after, setAfter] = useState((stage ?? AFTER.at(-1)!).id)
  const [about, setAbout] = useState("")
  const [error, setError] = useState("")
  const items = AFTER.map((p) => ({ value: p.id, label: `${num(p.num)} ${p.title}` }))
  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    if (!canWrite) return addPhase(title.trim(), after, about.trim() || undefined)
    try { await write("phase", { title: title.trim(), after, about }) } catch (err) { setError((err as Error).message) }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <form onSubmit={add} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>Add a phase</DialogTitle>
            <DialogDescription>{canWrite ? "Written into the map, so your agent sees it." : "Kept in this browser."}</DialogDescription>
          </DialogHeader>
          <label className="grid gap-2 text-sm font-medium">
            Name
            <Input autoFocus value={title} onChange={(e) => { setTitle(e.target.value); setError("") }} placeholder="Data migration" maxLength={80} dir="auto" />
          </label>
          <div className="grid gap-2 text-sm font-medium">
            <span id="after-label">Comes after</span>
            <Select items={items} value={after} onValueChange={(v) => v && setAfter(v as string)}>
              <SelectTrigger aria-labelledby="after-label" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-80">{items.map((x) => <SelectItem key={x.value} value={x.value}>{x.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <label className="grid gap-2 text-sm font-medium">
            What it is for
            <Textarea value={about} onChange={(e) => setAbout(e.target.value)} rows={3} maxLength={2000} dir="auto" className="resize-none" />
          </label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={!title.trim()}>Add phase</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
