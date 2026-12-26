/**
 * Timeline — Print Stack: what a client can expect over time, as a stack of photo prints and a ruler the visitor
 * drags (after the "Better Over Time" section on Watts' site). The moment's label, title and sentence sit on the left,
 * the stack on the right, and the ruler runs along the foot with a tick per unit and taller ones at the moments.
 *
 * One Motion value (motion.dev, `motion/react`, the WMDS peer) runs everything: where we are, counted in moments, with
 * fractions in between. Each print works out its own pose from it, so the prints are tied to the hand and run exactly the
 * same backwards. Between two moments the top print lifts, slides off to the right until it is clear of the stack, goes
 * behind the others there (so nothing visibly jumps), and is tucked back in with its edge showing. The words stay on the
 * other side of the stack, so no print can cover them.
 *
 * Dragging doesn't render React; the words change once per moment. Letting go settles on the nearest moment. Nothing
 * moves on its own but one small nudge of the top print the first time the stack is seen. With reduced motion, moments
 * change at once. Without JavaScript, the moments are a plain list, each with its picture.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";
import { Band, cn, type BandTone } from "@thewhatmatters/wmds";

export interface TimelinePrintStackMoment {
  /** A short, stable id: "first-flowers". */
  id: string;
  /** Where it sits on the ruler, in the ruler's own units: 4. */
  at: number;
  /** The moment's name in large type: "Week 6". Leave it out when the ruler has a `unit`: it is then "Month 4". */
  label?: string;
  /** What it's like by then, in a few words. */
  title: string;
  /** One or two short sentences. */
  text: string;
  /** Slot: the picture (an `<img>` with `alt`), cropped to fill a 4:5 print. */
  picture: ReactNode;
}

export interface TimelinePrintStackRuler {
  /** The ruler's two ends. Put the first and last moments on them. */
  from: number;
  to: number;
  /** What the two ends are called, a word or three: "Planted in April", "Third summer". */
  fromLabel: string;
  toLabel: string;
  /** One tick every so many units. Default 1. */
  tick?: number;
  /** Optional: the word before the number, "Month". The large label then counts along as the marker moves. */
  unit?: string;
}

export interface TimelinePrintStackProps {
  /** Optional: a short label above the heading. */
  eyebrow?: ReactNode;
  /** The section's heading, one or two short lines. */
  heading: ReactNode;
  /** Optional: a sentence under the heading. */
  lead?: ReactNode;
  /** Slot, optional: one action, e.g. a WMDS outline `<Button size="lg">`. */
  action?: ReactNode;
  /** Slot, optional: a line of small print on how far results vary. Use it whenever they do. */
  note?: ReactNode;
  /** The moments, earliest first, 3 to 6. They needn't be evenly spaced. */
  moments: TimelinePrintStackMoment[];
  ruler: TimelinePrintStackRuler;
  /** Which moment is on top at first (an index). Default 0. */
  start?: number;
  /** Names the ruler for screen readers. Default "Time". */
  rulerLabel?: string;
  /** The WMDS Band tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* ---- The look. Every class is written out in full (never interpolated) so Tailwind sees it. ---- */

/** Phones and tablets: heading, stack, words. From lg: heading over words in columns 1–4, the stack in 5–12 beside both. */
const stageClasses = "col-span-full grid grid-cols-subgrid lg:grid-rows-[1fr_auto]";
const introClasses = "col-span-full row-start-1 flex flex-col items-start lg:col-span-4 lg:col-start-1 lg:pb-8";
const headingClasses = "text-balance type-heading-1 text-fg";
/** The list and each moment lie over the same rows, so every picture shares one place and every text another. */
const layerClasses = "pointer-events-none col-span-full row-span-3 row-start-1 grid grid-cols-subgrid grid-rows-subgrid lg:row-span-2 lg:row-start-1";
const printCellClasses = "col-span-full row-start-2 mb-10 mt-10 md:mb-14 md:mt-14 lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1 lg:my-0";
const wordsClasses =
  "col-span-full row-start-3 self-start transition-opacity ease-out motion-reduce:transition-none md:col-span-6 md:col-start-1 lg:col-span-4 lg:col-start-1 lg:row-start-2";
const wordsOnClasses = "pointer-events-auto opacity-100 delay-75 duration-200";
const wordsOffClasses = "opacity-0 duration-100";
const labelClasses = "type-display-1 tabular-nums text-fg";

/**
 * A print: white paper with an even border, a soft shadow and square corners. In dark the paper is dimmed, not dark. The
 * clear borders show only in forced colours, where shadows and fills are dropped.
 */
const printClasses =
  "pointer-events-auto relative w-[74%] cursor-grab touch-pan-y touch-pinch-zoom select-none active:cursor-grabbing motion-reduce:cursor-auto group-data-[moving]/stack:will-change-transform md:w-[56%] lg:w-[58%]";
const shadowClasses = "absolute inset-0 rounded-xs shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.14),0_8px_20px_-8px_rgb(0_0_0/0.28)]";
const liftedClasses = "absolute inset-0 rounded-xs shadow-[0_4px_8px_rgb(0_0_0/0.08),0_32px_56px_-16px_rgb(0_0_0/0.42)]";
const paperClasses =
  "relative rounded-xs border border-transparent bg-[white] bg-clip-border p-[3.5%] [[data-theme=dark]_&]:bg-[color-mix(in_srgb,white_80%,black)]";
const pictureClasses =
  "relative aspect-[4/5] overflow-hidden bg-[rgb(0_0_0/0.05)] [&>*]:size-full [&>img]:pointer-events-none [&>img]:object-cover after:absolute after:inset-0 after:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)] after:content-[''] [[data-theme=dark]_&]:brightness-90";

/** The ruler: the whole block takes a press or a drag, well past 44px tall. */
const rulerClasses =
  "group/ruler relative col-span-full mt-8 cursor-pointer touch-pan-y touch-pinch-zoom select-none pt-3 lg:mt-12";
/** 8px in from the page edge on phones, so the marker is whole at both ends. */
const scaleClasses = "relative mx-2 h-8 border-b border-[color-mix(in_srgb,var(--color-text-primary)_24%,transparent)] md:mx-0";
const tickClasses = "absolute bottom-0 h-2 w-px -translate-x-1/2 bg-[color-mix(in_srgb,var(--color-text-primary)_36%,transparent)] forced-colors:bg-[CanvasText]";
const momentTickClasses = "absolute bottom-0 h-5 w-0.5 -translate-x-1/2 bg-fg forced-colors:bg-[CanvasText]";
const markerClasses =
  "absolute -bottom-5.5 left-0 flex size-11 -translate-x-1/2 items-center justify-center rounded-full border border-transparent bg-fg text-[var(--color-background-body)] shadow-md transition-transform duration-150 ease-out group-active/ruler:scale-96 group-has-[input:focus-visible:not([data-pressed])]/ruler:ring-2 group-has-[input:focus-visible:not([data-pressed])]/ruler:ring-focus-ring group-has-[input:focus-visible:not([data-pressed])]/ruler:ring-offset-4 group-has-[input:focus-visible:not([data-pressed])]/ruler:ring-offset-[var(--color-background-body)] motion-reduce:transition-none";
const stemClasses = "absolute bottom-0 left-0 h-8 w-0.5 -translate-x-1/2 bg-fg forced-colors:bg-[CanvasText]";
const nameClasses = "absolute top-0 whitespace-nowrap type-label transition-colors duration-150 motion-reduce:transition-none";

/** Without JavaScript nothing can be dragged, so the moments become a list down the page, each with its picture. */
const plainStyles = `
[data-pattern="timeline-print-stack"] :is([data-slot="ruler"],[data-count]){display:none!important}
[data-pattern="timeline-print-stack"] [data-slot="stage"]{grid-template-rows:none!important}
[data-pattern="timeline-print-stack"] [data-slot="moments"]{grid-row:auto!important;grid-template-rows:none!important;row-gap:4rem;margin-top:3rem}
[data-pattern="timeline-print-stack"] [data-slot="moment"]{grid-row:auto!important;grid-template-rows:none!important}
[data-pattern="timeline-print-stack"] [data-slot="words"]{opacity:1!important;grid-row:auto!important}
[data-pattern="timeline-print-stack"] [data-slot="words"] *{opacity:1!important}
[data-pattern="timeline-print-stack"] [data-print]{transform:none!important;cursor:auto}
`;

/* ---- The prints' movement. Distances are shares of a print's own width, so every screen gets the same one. ---- */

/** Resting tilts in degrees, by order in the data: on top (near straight), and while waiting underneath. */
const topTilts = [-0.9, 0.7, -0.6, 0.9, -0.8, 0.6];
const waitTilts = [-2, 2.4, -2, 1.7, -2.4, 2];
/** How far aside the 1st, 2nd, 3rd … print back lies, and how much more it leans. */
const asideX = [0, 0.3, 0.43, 0.54, 0.63, 0.7];
const asideTilt = [0, 3.4, 5.6, 7.4, 8.8, 10];
/** The share of the way to the next moment spent sliding off; the rest is the tuck. */
const away = 0.52;
/** Far enough aside to be clear of every print still in the stack, corners included. */
const clearX = 1.12;
const clearTilt = 4.5;
/** At the first moment the stack sits a little further in, and makes room as prints are laid aside. */
const inset = 0.16;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Reads a list at a fraction between two of its entries. */
function between(list: number[], at: number) {
  const i = clamp(Math.floor(at), 0, list.length - 2);
  return mix(list[i], list[i + 1], clamp(at - i, 0, 1));
}

/** Where print `i` is when we are at `place` (in moments). `past` is how far we are beyond its own moment. */
function pose(i: number, place: number) {
  const past = place - i;
  const top = topTilts[i % topTilts.length];
  const wait = waitTilts[i % waitTilts.length];
  let x = 0;
  let y = 0;
  let tilt = top;
  let lift = 0;
  if (past <= 0) {
    // Waiting: it straightens up while the print above it leaves.
    const under = smooth(clamp(-past, 0, 1));
    tilt = mix(top, wait, under);
    x = 0.004 * wait * under;
  } else if (past < away) {
    const t = past / away;
    const slide = Math.sin((t * Math.PI) / 2);
    x = clearX * slide;
    tilt = mix(top, clearTilt, smooth(t));
    lift = Math.sin((t * Math.PI) / 2);
  } else if (past < 1) {
    const t = smooth((past - away) / (1 - away));
    x = mix(clearX, asideX[1], t);
    tilt = mix(clearTilt, asideTilt[1] + top, t);
    lift = 1 - t;
  } else {
    x = between(asideX, past);
    tilt = between(asideTilt, past) + top;
  }
  y = -0.03 * lift;
  x += inset * (1 - smooth(clamp(place, 0, 1)));
  return { x, y, tilt, lift, scale: 1 + 0.02 * lift };
}
/** On top until it has slid clear, then behind every print still in the stack but over the ones laid aside before it. */
const order = (i: number, place: number) => (place - i < away ? 100 - i : i + 1);

function Print({ index, place, children }: { index: number; place: MotionValue<number>; children: ReactNode }) {
  const transform = useTransform(() => {
    const p = pose(index, place.get());
    return `translate(${(p.x * 100).toFixed(3)}%, ${(p.y * 100).toFixed(3)}%) rotate(${p.tilt.toFixed(3)}deg) scale(${p.scale.toFixed(4)})`;
  });
  const zIndex = useTransform(() => order(index, place.get()));
  const lifted = useTransform(() => pose(index, place.get()).lift);
  return (
    <motion.div className={printClasses} style={{ transform, zIndex }} data-print="" onDragStart={(event) => event.preventDefault()}>
      <span aria-hidden="true" className={shadowClasses} />
      <motion.span aria-hidden="true" className={liftedClasses} style={{ opacity: lifted }} />
      <div className={paperClasses}>
        <div className={pictureClasses} data-slot="picture">
          {children}
        </div>
      </div>
    </motion.div>
  );
}

/* ---- The section ---- */

/** Pixels a finger or mouse travels before a press counts as a drag. */
const slop = 6;

interface Hold {
  id: number;
  what: "ruler" | "print";
  startX: number;
  startY: number;
  /** Where we were when it was pressed. */
  from: number;
  /** From the pointer to the marker's middle, when the marker itself was taken. */
  grip: number;
  live: boolean;
  moved: boolean;
}

export function TimelinePrintStack({
  eyebrow,
  heading,
  lead,
  action,
  note,
  moments,
  ruler,
  start = 0,
  rulerLabel = "Time",
  tone = "default",
  className,
}: TimelinePrintStackProps) {
  const headingId = useId();
  const reduce = useReducedMotion();
  const last = moments.length - 1;
  const span = ruler.to - ruler.from;
  const { unit } = ruler;
  const nameOf = (moment: TimelinePrintStackMoment) => moment.label ?? (unit ? `${unit} ${moment.at}` : String(moment.at));

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const scaleRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  /** Where we are, counted in moments: 1.5 is halfway between the second and the third. */
  const place = useMotionValue(start);
  const [index, setIndex] = useState(start);
  const [spoken, setSpoken] = useState("");
  const going = useRef<AnimationPlaybackControls | null>(null);
  const catching = useRef<AnimationPlaybackControls | null>(null);
  /** The moment being travelled to, while a settle or a jump is under way. */
  const target = useRef<number | null>(null);
  const hold = useRef<Hold | null>(null);
  const touched = useRef(false);

  /** Moments to ruler units, and back. Straight lines from each moment to the next, so uneven gaps are fine. */
  const unitsAt = (p: number) => between(moments.map((moment) => moment.at), p);
  const placeAt = (units: number) => {
    const next = moments.findIndex((moment) => moment.at >= units);
    if (next === -1) return last;
    if (next === 0) return 0;
    const [a, b] = [moments[next - 1].at, moments[next].at];
    return next - 1 + (units - a) / (b - a);
  };

  const along = useTransform(() => ((unitsAt(place.get()) - ruler.from) / span) * 100);
  const markerX = useTransform(() => `translateX(${along.get().toFixed(3)}%)`);
  const filled = useTransform(() => along.get() / 100);
  const count = useTransform(() => String(Math.round(unitsAt(place.get()))));

  // The words follow once per moment, at the halfway point; on a jump they go straight to where it lands.
  useMotionValueEvent(place, "change", (p) => {
    if (target.current === null) setIndex(clamp(Math.round(p), 0, last));
  });

  const setMoving = (moving: boolean) => rootRef.current?.toggleAttribute("data-moving", moving);

  function settled(at: number, byKey: boolean) {
    target.current = null;
    setMoving(false);
    // Read out once, on arrival. From the keyboard the ruler has already said the label and title.
    const moment = moments[at];
    setSpoken(byKey ? moment.text : `${nameOf(moment)}. ${moment.title}. ${moment.text}`);
  }

  function go(to: number, { velocity = 0, byKey = false } = {}) {
    const at = clamp(Math.round(to), 0, last);
    going.current?.stop();
    catching.current?.stop();
    target.current = at;
    setIndex(at);
    if (reduce) {
      place.jump(at);
      settled(at, byKey);
      return;
    }
    if (place.get() === at) return settled(at, byKey);
    setMoving(true);
    // A little longer for each print there is to go through.
    const visualDuration = 0.34 + 0.14 * Math.abs(at - place.get());
    going.current = animate(place, at, { type: "spring", visualDuration, bounce: 0, velocity, restDelta: 0.0005, onComplete: () => settled(at, byKey) });
  }

  /* ---- Pressing and dragging: the ruler anywhere, or a print sideways. Up and down always scrolls the page. ---- */

  const unitsUnder = (clientX: number) => {
    const box = scaleRef.current!.getBoundingClientRect();
    return ruler.from + clamp((clientX - box.left) / box.width, 0, 1) * span;
  };

  /** Puts everything where the hand is. `behind` lets a press away from the marker catch up instead of jumping. */
  const behind = useRef(0);
  const wanted = useRef(start);
  function follow(p: number) {
    wanted.current = p;
    const next = clamp(p + behind.current, 0, last);
    if (reduce) place.jump(Math.round(next));
    else place.set(next);
  }

  function placeUnder(held: Hold, clientX: number) {
    if (held.what === "ruler") return placeAt(unitsUnder(clientX + held.grip));
    // A print: to the right it stays under the hand until it is clear; to the left it brings the last one back.
    const width = (stageRef.current?.querySelector<HTMLElement>("[data-print]")?.offsetWidth ?? 400) * clearX;
    const pulled = (clientX - held.startX) / width;
    const share = pulled > 0 ? (away * Math.asin(Math.min(1, pulled)) * 2) / Math.PI : Math.max(-1, pulled * 1.1);
    return clamp(held.from + share, 0, last);
  }

  /** The ruler takes the focus when pressed, so the arrow keys carry on from there; the ring waits for a key. */
  function focusRuler() {
    inputRef.current?.setAttribute("data-pressed", "");
    inputRef.current?.focus({ preventScroll: true });
  }

  function take(held: Hold, clientX: number) {
    held.live = true;
    touched.current = true;
    going.current?.stop();
    target.current = null;
    if (held.what === "ruler") focusRuler();
    if (!reduce) setMoving(true);
    const p = placeUnder(held, clientX);
    behind.current = place.get() - p;
    if (reduce || Math.abs(behind.current) < 0.02) behind.current = 0;
    else {
      catching.current = animate(behind.current, 0, {
        type: "spring",
        visualDuration: 0.22,
        bounce: 0,
        onUpdate: (value) => {
          behind.current = value;
          follow(wanted.current);
        },
      });
    }
    follow(p);
  }

  function onPointerDown(event: PointerEvent<HTMLElement>, what: Hold["what"]) {
    if (event.button !== 0 || !event.isPrimary) return;
    const held: Hold = { id: event.pointerId, what, startX: event.clientX, startY: event.clientY, from: Math.round(place.get()), grip: 0, live: false, moved: false };
    if (what === "ruler") {
      const box = scaleRef.current!.getBoundingClientRect();
      const toMarker = box.left + (along.get() / 100) * box.width - event.clientX;
      if (Math.abs(toMarker) <= 26) held.grip = toMarker;
      // With a mouse the press itself takes hold. A finger may be about to scroll, so wait to see which way it goes.
      if (event.pointerType !== "touch") {
        event.currentTarget.setPointerCapture(event.pointerId);
        event.preventDefault();
        hold.current = held;
        take(held, event.clientX);
        return;
      }
    }
    hold.current = held;
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const held = hold.current;
    if (!held || held.id !== event.pointerId) return;
    const [dx, dy] = [event.clientX - held.startX, event.clientY - held.startY];
    if (!held.moved && Math.abs(dx) >= (held.live ? 3 : slop) && (held.live || Math.abs(dx) > Math.abs(dy))) {
      held.moved = true;
      if (!held.live) {
        event.currentTarget.setPointerCapture(event.pointerId);
        // Start from here, so the first few pixels don't arrive all at once.
        if (held.what === "print") held.startX = event.clientX;
        take(held, event.clientX);
        return;
      }
    }
    if (held.live && held.moved) follow(placeUnder(held, event.clientX));
  }

  function onPointerUp(event: PointerEvent<HTMLElement>) {
    const held = hold.current;
    if (!held || held.id !== event.pointerId) return;
    hold.current = null;
    touched.current = true;
    if (held.moved) {
      // Letting go carries on a little the way it was going, then settles on the nearest moment.
      const velocity = place.getVelocity();
      const near = wanted.current + clamp(velocity * 0.08, -0.35, 0.35);
      go(held.what === "print" ? near + Math.sign(wanted.current - held.from) * 0.3 : near, { velocity });
    } else if (held.what === "ruler") {
      focusRuler();
      // A press: the moment nearest to it. On the marker itself, nothing changes.
      go(held.grip ? held.from : placeAt(unitsUnder(event.clientX)), { velocity: place.getVelocity() });
    }
  }
  function onPointerCancel(event: PointerEvent<HTMLElement>) {
    const held = hold.current;
    if (!held || held.id !== event.pointerId) return;
    hold.current = null;
    if (held.live) go(held.from);
  }

  /* ---- The keyboard, and assistive tech that sets the value itself ---- */

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    event.currentTarget.removeAttribute("data-pressed");
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const now = target.current ?? index;
    const to: Record<string, number> = {
      ArrowRight: now + 1,
      ArrowUp: now + 1,
      PageUp: now + 1,
      ArrowLeft: now - 1,
      ArrowDown: now - 1,
      PageDown: now - 1,
      Home: 0,
      End: last,
    };
    if (!(event.key in to)) return;
    event.preventDefault();
    touched.current = true;
    go(to[event.key], { byKey: true });
  }
  function onValue(units: number) {
    touched.current = true;
    const near = Math.round(placeAt(units));
    // A screen reader's small step must still reach the next moment.
    go(near === index ? index + Math.sign(units - moments[index].at) : near, { byKey: true });
  }

  // One small nudge of the top print the first time the stack is seen: it shows what the marker does.
  const seen = useInView(stageRef, { once: true, amount: 0.6 });
  useEffect(() => {
    if (!seen || reduce || touched.current || start >= last) return;
    const nudge = animate(place, [start, start + 0.045, start], { duration: 0.9, delay: 0.25, times: [0, 0.4, 1], ease: ["easeOut", "easeInOut"] });
    going.current = nudge;
    return () => {
      nudge.stop();
      if (!touched.current) place.jump(start);
    };
  }, [seen, reduce, start, last, place]);
  useEffect(
    () => () => {
      going.current?.stop();
      catching.current?.stop();
    },
    [],
  );

  const step = ruler.tick ?? 1;
  const ticks = Array.from({ length: Math.floor(span / step + 1e-6) + 1 }, (_, i) => ruler.from + i * step);
  const percent = (units: number) => `${((units - ruler.from) / span) * 100}%`;

  return (
    <div ref={rootRef} className={cn("group/stack relative w-full overflow-x-clip", className)} data-pattern="timeline-print-stack">
      <noscript>
        <style>{plainStyles}</style>
      </noscript>
      {/* WMDS Band: full width, the page grid inside, Band `md` spacing (48 top and bottom; Spacing S8). */}
      <Band tone={tone} aria-labelledby={headingId}>
        <div ref={stageRef} className={stageClasses} data-slot="stage">
          <div className={introClasses}>
            {eyebrow != null ? (
              // Tight to the heading (12px, Eyebrow E5).
              <p className="mb-3 type-eyebrow text-muted" data-slot="eyebrow" data-slot-optional="">
                {eyebrow}
              </p>
            ) : null}
            <h2 id={headingId} className={headingClasses} data-slot="heading">
              {heading}
            </h2>
            {lead != null ? (
              <p className="mt-3 text-pretty type-large text-fg" data-slot="lead" data-slot-optional="">
                {lead}
              </p>
            ) : null}
            {action != null ? (
              <div className="mt-6" data-slot="action" data-slot-optional="">
                {action}
              </div>
            ) : null}
          </div>

          {/* The large label counts along with the marker. The same label is in the list, as text, for everyone else. */}
          {unit ? (
            <p aria-hidden="true" className={cn(wordsClasses, labelClasses)} data-count="">
              {unit} <motion.span>{count}</motion.span>
            </p>
          ) : null}

          {/* role: Safari drops a list with no bullets from the accessibility tree otherwise. */}
          <ol role="list" className={cn(layerClasses, "isolate")} data-slot="moments">
            {moments.map((moment, i) => (
              <li key={moment.id} className={layerClasses} data-slot="moment">
                <div className={cn(wordsClasses, i === index ? wordsOnClasses : wordsOffClasses)} data-slot="words" data-current={i === index ? "" : undefined}>
                  <p className={cn(labelClasses, unit && "opacity-0")}>{nameOf(moment)}</p>
                  <h3 className="mt-4 text-balance type-heading-2 text-fg">{moment.title}</h3>
                  <p className="mt-2 max-w-[34rem] text-pretty type-large text-muted">{moment.text}</p>
                </div>
                <div
                  className={printCellClasses}
                  onPointerDown={(event) => onPointerDown(event, "print")}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerCancel}
                >
                  <Print index={i} place={place}>
                    {moment.picture}
                  </Print>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* WMDS-GAP: no Slider, so the marker is a native range input with the ruler drawn over it. */}
        <div
          className={rulerClasses}
          data-slot="ruler"
          onPointerDown={(event) => onPointerDown(event, "ruler")}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        >
          <input
            ref={inputRef}
            type="range"
            className="pointer-events-none absolute inset-x-0 top-3 h-11 w-full opacity-0"
            aria-label={rulerLabel}
            aria-valuetext={`${nameOf(moments[index])}: ${moments[index].title}`}
            min={ruler.from}
            max={ruler.to}
            step="any"
            value={moments[index].at}
            onChange={(event) => onValue(Number(event.target.value))}
            onKeyDown={onKeyDown}
            onBlur={(event) => event.currentTarget.removeAttribute("data-pressed")}
          />
          <div ref={scaleRef} className={scaleClasses} aria-hidden="true">
            {ticks.map((units) => (
              <span key={units} className={tickClasses} style={{ left: percent(units) }} />
            ))}
            {moments.map((moment) => (
              <span key={moment.id} className={momentTickClasses} style={{ left: percent(moment.at) }} />
            ))}
            <motion.span className="absolute inset-x-0 -bottom-px h-0.5 origin-left bg-fg" style={{ scaleX: filled }} />
            <motion.div className="absolute inset-0 group-data-[moving]/stack:will-change-transform" style={{ transform: markerX }}>
              <span className={stemClasses} />
              <span className={markerClasses} data-marker="">
                <svg viewBox="0 0 20 20" width="20" height="20" fill="none">
                  <path d="M7 5.5 2.5 10 7 14.5M13 5.5 17.5 10 13 14.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </motion.div>
          </div>
          <div className={cn("relative mx-2 mt-8 h-5 md:mx-0", !unit && "hidden md:block")} aria-hidden="true">
            {moments.map((moment, i) => (
              <span
                key={moment.id}
                className={cn(
                  nameClasses,
                  i === 0 && "translate-x-0",
                  i > 0 && i < last && "-translate-x-1/2",
                  i > 0 && i === last && "-translate-x-full",
                  i === index ? "text-fg" : "text-muted",
                )}
                style={{ left: percent(moment.at) }}
                data-name=""
              >
                {unit ? moment.at : nameOf(moment)}
              </span>
            ))}
          </div>
          <div className={cn("flex justify-between gap-6 type-eyebrow text-muted", unit ? "mt-2" : "mt-8 md:mt-2")}>
            <span>{ruler.fromLabel}</span>
            <span className="text-right">{ruler.toLabel}</span>
          </div>
        </div>
        {note != null ? (
          <p className="col-span-full max-w-[42rem] text-pretty type-supporting text-muted" data-slot="note" data-slot-optional="">
            {note}
          </p>
        ) : null}
        <p className="sr-only" aria-live="polite">
          {spoken}
        </p>
      </Band>
    </div>
  );
}
