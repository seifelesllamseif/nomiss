import { readPrefs } from "@/prefs"
import { nameOf, stepName, type Run } from "@/agents"
import { mascot } from "@/mascot"
import { play } from "@/sound"

/** What an alert is about: work is finished, an agent waits for an answer, or it stopped on an error. */
export type News = "done" | "asks" | "failed"

const has = (what: "notification" | "sound") => { const { alerts } = readPrefs(); return alerts === what || alerts === "both" }
export const isBlocked = () => has("notification") && (!("Notification" in window) || Notification.permission === "denied")

/** One page of the map tells it, however many are open. */
function tell(news: News, title: string, body: string) {
  nth = 0
  if (news === "asks") mascot.says(title); else mascot.does(news === "done" ? "glad" : "oops", title)
  if (!has("sound")) play(news) // in front of the page the person hears it as all else that happens there
  if (readPrefs().alerts === "none") return
  void navigator.locks.request("nomiss-alert", { ifAvailable: true }, async (mine) => {
    if (!mine) return
    if (has("sound")) play(news, 0, true)
    // In front of the page, the page itself says it.
    if (has("notification") && !isBlocked() && Notification.permission === "granted" && !document.hasFocus()) try {
      const note = new Notification(title, { body, tag: "nomiss", silent: true })
      note.onclick = () => { focus(); note.close() }
    } catch { /* A phone's browser takes none from a page. */ }
    await new Promise((over) => setTimeout(over, 1500))
  })
}

// What was told already lives through a reload; a page just opened tells nothing of what was so before.
const TOLD = "nomiss-told"
let told: { run: string; at: number } | null = JSON.parse(sessionStorage.getItem(TOLD) ?? "null")
/** Who is at which step, and how many they came to since there was news. */
let on: string[] | undefined, nth = 0
/** Each time the server says what the agents do. */
export function hear(run: Run | null, reports: { agent: string; step: string | null; state: string; at: number }[]) {
  const was = on
  on = reports.filter((r) => r.state === "working").map((r) => `${r.agent} ${r.step}`)
  if (was && on.some((one) => !was.includes(one))) play("step", nth++)
  const what = run && run.state !== "working" ? JSON.stringify([run.state, run.step, run.tokens, run.asks]) : ""
  const done = reports.filter((r) => r.state === "done").sort((a, b) => b.at - a.at)
  const before = told, last = done.find((r) => r.agent !== run?.agent)
  told = { run: what, at: Math.max(before?.at ?? 0, done[0]?.at ?? 0) }
  sessionStorage.setItem(TOLD, JSON.stringify(told))
  if (!before) return
  if (run && what && what !== before.run) {
    const news = run.state as News
    tell(news, `${run.name} ${{ done: "is done", asks: "asks you", failed: "stopped" }[news]}`, run.asks[0]?.ask ?? stepName(run.step))
  } else if (last && last.at > before.at) tell("done", `${nameOf(last.agent)} is done`, stepName(last.step))
}
