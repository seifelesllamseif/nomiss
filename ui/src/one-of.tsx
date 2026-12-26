import { Fragment } from "react"
import { ChevronDown } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

/** `head` stands apart from what is above it, and what is `under` it is set in. */
export interface Item { value: string; label: string; head?: boolean; under?: boolean }

/** The list opens where the one that is picked is. */
const inSight = (el: HTMLElement | null) => { const menu = el?.closest("[role=menu]"); if (menu) menu.scrollTop = el!.offsetTop - menu.clientHeight / 2 }

/** One out of a list: a button that says which it is, and the menu that the bars have. */
export function OneOf({ label, before, said, list, value, onPick, className }: { /** What it is about, where that does not stand before it on the button. */ label?: string; before?: string; /** What the button says, where that is shorter than in the list. */ said?: string; list: Item[]; value: string; onPick: (value: string) => void; className?: string }) {
  const now = said ?? list.find((x) => x.value === value)?.label
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={label && `${label}: ${now}`} className={cn("flex h-9 max-w-full min-w-0 items-center gap-1.5 rounded-lg bg-muted ps-3 pe-2 text-sm whitespace-nowrap transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50", className)}>
        {before && <span className="shrink-0 text-muted-foreground">{before} </span>}<span className="min-w-0 truncate">{now}</span><ChevronDown className="ms-auto size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      {/* No glass: what it opens over is often a picture. */}
      <DropdownMenuContent sideOffset={4} className="max-h-80 bg-(--popover) w-max max-w-[calc(100vw-2rem)] min-w-(--anchor-width)">
        <DropdownMenuRadioGroup value={value} onValueChange={onPick}>
          {list.map((x) => (
            <Fragment key={x.value}>
              {x.head && <DropdownMenuSeparator />}
              <DropdownMenuRadioItem ref={x.value === value ? inSight : undefined} value={x.value} closeOnClick className={cn(x.head && "font-medium", x.under && "pl-6")}>{x.label}</DropdownMenuRadioItem>
            </Fragment>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
