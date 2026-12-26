import { createRoot } from "react-dom/client"
import { TooltipProvider } from "@/components/ui/tooltip"
import { App } from "@/app"
import { P } from "@/data"
import "./index.css"
import "./glass"

// A key an input method takes, to write a word in Japanese or Chinese, is its own: Enter there sends nothing yet. Safari says so by the number alone.
addEventListener("keydown", (e) => { if (e.isComposing || e.keyCode === 229) e.stopImmediatePropagation() }, true)

const icon = document.querySelector<HTMLLinkElement>("link[rel=icon]")!.href
const manifest = {
  name: P ? `${P.name}: nomiss` : "nomiss",
  short_name: P?.name ?? "nomiss",
  display: "standalone",
  background_color: "#0a0a0a",
  theme_color: "#0a0a0a",
  icons: [{ src: icon, sizes: "any", type: "image/svg+xml" }],
}
document.head.append(Object.assign(document.createElement("link"), { rel: "manifest", href: "data:application/manifest+json," + encodeURIComponent(JSON.stringify(manifest)) }))

createRoot(document.getElementById("root")!).render(
  <TooltipProvider delay={400}>
    <App />
  </TooltipProvider>,
)
