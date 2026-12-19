"use client";

import { useCallback, useId, useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import { avatar } from "../../avatar";
import "./task-card.css";

/**
 * Task Card: a step's Tasks, its progress, its status and the people who changed it.
 *
 * The tasks hang off one connector tree: a trunk that curves into the last
 * row and a branch to every checkbox, drawn as a single SVG whose strokes are
 * snapped to whole device pixels, so at 125% or 150% display scaling no
 * segment paints heavier than another. Ticking a task fills its ring on a
 * spring and draws the tick; the progress pill counts up, its bar fills, and
 * its icon turns green when everything is ticked. Status is shown as it is in
 * the step file and never follows the ticks: a step is done only when its
 * guidance's "Done when" holds.
 */

type Tone = "red" | "orange" | "blue" | "gray" | "amber" | "violet" | "green";

export type TaskCardSubtask = { label: string; done: boolean };
export type TaskCardPerson = { name: string; avatar?: string; color?: string };

export type TaskCardProps = {
  theme?: "light" | "dark";
  /** The step's title. */
  title: string;
  subtasks: TaskCardSubtask[];
  /** The step's status, shown read-only. */
  status?: { name: string; tone: Tone };
  /** Who changed this step in git. */
  people?: TaskCardPerson[];
  /** Checkboxes show but cannot be toggled. */
  readOnly?: boolean;
  /** Fired per tick or untick. */
  onToggle?: (index: number, done: boolean) => void;
};

const SPRING: Transition = { type: "spring", stiffness: 500, damping: 36 };
const SOFT: Transition = { type: "spring", stiffness: 260, damping: 30 };
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/* checkbox and row geometry, shared with the tree so each branch lands exactly on its ring */
const CHECK = { size: 18, view: 20, r: 8.9, stroke: 1.4 };
const ROW = { x: 22, pad: 2, h: 36 };
const FILL_R = 9.6;
const RING_EDGE = ROW.x + ROW.pad + CHECK.size / 2 - (CHECK.r + CHECK.stroke / 2) * (CHECK.size / CHECK.view);
/* branches end half a pixel under the ring's stroke: the ring paints on top, so the join is seamless */
const TREE = { radius: 8, reach: RING_EDGE + 0.5 };

/* ------------------------------------------------------------------ */

function Check({ done, delay, reduced }: { done: boolean; delay: number; reduced: boolean | null }) {
  return (
    <svg viewBox={`0 0 ${CHECK.view} ${CHECK.view}`} width={CHECK.size} height={CHECK.size} className="ptask__check" aria-hidden>
      <circle className="ptask__ring" cx="10" cy="10" r={CHECK.r} fill="none" strokeWidth={CHECK.stroke} />
      <motion.circle
        className="ptask__fill"
        cx="10"
        cy="10"
        initial={{ r: 0 }}
        animate={{ r: done ? FILL_R : 0 }}
        transition={reduced ? { duration: 0 } : done ? { ...SPRING, delay } : { duration: 0.18, ease: "easeIn", delay: 0.05 }}
      />
      <motion.path
        className="ptask__tick"
        d="M6.3 10.2l2.45 2.45 5-5.1"
        fill="none"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: done ? 1 : 0 }}
        transition={reduced ? { duration: 0 } : done ? { duration: 0.26, ease: "easeOut", delay: delay + 0.08 } : { duration: 0.12, ease: "easeIn" }}
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */

export default function TaskCard({ theme = "light", title, subtasks, status, people = [], readOnly, onToggle }: TaskCardProps) {
  const reduced = useReducedMotion();
  const uid = useId();
  const [tasks, setTasks] = useState(subtasks);
  /* a reload with new data replaces the ticks shown; compared by content so a fresh array of the same tasks keeps them */
  const sig = JSON.stringify(subtasks);
  const [seen, setSeen] = useState(sig);
  if (sig !== seen) {
    setSeen(sig);
    setTasks(subtasks);
  }
  const [failed, setFailed] = useState<Set<number>>(() => new Set());
  /* the counters write their digits straight to the DOM: a count-up never re-renders the card */
  const shownRef = useRef({ done: 0, pct: 0 });
  const doneRef = useRef<HTMLSpanElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const first = useRef(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<SVGSVGElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [tree, setTree] = useState<{ trunk: string; branches: string[]; w: number } | null>(null);

  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const allDone = total > 0 && done === total;

  /* the counters roll to their new values */
  useEffect(() => {
    const delay = first.current ? 0.25 : 0;
    first.current = false;
    const opts = { duration: reduced ? 0 : 0.45, delay: reduced ? 0 : delay, ease: EASE_OUT };
    const write = (el: HTMLSpanElement | null, v: number) => {
      const t = String(Math.round(v));
      if (el && el.textContent !== t) el.textContent = t;
    };
    const a = animate(shownRef.current.done, done, {
      ...opts,
      onUpdate: (v) => write(doneRef.current, (shownRef.current.done = v)),
    });
    const b = animate(shownRef.current.pct, pct, {
      ...opts,
      onUpdate: (v) => write(pctRef.current, (shownRef.current.pct = v)),
    });
    return () => {
      a.stop();
      b.stop();
    };
  }, [done, pct, reduced]);

  const toggle = (i: number) => {
    const next = !tasks[i].done;
    setTasks(tasks.map((x, j) => (j === i ? { ...x, done: next } : x)));
    onToggle?.(i, next);
  };

  /* the tree, snapped to whole device pixels so every segment draws at the same weight.
     Labels wrap, so each branch is placed from its row's measured top; the checkbox sits
     on the row's first line, half a single-line row down. Ticking a box never re-lays it */
  const labels = tasks.map((t) => t.label).join("\n");
  const layoutTree = useCallback(() => {
    const svg = treeRef.current;
    if (!svg) return;
    const dpr = window.devicePixelRatio || 1;
    const k = Math.max(1, Math.round(dpr));
    const w = k / dpr;
    const o = svg.getBoundingClientRect();
    const crisp = (pos: number, origin: number) => (Math.round((origin + pos) * dpr - k / 2) + k / 2) / dpr - origin;
    const x = crisp(0.5, o.left);
    const lis = Array.from(listRef.current?.querySelectorAll<HTMLLIElement>(":scope > li") ?? []);
    const ys = lis.map((li) => crisp(li.getBoundingClientRect().top - o.top + ROW.h / 2, o.top));
    const yl = ys[ys.length - 1] ?? 0;
    const r = TREE.radius;
    const next = {
      trunk: ys.length ? `M${x} 0V${yl - r}A${r} ${r} 0 0 0 ${x + r} ${yl}H${TREE.reach}` : "",
      branches: ys.slice(0, -1).map((y) => `M${x} ${y}H${TREE.reach}`),
      w,
    };
    /* only commit when a path actually moved */
    setTree((prev) =>
      prev && prev.w === next.w && prev.trunk === next.trunk && prev.branches.join() === next.branches.join() ? prev : next,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labels]);

  useLayoutEffect(() => {
    layoutTree();
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(layoutTree);
    });
    if (rootRef.current) ro.observe(rootRef.current);
    addEventListener("resize", layoutTree);
    document.fonts?.ready.then(() => layoutTree());
    let mq: MediaQueryList | null = null;
    const watch = () => {
      mq = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      mq.addEventListener("change", onScale, { once: true });
    };
    const onScale = () => {
      layoutTree();
      watch();
    };
    watch();
    /* the card slides in; place the tree again where it lands */
    const t = setTimeout(layoutTree, 700);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener("resize", layoutTree);
      mq?.removeEventListener("change", onScale);
      clearTimeout(t);
    };
  }, [layoutTree]);

  const enter = (i: number) => ({
    initial: reduced ? false : ({ opacity: 0, y: 5 } as const),
    animate: { opacity: 1, y: 0 },
    transition: { ...SOFT, opacity: { duration: 0.35, ease: EASE_OUT, delay: 0.08 + i * 0.035 }, delay: 0.08 + i * 0.035 },
  });

  return (
    <div ref={rootRef} className="ptask" data-theme={theme}>
      <motion.section
        className="ptask__card"
        aria-label={title}
        initial={reduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SOFT, opacity: { duration: 0.35, ease: EASE_OUT } }}
      >
        {/* header */}
        <motion.header className="ptask__head" {...enter(0)}>
          <div className="ptask__brand">
            <span className="ptask__logo" aria-hidden>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
                <path d="M12 2.6l8.15 4.7v9.4L12 21.4l-8.15-4.7V7.3z" />
                <circle cx="12" cy="12" r="3.4" />
              </svg>
            </span>
            <h3 className="ptask__title">{title}</h3>
          </div>
        </motion.header>

        {/* progress */}
        <motion.div className="ptask__progressRow" {...enter(1)}>
          <div
            className="ptask__progress"
            role="progressbar"
            aria-label="Tasks ticked"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
          >
            <svg viewBox="0 0 24 24" className="ptask__progressIcon" data-done={allDone || undefined} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <circle cx="12" cy="12" r="9.2" />
              <path d="m8.4 12.3 2.5 2.5 4.8-5" />
            </svg>
            <span className="ptask__count">
              <span ref={doneRef}>0</span> of {total}
            </span>
            <span className="ptask__track">
              <motion.span
                className="ptask__bar"
                initial={{ width: "0%" }}
                animate={{ width: `${pct}%` }}
                transition={reduced ? { duration: 0 } : { ...SOFT, delay: first.current ? 0.25 : 0 }}
              />
            </span>
            <span className="ptask__pct">
              <span ref={pctRef}>0</span>%
            </span>
          </div>
        </motion.div>

        {/* tasks, hung off one connector tree */}
        <ul ref={listRef} className="ptask__tasks" aria-label="Tasks">
          <svg ref={treeRef} className="ptask__tree" width={TREE.reach} aria-hidden>
            {tree && (
              <>
                <motion.path
                  className="ptask__line"
                  d={tree.trunk}
                  strokeWidth={tree.w}
                  initial={reduced ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.14 }}
                />
                {tree.branches.map((d, i) => (
                  <motion.path
                    key={i}
                    className="ptask__line"
                    d={d}
                    strokeWidth={tree.w}
                    initial={reduced ? false : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.25, ease: EASE_OUT, delay: 0.22 + i * 0.06 }}
                  />
                ))}
              </>
            )}
          </svg>
          {tasks.map((t, i) => (
            <li key={`${uid}-${i}`} className="ptask__task">
              <motion.button
                type="button"
                role="checkbox"
                aria-checked={t.done}
                disabled={readOnly}
                className="ptask__row"
                style={{ marginLeft: ROW.x, paddingLeft: ROW.pad }}
                onClick={() => toggle(i)}
                {...enter(2 + i)}
              >
                <Check done={t.done} delay={first.current ? 0.3 + i * 0.05 : 0} reduced={reduced} />
                <span className="ptask__label">{t.label}</span>
              </motion.button>
            </li>
          ))}
        </ul>

        {/* status, read-only */}
        {status && (
          <div className="ptask__props">
            <motion.div className="ptask__prop" {...enter(2 + tasks.length)}>
              <span className="ptask__propName">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M5 22h14M5 2h14" />
                  <path className="ptask__iconFill" d="M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22" />
                  <path className="ptask__iconFill" d="M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2" />
                </svg>
                Status
              </span>
              <motion.span className="ptask__pill" data-tone={status.tone} layout={!reduced} transition={SPRING}>
                <span className="ptask__pillLabel">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={status.name}
                      initial={reduced ? false : { y: 6, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={reduced ? { opacity: 0 } : { y: -6, opacity: 0, transition: { duration: 0.1, ease: "easeIn" } }}
                      transition={SPRING}
                    >
                      {status.name}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </motion.span>
            </motion.div>
          </div>
        )}

        {/* who changed this step */}
        {people.length > 0 && (
          <ul className="ptask__people" aria-label="Changed by">
            {people.map((p, i) => {
              const face = p.avatar && p.color ? null : avatar(p.name);
              return (
                <motion.li key={p.name} className="ptask__person" {...enter(3 + tasks.length + i)}>
                  <span className="ptask__avatar" style={{ background: p.color ?? face?.color }}>
                    {!failed.has(i) ? (
                      <img alt="" width={27} height={27} src={p.avatar ?? face?.src} onError={() => setFailed((s) => new Set(s).add(i))} />
                    ) : (
                      p.name[0]
                    )}
                  </span>
                  {p.name}
                </motion.li>
              );
            })}
          </ul>
        )}
      </motion.section>
    </div>
  );
}
