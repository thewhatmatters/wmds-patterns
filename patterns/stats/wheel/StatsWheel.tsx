/**
 * Stats — Wheel: a handful of results of different kinds (a count, a sum, a percentage, a time, a ratio) on a
 * drum the visitor turns, beside a short statement (after Abatable's results section). The row in the middle is
 * lit: its number in the brand accent, its label at full strength, its sentence of detail under it. The rows
 * above and below lean away, shrink a little and fade with distance, and the band's edges cut the outer ones
 * off softly, as if the wheel went on. After the last figure comes the first.
 *
 * Turning: the up / down WMDS IconButtons (one row a press), a vertical drag with a mouse or pen (the release
 * carries its speed into a spring that settles on a row), a click or tap on any row, and Up / Down / Home / End
 * with the wheel focused. The mouse wheel and touch drags are left to the page, so it always scrolls past.
 * Nothing moves on its own: one short roll in to the first figure when the section first comes on screen.
 *
 * Motion (motion.dev, `motion/react`, the WMDS peer): one motion value, the wheel's position in rows
 * (fractional), drives a transform per row (y, scale, a small rotateX under a shared perspective), its opacity
 * and its colours, so the light passes from row to row during a turn. Rows are placed in CSS units, so the
 * server renders the resting pose from the same maths. Under reduced motion turns jump to the row, a drag
 * stops where it's let go (on the nearest row) and there's no roll in.
 *
 * Below md the wheel gives way to a plain ruled list of every figure in the same type.
 */
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";
import { Band, IconButton, cn } from "@thewhatmatters/wmds";

export interface StatsWheelFigure {
  /** Stable id, e.g. "clients". */
  id: string;
  /** The figure exactly as shown, already formatted: "18,000+", "$1.2m", "94%", "6 weeks", "1 in 3". */
  value: string;
  /** What it counts, plain and short: one line, two at most. */
  label: string;
  /** Optional: one sentence, shown under the label while this figure is lit (always in the phone list). */
  detail?: string;
  /** Optional: where the figure comes from, shown small with the detail. */
  source?: string;
}

export interface StatsWheelProps {
  /** Optional: a short label above the statement. */
  eyebrow?: ReactNode;
  /** The statement: the section's `h2`, one or two sentences. */
  heading: ReactNode;
  /** Optional: a line under the statement. */
  lead?: ReactNode;
  /** Slot, optional: one action under the statement, e.g. a WMDS outline `<Button size="lg">`. */
  action?: ReactNode;
  /** The figures, in order: 3 to about 12. */
  figures: StatsWheelFigure[];
  /** `inverse` (default): the brand's dark field. `default`: the page's own light field. */
  tone?: "inverse" | "default";
  /** Which figure is lit at first (an index). Default 0. */
  start?: number;
  /** Rows fully shown either side of the lit one. Default 2 (five rows, the outer two more cut off). */
  reach?: number;
  /** The wheel's accessible name. Default "Figures". */
  wheelLabel?: string;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

/** The heading unit: the left five columns from lg, over the wheel below it. */
const introClasses = "col-span-full flex flex-col items-start lg:col-span-5 lg:pt-8";
const headingClasses = "max-w-[24em] text-balance type-heading-1 text-fg";
const leadClasses = "mt-4 max-w-[34em] type-large text-fg";
/**
 * md–lg: the wheel under the statement, full width; from lg the right six columns (7–12). Its sizes, until the
 * rows are measured (and on the server): one display line, 24px between rows, two lines of detail.
 */
const stageClasses =
  "col-span-full mt-8 hidden [--wheel-line:calc(var(--text-display-2-size)_*_var(--text-display-2-leading))] [--wheel-open:calc(var(--leading-base)_*_2_+_var(--grid-baseline))] [--wheel-pitch:calc(var(--wheel-line)_+_var(--leading-base))] md:grid md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-x-6 lg:col-span-6 lg:col-start-7 lg:mt-0";
/**
 * The wheel: one tab stop. Its rows sit in one grid cell (a subgrid each, so every number shares one right edge)
 * under a shared perspective; the band fades them out softly at its top and bottom edges.
 */
const wheelClasses =
  "relative min-w-0 select-none overflow-hidden rounded-[var(--radius-surface-md)] outline-none [perspective:1100px] focus-visible:ring-2 focus-visible:ring-focus-ring data-[ready]:cursor-grab data-[dragging]:cursor-grabbing";
const fadeClasses = "absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent,black_10%,black_90%,transparent)]";
/** All rows in the same cell, laid on the wheel's middle line. */
const rowsClasses = "absolute inset-x-0 top-[calc(50%_-_(var(--wheel-line)_+_var(--wheel-open))_*_0.5)] grid grid-cols-[max-content_minmax(0,1fr)] gap-x-6 [transform-style:preserve-3d]";
const rowClasses = "col-span-full row-start-1 grid origin-[var(--wheel-seam,40%)_calc(var(--wheel-line)_*_0.5)] grid-cols-subgrid grid-rows-[minmax(var(--wheel-line),auto)_auto] [backface-visibility:hidden]";
/** The figures' type, wheel and list alike: one display step, tabular so widths don't jump between rows. */
const figureType = "type-display-2 tabular-nums";
const valueClasses = cn("col-start-1 row-start-1 self-center whitespace-nowrap text-right", figureType);
const labelClasses = "col-start-2 row-start-1 self-center text-balance type-large";
const detailClasses = "col-start-2 row-start-2 max-w-[32em] pt-2 type-large text-muted";
const sourceClasses = "mt-2 block type-caption text-muted";
/** The two turn buttons at the wheel's right edge, level with the lit row. */
const turnClasses = "flex translate-y-[calc(var(--wheel-open)_*_-0.5)] flex-col gap-3";
/** Phones: every figure in a plain ruled list, same type. */
const listClasses = "col-span-full mt-8 grid md:hidden";
const listItemClasses = "grid gap-1 border-t border-border py-6 last:border-b";
const listValueClasses = cn("order-first text-brand-outline", figureType);
const listLabelClasses = "type-large text-fg";
const listDetailClasses = "mt-1 type-large text-muted";

/** Degrees of drum per row: rows bunch up towards the edges as a drum's would. */
const STEP = 18;
/** How far a row leans back per row from the middle, capped: modest, so labels read two rows out. */
const LEAN = 13;
const LEAN_MAX = 36;
/** Scale lost per row from the middle. */
const SHRINK = 0.085;
/** A turn: a spring that keeps any speed it already has, so quick presses queue without a jolt. */
const TURN = { type: "spring", stiffness: 210, damping: 30, mass: 1 } as const;

const rad = (deg: number) => (deg * Math.PI) / 180;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Where a row at `offset` rows from the middle sits, in row pitches (a drum: sin of its angle). */
const drum = (offset: number) => Math.sin(rad(clamp(offset * STEP, -90, 90))) / rad(STEP);
/** -T/2..T/2: a row's offset from the middle on a loop of `total` rows. */
function wrap(value: number, total: number) {
  const w = ((value % total) + total) % total;
  return w > total / 2 ? w - total : w;
}
/** How lit a row is: 1 in the middle, 0 a row away. */
const lit = (offset: number) => Math.max(0, 1 - Math.abs(offset));
/**
 * Fade with distance: 70% a row out, 60% two rows out (the dimmest fully shown row, measured at 3:1 or better
 * for its number on every field); gone past `reach` + 1.5 so the loop's seam is never seen. */
function fade(offset: number, reach: number) {
  const d = Math.abs(offset);
  if (d <= 1) return 1 - 0.3 * d;
  if (d <= reach) return 0.7 - (0.1 * (d - 1)) / Math.max(1, reach - 1);
  return Math.max(0, 0.6 * (1 - (d - reach) / 1.5));
}

export function StatsWheel({
  eyebrow,
  heading,
  lead,
  action,
  figures,
  tone = "inverse",
  start = 0,
  reach = 2,
  wheelLabel = "Figures",
  className,
}: StatsWheelProps) {
  const headingId = useId();
  const hintId = useId();
  const count = figures.length;
  // Enough copies for the loop's seam to sit past the last visible row.
  const copies = Math.max(1, Math.ceil((2 * reach + 4) / count));
  const total = count * copies;
  const reduce = useReducedMotion();

  const sectionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wheelRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDListElement>(null);
  /** The wheel's position in rows. Unbounded; rows wrap it themselves. */
  const position = useMotionValue(start);
  /** Where the wheel is going (an integer), so presses add up while a turn is under way. */
  const target = useRef(start);
  const turning = useRef<AnimationPlaybackControls | null>(null);
  /** Pixel sizes for drag and click maths, measured from the rows. */
  const size = useRef({ pitch: 96, open: 64 });
  const [ready, setReady] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [announce, setAnnounce] = useState("");

  const indexOf = (p: number) => ((Math.round(p) % count) + count) % count;

  function settled(quiet = false) {
    if (wheelRef.current) wheelRef.current.style.willChange = "";
    if (quiet) return;
    const figure = figures[indexOf(target.current)];
    setAnnounce(`${figure.value} ${figure.label}. ${indexOf(target.current) + 1} of ${count}.`);
  }

  function go(to: number, velocity?: number, quiet = false) {
    target.current = to;
    turning.current?.stop();
    if (reduce) {
      position.jump(to);
      settled(quiet);
      return;
    }
    if (wheelRef.current) wheelRef.current.style.willChange = "transform";
    turning.current = animate(position, to, { ...TURN, ...(velocity === undefined ? {} : { velocity }), onComplete: () => settled(quiet) });
  }
  const turn = (by: number) => go(target.current + by);
  /** The nearest position that lights figure `index`, the short way round. */
  const toFigure = (index: number) => turn(wrap(index - indexOf(target.current), count));

  // Measure the rows once laid out (and on resize): pitch from the tallest head, the gap a lit detail needs,
  // and the seam between numbers and labels for the rows' transform origin. Written as CSS variables, so the
  // rows (placed in CSS units) follow without a render.
  useEffect(() => {
    const rows = rowsRef.current;
    const wheel = wheelRef.current;
    const stage = stageRef.current;
    if (!rows || !wheel || !stage) return;
    const measure = () => {
      const items = [...rows.querySelectorAll<HTMLElement>("[data-row]")];
      if (items.length === 0 || items[0].offsetWidth === 0) return;
      const gap = parseFloat(getComputedStyle(rows).columnGap) || 0;
      let head = 0;
      let open = 0;
      let seam = 0;
      for (const item of items) {
        const value = item.querySelector<HTMLElement>("[data-value]");
        const label = item.querySelector<HTMLElement>("[data-label]");
        const detail = item.querySelector<HTMLElement>("[data-detail]");
        head = Math.max(head, value?.offsetHeight ?? 0, label?.offsetHeight ?? 0);
        open = Math.max(open, detail?.offsetHeight ?? 0);
        seam = Math.max(seam, value?.offsetWidth ?? 0);
      }
      const line = parseFloat(getComputedStyle(items[0]).gridTemplateRows) || head;
      // 24px between rows: the --leading-base step, as in the server fallback.
      const pitch = Math.max(head, line) + 24;
      size.current = { pitch, open };
      stage.style.setProperty("--wheel-pitch", `${pitch}px`);
      stage.style.setProperty("--wheel-open", `${open}px`);
      rows.style.setProperty("--wheel-seam", `${seam + gap / 2}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wheel);
    return () => observer.disconnect();
  }, [figures]);

  // Hydrated: the buttons and the grab cursor come in (they do nothing without JavaScript). If the section is
  // still off screen, wind the wheel back two rows so it can roll in to the first figure when it arrives.
  const inView = useInView(sectionRef, { once: true, amount: 0.4 });
  const rolled = useRef(false);
  useEffect(() => {
    setReady(true);
    const box = sectionRef.current?.getBoundingClientRect();
    const offscreen = box ? box.top > window.innerHeight || box.bottom < 0 : false;
    if (offscreen && !reduce) position.jump(start - 2);
    else rolled.current = true;
    // Only on mount: the server's pose is the resting one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!inView || rolled.current) return;
    rolled.current = true;
    go(target.current, undefined, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const keys: Record<string, () => void> = {
      ArrowUp: () => turn(-1),
      ArrowDown: () => turn(1),
      Home: () => toFigure(0),
      End: () => toFigure(count - 1),
    };
    const run = keys[event.key];
    if (!run) return;
    event.preventDefault();
    run();
  }

  // Drag: mouse and pen only. Touch is left to the page (it scrolls); a tap still turns through the click.
  const drag = useRef<{ id: number; y: number; from: number; moved: boolean; samples: { t: number; p: number }[] } | null>(null);
  const suppressClick = useRef(false);
  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || event.button !== 0) return;
    turning.current?.stop();
    drag.current = { id: event.pointerId, y: event.clientY, from: position.get(), moved: false, samples: [] };
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const dy = event.clientY - d.y;
    if (!d.moved) {
      if (Math.abs(dy) < 4) return;
      d.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
      if (wheelRef.current) wheelRef.current.style.willChange = "transform";
    }
    // Dragging down brings the rows above to the middle.
    const p = d.from - dy / size.current.pitch;
    position.set(p);
    const now = performance.now();
    d.samples.push({ t: now, p });
    while (d.samples.length > 2 && now - d.samples[0].t > 100) d.samples.shift();
  }
  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    suppressClick.current = true;
    setDragging(false);
    const first = d.samples[0];
    const last = d.samples[d.samples.length - 1];
    const dt = first && last ? (last.t - first.t) / 1000 : 0;
    const velocity = dt > 0 ? (last.p - first.p) / dt : 0;
    const here = position.get();
    // Throw: carry the speed a little way, then settle on a row, never between two; at most three rows a throw.
    const thrown = reduce ? here : here + clamp(velocity * 0.18, -3, 3);
    go(Math.round(thrown), reduce ? undefined : velocity);
  }
  // A click (or tap) on a row brings it to the middle: find the row nearest the pointer on the drum.
  function onClick(event: MouseEvent<HTMLDivElement>) {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    const wheel = wheelRef.current;
    if (!wheel) return;
    const box = wheel.getBoundingClientRect();
    const { pitch, open } = size.current;
    // The lit row's head sits half the detail gap above the wheel's middle.
    const y = event.clientY - (box.top + box.height / 2 - open / 2);
    const now = position.get() - target.current;
    let best = 0;
    let bestDistance = Infinity;
    for (let step = -reach - 1; step <= reach + 1; step += 1) {
      const offset = step - now;
      const at = pitch * drum(offset) + open * clamp(offset, 0, 1);
      const distance = Math.abs(at - y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = step;
      }
    }
    if (best !== 0) turn(best);
    wheel.focus({ preventScroll: true });
  }

  // The wheel's height follows `reach` (worked out here); everything else about it is in its classes.
  const wheelStyle = {
    height: `calc(var(--wheel-pitch) * ${(2 * drum(reach + 0.5)).toFixed(3)} + var(--wheel-line) + var(--wheel-open))`,
  } as CSSProperties;

  const rows = Array.from({ length: total }, (_, slot) => ({ slot, figure: figures[slot % count], real: slot < count }));

  return (
    <div ref={sectionRef} className={cn("relative w-full", className)} data-pattern="stats-wheel">
      <Band tone={tone} aria-labelledby={headingId}>
        <div className={introClasses}>
          {eyebrow ? (
            <p className="mb-3 type-eyebrow text-muted" data-slot="eyebrow" data-slot-optional="">
              {eyebrow}
            </p>
          ) : null}
          <h2 id={headingId} className={headingClasses} data-slot="heading">
            {heading}
          </h2>
          {lead ? (
            <p className={leadClasses} data-slot="lead" data-slot-optional="">
              {lead}
            </p>
          ) : null}
          {action ? (
            <div className="mt-8" data-slot="action" data-slot-optional="">
              {action}
            </div>
          ) : null}
        </div>

        <div ref={stageRef} className={stageClasses} data-slot="figures">
          <div
            ref={wheelRef}
            className={wheelClasses}
            style={wheelStyle}
            role="group"
            aria-label={wheelLabel}
            aria-describedby={hintId}
            tabIndex={0}
            data-ready={ready ? "" : undefined}
            data-dragging={dragging ? "" : undefined}
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onClick={onClick}
          >
            <div className={fadeClasses}>
              <dl ref={rowsRef} className={rowsClasses}>
                {rows.map(({ slot, figure, real }) => (
                  <WheelRow key={slot} slot={slot} total={total} reach={reach} position={position} figure={figure} real={real} />
                ))}
              </dl>
            </div>
          </div>
          <div className={cn(turnClasses, !ready && "invisible")} data-slot="turn">
            <IconButton size="md" role="outline" aria-label="Previous figure" icon={<Arrow up />} onClick={() => turn(-1)} />
            <IconButton size="md" role="outline" aria-label="Next figure" icon={<Arrow />} onClick={() => turn(1)} />
          </div>
          <p id={hintId} className="sr-only">
            Turn with the up and down arrow keys, or the previous and next buttons.
          </p>
          <p className="sr-only" aria-live="polite">
            {announce}
          </p>
        </div>

        {/* Phones: the same figures as a plain ruled list. */}
        <dl className={listClasses} data-slot="list">
          {figures.map((figure) => (
            <div key={figure.id} className={listItemClasses}>
              <dt className={listLabelClasses}>{figure.label}</dt>
              <dd className={listValueClasses}>{figure.value}</dd>
              {figure.detail || figure.source ? (
                <dd className={listDetailClasses}>
                  {figure.detail}
                  {figure.source ? <span className={sourceClasses}>{figure.source}</span> : null}
                </dd>
              ) : null}
            </div>
          ))}
        </dl>
      </Band>
    </div>
  );
}

/**
 * One row of the wheel. The first copy of each figure is the real one (screen readers read the list in order,
 * without turning anything); the rest are copies for the eye, hidden from assistive tech and inert. Copies keep
 * the dt / dd tags so the list stays valid HTML.
 */
function WheelRow({
  slot,
  total,
  reach,
  position,
  figure,
  real,
}: {
  slot: number;
  total: number;
  reach: number;
  position: MotionValue<number>;
  figure: StatsWheelFigure;
  real: boolean;
}) {
  const offset = useTransform(position, (p) => wrap(slot - p, total));
  const transform = useTransform(offset, (o) => {
    const y = `calc(var(--wheel-pitch) * ${drum(o).toFixed(4)} + var(--wheel-open) * ${clamp(o, 0, 1).toFixed(4)})`;
    const lean = clamp(-o * LEAN, -LEAN_MAX, LEAN_MAX).toFixed(2);
    const scale = (1 - SHRINK * Math.min(Math.abs(o), reach + 1)).toFixed(4);
    return `translateY(${y}) rotateX(${lean}deg) scale(${scale})`;
  });
  const opacity = useTransform(offset, (o) => fade(o, reach));
  // The light follows closeness to the middle continuously: accent → ink for the number, ink → muted for the label.
  const valueColor = useTransform(offset, (o) => `color-mix(in oklab, var(--color-brand-outline) ${(lit(o) * 100).toFixed(1)}%, var(--color-text-secondary))`);
  const labelColor = useTransform(offset, (o) => `color-mix(in oklab, var(--color-text-primary) ${(lit(o) * 100).toFixed(1)}%, var(--color-text-secondary))`);
  const detailOpacity = useTransform(offset, (o) => clamp(1 - Math.abs(o) * 1.6, 0, 1));
  return (
    <motion.div
      className={rowClasses}
      style={{ transform, opacity }}
      data-row={real ? "" : undefined}
      aria-hidden={real ? undefined : true}
      inert={real ? undefined : true}
    >
      <dt className={labelClasses} data-label="">
        <motion.span style={{ color: labelColor }}>{figure.label}</motion.span>
      </dt>
      <dd className={valueClasses} data-value="">
        <motion.span style={{ color: valueColor }}>{figure.value}</motion.span>
      </dd>
      {figure.detail || figure.source ? (
        <motion.dd className={detailClasses} style={{ opacity: detailOpacity }} data-detail="">
          {figure.detail}
          {figure.source ? <span className={sourceClasses}>{figure.source}</span> : null}
        </motion.dd>
      ) : null}
    </motion.div>
  );
}

/** Up / down arrow for the turn buttons (WMDS takes the glyph as a slot; no icon set is imported here). */
function Arrow({ up = false }: { up?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true" className={up ? "rotate-180" : undefined}>
      <path d="M8 2.5v11M3.5 9 8 13.5 12.5 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
