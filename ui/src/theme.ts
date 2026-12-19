// Light, dark or the system's: the .dark class on <html> (set before first
// paint by the script in view.html), kept in localStorage.
import { useSyncExternalStore } from "react"
import { finishRain, rainTo } from "@/rain"

export type Mode = "light" | "dark" | "system"
const KEY = "nomiss-theme"
const media = matchMedia("(prefers-color-scheme: dark)")
const listeners = new Set<() => void>()
const read = (): Mode => {
  try {
    const v = localStorage.getItem(KEY)
    return v === "light" || v === "dark" ? v : "system"
  } catch { return "system" }
}
let mode = read()

const dark = (m: Mode) => (m === "system" ? media.matches : m === "dark")
const paint = () => {
  document.documentElement.classList.toggle("dark", dark(mode))
  listeners.forEach((l) => l())
}
media.addEventListener("change", () => mode === "system" && paint())

// `origin`: what was clicked; a drop lands on it mid-shower.
export function setTheme(next: Mode, origin?: Element | null) {
  finishRain()
  const apply = () => {
    mode = next
    try { localStorage.setItem(KEY, next) } catch { /* private mode: this tab only */ }
    paint()
  }
  if (dark(next) === document.documentElement.classList.contains("dark")) apply()
  else rainTo(dark(next) ? "dark" : "light", apply, origin)
}
export const toggleTheme = (origin?: Element | null) => {
  finishRain() // a toggle during a rain toggles from where that rain was going
  setTheme(document.documentElement.classList.contains("dark") ? "light" : "dark", origin)
}

export const useTheme = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => mode)
// What is painted, for components that take theme="light" | "dark".
const sub = (l: () => void) => (listeners.add(l), () => { listeners.delete(l) })
export const useDark = () => useSyncExternalStore(sub, () => document.documentElement.classList.contains("dark"))
