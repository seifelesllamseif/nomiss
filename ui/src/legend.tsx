import { Star } from "@/icons"
import { StatusIcon } from "@/status"
import { STATUS, type Status } from "@/data"

const ITEMS: [Status, string][] = [
  ["done", "Decided, with evidence"], ["for-now", "An agent decided something for you, yours to change"], ["in-progress", "Started, not finished"], ["missed", "Not opened, in a phase already reached"],
  ["blocked", "Waiting on something else"], ["deferred", "Left for later or not needed, with a reason"], ["not-started", "Nothing decided here so far"], ["not-yet", "Waits until the project grows into it"], ["unwritten", "Has a name, but no guidance"],
]

export function StatusLegend() {
  return (
    <div className="grid gap-2.5">
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-x-5 gap-y-2 text-[13px] leading-4 [&_dd]:mt-0.5 [&_dd]:text-xs [&_dd]:leading-4">
        {ITEMS.map(([s, hint]) => (
          <div key={s} className="flex items-start gap-2">
            <StatusIcon status={s} className="mt-0.5" />
            <div><dt className="font-medium">{STATUS[s]}</dt><dd className="text-muted-foreground">{hint}</dd></div>
          </div>
        ))}
        <div className="flex items-start gap-2">
          <Star aria-hidden className="mt-0.5 size-4 shrink-0 fill-current" />
          <div><dt className="font-medium">Key step</dt><dd className="text-muted-foreground">Skipping it hurts users, their data or the money</dd></div>
        </div>
        <div className="flex items-start gap-2">
          <span aria-hidden className="hatched mt-0.5 size-4 shrink-0 rounded-sm border" />
          <div><dt className="font-medium">Striped phase</dt><dd className="text-muted-foreground">Skipped, or kept in another map</dd></div>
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
