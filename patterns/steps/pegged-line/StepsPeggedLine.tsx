/**
 * Steps — Pegged Line: every step of a process at a glance, as tall cards pegged to one thick line that runs off both
 * edges of the page (after Dovv Studio's process section). The cards hang high and low, each at its own small tilt,
 * in one flat WMDS chart colour each. From lg they hang in a row; below lg the line runs down the page instead.
 *
 * Motion (motion.dev, `motion/react`, the WMDS peer), and it only answers the visitor: a mouse or pen crossing a card
 * pushes it the way it's going and as fast (useVelocity into a loose useSpring), a card can be pulled a short way and
 * let go, and the row drops onto the line once, on arrival. The line is worked out from where the pegs are on every
 * frame, so it follows, stretches and sags with the cards and can't come off them. Nothing runs once they're still.
 * With reduced motion, before hydration and without JavaScript, everything is simply in its resting place.
 */
import { useEffect, useId, useMemo, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import {
  animate,
  motion,
  motionValue,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
  type PanInfo,
} from "motion/react";
import { Band, Card, Chip, cn, type BandTone } from "@thewhatmatters/wmds";

/** A WMDS chart colour, by its number. */
export type StepsPeggedLineColor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export interface StepsPeggedLineStep {
  /** A stable name for the step, e.g. "collect". */
  id: string;
  /** What happens, in two to four words: "We pick it up". */
  title: string;
  /** One or two short sentences, up to about 110 characters. */
  text: ReactNode;
  /** Optional: a few words on a sticker over the card's top corner, e.g. "Free". Use it on one or two steps. */
  tag?: string;
  /** Slot, optional: one link under the text, e.g. a WMDS `<TextLink>`. */
  link?: ReactNode;
  /** Slot, optional: an icon or a small picture in the space under the number. */
  visual?: ReactNode;
  /** The card's WMDS chart colour. Default: the next one in `colors`. */
  color?: StepsPeggedLineColor;
}

export interface StepsPeggedLineProps {
  /** Optional: a short label above the heading, e.g. "How it works". */
  eyebrow?: ReactNode;
  /** The section's heading, one short line. */
  heading: ReactNode;
  /** Optional: one sentence on the right half. */
  lead?: ReactNode;
  /** Slot, optional: one action under the lead, e.g. a WMDS `<Button size="lg">`. */
  action?: ReactNode;
  /** The steps in order, 3 to 5. Their numbers come from the order. */
  steps: StepsPeggedLineStep[];
  /** The WMDS Band tone for the section. Default `default` (the page's own colours). */
  tone?: BandTone;
  className?: string;
}

/* ---- The look. Every class is written out in full (never interpolated) so Tailwind sees it. ---- */

const headingClasses = "text-balance type-display-2 text-fg";
const asideClasses = "col-span-full flex flex-col items-start gap-6 lg:col-span-5 lg:col-start-7 lg:self-end";

/** The box the line and the list share: the same edges, so a place on one is the same place on the other. */
const stageClasses = "relative col-span-full -mb-12 mt-12 lg:-mx-3 lg:mb-0 lg:mt-10";
/** Below lg every row is as tall as the tallest, so the line's points are plain fractions of the list's height. */
const listClasses = "relative grid auto-rows-fr lg:auto-rows-auto";
const columns: Record<number, string> = { 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5" };
/** Below lg the cards take turns on the left and the right; from lg they share the row, 24px apart. */
const itemClasses = "relative w-[84%] pb-20 even:ml-auto md:w-[56%] md:pb-12 lg:w-auto lg:px-3 lg:even:ml-0";
/** From lg: how far down the line each peg sits (the same numbers as `drops`), with the rest of the drop under the card. */
const hangs = ["lg:pt-6 lg:pb-20", "lg:pt-26 lg:pb-0", "lg:pt-10 lg:pb-16", "lg:pt-24 lg:pb-2", "lg:pt-4 lg:pb-22"];
const drops = [24, 104, 40, 96, 16];
/**
 * The resting tilts, none past 4 degrees so the words stay easy to read. Neighbours turn at most 2.5 degrees toward each
 * other, so the foot of one never lands on the next.
 */
const tilts = [-3, -1.5, 1, 3, 1.5];

/** The colours the steps take in turn (WMDS chart colours). */
const colors: StepsPeggedLineColor[] = [5, 1, 7, 10, 6];
/**
 * A card is a WMDS field Card whose field is the step's chart colour: darkened 25% with white words in light mode, the
 * colour as it is with near-black words in dark mode (the library's coloured tiles, Randy, 2026-10-28), so all the
 * words in a row are one colour and clear AA.
 * WMDS-GAP: no "on" colour for the chart colours, so white and #111111 are set here.
 */
const inkClasses =
  "[--color-field:color-mix(in_srgb,var(--step)_75%,black)] [--color-on-field:white] " +
  "[[data-theme=dark]_&]:[--color-field:var(--step)] [[data-theme=dark]_&]:[--color-on-field:#111111]";
const cardClasses = "h-full min-h-72 cursor-grab select-none p-5 active:cursor-grabbing motion-reduce:cursor-auto md:p-6 lg:min-h-92 lg:p-5 xl:p-6";
/** The words can be selected; the rest of the card is what you pull. */
const wordsClasses = "mt-auto flex cursor-text select-text flex-col items-start gap-2 pt-8";
/** The link's look doesn't change; an invisible area makes it 44px tall to press (Links K6), filling the gap to the text. */
const linkClasses = "mt-1 [&_a]:relative [&_a]:inline-block [&_a]:after:absolute [&_a]:after:inset-x-0 [&_a]:after:-inset-y-2.5 [&_a]:after:content-['']";
const pegClasses = "pointer-events-none absolute -top-4 left-1/2 h-8 w-3 -translate-x-1/2 rounded-full border-2 border-fg bg-surface";
// WMDS-GAP: Badge stops at 24px, so the sticker is a read-only Chip turned by this wrapper.
const tagClasses = "pointer-events-none absolute -right-2 top-3 rotate-6 lg:-right-3 lg:top-6 xl:top-3";

/* ---- The line ---- */

interface Peg {
  /** How far the peg is pulled from its resting place, in px. */
  x: MotionValue<number>;
  y: MotionValue<number>;
  /** How far the card has swung from its resting tilt, in degrees, and where it's being pushed to. */
  swing: MotionValue<number>;
  push: MotionValue<number>;
}

/** How much a card's neighbours, and theirs, feel through the line. */
const felt = [1, 0.24, 0.06];
const feel = (from: number, to: number) => felt[Math.abs(from - to)] ?? 0;

/** Where a peg has moved to: its own pull, a share of its neighbours', and a little of the card's own swing. */
function moved(pegs: Peg[], index: number) {
  let x = -1.4 * pegs[index].swing.get();
  let y = 0.5 * Math.abs(pegs[index].swing.get());
  pegs.forEach((peg, other) => {
    x += peg.x.get() * feel(index, other);
    y += peg.y.get() * feel(index, other);
  });
  return { x, y };
}

type Point = { x: number; y: number };
const at = (p: Point) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;

/** The row's box is 1000 wide whatever the screen, and 1/16rem a unit down (1px at the usual text size); the ends are far enough out for any screen. */
const rowHeight = 160;
const rowSag = 14;
/**
 * The line across the row. Each stretch between two pegs keeps its length: pegs pulled apart draw it tight, pegs
 * pushed together let it sag (a shallow parabola of length L over a span d sags by √(3d(L − d) / 8)).
 */
function rowLine(pegs: Peg[], width: number, textScale: number) {
  const across = 1000 / width;
  const rest = pegs.map((_, i) => ({ x: ((i + 0.5) * 1000) / pegs.length, y: drops[i % drops.length] }));
  const now = pegs.map((_, i) => {
    const m = moved(pegs, i);
    return { x: rest[i].x + m.x * across, y: rest[i].y + m.y / textScale };
  });
  const first = now[0];
  const last = now[now.length - 1];
  // Each end bends once near its last peg, then carries straight on, off the screen.
  const [leftBend, rightBend] = [{ x: first.x - 160, y: first.y - 16 }, { x: last.x + 160, y: last.y - 12 }];
  const [left, right] = [{ x: -420, y: -46 }, { x: 1420, y: 12 }];
  const beyond = (bend: Point, end: Point) => ({ x: end.x + (end.x - bend.x) * 6, y: end.y + (end.y - bend.y) * 6 });
  let d = `M ${at(beyond(leftBend, left))} L ${at(left)} Q ${at(leftBend)} ${at(first)}`;
  for (let i = 1; i < now.length; i++) {
    const span = (a: Point, b: Point) => Math.hypot((b.x - a.x) / across / textScale, b.y - a.y);
    const wide = span(rest[i - 1], rest[i]);
    const length = wide + (8 * rowSag ** 2) / (3 * wide);
    const gap = span(now[i - 1], now[i]);
    const sag = Math.sqrt(Math.max(0, (3 * gap * (length - gap)) / 8));
    d += ` Q ${at({ x: (now[i - 1].x + now[i].x) / 2, y: (now[i - 1].y + now[i].y) / 2 + sag * 2 })} ${at(now[i])}`;
  }
  return `${d} Q ${at(rightBend)} ${at(right)} L ${at(beyond(rightBend, right))}`;
}

/** Below lg: the pegs' and the bends' places across the list, in %, for left-hand and right-hand cards. */
const phone = { pegs: [42, 58], bends: [106, -6] };
const tablet = { pegs: [28, 72], bends: [84, 16] };
/** The line down the page: 100 per card, going round the open side of each one on its way to the next peg. */
function columnLine(pegs: Peg[], width: number, height: number, { pegs: across, bends }: typeof phone) {
  const now = pegs.map((_, i) => {
    const m = moved(pegs, i);
    return { x: across[i % 2] + (m.x * 100) / width, y: i * 100 + (m.y * 100 * pegs.length) / height };
  });
  let d = `M ${at({ x: -40, y: -16 })} Q ${at({ x: 10, y: -14 })} ${at(now[0])}`;
  now.forEach((peg, i) => {
    const next = now[i + 1] ?? { x: 100 - across[i % 2] + (i % 2 ? -80 : 80), y: peg.y + 104 };
    d += ` C ${at({ x: bends[i % 2], y: peg.y + 12 })} ${at({ x: bends[i % 2], y: next.y - 22 })} ${at(next)}`;
  });
  return d;
}

function Line({ d, viewBox, className }: { d: MotionValue<string>; viewBox: string; className: string }) {
  return (
    <svg viewBox={viewBox} preserveAspectRatio="none" aria-hidden="true" className={cn("pointer-events-none absolute left-0 top-0 w-full overflow-visible text-fg", className)}>
      <motion.path d={d} fill="none" stroke="currentColor" strokeWidth="7" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ---- The motion ---- */

/** Pointer speed (px a second) to push (degrees), and the most a push or a pull can turn a card. */
const pushPerSpeed = 0.011;
const maxPush = 12;
const maxPull = 5;
/** How far a peg can be pulled, across and down, in px. It resists more the further it goes. */
const reach = { x: 38, y: 36 };
/** How high the cards wait before they drop onto the line, in px. */
const lift = 48;

const clamp = (value: number, most: number) => Math.max(-most, Math.min(most, value));
const resist = (value: number, most: number) => (Math.sign(value) * most * Math.abs(value)) / (Math.abs(value) + most * 1.6);

interface StepProps {
  step: StepsPeggedLineStep;
  index: number;
  pegs: Peg[];
  /** Push this card (degrees), and its neighbours a little. */
  push: (index: number, degrees: number) => void;
  onOver: (index: number, event: PointerEvent) => void;
  onOut: () => void;
}

function Step({ step, index, pegs, push, onOver, onOut }: StepProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLLIElement>(null);
  const peg = pegs[index];
  const tilt = tilts[index % tilts.length];

  // Loose enough to swing past and settle in about 1.3s; each card a little different, so they never move as one.
  const swing = useSpring(peg.push, { stiffness: 64 + (index % 3) * 9, damping: 5.2, restDelta: 0.02, restSpeed: 0.2 });
  useMotionValueEvent(swing, "change", (value) => peg.swing.set(value));
  const x = useTransform(() => moved(pegs, index).x);
  const y = useTransform(() => moved(pegs, index).y);
  const rotate = useTransform(() => tilt + peg.swing.get());
  const zIndex = useMotionValue(0);
  const color = { "--step": `var(--color-chart-categorical-${step.color ?? colors[index % colors.length]})` } as CSSProperties;

  // Arrival, once: a card still below the screen waits a little high, then drops onto the line. One that's already on
  // screen when the script starts stays where it is and only settles, so nothing jumps.
  const seen = useInView(ref, { once: true, amount: 0.45 });
  const arrived = useRef(false);
  useEffect(() => {
    if (reduce || arrived.current || !ref.current || ref.current.getBoundingClientRect().top <= window.innerHeight) return;
    peg.y.set(-lift);
    return () => {
      if (!arrived.current) peg.y.set(0);
    };
  }, [reduce, peg]);
  useEffect(() => {
    if (reduce || arrived.current || !seen) return;
    arrived.current = true;
    const delay = window.matchMedia("(min-width: 1024px)").matches ? index * 0.09 : 0;
    animate(peg.y, 0, { type: "spring", stiffness: 190, damping: 11, delay, ...(peg.y.get() === 0 ? { velocity: 260 } : null) });
    animate(peg.push, [0, tilt > 0 ? -7 : 7, 0], { duration: 0.4, delay: delay + 0.08 });
  }, [seen, reduce, index, peg, tilt]);

  // Pulling: from anywhere on the card but its words and links.
  const grip = useRef<{ below: number; touch: boolean } | null>(null);
  const pulling = useRef(false);
  const onPan = (_: unknown, { offset }: PanInfo) => {
    if (!pulling.current || !grip.current) return;
    const pullX = resist(offset.x, reach.x);
    peg.x.set(pullX);
    // On touch only sideways: up and down always scrolls the page.
    peg.y.set(grip.current.touch ? 0 : resist(offset.y, reach.y));
    // The card points at the hand holding it.
    const turn = (-Math.atan2(offset.x - pullX, grip.current.below) * 180) / Math.PI;
    push(index, clamp(turn, maxPull));
  };
  const letGo = () => {
    if (!pulling.current) return;
    pulling.current = false;
    zIndex.set(0);
    animate(peg.x, 0, { type: "spring", stiffness: 210, damping: 10 });
    animate(peg.y, 0, { type: "spring", stiffness: 210, damping: 10 });
    push(index, 0);
  };

  return (
    <motion.li ref={ref} className={cn(itemClasses, hangs[index % hangs.length])} style={{ zIndex }} data-slot="step">
      <motion.div
        className={cn("relative h-full touch-pan-y touch-pinch-zoom", inkClasses)}
        style={{ x, y, rotate, originY: 0, ...color }}
        onPointerMove={(event) => {
          if (reduce || pulling.current || event.pointerType === "touch") return;
          // A pressed button means pulling or selecting words: the card keeps still for that.
          if (event.buttons) onOut();
          else onOver(index, event);
        }}
        onPointerLeave={() => !pulling.current && onOut()}
        onPointerDown={(event) => {
          const held = event.target as HTMLElement;
          const top = event.currentTarget.getBoundingClientRect().top;
          grip.current = reduce || held.closest("[data-words], a, button") ? null : { below: Math.max(120, event.clientY - top), touch: event.pointerType === "touch" };
        }}
        onPanStart={() => {
          if (!grip.current) return;
          pulling.current = true;
          zIndex.set(1);
          peg.x.stop();
          peg.y.stop();
        }}
        onPan={onPan}
        onPanEnd={letGo}
        onFocus={(event) => {
          // A link reached with the keyboard gives its card a small swing.
          if (reduce || !(event.target as HTMLElement).matches(":focus-visible")) return;
          animate(peg.push, [0, 6, 0], { duration: 0.35 });
        }}
      >
        <Card as="article" tone="field" padding="bare" className={cardClasses}>
          <p className="type-eyebrow text-fg">{String(index + 1).padStart(2, "0")}</p>
          {step.visual != null ? (
            <div className="mt-6" data-slot="visual" data-slot-optional="">
              {step.visual}
            </div>
          ) : null}
          <div className={wordsClasses} data-words="">
            <h3 className="max-w-full text-balance type-heading-1 font-bold text-fg [overflow-wrap:anywhere]">{step.title}</h3>
            <p className="type-large text-fg">{step.text}</p>
            {step.link != null ? (
              <div className={linkClasses} data-slot="link" data-slot-optional="">
                {step.link}
              </div>
            ) : null}
          </div>
        </Card>
        <span className={pegClasses} aria-hidden="true" />
        {step.tag != null ? (
          <span className={tagClasses} data-slot="tag" data-slot-optional="">
            <Chip readOnly>{step.tag}</Chip>
          </span>
        ) : null}
      </motion.div>
    </motion.li>
  );
}

export function StepsPeggedLine({ eyebrow, heading, lead, action, steps, tone = "default", className }: StepsPeggedLineProps) {
  const headingId = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const count = steps.length;
  const pegs = useMemo<Peg[]>(
    () => Array.from({ length: count }, () => ({ x: motionValue(0), y: motionValue(0), swing: motionValue(0), push: motionValue(0) })),
    [count],
  );

  // The stage's size turns px into the line's own units. Until it's measured nothing has moved, so any size will do.
  const width = useMotionValue(1256);
  const height = useMotionValue(1600);
  const textScale = useMotionValue(1);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(() => {
      width.set(stage.offsetWidth);
      height.set(stage.offsetHeight);
      textScale.set(parseFloat(getComputedStyle(document.documentElement).fontSize) / 16);
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [width, height, textScale]);
  const row = useTransform(() => rowLine(pegs, width.get(), textScale.get()));
  const down = useTransform(() => columnLine(pegs, width.get(), height.get(), phone));
  const downWide = useTransform(() => columnLine(pegs, width.get(), height.get(), tablet));

  // The push: how fast the pointer is going across the card it's over, more the further below the peg it is.
  const pointer = useMotionValue(0);
  const speed = useVelocity(pointer);
  const over = useRef<{ index: number; arm: number } | null>(null);
  const push = (index: number, degrees: number) => pegs.forEach((peg, other) => peg.push.set(degrees * feel(index, other)));
  useMotionValueEvent(speed, "change", (value) => {
    if (over.current) push(over.current.index, clamp(-value * pushPerSpeed * over.current.arm, maxPush));
  });
  const onOver = (index: number, event: PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    // Coming in from elsewhere: start counting speed from here.
    if (!over.current) pointer.jump(event.clientX - event.movementX);
    over.current = { index, arm: 0.45 + 0.55 * Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)) };
    pointer.set(event.clientX);
  };
  const onOut = () => {
    if (over.current) push(over.current.index, 0);
    over.current = null;
  };

  return (
    <div className={cn("relative w-full overflow-x-clip", className)} data-pattern="steps-pegged-line">
      {/* WMDS Band: full width, the page grid inside, Band `md` spacing (48 top and bottom; Spacing S8). */}
      <Band tone={tone} aria-labelledby={headingId}>
        <div className="col-span-full lg:col-span-6">
          {eyebrow != null ? (
            // Tight to the heading (12px, Eyebrow E5).
            <p className="mb-3 type-eyebrow text-muted" data-slot="eyebrow" data-slot-optional="">
              {eyebrow}
            </p>
          ) : null}
          <h2 id={headingId} className={headingClasses} data-slot="heading">
            {heading}
          </h2>
        </div>
        {lead != null || action != null ? (
          <div className={asideClasses}>
            {lead != null ? (
              <p className="text-pretty type-lead text-fg" data-slot="lead" data-slot-optional="">
                {lead}
              </p>
            ) : null}
            {action != null ? (
              <div data-slot="action" data-slot-optional="">
                {action}
              </div>
            ) : null}
          </div>
        ) : null}
        <div ref={stageRef} className={stageClasses} data-slot="stage">
          {/* One line, drawn for each layout; only the one that fits shows. */}
          <Line d={down} viewBox={`0 0 100 ${count * 100}`} className="h-full md:hidden" />
          <Line d={downWide} viewBox={`0 0 100 ${count * 100}`} className="hidden h-full md:block lg:hidden" />
          <Line d={row} viewBox={`0 0 1000 ${rowHeight}`} className="hidden h-40 lg:block" />
          {/* WMDS-GAP: Steps is a ruled list with no slot for a card, so the list is built here. */}
          {/* role: Safari drops a list with no bullets from the accessibility tree otherwise. */}
          <ol role="list" className={cn(listClasses, columns[count] ?? columns[4])} data-slot="steps">
            {steps.map((step, index) => (
              <Step key={step.id} step={step} index={index} pegs={pegs} push={push} onOver={onOver} onOut={onOut} />
            ))}
          </ol>
        </div>
      </Band>
    </div>
  );
}
