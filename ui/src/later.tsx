import { useEffect, useRef, useState } from "react"
import { PencilLine } from "@/icons"
import { Button } from "@/components/ui/button"
import { stepName } from "@/agents"
import { Ask, Body, Card, Choices, Field, ROW, Wrong } from "@/ask"
import { reveal } from "@/canvas"
import { StatusIcon } from "@/status"
import { bare, cn, stamped } from "@/lib/utils"
import { canWrite, derive, steps, useMap, write, type Step } from "@/data"

/** What an agent decided without the person: its line in the step, what it says, and what it could be instead. */
interface Later { step: Step; line: string; what: string; could: string[] }
const of = (step: Step): Later[] => (step.forNow ?? []).filter(([line], i, all) => all.findIndex((l) => l[0] === line) === i).map(([line, what, could]) => ({ step, line, what: bare(what), could }))
export let later: Later[] = []
derive(() => { later = steps.flatMap(of) })

const KEEP = "Keep it"
/** Keeps it, or says what it should be: that is a task then, and the step is open again. */
function Settle({ item: { step, line, what, could }, inside, children }: { item: Later; inside?: boolean; children?: React.ReactNode }) {
  const [picked, setPicked] = useState<string[]>([]), [text, setText] = useState(""), [writing, setWriting] = useState(false), [why, setWhy] = useState("")
  const going = useRef(false)
  const settle = (to?: string) => {
    if (going.current) return
    going.current = true
    write("settle", { id: step.id, text: line, note: stamped(to ? `The user changed: ${what} To: ${to}` : `The user kept: ${what}`), to })
      .catch((e: Error) => { going.current = false; setPicked([]); setWhy(e.message) })
  }
  const pick = (id: string) => { if (going.current) return; setPicked([id]); setTimeout(() => settle(id === KEEP ? undefined : id), 180) }
  const list = [...new Set([KEEP, ...could.map(bare)])], other = "Something else"
  return <>
    {inside
      ? <div className="mt-2 flex flex-wrap gap-2">{[...list, ...(writing ? [] : [other])].map((id) => (
        <Button key={id} variant={picked.includes(id) ? "default" : "outline"} size="sm" onClick={() => (id === other ? setWriting(true) : pick(id))} className="h-auto min-h-8 max-w-full shrink py-1 text-start whitespace-normal wrap-anywhere"><span className="first-letter:uppercase">{id}</span></Button>
      ))}</div>
      : <Choices list={list.map((id) => ({ id, label: id }))} picked={picked} onPick={pick} />}
    {writing && <Field label="What it should be" action="Change" value={text} onChange={setText} onSend={() => settle(text.trim())} onAway={() => setWriting(false)} />}
    {!inside && <div className="flex flex-wrap items-center">
      {!writing && <button type="button" onClick={() => setWriting(true)} className={cn(ROW, "w-auto flex-[1_1_10rem]")}><span className="grid size-6 shrink-0 place-items-center text-muted-foreground"><PencilLine className="size-4" /></span>{other}</button>}
      {children}
    </div>}
    <Wrong>{why}</Wrong>
  </>
}

/** All of them, one at a time, above the toolbar. */
export function LookCard({ onOpen, onClose }: { onOpen: (id: string) => void; onClose: () => void }) {
  useMap()
  const [at, setAt] = useState(0)
  const i = Math.min(at, later.length - 1), item = later[i] as Later | undefined, id = item?.step.id
  useEffect(() => { if (id) reveal(id); else onClose() }, [id, onClose])
  if (!item) return null
  return (
    <Card escape label="Decided for you" icon={<StatusIcon status="for-now" />} at={i} of={later.length} onBack={i ? () => setAt(i - 1) : undefined} onClose={onClose}
      title={<button type="button" onClick={() => onOpen(item.step.id)} className="rounded-sm text-start font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">{stepName(item.step.id)}</button>}>
      <Body key={item.step.id + item.line}>
        <Ask>{item.what}</Ask>
        <Settle item={item}>{i < later.length - 1 && <Button variant="ghost" size="lg" onClick={() => setAt(i + 1)} className="ms-auto text-muted-foreground">Later</Button>}</Settle>
      </Body>
    </Card>
  )
}

/** Those of one step, in its dialog. */
export const ForNow = ({ step }: { step: Step }) => (
  <ul className="grid gap-6">
    {of(step).map((item) => (
      <li key={item.line}>
        <p className="text-[15px] leading-6 text-pretty wrap-anywhere">{item.what}</p>
        {canWrite && <Settle item={item} inside />}
      </li>
    ))}
  </ul>
)
