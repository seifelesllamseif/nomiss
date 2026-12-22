import { PreviewCard as PreviewCardPrimitive } from "@base-ui/react/preview-card"

export const PreviewCard = PreviewCardPrimitive.Root
export const PreviewCardTrigger = PreviewCardPrimitive.Trigger

export function PreviewCardContent({ sideOffset, children }: { sideOffset: number; children: React.ReactNode }) {
  return (
    <PreviewCardPrimitive.Portal>
      {/* Clear of the bars at the top and the bottom of the page. */}
      <PreviewCardPrimitive.Positioner side="bottom" align="start" sideOffset={sideOffset} collisionPadding={{ top: 72, right: 12, bottom: 72, left: 12 }} className="isolate z-50">
        <PreviewCardPrimitive.Popup className="max-h-(--available-height) w-64 origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-xl bg-popover p-1.5 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 transition-[opacity,scale] duration-200 ease-spring data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:opacity-0 motion-safe:data-ending-style:scale-98 motion-safe:data-starting-style:scale-96">
          {children}
        </PreviewCardPrimitive.Popup>
      </PreviewCardPrimitive.Positioner>
    </PreviewCardPrimitive.Portal>
  )
}
