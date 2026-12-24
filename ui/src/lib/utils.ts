export { cn } from "cn"

/** What this browser kept under a name, and nothing where that cannot be read. */
export const stored = (key: string) => { try { return JSON.parse(localStorage.getItem(key)!) ?? {} } catch { return {} } }

/** A line of the map as plain words. */
export const bare = (text: string) => text.replace(/\[([^[\]]+)\]\([^)\s]+\)/g, "$1").replace(/\*\*|==|`/g, "")
/** A note begins with the day it was taken, as 2026-12-23. */
export const stamped = (note: string) => `${new Date().toLocaleDateString("sv")}: ${note.trim()}`
/** 940, 184k or 1.2M tokens. */
export const tokens = (n: number) => `${n < 1e3 ? n : n < 999_500 ? `${Math.round(n / 1e3)}k` : `${(n / 1e6).toFixed(1)}M`} tokens`
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`
