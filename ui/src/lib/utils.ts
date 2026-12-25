export { cn } from "cn"

/** What this browser kept under a name, and nothing where that cannot be read. */
export const stored = (key: string) => { try { return JSON.parse(localStorage.getItem(key)!) ?? {} } catch { return {} } }

/** A line of the map as plain words. */
export const bare = (text: string) => text.replace(/\[([^[\]]+)\]\([^)\s]+\)/g, "$1").replace(/\*\*|==|`/g, "")
/** A note begins with the day it was taken, as 2026-12-23. */
export const stamped = (note: string) => `${new Date().toLocaleDateString("sv")}: ${note.trim()}`
/** 940, 184k or 1.2M tokens. */
export const tokens = (n: number) => `${n < 1e3 ? n : n < 999_500 ? `${Math.round(n / 1e3)}k` : `${(n / 1e6).toFixed(1)}M`} tokens`
/** 0:42, 12:05 or 1:02:09. */
export const clock = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)), two = (n: number) => String(n).padStart(2, "0"); return `${s < 3600 ? Math.floor(s / 60) : `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}`}:${two(s % 60)}` }
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

/** Two texts word by word: what both say (0), what only the old one says (-1) and what only the new one does (1). */
export function compare(old: string, now: string) {
  const cut = (text: string) => {
    const words: { text: string; word: string }[] = []
    // The space after a word goes with it.
    for (const { segment } of new Intl.Segmenter(undefined, { granularity: "word" }).segment(text)) if (words.length && !segment.trim()) words.at(-1)!.text += segment; else words.push({ text: segment, word: segment.trim() })
    return words
  }
  const a = cut(old), b = cut(now), least = Math.min(a.length, b.length), parts: { sign: number; text: string }[] = []
  const put = (sign: number, { text }: { text: string }) => { const last = parts.at(-1); if (last?.sign === sign) last.text += text; else parts.push({ sign, text }) }
  let head = 0, tail = 0, i = 0, j = 0
  while (head < least && a[head].word === b[head].word) head++
  while (tail < least - head && a.at(-1 - tail)!.word === b.at(-1 - tail)!.word) tail++
  const p = a.slice(head, a.length - tail), q = b.slice(head, b.length - tail)
  // How many words the two still have in common, from each place in the old one and each in the new one.
  // ponytail: a cell for every pair of words, fine for the few pages a step is.
  const both = Array.from({ length: p.length + 1 }, () => new Uint16Array(q.length + 1))
  for (let i = p.length; i--;) for (let j = q.length; j--;) both[i][j] = p[i].word === q[j].word ? both[i + 1][j + 1] + 1 : Math.max(both[i + 1][j], both[i][j + 1])
  b.slice(0, head).forEach((w) => put(0, w))
  while (i < p.length || j < q.length) {
    if (p[i]?.word === q[j]?.word) { put(0, q[j++]); i++ }
    else if (j === q.length || (i < p.length && both[i + 1][j] >= both[i][j + 1])) put(-1, p[i++])
    else put(1, q[j++])
  }
  b.slice(b.length - tail).forEach((w) => put(0, w))
  return parts
}
