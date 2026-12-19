// The viewer's own settings, kept in this browser (localStorage). Nothing here
// touches the map or the blueprint.
import { useSyncExternalStore } from "react"

export type Background = "dots" | "noise" | "none"
export type Tone = "gray" | "blue" | "violet" | "green" | "orange"
export interface Prefs {
  background: Background
  flow: Tone // phase to phase
  links: Tone // a selected step's connections
  animate: "off" | "here" | "all" // arrows that move along their direction: none, at the project's phase, all
  minimap: boolean
}

export const TONES: Record<Tone, string> = {
  gray: "var(--color-neutral-400)", blue: "var(--color-blue-500)", violet: "var(--color-violet-500)",
  green: "var(--color-green-500)", orange: "var(--color-orange-500)",
}

const KEY = "nomiss-prefs"
const DEFAULTS: Prefs = { background: "dots", flow: "gray", links: "blue", animate: "here", minimap: true }
const listeners = new Set<() => void>()
let prefs: Prefs = (() => {
  try {
    const p = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }
    if (typeof p.animate === "boolean") p.animate = "here" // was an on/off switch
    return p
  } catch { return DEFAULTS }
})()

export function setPref<K extends keyof Prefs>(k: K, v: Prefs[K]) {
  prefs = { ...prefs, [k]: v }
  try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch { /* private mode: this tab only */ }
  listeners.forEach((l) => l())
}
export const usePrefs = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => prefs)
