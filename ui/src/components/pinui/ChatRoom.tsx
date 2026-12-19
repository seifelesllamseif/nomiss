"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LayoutGroup, motion, type Transition } from "motion/react";
import "./chat-room.css";

/**
 * People on this map: a stack of faces that morphs into a card of everyone
 * who has changed the project's map in git.
 *
 * The pill and the card are one surface shared through a layout id, so a
 * click grows the card out of the pill's own centre: the faces on the pill fly
 * to their seats on the card, the hidden ones rise into the grid after them,
 * the activity badge parks in the header corner and the "+3" travels in and
 * dissolves. Closing runs it backwards: the card's contents fade out first,
 * then the surface folds back into the pill. One spring drives every piece, so
 * they all land together. The line under the grid shows what the face under
 * the pointer (or keyboard focus) changed.
 */

export type ChatRoomPerson = {
  id: string;
  name: string;
  /** Face image URL, e.g. from avatar(name). */
  src: string;
  /** What they changed, e.g. "14 changes · last: Scalability". */
  caption?: string;
  /** Changed something recently: shows the little equaliser on their face. */
  active?: boolean;
};

export type ChatRoomProps = {
  theme?: "light" | "dark";
  /** The open card's corner radius, 0 to 40px. */
  corner?: number;
  /** How many faces the closed pill shows. */
  rows?: 2 | 3 | 4;
  /** The card's heading, e.g. "People on this map". */
  title: string;
  /** Everyone who changed the map. The grid seats up to eight; more shows "+N". */
  people: ChatRoomPerson[];
  /** A face on the card was clicked. */
  onPick?: (id: string) => void;
};

/* one spring drives the whole morph so every piece lands together */
const morph: Transition = { type: "spring", visualDuration: 0.42, bounce: 0.16 };
const fade = (delay = 0): Transition => ({ duration: 0.22, ease: [0.25, 0.1, 0.25, 1], delay });

const CONTENT_OUT_MS = 120;
const out: Transition = { duration: CONTENT_OUT_MS / 1000, ease: [0.4, 0, 1, 1] };

const CARD_W = 300;
const PILL_RADIUS = 32;
/* the card's height for n rows: header, grid padding, rows and gaps, the caption line */
const cardHeight = (n: number) => 36 + 16 + n * 68 + (n - 1) * 14 + 46;

export default function ChatRoom({ theme = "light", corner = 20, rows = 4, title, people, onPick }: ChatRoomProps) {
  const [open, setOpen] = useState(false);
  /* closing: the card's contents fade out first, then the surface morphs back */
  const [closing, setClosing] = useState(false);
  /* the face under the pointer or focus; its caption shows under the grid */
  const [focusId, setFocusId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  const group = useId();

  /* eight seats: past eight, seven faces and a "+N" seat */
  const roster = people.length > 8 ? people.slice(0, 7) : people;
  const rest = people.length - roster.length;
  const visible = Math.min(roster.length, Math.max(2, Math.min(4, Number(rows) || 4)));
  const hidden = people.length - visible;
  const radius = Math.min(40, Math.max(0, corner));
  const anyActive = people.some((p) => p.active);
  const shown = roster.find((p) => p.id === focusId) ?? roster.find((p) => p.active) ?? roster[0];
  const stageH = cardHeight(Math.ceil((roster.length + (rest > 0 ? 1 : 0)) / 4));

  const closeTimer = useRef<number | undefined>(undefined);
  const close = (returnFocus: boolean) => {
    if (closeTimer.current) return;
    refocus.current = returnFocus;
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = undefined;
      setClosing(false);
      setOpen(false);
    }, CONTENT_OUT_MS);
  };
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const openCard = () => setOpen(true);

  /* hand focus back to the pill after a keyboard / close-button dismissal */
  useEffect(() => {
    if (!open && refocus.current) {
      refocus.current = false;
      pillRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  /*
   * Escape or a press outside closes it. Page chrome marked data-keep-open
   * (a theme switch) doesn't count as outside.
   */
  useEffect(() => {
    if (!open) return;
    // Captured first, so Escape closes this card and not the dialog around it.
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); close(true); } };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element;
      if (rootRef.current?.contains(target) || target.closest?.("[data-keep-open]")) return;
      close(false);
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!shown) return null;

  return (
    <div className="pvc" data-theme={theme}>
      <LayoutGroup id={`pvc-${group}`}>
        {/*
          A fixed stage: both states are centred in the same box, so the morph
          grows out of the pill's centre and never shifts what is around it.
        */}
        <div ref={rootRef} className="pvc__stage" style={{ width: "100%", maxWidth: CARD_W, height: stageH }}>
          {open ? (
            <motion.div
              key="card"
              layoutId="shell"
              transition={morph}
              role="dialog"
              aria-label={title}
              className="pvc__card"
              style={{ width: "100%", borderRadius: radius }}
            >
              {/* the activity badge parks in the header corner and fades out */}
              {anyActive && (
                <motion.div
                  layoutId="badge"
                  transition={morph}
                  initial={{ opacity: 1, scale: 1 }}
                  animate={{ opacity: 0, scale: 0.5, transition: { ...morph, opacity: fade() } }}
                  className="pvc__badge pvc__badge--card"
                  style={{ borderRadius: 999 }}
                >
                  <Bars size="lg" />
                </motion.div>
              )}

              {/* "+3" travels into the card and dissolves */}
              {hidden > 0 && (
                <motion.span
                  layoutId="more"
                  transition={morph}
                  initial={{ opacity: 1 }}
                  animate={{ opacity: 0, transition: { ...morph, opacity: fade() } }}
                  className="pvc__more pvc__more--card"
                  aria-hidden="true"
                >
                  +{hidden}
                  <Chevron />
                </motion.span>
              )}

              <motion.header
                layout="position"
                transition={morph}
                initial={{ opacity: 0, y: -4 }}
                animate={
                  closing
                    ? { opacity: 0, y: -4, transition: out }
                    : { opacity: 1, y: 0, transition: { ...morph, opacity: fade(0.08) } }
                }
                className="pvc__head"
              >
                <span className="pvc__title">{title}</span>
                <motion.button
                  type="button"
                  aria-label="Close"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.88 }}
                  onClick={() => close(true)}
                  className="pvc__close"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.75} strokeLinecap="round" aria-hidden="true">
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </motion.button>
              </motion.header>

              <ul className="pvc__grid">
                {roster.map((p, i) => (
                  <CardMember
                    key={p.id}
                    person={p}
                    index={i}
                    extra={i >= visible}
                    order={i - visible}
                    closing={closing}
                    onFocus={() => setFocusId(p.id)}
                    onPick={onPick}
                  />
                ))}
                {rest > 0 && <RestSeat count={rest} order={roster.length - visible} closing={closing} />}
              </ul>

              <motion.footer
                layout="position"
                transition={morph}
                initial={{ opacity: 0, y: 10 }}
                animate={
                  closing
                    ? { opacity: 0, y: 8, transition: out }
                    : { opacity: 1, y: 0, transition: { ...morph, delay: 0.04, opacity: fade(0.12) } }
                }
                className="pvc__foot"
              >
                <div className="pvc__note">
                  <Swap key={shown.id} distance={10}>
                    {shown.caption ? `${shown.name}: ${shown.caption}` : shown.name}
                  </Swap>
                </div>
              </motion.footer>
            </motion.div>
          ) : (
            <motion.div
              key="pill"
              ref={pillRef}
              layoutId="shell"
              transition={morph}
              role="button"
              tabIndex={0}
              aria-label={`Open ${title}, ${people.length} ${people.length === 1 ? "person" : "people"}`}
              aria-expanded={false}
              onClick={openCard}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openCard();
                }
              }}
              className="pvc__pill"
              style={{ borderRadius: PILL_RADIUS }}
            >
              {anyActive && (
                <motion.div
                  layoutId="badge"
                  transition={morph}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1, transition: { ...morph, opacity: fade(0.1) } }}
                  className="pvc__badge pvc__badge--pill"
                  style={{ borderRadius: 999 }}
                >
                  <Bars size="lg" />
                </motion.div>
              )}

              {roster.slice(0, visible).map((p, i) => (
                <motion.div
                  key={p.id}
                  layoutId={`avatar-${p.id}`}
                  transition={morph}
                  className={i === 0 ? "pvc__seat" : "pvc__seat pvc__seat--overlap"}
                  style={{ zIndex: 10 - i, borderRadius: 999 }}
                >
                  <Avatar person={p} />
                </motion.div>
              ))}

              {hidden > 0 && (
                <motion.span
                  layoutId="more"
                  transition={morph}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { ...morph, opacity: fade(0.14) } }}
                  className="pvc__more pvc__more--pill"
                >
                  +{hidden}
                  <Chevron />
                </motion.span>
              )}
            </motion.div>
          )}
        </div>
      </LayoutGroup>
    </div>
  );
}

function CardMember({
  person,
  index,
  extra,
  order,
  closing,
  onFocus,
  onPick,
}: {
  person: ChatRoomPerson;
  index: number;
  extra: boolean;
  order: number;
  closing: boolean;
  onFocus: () => void;
  onPick?: (id: string) => void;
}) {
  return (
    <li className="pvc__member">
      <button
        type="button"
        className="pvc__pick"
        aria-label={person.caption ? `${person.name}, ${person.caption}` : person.name}
        onPointerEnter={onFocus}
        onFocus={onFocus}
        onClick={() => onPick?.(person.id)}
      >
        <motion.div
          layoutId={`avatar-${person.id}`}
          transition={extra ? { ...morph, delay: 0.06 + order * 0.04 } : morph}
          initial={extra ? { opacity: 0, scale: 0.6, y: 10 } : false}
          animate={closing && extra ? { opacity: 0, scale: 0.7, y: 6, transition: out } : { opacity: 1, scale: 1, y: 0 }}
          className="pvc__seat"
          style={{ borderRadius: 999 }}
        >
          <motion.div whileHover={{ y: -2 }} transition={morph}>
            <Avatar person={person} />
          </motion.div>
          {person.active && (
            <motion.span
              initial={{ opacity: 0, scale: 0.4 }}
              animate={
                closing
                  ? { opacity: 0, scale: 0.4, transition: out }
                  : { opacity: 1, scale: 1, transition: { ...morph, delay: 0.16 } }
              }
              className="pvc__speaking"
            >
              <Bars size="sm" />
            </motion.span>
          )}
        </motion.div>
        <motion.span
          initial={{ opacity: 0, y: -3 }}
          animate={
            closing
              ? { opacity: 0, transition: out }
              : { opacity: 1, y: 0, transition: { ...morph, delay: 0.1, opacity: fade(0.1 + index * 0.015) } }
          }
          className="pvc__name"
          aria-hidden="true"
        >
          {person.name}
        </motion.span>
      </button>
    </li>
  );
}

/* the eighth seat when more than eight people changed the map */
function RestSeat({ count, order, closing }: { count: number; order: number; closing: boolean }) {
  return (
    <li className="pvc__member">
      <motion.div
        initial={{ opacity: 0, scale: 0.6, y: 10 }}
        animate={closing ? { opacity: 0, scale: 0.7, y: 6, transition: out } : { opacity: 1, scale: 1, y: 0, transition: { ...morph, delay: 0.06 + order * 0.04 } }}
        className="pvc__rest"
      >
        +{count}
      </motion.div>
    </li>
  );
}

function Avatar({ person }: { person: ChatRoomPerson }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="pvc__avatar" src={person.src} alt="" width={46} height={46} draggable={false} decoding="async" />
  );
}

/* lucide: chevron-down */
function Chevron() {
  return (
    <svg className="pvc__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/* text that rolls up when it changes; give it a new key to trigger the roll */
function Swap({ distance, children }: { distance: number; children: string }) {
  return (
    <motion.span initial={{ opacity: 0, y: distance }} animate={{ opacity: 1, y: 0 }} transition={morph} className="pvc__swap">
      {children}
    </motion.span>
  );
}

/*
 * The equaliser on the active faces and the activity badge: transform only, so
 * the bars run on the compositor and never touch layout.
 */
const barPattern = [
  { h: [0.35, 1, 0.5, 0.8, 0.35], d: 1.1 },
  { h: [0.7, 0.3, 1, 0.45, 0.7], d: 0.9 },
  { h: [0.5, 0.9, 0.3, 1, 0.5], d: 1.25 },
  { h: [0.9, 0.45, 0.75, 0.3, 0.9], d: 1.0 },
];

function Bars({ size }: { size: "sm" | "lg" }) {
  return (
    <span className={`pvc__bars pvc__bars--${size}`} aria-hidden="true">
      {barPattern.map((b, i) => (
        <motion.span
          key={i}
          className="pvc__bar"
          style={{ originY: 0.5 }}
          animate={{ scaleY: b.h }}
          transition={{ duration: b.d, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </span>
  );
}
