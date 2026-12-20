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

export function setTheme(next: Mode, origin?: Element | null) {
  finishRain()
  const apply = () => {
    mode = next
    try { localStorage.setItem(KEY, next) } catch {  }
    paint()
  }
  if (dark(next) === document.documentElement.classList.contains("dark")) apply()
  else rainTo(dark(next) ? "dark" : "light", apply, origin)
}
export const toggleTheme = (origin?: Element | null) => {
  finishRain()
  setTheme(document.documentElement.classList.contains("dark") ? "light" : "dark", origin)
}

export const useTheme = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => mode)

const sub = (l: () => void) => (listeners.add(l), () => { listeners.delete(l) })
export const useDark = () => useSyncExternalStore(sub, () => document.documentElement.classList.contains("dark"))
