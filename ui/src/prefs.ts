import { useSyncExternalStore } from "react"
import { stored } from "@/lib/utils"

export type Background = "dots" | "noise" | "none"
export type Tone = "gray" | "blue" | "violet" | "green" | "orange"
export type Sounds = "classic" | "soft" | "retro" | "wood"
export interface Prefs {
  /** Of the boxes and the icons together. */
  corners: "round" | "sharp"
  background: Background
  flow: Tone
  links: Tone
  animate: "off" | "here" | "all"
  /** Bars, panels and menus let the map show through, as much as `solid` leaves. */
  glass: boolean
  solid: number
  minimap: boolean
  /** What the dot under the flower is: Nod as a cat, Nod as a dot with a face, or only a dot (mascot.ts). */
  mascot: "cat" | "dot" | "off"
  /** The highlighter goes over the phrase not to miss in a step's guidance. */
  marks: boolean
  /** The idea's page has a way to noguess. */
  noguess: boolean
  /** Phases with nothing but steps that wait are on the map too. */
  idle: boolean
  /** What the marks mean, under an exported picture. */
  legend: boolean
  /** What the hand does can be heard. */
  hand: boolean
  /** How the person hears that an agent is done, asks or stopped. */
  alerts: "none" | "notification" | "sound" | "both"
  /** What all of it is played on. */
  sounds: Sounds
}

export const TONES: Record<Tone, string> = {
  gray: "var(--color-neutral-400)", blue: "var(--color-blue-500)", violet: "var(--color-violet-500)",
  green: "var(--color-green-500)", orange: "var(--color-orange-500)",
}

const KEY = "nomiss-prefs"
const DEFAULTS: Prefs = { corners: "round", background: "dots", flow: "gray", links: "blue", animate: "here", glass: true, solid: 30, minimap: true, mascot: "cat", marks: true, noguess: true, idle: true, legend: true, hand: true, alerts: "none", sounds: "classic" }
const listeners = new Set<() => void>()
let prefs: Prefs = { ...DEFAULTS, ...stored(KEY) }
if (typeof prefs.animate === "boolean") prefs.animate = "here"
if (typeof prefs.mascot === "boolean") prefs.mascot = prefs.mascot ? "cat" : "off"
const shape = () => {
  const root = document.documentElement
  root.dataset.corners = prefs.corners
  root.toggleAttribute("data-glass", prefs.glass)
  root.toggleAttribute("data-marks", prefs.marks)
  root.style.setProperty("--solid", `${prefs.solid}%`)
}
shape()

export function setPref<K extends keyof Prefs>(k: K, v: Prefs[K]) {
  prefs = { ...prefs, [k]: v }
  try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch {  }
  shape()
  listeners.forEach((l) => l())
}
export const readPrefs = () => prefs
export const usePrefs = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => prefs)
