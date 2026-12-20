import { useCallback, useEffect, useState } from "react"
import { DATA } from "@/data"

const HUES = [210, 260, 330, 20, 45, 150, 185]
export function avatar(name: string) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0]).join("").toUpperCase() || "?"
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const hue = HUES[h % HUES.length]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="hsl(${hue} 70% 82%)"/><text x="32" y="41" text-anchor="middle" font-family="system-ui,sans-serif" font-size="24" font-weight="600" fill="hsl(${hue} 45% 28%)">${initials.replace(/[<&]/g, "")}</text></svg>`
  return { src: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg), color: `hsl(${hue} 70% 82%)` }
}

const emails = new Map<string, string>()
for (const ph of DATA.phases) for (const s of ph.items) for (const v of s.history) if (v.author && v.email) emails.set(v.author, v.email)

const url = (email: string) => `https://avatars.githubusercontent.com/u/e?email=${encodeURIComponent(email)}&s=64`
const bytes = (email: string) => fetch(url(email)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
const same = (a: ArrayBuffer, b: ArrayBuffer) => {
  const x = new Uint8Array(a), y = new Uint8Array(b)
  return x.length === y.length && x.every((v, i) => v === y[i])
}

const github = new Map<string, string>()
const ready = DATA.project?.github && emails.size
  ? bytes("nobody@nomiss.invalid").then((none) => Promise.all([...emails].map(([name, email]) =>
      bytes(email).then((mine) => { if (!same(mine, none)) github.set(name, url(email)) }, () => {}))), () => {})
  : Promise.resolve()

export function useFaces() {
  const [found, setFound] = useState(github.size)
  useEffect(() => { ready.then(() => setFound(github.size)) }, [])
  return useCallback((name: string) => github.get(name) ?? avatar(name).src, [found])
}
