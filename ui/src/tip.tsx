import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/** A tooltip. `offset` defaults to clearing the 48px bars its buttons sit in; pass a small one inside a dialog. */
export function Tip({ label, keys, side = "top", offset, children }: { label: string; keys?: string[]; side?: "top" | "bottom"; offset?: number; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={side} sideOffset={offset}>
        {label}
        {keys && <KbdGroup>{keys.map((k) => <Kbd key={k}>{k}</Kbd>)}</KbdGroup>}
      </TooltipContent>
    </Tooltip>
  )
}
