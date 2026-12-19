// What the marks on the canvas mean. Shown on request (the help button), never always on.
import { StatusIcon } from "@/status"
import { STATUS, type Status } from "@/data"

const ITEMS: [Status, string][] = [
  ["done", "Decided, with evidence"], ["in-progress", "Started, not finished"], ["missed", "Not opened, in a phase already reached"],
  ["blocked", "Waiting on something else"], ["deferred", "Left for later, with a reason"], ["not-started", "Not started yet"], ["unwritten", "No guidance written yet"],
]

export function StatusLegend() {
  return (
    <div className="grid gap-2.5">
      <h2 className="text-xs font-medium text-muted-foreground">What the marks mean</h2>
      <dl className="grid grid-cols-2 gap-x-5 gap-y-2 text-[13px] leading-4 [&_dd]:mt-0.5 [&_dd]:text-xs [&_dd]:leading-4">
        {ITEMS.map(([s, hint]) => (
          <div key={s} className="flex items-start gap-2">
            <StatusIcon status={s} className="mt-0.5" />
            <div><dt className="font-medium">{STATUS[s]}</dt><dd className="text-muted-foreground">{hint}</dd></div>
          </div>
        ))}
        <div className="flex items-start gap-2">
          <span aria-hidden className="mt-1.5 ms-1 me-1 size-1.5 shrink-0 rounded-full bg-primary" />
          <div><dt className="font-medium">Key decision</dt><dd className="text-muted-foreground">Shapes the rest of the project</dd></div>
        </div>
        <div className="flex items-start gap-2">
          <span aria-hidden className="hatched mt-0.5 size-4 shrink-0 rounded-sm border" />
          <div><dt className="font-medium">Striped phase</dt><dd className="text-muted-foreground">Outside v1 of the blueprint</dd></div>
        </div>
        <div className="flex items-start gap-2">
          <svg aria-hidden className="mt-1.5 h-2 w-4 shrink-0 overflow-visible"><path d="M0 4H16" className="stroke-(--color-blue-500) stroke-2" /></svg>
          <div><dt className="font-medium">Solid line</dt><dd className="text-muted-foreground">Depends on, or needed by</dd></div>
        </div>
        <div className="flex items-start gap-2">
          <svg aria-hidden className="mt-1.5 h-2 w-4 shrink-0 overflow-visible"><path d="M0 4H16" strokeDasharray="4 3" className="stroke-(--color-blue-500) stroke-2" /></svg>
          <div><dt className="font-medium">Dashed line</dt><dd className="text-muted-foreground">Sends findings back to</dd></div>
        </div>
      </dl>
    </div>
  )
}
