// A label on hover for an icon-only button, with its keys when it has some.
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

export function Tip({ label, keys, side = "top", children }: { label: string; keys?: string[]; side?: "top" | "bottom"; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={side}>
        {label}
        {keys && <KbdGroup>{keys.map((k) => <Kbd key={k}>{k}</Kbd>)}</KbdGroup>}
      </TooltipContent>
    </Tooltip>
  )
}
