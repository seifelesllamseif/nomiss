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

// A GitHub avatar for authors whose commits use a GitHub no-reply address: the page has only
// their username, never an email. Everyone else gets initials.
const github = new Map<string, string>()
if (DATA.project?.github) for (const ph of DATA.phases) for (const s of ph.items) for (const v of s.history)
  if (v.author && v.login) github.set(v.author, `https://avatars.githubusercontent.com/${encodeURIComponent(v.login)}?s=64`)

export const face = (name: string) => github.get(name) ?? avatar(name).src
