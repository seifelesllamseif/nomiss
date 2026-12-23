import { Ban, Circle, CircleAlert, CircleCheck, CircleDotDashed, CircleDashed, CircleEllipsis, CircleMinus, Contrast, FileWarning, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Status } from "@/data"

const ICON: Record<Status, [LucideIcon, string]> = {
  done: [CircleCheck, "text-success"],
  "for-now": [CircleDotDashed, "text-success"],
  "in-progress": [Contrast, "text-info [&>path]:fill-current"],
  missed: [CircleAlert, "text-warning"],
  blocked: [Ban, "text-destructive"],
  deferred: [CircleMinus, "text-muted-foreground"],
  "n/a": [CircleMinus, "text-muted-foreground"],
  "not-started": [CircleDashed, "text-muted-foreground"],
  "not-yet": [CircleEllipsis, "text-muted-foreground"],
  broken: [FileWarning, "text-destructive"],
  unwritten: [Circle, "text-muted-foreground/60"],
}

export function StatusIcon({ status, className }: { status: Status; className?: string }) {
  const [Icon, tone] = ICON[status]
  return <Icon aria-hidden className={cn("size-4 shrink-0", tone, className)} />
}
