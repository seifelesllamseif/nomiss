"use client";

import {
  createElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent as ReactKeyboardEvent,
  type SVGProps,
} from "react";
import { AnimatePresence, LayoutGroup, motion, type Transition, type Variants } from "motion/react";
import "./liquid-tabs.css";

/**
 * Liquid Tabs: what needs attention in a project, one tab per kind, each a list of steps.
 *
 * The card's body and the active tab are drawn as two shapes merged by a goo
 * filter, so the tab reads as part of the card, a folder tab, and when you
 * switch, it slides under the next label and flows into the body on the way.
 * The rows leave toward the side you came from and arrive from the side you
 * went to, through a blur. Up to three tabs show; with more, the chevron opens
 * the overflow: picking one replaces the third tab, its label rolling over as
 * the tab slides to it. Arrow keys move between tabs. A row opens its step.
 */

export type LiquidTabsItem = { id: string; title: string; subtitle: string; time: string };
export type LiquidTabsTab = { id: string; label: string; items: LiquidTabsItem[] };

export type LiquidTabsProps = {
  theme?: "light" | "dark";
  /** The card's corner radius, 0 to 40px. */
  corner?: number;
  /** 1 to 5 tabs. Past three, tabs 3 and on share the third slot through the overflow menu. */
  tabs: LiquidTabsTab[];
  /** Visible rows before the list scrolls. */
  rows?: number;
  /** Shown for a tab with no items. */
  emptyText?: string;
  /** Fired when a row is pressed, with its tab's id. */
  onSelect?: (item: LiquidTabsItem, tabId: string) => void;
};

type IconType = ComponentType<SVGProps<SVGSVGElement> & { size?: number | string; strokeWidth?: number | string }>;

/* ── icons: Lucide's, inlined, so the component needs nothing but Motion ── */

type IconNode = [string, Record<string, string>][];
function lucide(node: IconNode): IconType {
  function Icon({ size = 24, strokeWidth = 2, ...props }: SVGProps<SVGSVGElement> & { size?: number | string; strokeWidth?: number | string }) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...props}
      >
        {node.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }))}
      </svg>
    );
  }
  return Icon;
}

const Check = lucide([["path", {"d": "M20 6 9 17l-5-5"}]]);
const ChevronDown = lucide([["path", {"d": "m6 9 6 6 6-6"}]]);
/* every row is a step file */
const FileText = lucide([["path", {"d": "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"}], ["path", {"d": "M14 2v4a2 2 0 0 0 2 2h4"}], ["path", {"d": "M10 9H8"}], ["path", {"d": "M16 13H8"}], ["path", {"d": "M16 17H8"}]]);

/* ── motion ── */

const TAB_H = 52; // the tab strip
const ROW_H = 72; // one row

/* springs with no wobble, just a smooth settle */
const blobSpring: Transition = { type: "spring", visualDuration: 0.55, bounce: 0.12 };
const smooth: Transition = { type: "spring", visualDuration: 0.4, bounce: 0 };
const glide: Transition = { type: "spring", visualDuration: 0.3, bounce: 0 };

const listVariants: Variants = {
  initial: {},
  animate: { transition: { staggerChildren: 0.04, delayChildren: 0.05 } },
  exit: { transition: { staggerChildren: 0.02 } },
};

const rowVariants: Variants = {
  initial: (dir: number) => ({ opacity: 0, x: dir * 18, filter: "blur(4px)" }),
  animate: {
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transition: { type: "spring", visualDuration: 0.45, bounce: 0 },
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -18,
    filter: "blur(4px)",
    transition: { duration: 0.2, ease: [0.4, 0, 0.2, 1] },
  }),
};

/* ── component ── */

export default function LiquidTabs({ corner = 20, rows = 6, theme = "light", tabs, emptyText = "Nothing here.", onSelect }: LiquidTabsProps) {
  const radius = Math.min(40, Math.max(0, corner));
  /* the card keeps one height across tabs: as tall as the longest list, up to `rows`, then the list scrolls */
  const rowCount = Math.max(1, Math.min(rows, Math.max(0, ...tabs.map((t) => t.items.length))));

  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gooId = `pltabs-goo-${uid}`;

  const overflowTabs = tabs.length > 3 ? tabs.slice(2) : [];

  const [thirdId, setThirdId] = useState<string>();
  const third = overflowTabs.find((t) => t.id === thirdId) ?? overflowTabs[0] ?? tabs[2];
  const visibleTabs = [tabs[0], tabs[1], third].filter((t): t is LiquidTabsTab => !!t);

  /* a tab that drops out of new data falls back to the first */
  const [activeId, setActiveId] = useState<string>();
  const active = visibleTabs.find((t) => t.id === activeId) ?? visibleTabs[0];
  const [dir, setDir] = useState(1);
  const [hovered, setHovered] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  /* the active tab is measured, so the liquid tab can slide under it */
  const rootRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [blob, setBlob] = useState<{ x: number; w: number } | null>(null);

  const activeKey = active?.id;
  const measure = useCallback(() => {
    const root = rootRef.current;
    const el = activeKey && tabRefs.current[activeKey];
    if (!root || !el) return;
    const r = root.getBoundingClientRect();
    const t = el.getBoundingClientRect();
    setBlob({ x: t.left - r.left, w: t.width });
  }, [activeKey]);

  const visibleKey = visibleTabs.map((t) => `${t.id}:${t.label}`).join("|");
  useLayoutEffect(measure, [measure, visibleKey]);

  useEffect(() => {
    const ro = new ResizeObserver(measure);
    if (rootRef.current) ro.observe(rootRef.current);
    Object.values(tabRefs.current).forEach((el) => el && ro.observe(el));
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, [measure, visibleKey]);

  const selectTab = (tab: LiquidTabsTab) => {
    if (!active || tab.id === active.id) return;
    setDir(tabs.indexOf(tab) > tabs.indexOf(active) ? 1 : -1);
    setHovered(null);
    setActiveId(tab.id);
  };

  const onTabKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = visibleTabs[(index + (e.key === "ArrowRight" ? 1 : -1) + visibleTabs.length) % visibleTabs.length];
    selectTab(next);
    tabRefs.current[next.id]?.focus();
  };

  const pickOverflow = (tab: LiquidTabsTab) => {
    setMenuOpen(false);
    setThirdId(tab.id);
    selectTab(tab);
  };

  /* the menu closes on a press outside it, or Escape */
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  if (!active) return null;
  const items = active.items;

  return (
    <LayoutGroup id={uid}>
      <div ref={rootRef} className="pltabs" data-theme={theme} style={{ height: TAB_H + rowCount * ROW_H + 8 }}>
        {/* the goo: blur, then pull the alpha back to a hard edge */}
        <svg aria-hidden="true" className="pltabs__defs">
          <defs>
            <filter id={gooId} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
              <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
              <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" />
            </filter>
          </defs>
        </svg>

        {/* the grey strip behind the inactive tabs */}
        <div
          aria-hidden="true"
          className="pltabs__strip"
          style={{ height: TAB_H + radius, borderTopLeftRadius: radius + 4, borderTopRightRadius: radius + 4 }}
        />

        {/* the card: its body and the liquid tab, merged by the goo */}
        <div aria-hidden="true" className="pltabs__surface">
          <div className="pltabs__gooLayer" style={{ filter: `url(#${gooId})` }}>
            <div className="pltabs__body" style={{ top: TAB_H, borderRadius: radius + 2 }} />
            {blob && (
              <motion.div
                className="pltabs__blob"
                style={{ height: TAB_H + 18, borderRadius: radius + 2 }}
                initial={false}
                animate={{ x: blob.x, width: blob.w }}
                transition={blobSpring}
              />
            )}
          </div>
        </div>

        {/* ── tabs ── */}
        <div className="pltabs__bar" style={{ height: TAB_H }}>
          <div role="tablist" aria-label="Needs attention" className="pltabs__tabs">
            {visibleTabs.map((tab, i) => {
              const isActive = tab.id === active.id;
              return (
                <button
                  key={i}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => selectTab(tab)}
                  onKeyDown={(e) => onTabKeyDown(e, i)}
                  className="pltabs__tab"
                  data-active={isActive}
                >
                  <span className="pltabs__tabLabel">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={tab.id}
                        className="pltabs__tabText"
                        initial={{ y: 10, opacity: 0, filter: "blur(3px)" }}
                        animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                        exit={{ y: -10, opacity: 0, filter: "blur(3px)" }}
                        transition={smooth}
                      >
                        {tab.label}
                      </motion.span>
                    </AnimatePresence>
                  </span>

                  {isActive && <motion.span layoutId="underline" className="pltabs__underline" transition={blobSpring} />}
                </button>
              );
            })}
          </div>

          {/* the overflow: a chevron and its menu, only past three tabs */}
          {overflowTabs.length > 0 && (
            <div ref={menuRef} className="pltabs__more">
              <button
                type="button"
                aria-label="More tabs"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
                className="pltabs__chevron"
              >
                <motion.span animate={{ rotate: menuOpen ? 180 : 0 }} transition={smooth} className="pltabs__chevronIcon">
                  <ChevronDown size={18} strokeWidth={2.4} />
                </motion.span>
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, scale: 0.95, y: -6, filter: "blur(4px)" }}
                    animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, scale: 0.97, y: -4, filter: "blur(3px)" }}
                    transition={smooth}
                    style={{ transformOrigin: "top right", borderRadius: Math.max(10, radius - 6) }}
                    className="pltabs__menu"
                  >
                    {overflowTabs.map((tab, i) => (
                      <motion.button
                        key={tab.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={third === tab}
                        onClick={() => pickOverflow(tab)}
                        initial={{ opacity: 0, x: 6 }}
                        animate={{ opacity: 1, x: 0, transition: { ...glide, delay: 0.03 * i } }}
                        className="pltabs__menuItem"
                      >
                        {tab.label}
                        {third === tab && (
                          <motion.span layoutId="menu-check" transition={glide} className="pltabs__check">
                            <Check size={14} strokeWidth={2.6} />
                          </motion.span>
                        )}
                      </motion.button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* ── rows ── */}
        <div
          role="tabpanel"
          aria-label={active.label}
          className="pltabs__panel"
          style={{ height: rowCount * ROW_H }}
          onMouseLeave={() => setHovered(null)}
        >
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.ul
              key={active.id}
              aria-label={`${active.label} steps`}
              custom={dir}
              variants={listVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              layoutScroll
              className="pltabs__list"
            >
              {items.length === 0 && (
                <motion.li custom={dir} variants={rowVariants} className="pltabs__empty" style={{ height: ROW_H }}>
                  {emptyText}
                </motion.li>
              )}
              {items.map((item, i) => {
                const hideDivider = hovered === i || hovered === i - 1;
                return (
                  <motion.li key={item.id} custom={dir} variants={rowVariants} className="pltabs__item">
                    {i > 0 && <span aria-hidden="true" className="pltabs__divider" style={{ opacity: hideDivider ? 0 : 1 }} />}

                    <motion.button
                      type="button"
                      onClick={() => onSelect?.(item, active.id)}
                      onMouseEnter={() => setHovered(i)}
                      onFocus={() => setHovered(i)}
                      whileTap={{ scale: 0.985 }}
                      transition={glide}
                      className="pltabs__row"
                      style={{ height: ROW_H }}
                    >
                      {hovered === i && (
                        <motion.span
                          layoutId="row-hover"
                          aria-hidden="true"
                          className="pltabs__hover"
                          style={{ borderRadius: Math.max(8, radius - 8) }}
                          transition={smooth}
                        />
                      )}

                      <span className="pltabs__avatar">
                        <FileText size={17} strokeWidth={2.4} />
                      </span>

                      <span className="pltabs__text">
                        <span className="pltabs__title">{item.title}</span>
                        <span className="pltabs__subtitle">{item.subtitle}</span>
                      </span>

                      <span className="pltabs__time">{item.time}</span>
                    </motion.button>
                  </motion.li>
                );
              })}
            </motion.ul>
          </AnimatePresence>
        </div>
      </div>
    </LayoutGroup>
  );
}
