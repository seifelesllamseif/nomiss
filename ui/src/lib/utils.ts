export { cn } from "cn"

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`
