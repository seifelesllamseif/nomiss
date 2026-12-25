import { useEffect, useLayoutEffect, useRef } from "react"
import { LOOKS } from "@/acts"
import { useActivity } from "@/agents"
import { OPEN, derive, nowOf, num, phaseOf, steps } from "@/data"
import { lives, mascot, type Mood } from "@/mascot"
import { usePrefs } from "@/prefs"
import { useDark } from "@/theme"

/** Where he lives, in a drawing: a unit of it is half as wide as he is. */
export function Home({ at }: { at?: string }) {
  const ref = useRef<SVGGElement>(null), { mascot: kind } = usePrefs()
  useLayoutEffect(() => { if (kind !== "off") mascot.looks(kind) }, [kind])
  useLayoutEffect(() => lives(ref.current!), [])
  return <g ref={ref} transform={at} />
}

const oval = (x: number, y: number, wide: number, tall = wide) => `M${x - wide} ${y}a${wide} ${tall} 0 1 0 ${2 * wide} 0a${wide} ${tall} 0 1 0 ${-2 * wide} 0Z`
const Sign = ({ d }: { d: string }) => <svg aria-hidden viewBox="-1.3 -1.2 2.6 2.6" fill="currentColor" fillRule="evenodd"><path d={d} /></svg>
/** What he can be, each as a sign. */
export const Cat = () => <Sign d={LOOKS.cat[0] + oval(-0.4, 0.22, 0.14, 0.22) + oval(0.4, 0.22, 0.14, 0.22)} />
export const Dot = () => <Sign d={oval(0, 0.1, 1) + oval(-0.38, -0.05, 0.15, 0.28) + oval(0.38, -0.05, 0.15, 0.28) + "M-.36 .46Q0 .98 .36 .46Q0 .66-.36 .46Z"} />
export const Plain = () => <Sign d={oval(0, 0.1, 0.55)} />

const isDone = (id: string) => has.get(id)?.[0]
let has = new Map<string, [done: boolean, ticked: number]>()
// Whoever did it, and wherever: he is glad about a step that is done, claps for a task, and is sorry about one that is open again.
derive(() => {
  const had = has
  has = new Map(steps.map((s) => [s.id, [["done", "for-now"].includes(nowOf(s)), s.tasks?.filter((t) => t.done).length ?? 0]]))
  // A step the map did not have before may come done already. What is there as the page opens is no news.
  const turned = had.size ? steps.filter(({ id }) => !!had.get(id)?.[0] !== isDone(id)) : [], closed = turned.find(({ id }) => isDone(id))
  if (closed) {
    const phase = phaseOf(closed.id)
    mascot.does("glad", phase.items.every((s) => !OPEN.has(nowOf(s))) ? `Phase ${num(phase.num)} is done` : "Well done")
  } else if (turned.length) mascot.does("oops", "Oops")
  else if (steps.some(({ id }) => (had.get(id)?.[1] ?? 99) < has.get(id)![1])) mascot.does("clap")
})

/** He does what the agents do, waves to who joins, and yawns when it gets dark. */
export function useCompany() {
  const { agents, run, people } = useActivity(), dark = useDark(), was = useRef({ dark, here: null as string[] | null })
  const states = agents.map((a) => a.state)
  const mood: Mood = states.includes("asks") ? "ask" : states.includes("writing") ? "write" : states.includes("thinking") ? "think" : run?.state === "failed" ? "oops" : "rest"
  useEffect(() => mascot.be(mood), [mood])
  useEffect(() => { if (dark !== was.current.dark) mascot.does(dark ? "yawn" : "peek"); was.current.dark = dark }, [dark])
  const here = people.filter((p) => p.here).map((p) => p.name).join("\n")
  useEffect(() => {
    const now = here ? here.split("\n") : [], came = was.current.here && now.find((name) => !was.current.here!.includes(name))
    if (came) mascot.does("hello", `${came} is here`)
    was.current.here = now
  }, [here])
}
