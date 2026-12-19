import { createRoot } from "react-dom/client"
import { TooltipProvider } from "@/components/ui/tooltip"
import { App } from "@/app"
import "./index.css"

createRoot(document.getElementById("root")!).render(
  <TooltipProvider delay={400}>
    <App />
  </TooltipProvider>,
)
