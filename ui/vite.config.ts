import path from "node:path"
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { defineConfig, type Plugin } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import svgpath from "svgpath"
import { viteSingleFile } from "vite-plugin-singlefile"

const here = import.meta.dirname
const repo = path.resolve(here, "..")

const sample = (): Plugin => ({
  name: "nomiss-sample",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use((req, _res, next) => { if (req.url === "/") req.url = "/view.html"; next() })
  },
  transformIndexHtml(html) {
    const project = path.resolve(process.env.NOMISS_PROJECT ?? repo)
    const data = execFileSync("cargo", ["run", "--quiet", "--release", "--", "data", project], { cwd: repo, encoding: "utf8", maxBuffer: 256 << 20 })
    return html.replace("/*DATA*/null", () => data.trim().replace(/</g, "\\u003c"))
  },
  transform(code, id) {
    if (!id.endsWith(".css") || !code.includes("/*FONT*/")) return
    const font = readFileSync(path.join(here, "fonts/inter-latin-wght-normal.woff2")).toString("base64")
    return code.replace("/*FONT*/", `data:font/woff2;base64,${font}`)
  },
})

/** The brand icons are drawn 16 pixels high at most: a tenth of a unit is finer than a screen shows, and a tenth of the page lighter.
 *  What else each one carries (where it came from, its brand's rules, a whole SVG) the page never reads. */
const roundIcons = (): Plugin => ({
  name: "nomiss-icons",
  renderChunk: (code) => code.replace(/\bpath:\s*(["'`])(m[^"'`]+)\1/gi, (_, quote, d) => `path:${quote}${svgpath(d).rel().round(1)}${quote}`)
    .replace(/get svg\(\)\s*\{[^}]*this\.path[^}]*\},\s*/g, "")
    .replace(/,\s*(?:source|guidelines):\s*(["'`])https?:[^"'`]*\1/g, ""),
})

export default defineConfig({
  root: here,
  plugins: [react(), tailwindcss(), viteSingleFile(), roundIcons(), sample()],
  html: { cspNonce: "__NONCE__" },
  resolve: { alias: { "@": path.resolve(here, "src") } },
  build: { outDir: "dist", emptyOutDir: false, license: { fileName: "licenses.md" }, rollupOptions: { input: path.resolve(here, "view.html") } },
})
