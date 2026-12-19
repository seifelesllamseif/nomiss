import path from "node:path"
import { readFileSync } from "node:fs"
import { defineConfig, type Plugin } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { viteSingleFile } from "vite-plugin-singlefile"

const here = import.meta.dirname

// Dev only: fill in what view.mjs render() injects, from a real project
// (NOMISS_PROJECT=path, default examples/dotogether).
const sample = (): Plugin => ({
  name: "nomiss-sample",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use((req, _res, next) => { if (req.url === "/") req.url = "/view.html"; next() })
  },
  async transformIndexHtml(html) {
    const { build } = await import("../view.mjs")
    const dir = path.resolve(process.env.NOMISS_PROJECT ?? path.join(here, "../examples/dotogether"))
    return html.replace("/*DATA*/null", () => JSON.stringify(build(dir)).replace(/</g, "\\u003c"))
  },
  transform(code, id) {
    if (!id.endsWith(".css") || !code.includes("/*FONT*/")) return
    const font = readFileSync(path.join(here, "../fonts/inter-latin-wght-normal.woff2")).toString("base64")
    return code.replace("/*FONT*/", `data:font/woff2;base64,${font}`)
  },
})

export default defineConfig({
  root: here,
  plugins: [react(), tailwindcss(), viteSingleFile(), sample()],
  resolve: { alias: { "@": path.resolve(here, "src") } },
  build: { outDir: "../dist", emptyOutDir: false, rollupOptions: { input: path.resolve(here, "view.html") } },
})
