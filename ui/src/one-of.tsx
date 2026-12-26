import { Fragment, useRef, useState } from "react"
import { ChevronDown } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

/** `head` stands apart from what is above it, and what is `under` it is set in. */
export interface Item { value: string; label: string; head?: boolean; under?: boolean }

/** The list opens where the one that is picked is, and in sight where the window scrolls. */
const inSight = (el: HTMLElement | null) => { const menu = el?.closest("[role=menu]"); if (menu) { menu.scrollTop = el!.offsetTop - menu.clientHeight / 2; menu.scrollIntoView({ block: "nearest" }) } }

/** One out of a list: a button that says which it is. The list opens in the window itself, in the place of what `data-lists` marks there (index.css): nothing opens over a window. */
export function OneOf({ label, before, said, list, value, onPick, className }: { /** What it is about, where that does not stand before it on the button. */ label?: string; before?: string; /** What the button says, where that is shorter than in the list. */ said?: string; list: Item[]; value: string; onPick: (value: string) => void; className?: string }) {
  const now = said ?? list.find((x) => x.value === value)?.label, button = useRef<HTMLButtonElement>(null), [at, setAt] = useState<Element | null>(null)
  return (
    <DropdownMenu onOpenChange={(open) => { if (open) setAt(button.current!.closest("[role=dialog]")!.querySelector("[data-lists]")) }}>
      <DropdownMenuTrigger ref={button} aria-label={label && `${label}: ${now}`} className={cn("flex h-9 max-w-full min-w-0 items-center gap-1.5 rounded-lg bg-muted ps-3 pe-2 text-sm whitespace-nowrap transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50", className)}>
        {before && <span className="shrink-0 text-muted-foreground">{before} </span>}<span className="min-w-0 truncate">{now}</span><ChevronDown className="ms-auto size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent container={at as HTMLElement} className="size-full max-h-none rounded-xl bg-muted/50 shadow-none ring-0">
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
