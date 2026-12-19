"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion, type Transition } from "motion/react";
import "./prompt-composer.css";

/**
 * Prompt Composer: hand a step to your coding agent.
 *
 * Up to five action cards stand up behind the field, each leaning its own way.
 * Hover one and it lifts and straightens while its neighbours lean out of the
 * way, and its little drawing comes to life. Pick it and the fan sinks back
 * behind the field while the action arrives inside it as a chip, and the
 * placeholder changes to suit. Send, and the composer starts over: the field
 * clears, shows the sent label for a moment, and the cards come up out of it
 * again. The app builds the prompt in `onSend`; nothing is run here.
 *
 * One spring drives every morph, so all the pieces land together.
 */

export type ComposerAction = { id: string; label: string; placeholder: string };

export type PromptComposerProps = {
  theme?: "light" | "dark";
  /** Up to five; any past the fifth are not shown. */
  actions: ComposerAction[];
  /** The action picked on first render. */
  defaultAction?: string;
  /** The send button's accessible name. */
  sendLabel?: string;
  /** Shown in the empty field for a moment after sending. */
  sentLabel?: string;
  onSend: (p: { text: string; action: string | null }) => void;
};

/* the five card faces, in the order they stand */
type Skin = "image" | "note" | "event" | "voice" | "docs";

type Slot = {
  skin: Skin;
  /* the card's lean at rest, in degrees */
  tilt: number;
  /* how high it stands, in px: the middle card a touch prouder */
  rise: number;
  /* which card lies over which, where they overlap */
  layer: number;
};

const SLOTS: Slot[] = [
  { skin: "image", tilt: -5, rise: 0, layer: 1 },
  { skin: "note", tilt: 2.5, rise: 3, layer: 2 },
  { skin: "event", tilt: -2, rise: 6, layer: 4 },
  { skin: "voice", tilt: 3, rise: 3, layer: 3 },
  { skin: "docs", tilt: -4.5, rise: 0, layer: 4 },
];

/* the same motion vocabulary as Bencho's SelectionList: one spring for every morph */
const morph: Transition = { type: "spring", visualDuration: 0.42, bounce: 0.16 };
const fade = (delay = 0): Transition => ({ duration: 0.22, ease: [0.25, 0.1, 0.25, 1], delay });
const blurIn = { opacity: 0, filter: "blur(6px)" };
const blurOut = { opacity: 1, filter: "blur(0px)" };

/* card centres are 17.9% of the field apart; fewer cards stay centred */
const GAP = 17.9;
const PLACEHOLDER = "Pick a card, or tell your agent what to do";

export default function PromptComposer({
  theme = "light",
  actions,
  defaultAction,
  sendLabel = "Send",
  sentLabel,
  onSend,
}: PromptComposerProps) {
  const reduced = useReducedMotion();
  const group = useId();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const shown = actions.slice(0, SLOTS.length);
  /* fewer than five take the middle slots, so the fan keeps its shape */
  const first = Math.floor((SLOTS.length - shown.length) / 2);
  const cards = shown.map((a, i) => ({
    ...a,
    ...SLOTS[first + i],
    centre: 50 + (i - (shown.length - 1) / 2) * GAP,
  }));

  const [text, setText] = useState("");
  const [action, setAction] = useState<string | null>(defaultAction ?? null);
  const [trayOpen, setTrayOpen] = useState(true);
  const [hovered, setHovered] = useState<string | null>(null);
  const [spins, setSpins] = useState(0);
  const [sent, setSent] = useState(false);
  /* bumps on every send, so the fan starts over and rises out of the field again */
  const [round, setRound] = useState(0);

  const picked = cards.find((a) => a.id === action) ?? null;
  const fanUp = trayOpen && picked === null && cards.length > 0;
  const canSend = text.trim().length > 0 || picked !== null;
  const placeholder = sent && sentLabel ? sentLabel : (picked?.placeholder ?? PLACEHOLDER);

  /* the sent label shows for a moment, then the usual placeholder returns */
  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(false), 1600);
    return () => clearTimeout(t);
  }, [sent, round]);

  const focusField = () => inputRef.current?.focus({ preventScroll: true });

  const pick = (id: string) => {
    setHovered(null);
    setSent(false);
    setAction(id);
    focusField();
  };

  const clearAction = () => {
    setAction(null);
    setTrayOpen(true);
    focusField();
  };

  const send = (e?: FormEvent) => {
    e?.preventDefault();
    if (!canSend) return;
    onSend({ text: text.trim(), action: picked?.id ?? null });
    /* back to where it started: an empty field, and the cards up out of it */
    setText("");
    setAction(null);
    setTrayOpen(true);
    setHovered(null);
    setSent(true);
    setRound((n) => n + 1);
  };

  const onInputKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape" && picked) {
      /* only the chip goes; the dialog around it stays open */
      e.preventDefault();
      e.stopPropagation();
      clearAction();
    } else if (e.key === "Backspace" && picked && text === "") {
      clearAction();
    }
  };

  return (
    <div className="pcmp" data-theme={theme}>
      <LayoutGroup id={`pcmp-${group}`}>
        <form className="pcmp__row" onSubmit={send}>
          <div className="pcmp__fieldWrap">
            <div className="pcmp__field">
              {/* the actions, fanned out behind the field */}
              <div className="pcmp__fan" key={round} onPointerLeave={() => setHovered(null)}>
                {cards.map((a, i) => {
                  const lifted = hovered === a.id;
                  const h = hovered ? cards.findIndex((x) => x.id === hovered) : -1;
                  /* neighbours lean away from the card being looked at */
                  const lean = h < 0 || h === i ? 0 : i < h ? -1 : 1;
                  const near = h >= 0 && Math.abs(h - i) === 1;
                  const sinking = a.id === action;
                  return (
                    <motion.button
                      key={a.id}
                      type="button"
                      className={`pcmp__card pcmp__card--${a.skin}`}
                      style={{ left: `calc(${a.centre}% - var(--pcmp-card-w) / 2)`, zIndex: lifted ? 10 : a.layer }}
                      aria-label={a.label}
                      tabIndex={fanUp ? 0 : -1}
                      aria-hidden={!fanUp}
                      onPointerEnter={(e) => e.pointerType === "mouse" && fanUp && setHovered(a.id)}
                      onFocus={() => fanUp && setHovered(a.id)}
                      onBlur={() => setHovered(null)}
                      onClick={() => fanUp && pick(a.id)}
                      /* below the field's middle the fan is clipped, so a card here is inside the field */
                      initial={reduced ? false : { y: "115%", rotate: 0, scale: 0.92 }}
                      animate={
                        fanUp
                          ? {
                              y: -a.rise + (lifted ? -16 : near ? -3 : 0),
                              x: lean * (near ? 10 : 4),
                              rotate: lifted ? a.tilt * 0.3 : a.tilt + lean * (near ? 1.5 : 0.5),
                              scale: lifted ? 1.05 : 1,
                              opacity: 1,
                            }
                          : { y: "115%", x: 0, rotate: 0, scale: 0.92, opacity: reduced ? 0 : 1 }
                      }
                      transition={{
                        ...morph,
                        /* rising, they come up one after another; sinking, the picked one goes last */
                        delay: reduced ? 0 : fanUp ? (hovered ? 0 : 0.05 + i * 0.045) : sinking ? 0.06 : 0,
                        opacity: fade(),
                      }}
                      whileTap={reduced || !fanUp ? undefined : { scale: 0.97, y: -10 - a.rise }}
                    >
                      <motion.span
                        className="pcmp__cardFace"
                        /* the documents card's dog-ear folds further back on hover */
                        initial={false}
                        animate={{ "--pcmp-peel": a.skin === "docs" && lifted && !reduced ? 1.2 : 1 } as Record<string, number>}
                        transition={morph}
                      >
                        {(a.skin === "note" || a.skin === "event") && <span className="pcmp__band" />}
                        {a.skin === "docs" && <span className="pcmp__peel" aria-hidden="true" />}
                        <span className="pcmp__label">{a.label}</span>
                        <span className="pcmp__artBox">
                          <CardArt id={a.skin} live={lifted} />
                        </span>
                      </motion.span>
                    </motion.button>
                  );
                })}
              </div>

              {/* the field itself */}
              <div className="pcmp__bar">
                <div className="pcmp__typer">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {picked && (
                      <motion.button
                        key={picked.id}
                        type="button"
                        className={`pcmp__chip pcmp__chip--${picked.skin}`}
                        onClick={clearAction}
                        aria-label={`Remove ${picked.label}`}
                        initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6, y: -10, filter: "blur(6px)" }}
                        animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7, filter: "blur(6px)" }}
                        transition={{
                          ...morph,
                          delay: reduced ? 0 : 0.12,
                          opacity: fade(reduced ? 0 : 0.12),
                          filter: fade(reduced ? 0 : 0.12),
                        }}
                        whileTap={reduced ? undefined : { scale: 0.94 }}
                      >
                        <ChipIcon id={picked.skin} />
                        <span>{picked.label}</span>
                        <svg className="pcmp__chipX" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                          <path d="m3.5 3.5 5 5m0-5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      </motion.button>
                    )}
                  </AnimatePresence>

                  <motion.div className="pcmp__inputWrap" layout="position" transition={morph}>
                    <label htmlFor={inputId} className="pcmp__sr">
                      {picked ? `${picked.label}: anything to add` : "What your agent should do"}
                    </label>
                    <input
                      ref={inputRef}
                      id={inputId}
                      className="pcmp__input"
                      value={text}
                      onChange={(e) => {
                        setText(e.target.value);
                        setSent(false);
                      }}
                      onKeyDown={onInputKey}
                      autoComplete="off"
                    />
                    {/* the placeholder, drawn so it can change through a blur */}
                    <AnimatePresence mode="popLayout" initial={false}>
                      {text === "" && (
                        <motion.span
                          key={placeholder}
                          className="pcmp__placeholder"
                          aria-hidden="true"
                          initial={reduced ? { opacity: 0 } : { opacity: 0, x: 8, filter: "blur(4px)" }}
                          animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                          exit={reduced ? { opacity: 0 } : { opacity: 0, x: -8, filter: "blur(4px)" }}
                          transition={{ ...morph, opacity: fade(), filter: fade() }}
                        >
                          {placeholder}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.div>
                  <span className="pcmp__sr" role="status">
                    {sent && sentLabel ? sentLabel : ""}
                  </span>

                  <div className="pcmp__tools">
                    <motion.button
                      type="button"
                      className="pcmp__tool"
                      aria-label={fanUp ? "Hide the actions" : "Show the actions"}
                      aria-expanded={fanUp}
                      disabled={cards.length === 0}
                      onClick={() => {
                        setSpins((n) => n + 1);
                        if (picked) clearAction();
                        else setTrayOpen((o) => !o);
                      }}
                      whileTap={reduced ? undefined : { scale: 0.86 }}
                      transition={morph}
                    >
                      <motion.svg
                        viewBox="0 0 20 20"
                        fill="none"
                        aria-hidden="true"
                        animate={{ rotate: spins * 90 }}
                        transition={morph}
                      >
                        <path d="M10 3.75v12.5M3.75 10h12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </motion.svg>
                    </motion.button>

                    {/* send, inside the field: it fills once there is something to send */}
                    <motion.button
                      type="submit"
                      className="pcmp__send"
                      aria-label={sendLabel}
                      title={sendLabel}
                      disabled={!canSend}
                      data-ready={canSend || undefined}
                      whileTap={reduced || !canSend ? undefined : { scale: 0.88 }}
                      transition={morph}
                    >
                      <motion.svg
                        viewBox="0 0 16 16"
                        fill="none"
                        aria-hidden="true"
                        animate={canSend && !reduced ? { y: [0, -1.5, 0] } : { y: 0 }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
                      >
                        <path d="M8 12.75V3.5M4 7.5l4-4 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </motion.svg>
                    </motion.button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      </LayoutGroup>
    </div>
  );
}

/* ------------------------------------------------------------- card art -- */

/* each card's drawing, in the faint grey the reference draws them in; hovered, it comes to life */
function CardArt({ id, live }: { id: Skin; live: boolean }) {
  const reduced = useReducedMotion();
  const go = live && !reduced;
  const spin = { transformBox: "fill-box" as const, transformOrigin: "center" };

  if (id === "image") {
    return (
      <svg className="pcmp__art" viewBox="0 0 80 64" fill="none" aria-hidden="true">
        <motion.path
          d="M52 4c1.3 7.4 3.6 9.7 11 11-7.4 1.3-9.7 3.6-11 11-1.3-7.4-3.6-9.7-11-11 7.4-1.3 9.7-3.6 11-11Z"
          fill="var(--pcmp-art-deep)"
          style={spin}
          animate={go ? { rotate: 90, scale: 1.2 } : { rotate: 0, scale: 1 }}
          transition={morph}
        />
        <motion.path
          d="M24 22 35 41H13Z"
          stroke="var(--pcmp-art)"
          strokeWidth="5"
          strokeLinejoin="round"
          style={spin}
          animate={go ? { rotate: -14, y: -2 } : { rotate: 0, y: 0 }}
          transition={morph}
        />
        <rect x="12" y="48" width="18" height="18" rx="4.5" stroke="var(--pcmp-art)" strokeWidth="5" />
        <motion.circle
          cx="52"
          cy="54"
          r="9"
          stroke="var(--pcmp-art)"
          strokeWidth="5"
          animate={go ? { y: -3 } : { y: 0 }}
          transition={{ ...morph, delay: go ? 0.04 : 0 }}
        />
      </svg>
    );
  }

  if (id === "note") {
    return (
      <span className="pcmp__lines" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <motion.span
            key={i}
            className="pcmp__line"
            animate={go ? { scaleX: [0.15, 1] } : { scaleX: 1 }}
            transition={go ? { duration: 0.5, ease: [0.2, 0, 0, 1], delay: i * 0.06 } : morph}
          />
        ))}
      </span>
    );
  }

  if (id === "event") {
    return (
      <motion.span className="pcmp__date" aria-hidden="true" animate={go ? { y: -3, scale: 1.06 } : { y: 0, scale: 1 }} transition={morph}>
        {"{ }"}
      </motion.span>
    );
  }

  if (id === "voice") {
    /* a message bubble; hovered, its dots take turns, as if being typed */
    return (
      <svg className="pcmp__art" viewBox="0 0 80 64" fill="none" aria-hidden="true">
        <motion.g style={spin} animate={go ? { y: -2, rotate: 3 } : { y: 0, rotate: 0 }} transition={morph}>
          <path d="M22 6h36a12 12 0 0 1 12 12v18a12 12 0 0 1-12 12H36l-12 10v-10h-2a12 12 0 0 1-12-12V18A12 12 0 0 1 22 6Z" fill="var(--pcmp-art)" />
          {[28, 40, 52].map((cx, i) => (
            <motion.circle
              key={cx}
              cx={cx}
              cy="27"
              r="4"
              fill="var(--pcmp-card)"
              animate={go ? { y: [0, -3, 0] } : { y: 0 }}
              transition={go ? { duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: i * 0.12 } : morph}
            />
          ))}
        </motion.g>
      </svg>
    );
  }

  return (
    <svg className="pcmp__art" viewBox="0 0 80 64" fill="none" aria-hidden="true">
      <motion.g style={spin} animate={go ? { rotate: -4, y: -2 } : { rotate: 0, y: 0 }} transition={morph}>
        <rect x="16" y="4" width="48" height="60" rx="8" fill="var(--pcmp-art)" />
        <motion.rect
          x="31"
          y="24"
          width="24"
          height="5.5"
          rx="2.75"
          fill="var(--pcmp-card)"
          style={{ transformBox: "fill-box", transformOrigin: "0% 50%" }}
          animate={go ? { scaleX: 1.15 } : { scaleX: 1 }}
          transition={morph}
        />
        <motion.rect
          x="31"
          y="36"
          width="24"
          height="5.5"
          rx="2.75"
          fill="var(--pcmp-card)"
          style={{ transformBox: "fill-box", transformOrigin: "0% 50%" }}
          animate={go ? { scaleX: 0.7 } : { scaleX: 1 }}
          transition={morph}
        />
      </motion.g>
    </svg>
  );
}

function ChipIcon({ id }: { id: Skin }) {
  const paths: Record<Skin, ReactNode> = {
    image: <path d="M8 1.8c.6 3.3 1.6 4.3 4.9 4.9-3.3.6-4.3 1.6-4.9 4.9-.6-3.3-1.6-4.3-4.9-4.9 3.3-.6 4.3-1.6 4.9-4.9Z" fill="currentColor" />,
    note: (
      <>
        <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.4" />
        <path d="M5.2 6.5h5.6M5.2 9.5h3.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
    event: (
      <>
        <path d="M5.5 2.5c-1.6 0-2 .8-2 2.2v1.6c0 .9-.4 1.4-1.3 1.7.9.3 1.3.8 1.3 1.7v1.6c0 1.4.4 2.2 2 2.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M10.5 2.5c1.6 0 2 .8 2 2.2v1.6c0 .9.4 1.4 1.3 1.7-.9.3-1.3.8-1.3 1.7v1.6c0 1.4-.4 2.2-2 2.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
    voice: (
      <>
        <path d="M4.5 2.5h7a2.5 2.5 0 0 1 2.5 2.5v3.6a2.5 2.5 0 0 1-2.5 2.5H7.4l-2.9 2.4v-2.4a2.5 2.5 0 0 1-2.5-2.5V5a2.5 2.5 0 0 1 2.5-2.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </>
    ),
    docs: (
      <>
        <path
          d="M4 1.9h5.2L12.6 5.3v7.6a1.3 1.3 0 0 1-1.3 1.3H4a1.3 1.3 0 0 1-1.3-1.3V3.2A1.3 1.3 0 0 1 4 1.9Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M5.4 8.5h4.6M5.4 11h3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
  };
  return (
    <svg className="pcmp__chipIcon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      {paths[id]}
    </svg>
  );
}
