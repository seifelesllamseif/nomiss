// An export speaks the languages the person picks. An agent program of theirs says its lines there, each once: the server keeps them.
import { activity } from "@/agents"
import { CURRENT, P, at, derive, steps, write, type Phase, type Step } from "@/data"
import { modelsOf, type Program } from "@/run"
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

// What tells a language: letters few others have, or its script, with how much of a text they are at least, or the words it says most.
const LETTERS: [lang: string, letters: string, share: number][] = [["ur", "ٹڈڑںے", 0.02], ["fa", "پچژگ", 0.01], ["uk", "іїєґ", 0.01], ["ru", "ыэ", 0.01], ["ja", "\\p{Script=Hiragana}", 0.1],
  ...([["ar", "Arabic"], ["zh", "Han"], ["ko", "Hangul"], ["he", "Hebrew"], ["el", "Greek"], ["hi", "Devanagari"], ["th", "Thai"]] as const).map(([lang, script]) => [lang, `\\p{Script=${script}}`, 0.3] as [string, string, number])]
const MOST = {
  de: "und die der das ist nicht mit für ein auf wird", fr: "le les des et est une pour dans pas qui du", es: "el los las y es una con para por se del", pt: "o os e é um uma com não do da em",
  it: "il che di è non per una con sono dei della", nl: "het een van niet voor met zijn wordt dat ook", pl: "w nie się na jest z do że to są", tr: "ve bir bu için ile değil olarak da de her",
  id: "yang dan untuk tidak dengan itu ini dari pada akan", sv: "och att det en är inte som för av den på", vi: "và của là không cho được các một có trong",
}
let mine: string | undefined
derive(() => { mine = undefined })
/** The language the project writes in. English where it does not show, as the map itself is: then nobody is asked anything. */
export const own = () => mine ??= read()
function read() {
  const text = steps.map((s) => at(s, CURRENT)?.text.replace(/^---\n[\s\S]*?\n---\n/, "") ?? "").join("\n").replace(/^## .*$|`[^`]*`|\S*[./#]\S+/gm, " ").slice(0, 30_000)
  const said = text.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [], letters = said.join("")
  const script = LETTERS.find(([, of, share]) => (letters.match(new RegExp(`[${of}]`, "gu"))?.length ?? 0) > letters.length * share)
  return script?.[0] ?? Object.entries(MOST).find(([, most]) => said.filter((word) => most.split(" ").includes(word)).length > said.length * 0.12)?.[0] ?? "en"
}

/** How the lines were said, by language. */
let words = new Map<string, Map<string, string>>()
export const loadWords = async () => { words = new Map(Object.entries(await (await fetch("/words")).json() as Record<string, Record<string, string>>).map(([lang, said]) => [lang, new Map(Object.entries(said))])) }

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
/** What stands between two pieces of a text, and is the same in each language: code, comments, blank lines, and the sign an item, a heading or a row starts with. */
const BETWEEN = /(```[\s\S]*?(?:```|$)|<!--[\s\S]*?-->|\n\s*\n|^[ \t]*(?:#+ |(?:[-*]|\d+\.) (?:\[[ xX]\] )?|(?=\|)))/m
/** Whether a line holds a word, and not only code, links or names of files. */
const hasWords = (line: string) => /\p{L}/u.test(line.replace(/`[^`]*`|\S*[./]\S+/g, ""))

export const tongues = (out?: string[]): Tongue[] => (out?.length ? out : [undefined]).map((lang) => {
  const had = words.get(lang ?? ""), mine = own(), rtl = isRtl([...had?.values() ?? []].slice(0, 20).join(" ")), lack = new Set<string>()
  const said = (line: string) => !hasWords(line) ? line : had?.get(line) ?? (lack.add(line), line)
  const t: Tongue["t"] = (line, ...put) => (!lang || lang === "en" ? line : said(line)).replace(/\{(\d)\}/g, (_, n) => String(put[n]))
  const say = (text: string) => !lang || lang === mine ? text : text.split(BETWEEN).map((bit, i) => i % 2 ? bit : bit.replace(/\S[\s\S]*\S|\S/, (line) => said(line.replace(/\s*\n\s*/g, " ")))).join("")
  return {
    lang, rtl, t, say, lack,
    name: (of) => (of.mine ? say : t)(of.title),
    dir: (text) => (lang && lang !== mine ? rtl : isRtl(text)) ? "rtl" : "ltr",
    // With the digits of all other numbers here. A browser does not know every way Arabic is spoken.
    day: (date) => new Date(date).toLocaleDateString(lang && [navigator.languages.find((l) => l.split("-")[0] === lang) ?? lang, rtl && lang !== "en" ? "ar" : "en"].filter(called).map((l) => `${l}-u-nu-latn`), { day: "numeric", month: "short", year: "numeric" }),
  }
})
export const lacks = (says: Tongue[]) => says.some((on) => on.lack.size)

/** Has the agent say what these lack, a few batches at the same time. What came stays, whatever becomes of the rest. `soon`: someone waits to see it. */
export async function translate(says: Tongue[], by: Program, soon: boolean, signal: AbortSignal, far: (share: number) => void) {
  const most = by.translates![soon ? 0 : 1], todo: { lang: string; lines: string[] }[] = [], long = (lines: string[]) => lines.reduce((n, line) => n + line.length, 0)
  for (const { lang, lack } of says) {
    let lines: string[] | undefined
    for (const line of lack) { if (!lines || long(lines) + line.length > most) todo.push({ lang: lang!, lines: lines = [] }); lines.push(line) }
  }
  const all = todo.reduce((n, { lines }) => n + long(lines), 0)
  let done = 0, lost = false
  const work = async () => {
    for (let job; (job = todo.shift());) {
      const { lang, lines } = job, said: (string | null)[] = JSON.parse(await write("translate", { agent: by.id, model: modelsOf(by)[0], lang, into: called(lang) ?? lang, lines }, signal))
      if (!words.has(lang)) words.set(lang, new Map())
      lines.forEach((line, i) => { if (said[i]) words.get(lang)!.set(line, said[i]); else lost = true })
      far((done += long(lines)) / all)
    }
  }
  try { await Promise.all([0, 1, 2, 3].map(work)) } finally { todo.length = 0 }
  if (lost) throw new Error("Some lines were not translated")
}
