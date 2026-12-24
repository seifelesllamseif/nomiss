// What a text of the map is made of, for what goes out of it: its language, and its pieces.

// What tells a language: letters few others have, or its script, with how much of a text they are at least.
const LETTERS: [lang: string, letters: string, share: number][] = [["ur", "ٹڈڑںے", 0.02], ["fa", "پچژگ", 0.01], ["uk", "іїєґ", 0.01], ["ru", "ыэ", 0.01], ["ja", "\\p{Script=Hiragana}", 0.1],
  ...([["ar", "Arabic"], ["zh", "Han"], ["ko", "Hangul"], ["he", "Hebrew"], ["el", "Greek"], ["hi", "Devanagari"], ["th", "Thai"]] as const).map(([lang, script]) => [lang, `\\p{Script=${script}}`, 0.3] as [string, string, number])]
// Or the twenty words it says most. Neighbours share many of theirs, so the one with the most of them wins, and English where two have as many.
const MOST = {
  en: "the of and to a in is it for on with be or not are this that as by do", de: "der die und in den von zu das mit sich des auf für ist im dem nicht ein eine wird",
  fr: "de la le et les des en un du une que est pour qui dans par sur au pas plus", es: "de la que el en y a los se del las un por con no una su para es al",
  pt: "de a o que e do da em um para com não uma os no se na por mais as", it: "di che è e la il un a per in una sono non con si da le del della dei",
  nl: "de en van het een in is dat op te zijn met voor niet aan er om ook als wordt", pl: "w i z na nie się do jest to że od za o po dla jak przez są lub jako",
  tr: "ve bir bu için ile da de olarak çok daha gibi olan en her ne ama kadar değil sonra var", id: "yang dan di untuk dengan dari pada ini itu tidak akan ke adalah dalam atau oleh sebagai juga bisa ada",
  sv: "och i att det som en på är av för med till den har de inte om ett men vi", da: "og i at det er en til på som for af med den de ikke der har et om vi",
  no: "og i det er på til som en å for av at har med de ikke den om et vi", fi: "ja on ei se että en ovat oli kun mutta tai kuin joka hän niin myös sen sekä ole voi",
  cs: "a v se na je že s z do to o i pro by ale jako za od k po", ro: "de și în a la cu pe că nu o un din este se care mai pentru sau fi au",
  hu: "a az és hogy nem is egy van meg ez de csak már ha még el vagy kell lesz mint", vi: "và của là có không được cho một các trong để với khi này những người đã từ như thì",
}
/** Code, links and names of files. In a language without spaces, words stand right beside them. */
const FILES = /`[^`]*`|[\w~@:-]*[./#][\w./@:?=&%#+~-]+/g

/** The language a text is written in. English where it does not show, as the map itself is. */
export function languageOf(text: string) {
  const said = text.replace(FILES, " ").toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [], letters = said.join("")
  const script = LETTERS.find(([, of, share]) => (letters.match(new RegExp(`[${of}]`, "gu"))?.length ?? 0) > letters.length * share)
  const [[best, most]] = Object.entries(MOST).map(([lang, words]) => { const its = new Set(words.split(" ")); return [lang, said.filter((word) => its.has(word)).length] as const }).sort((a, b) => b[1] - a[1])
  return script?.[0] ?? (most > said.length * 0.12 ? best : "en")
}

/** Whether a line holds a word, and not only code, links or names of files. */
export const hasWords = (line: string) => /\p{L}/u.test(line.replace(FILES, ""))

/** Code in lines of its own, up to where it ends, or to the end of the text. */
const CODE = /^[ \t]*(?:```[^`\n]*\n[\s\S]*?(?:^[ \t]*```|(?![\s\S]))|~~~.*\n[\s\S]*?(?:^[ \t]*~~~|(?![\s\S])))/m
export const isCode = (block: string) => /^\s*(```|~~~)/.test(block)
/** What stands between two pieces of a text, and is the same in each language. */
const BETWEEN = new RegExp(`(${[
  CODE, /<!--[\s\S]*?-->/, /\n\s*\n/,
  /(?<=^[ \t]*(?:#+ |\|).*)\n/, // the end of a heading, and of a row
  /(?<=^(?!(?:[-*+]|\d+[.)]) )\S.*\n[ \t]*\n)(?:(?: {4}|\t).*(?:\n|(?![\s\S])))+/, // code by its indent, which below an item is more of that
  /^[ \t]*[-=*_]{3,}[ \t]*$/, // a line across
  /^[ \t]*(?:#+ |(?:[-*+]|\d+[.)]) (?:\[[ xX]\] )?|(?:> ?)+|(?=\|))/, // the sign a heading, an item, a quote or a row starts with
].map((one) => one.source).join("|")})`, "m")
/** The text with each of its pieces as `said` has it: one that goes on in the next line is one. */
export const sayEach = (text: string, said: (line: string) => string) => text.split(BETWEEN).map((bit, i) => i % 2 ? bit : bit.replace(/\S[\s\S]*\S|\S/, (line) => said(line.replace(/\s*\n\s*/g, " ")))).join("")

/** Its blocks: a heading and a table stand apart from what is right above and below them. */
export const blocks = (text: string) => text.split(new RegExp(`(${CODE.source})`, "m")).flatMap((bit, i) => i % 2 ? bit : bit.split(/\n\s*\n|(?<=^#+ .*)\n|(?<=^\|.*)\n(?!\|)|(?<!^\|.*)\n(?=\|)/m)).map((block) => block.trim()).filter(Boolean)
/** The items of a list, and first what stands right above it. */
export const bullets = (block: string) => isCode(block) ? [block] : block.split(/\n(?=(?:[-*+]|\d+[.)]) )/)
/** What stands before the first heading of a step, and then each heading and what is below it, in turn. In code there is none. */
export function sections(text: string) {
  const all = [""]
  text.split(new RegExp(`(${CODE.source})|^## (.+)$`, "m")).forEach((bit, i) => { if (i % 3 === 2 && bit) all.push(bit.trim(), ""); else all[all.length - 1] += bit ?? "" })
  return all
}
