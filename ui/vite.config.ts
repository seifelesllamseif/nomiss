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

type P = [number, number]
/** How fine the grid of a drawing is, for each of its 24 units: src/stack.tsx draws it on that. At 5 the icons are 1% off their own, the worst 4%,
 *  as large as they are drawn. Ten gave 0.6% and as much for the worst, and 3 KB more. */
const GRID = 5
/** A drawing on that grid. A curve that is all but straight is a line there, and lines that go on the same way are one. */
const lean = (d: string) => {
  const path = svgpath(d).unshort().unarc().scale(GRID).abs().round(0), out: typeof path.segments = []
  let from: P = [0, 0], run: P[] = []
  const near = ([x, y]: P, [a, b]: P, [c, e]: P) => { const w = c - a, h = e - b, t = Math.max(0, Math.min(1, ((x - a) * w + (y - b) * h) / (w * w + h * h || 1))); return Math.hypot(x - a - t * w, y - b - t * h) < 0.18 * GRID }
  const end = () => { if (run.length) out.push(["L", ...run.at(-1)!]); run = [] }
  path.iterate((s, _, x, y) => {
    const [c, ...n] = s as [string, ...number[]], to: P = c === "H" ? [n[0], y] : c === "V" ? [x, n[0]] : [n.at(-2)!, n.at(-1)!]
    if (!"HLV".includes(c) && !(c === "C" && near([n[0], n[1]], [x, y], to) && near([n[2], n[3]], [x, y], to))) { end(); out.push(s); return }
    if (!run.every((p) => near(p, from, to))) end()
    if (!run.length) from = [x, y]
    run.push(to)
  })
  end()
  path.segments = out
  return path.rel()
}

/** The brand icons are drawn 16 pixels high at most, where nobody can tell a lean one from its own.
 *  What else each one carries (where it came from, its brand's rules, a whole SVG) the page never reads. */
const leanIcons = (): Plugin => ({
  name: "nomiss-icons",
  renderChunk: (code) => code.replace(/\bpath:\s*(["'`])(m[^"'`]+)\1/gi, (_, quote, d) => `path:${quote}${lean(d)}${quote}`)
    .replace(/get svg\(\)\s*\{[^}]*this\.path[^}]*\},\s*/g, "")
    .replace(/,\s*(?:source|guidelines):\s*(["'`])https?:[^"'`]*\1/g, ""),
})

export default defineConfig({
  root: here,
  plugins: [react(), tailwindcss(), viteSingleFile(), leanIcons(), sample()],
  html: { cspNonce: "__NONCE__" },
  resolve: { alias: { "@": path.resolve(here, "src") } },
  build: { outDir: "dist", emptyOutDir: false, license: { fileName: "licenses.md" }, rollupOptions: { input: path.resolve(here, "view.html") } },
})
