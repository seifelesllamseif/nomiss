// An export speaks the languages the person picks. An agent program of theirs says its lines there, each once: the server keeps them.
import { activity } from "@/agents"
import { CURRENT, P, at, derive, post, steps, type Phase, type Step } from "@/data"
import { modelsOf, type Program } from "@/run"
import { hasWords, languageOf, sayEach } from "@/lib/text"
import { stored } from "@/lib/utils"

const NAMES = new Intl.DisplayNames(["en"], { type: "language", fallback: "none" })
/** What a language is called, by its code; nothing where it is no code. */
export const called = (code: string) => { try { return NAMES.of(code) } catch { return undefined } }
/** A language by whatever a person calls it, in English or in itself: fr for French and for français. The agent knows the rest of them. */
export function codeOf(name: string) {
  if (called(name)) return Intl.getCanonicalLocales(name)[0]
  const az = [..."abcdefghijklmnopqrstuvwxyz"], asked = name.toLowerCase()
  return az.flatMap((a) => az.map((b) => a + b)).find((c) => called(c) && [called(c), new Intl.DisplayNames([c], { type: "language" }).of(c)].some((n) => n!.toLowerCase() === asked)) ?? name
}

let mine: string | undefined
derive(() => { mine = undefined })
/** The language the project writes in. In English nobody is asked anything. */
export const own = () => mine ??= languageOf(steps.map((s) => at(s, CURRENT)?.text.replace(/^---\n[\s\S]*?\n---\n/, "").replace(/^## .*$/gm, " ") ?? "").join("\n").slice(0, 60_000))

/** How the lines were said, by language. */
const words = new Map<string, Map<string, string>>()
/** Each line of the server's is a language, what was to be said, and how that is said there. Gives back what it was. */
function hear(line: string): unknown {
  let kept: unknown
  try { kept = JSON.parse(line) } catch { return } // one that was being written as nomiss ended
  if (!Array.isArray(kept) || kept.length !== 3 || !kept.every((x) => typeof x === "string")) return kept
  const [lang, text, said] = kept as string[]
  if (!words.has(lang)) words.set(lang, new Map())
  words.get(lang)!.set(text, said)
  return text.length
}
/** What the server has. Where it can keep nothing, what is here already stays. */
export const loadWords = async () => (await (await fetch("/words")).text()).split("\n").forEach(hear)

/** What this map was put into before. */
export const spoken = () => [...words.keys()]

/** The agents of this computer that can say them. */
export const translators = () => activity().programs.filter((p) => p.translates)
/** The one that does: the one picked last, else the likely one, else any. */
export const translator = (agent: string | null) => { const can = translators(); return can.find((p) => p.id === agent) ?? can.find((p) => p.id === activity().recommended) ?? can[0] }

// Which languages the exports of this map go out in, as the person said last; nothing until they did.
const OUT = "nomiss-out:" + P?.name
export const outOf = (): string[] | undefined => { const out = stored(OUT); return Array.isArray(out) ? out : undefined }
export const setOut = (out: string[]) => localStorage.setItem(OUT, JSON.stringify(out))

/** One of the languages. Without a `lang`, all is as it is on the map. */
export interface Tongue {
  lang?: string
  rtl: boolean
  /** A line of ours, with what goes into its {0} and {1}. */
  t: (line: string, ...put: (string | number)[]) => string
  /** Whatever the project wrote itself, Markdown too. */
  say: (text: string) => string
  name: (of: Phase | Step) => string
  dir: (text: string) => "rtl" | "ltr"
  day: (date: string | number) => string
  /** What was never said in it. Until then it stays as it is. */
  lack: Set<string>
}

const isRtl = (text: string) => /^\P{L}*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/u.test(text)
export const tongues = (out?: string[]): Tongue[] => (out?.length ? out : [undefined]).map((lang) => {
  const had = words.get(lang ?? ""), mine = own(), rtl = isRtl([...had?.values() ?? []].slice(0, 20).join(" ")), lack = new Set<string>()
  const said = (line: string) => !hasWords(line) ? line : had?.get(line) ?? (lack.add(line), line)
  const t: Tongue["t"] = (line, ...put) => (!lang || lang === "en" ? line : said(line)).replace(/\{(\d)\}/g, (_, n) => String(put[n]))
  const say = (text: string) => !lang || lang === mine ? text : sayEach(text, said)
  return {
    lang, rtl, t, say, lack,
    name: (of) => (of.mine ? say : t)(of.title),
    dir: (text) => (lang && lang !== mine ? rtl : isRtl(text)) ? "rtl" : "ltr",
    // With the digits of all other numbers here. A browser does not know every way Arabic is spoken.
    day: (date) => new Date(date).toLocaleDateString(lang && [navigator.languages.find((l) => l.split("-")[0] === lang) ?? lang, rtl && lang !== "en" ? "ar" : "en"].filter(called).map((l) => `${l}-u-nu-latn`), { day: "numeric", month: "short", year: "numeric" }),
  }
})
export const lacks = (says: Tongue[]) => says.some((on) => on.lack.size)

/** Has the agent say what these lack. What came stays, whatever becomes of the rest. `soon`: someone waits to see it. */
export async function translate(says: Tongue[], by: Program, soon: boolean, signal: AbortSignal, far: (share: number) => void) {
  const todo = says.filter((on) => on.lack.size).map(({ lang, lack }) => ({ lang: lang!, into: called(lang!) ?? lang!, lines: [...lack] })), all = todo.flatMap(({ lines }) => lines).join("").length
  const answer = await post("translate", { agent: by.id, model: modelsOf(by)[0], soon, todo }, signal)
  if (!answer.ok) throw new Error(await answer.text())
  // Each line comes as soon as it is said, and with them why it stopped, if it did.
  const reader = answer.body!.pipeThrough(new TextDecoderStream()).getReader()
  let done = 0, rest = "", why: string | undefined
  for (;;) {
    const { done: over, value = "" } = await reader.read()
    const lines = (rest + value).split("\n")
    rest = lines.pop()!
    for (const said of lines.map(hear)) if (typeof said === "string") why ??= said; else if (typeof said === "number") done += said
    far(done / all)
    if (over) break
  }
  if (why) throw new Error(why)
  if (todo.some(({ lang, lines }) => lines.some((line) => !words.get(lang)?.has(line)))) throw new Error("Some lines were not translated")
}
