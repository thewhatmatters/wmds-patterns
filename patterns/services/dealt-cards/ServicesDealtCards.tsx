/**
 * Services — Dealt Cards: one large sentence names the services in plain words, and under it is a hand of cards, one
 * card per service (after the services section on Eduard Bodak's site). One card stands face up with what you get, how
 * long it takes and what it costs; the others are backs, fanned behind and below it. The key words in the sentence are
 * buttons that deal their card; previous / next, the arrow keys and throwing the card do the same.
 *
 * One Motion value (motion.dev, `motion/react`, the WMDS peer) runs everything: `place`, where the hand has turned to,
 * counted in cards, with fractions in between. Each card works out its own pose from how far it is from the top, so a
 * press, a throw and a catch are all the same thing, any of them can take over from any other, and the cards keep their
 * order, so none passes through another. The ends of the hand join up out of sight.
 *
 * Nothing moves on its own but the arrival: the hand rises and the first card is dealt, once. With reduced motion the
 * faces cross-fade. Without JavaScript the services are plain cards, side by side.
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  animate,
  motion,
  motionValue,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";
import { Band, Card, IconButton, cn, type BandTone } from "@thewhatmatters/wmds";

export interface ServicesDealtCardsFact {
  /** One or two words: "Takes", "Price". */
  label: string;
  /** The answer: "About 2 weeks", "From £450". */
  value: string;
}

export interface ServicesDealtCardsService {
  /** A short, stable id: "gilding". The sentence points at it, and `#service-gilding` opens this card. */
  id: string;
  /** The service's name, one to four words. */
  name: string;
  /** What it is, in one or two sentences. */
  text: ReactNode;
  /** What you get: three or four short lines. */
  includes?: string[];
  /** Up to two facts: how long, and from what price. Leave one out and the other takes the row. */
  facts?: ServicesDealtCardsFact[];
  /** Slot, optional: one WMDS `<Button size="lg">` or `<TextLink>`. */
  action?: ReactNode;
}

/** Plain words are strings; a key word says which service it deals. Two words may deal the same one. */
export type ServicesDealtCardsSentence = (string | { word: string; service: string })[];

export interface ServicesDealtCardsProps {
  /** Optional: a short label above the sentence. */
  eyebrow?: ReactNode;
  /** The section's heading: a sentence that names every service, e.g. `["We paint ", { word: "shopfronts", service: "shopfronts" }, "."]`. */
  sentence: ServicesDealtCardsSentence;
  /** The heading's level. The card names are one below it. Default `h2`. */
  as?: "h1" | "h2" | "h3";
  /** The services, 3 to 6, in the order the hand holds them. */
  services: ServicesDealtCardsService[];
  /** Slot, optional: the picture on every card's back, filling it inside a white edge. Default: a sunburst. Decoration only. */
  back?: ReactNode;
  /** Which service is dealt first (an index). Default 0. */
  start?: number;
  /** Starts each card's address on the page, default "service": a link to `#service-gilding` deals that card. */
  anchorPrefix?: string;
  /** The WMDS Band tone. Default `inverse`, the brand's dark surface: the white cards need something to stand off. */
  tone?: BandTone;
  className?: string;
}

/* ---- The look. Every class is written out in full (never interpolated) so Tailwind sees it. ---- */

/** Left-aligned on phones, where it runs to four lines; centred from md, where it keeps to two (Headings). */
const introClasses = "col-span-full flex flex-col items-start md:items-center md:text-center lg:col-span-10 lg:col-start-2";
/** 1.375 so two lines of 32px words are 44px apart, and every word is a full-size target. */
const sentenceClasses = "text-balance type-display-2 leading-[1.375] md:leading-[1.25] transition-colors duration-200 ease-out motion-reduce:transition-none";
/** The quieter ink: 64% of the section's own, past 4.5:1 on every Band tone but `field` in dark (3.1:1, enough for type this large). */
const quietClasses = "text-[color-mix(in_srgb,var(--color-text-primary)_64%,var(--color-background-body))]";
/** A key word is a real button that sits in the line like any other word; an invisible layer makes it 44px tall.
 * WMDS-GAP: no button that takes the type around it (Button and TextLink bring their own). */
const wordClasses =
  "relative inline cursor-pointer whitespace-normal rounded-sm text-left transition-colors duration-200 ease-out decoration-from-font underline-offset-[0.16em] outline-none focus-visible:outline-hidden " +
  "before:absolute before:-inset-x-1 before:top-1/2 before:h-11 before:-translate-y-1/2 before:content-[''] " +
  "hover:text-fg focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--color-background-body)] motion-reduce:transition-none md:text-center";
const wordOnClasses = "text-fg underline decoration-2 decoration-current forced-colors:decoration-4";
const wordOffClasses = "underline decoration-1 decoration-[color-mix(in_srgb,currentColor_55%,transparent)] hover:decoration-current";

/** The table: the cards share one cell, so all are as tall as the tallest and nothing under the section moves. */
const tableClasses = "relative col-span-full mt-6 grid justify-items-center md:mt-8";
const handClasses = "isolate col-start-1 row-start-1 grid w-full max-w-100 pb-26 md:pb-32";
const slotClasses = "pointer-events-none relative col-start-1 row-start-1 min-w-0 scroll-mt-[min(20rem,45svh)] perspective-[1500px]";
const cardClasses =
  "pointer-events-auto relative h-full min-h-108 cursor-grab touch-pan-y touch-pinch-zoom select-none transform-3d md:min-h-120 active:cursor-grabbing motion-reduce:cursor-auto group-data-[moving]/deal:will-change-transform";
/** The padding is a share of a narrow screen, so very large text doesn't also mean very large edges. */
const faceClasses = "relative flex h-full flex-col p-[min(1.5rem,6.5vw)] md:p-8";
/** A printed line round the face, as deep in as the white edge round the back: it makes a card of it, not a panel. */
const lineClasses =
  "pointer-events-none absolute inset-[min(0.625rem,2.7vw)] rounded-[max(0px,calc(var(--radius-surface)-0.5rem))] border-2 border-[var(--color-brand-surface)] md:inset-3";
/** Words can be selected with the mouse; the rest of the card is what you take hold of. */
const selectableClasses = "cursor-text select-text";
// WMDS-GAP: Card has one face and no raised state, and no token names the white that Card tone="light" keeps in dark mode,
// so the back, the edge and the shadows are made here.
const backClasses =
  "absolute inset-0 rounded-[var(--radius-surface)] border border-transparent bg-[white] p-[min(0.625rem,2.7vw)] md:p-3";
const printClasses = "size-full overflow-hidden rounded-[max(0px,calc(var(--radius-surface)-0.5rem))] [&>*]:size-full";
const shadeClasses = "pointer-events-none absolute -inset-px rounded-[var(--radius-surface)] bg-[black] opacity-0";
/** The card's cut edge: two strips as deep as the card is thick, seen only while it is side on. */
const edgeClasses = "pointer-events-none absolute inset-y-3 w-0.75 bg-[color-mix(in_srgb,white_78%,black)]";
const contactClasses =
  "pointer-events-none absolute inset-0 rounded-[var(--radius-surface)] shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_2px_4px_rgb(0_0_0/0.10),0_10px_24px_-10px_rgb(0_0_0/0.30)]";
/** The shadow of a lifted card: soft and wide. The blur is of a plain box that never changes, so it is drawn once. */
const liftedClasses = "pointer-events-none absolute inset-0 rounded-[var(--radius-surface)] bg-[rgb(0_0_0/0.42)] blur-xl";
/** The buttons sit in the gap under the card, on a piece of the ground, so a card passing behind them can't hide them. */
const controlsClasses = "pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center gap-3";

/** Without JavaScript there is no hand to turn: the services are plain cards, side by side. */
const plainStyles = `
[data-pattern="services-dealt-cards"] :is([data-slot="controls"],[data-slot="back"],[data-edge],[data-shade],[data-shadow],[data-name]){display:none!important}
[data-pattern="services-dealt-cards"] [data-slot="services"]{max-width:none;padding-bottom:0;gap:1.5rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr))}
[data-pattern="services-dealt-cards"] [data-slot="service"]{grid-area:auto!important;z-index:auto!important}
[data-pattern="services-dealt-cards"] [data-card]{transform:none!important;cursor:auto;min-height:0;user-select:text}
[data-pattern="services-dealt-cards"] [data-face]{visibility:visible!important}
[data-pattern="services-dealt-cards"] [data-line]{opacity:1!important}
[data-pattern="services-dealt-cards"] :is([data-slot="sentence"],[data-word]){color:var(--color-text-primary)!important;cursor:text;text-decoration:none}
`;

/**
 * The default back: a sunburst out of an old signwriter's book, from three shapes (a ray, a ring, a lozenge) in WMDS
 * colours. It is the same either way up, as a card's back should be.
 */
function Sunburst() {
  const rays = 32;
  const point = (turn: number, far: number) =>
    `${(188 + Math.cos(turn * 2 * Math.PI) * far).toFixed(1)} ${(258 + Math.sin(turn * 2 * Math.PI) * far).toFixed(1)}`;
  const burst = Array.from({ length: rays }, (_, i) => {
    const [a, b] = [(i - 0.25) / rays, (i + 0.25) / rays];
    return `M${point(a, 97)}L${point(a, 640)}L${point(b, 640)}L${point(b, 97)}Z`;
  }).join("");
  return (
    <svg viewBox="0 0 376 516" preserveAspectRatio="xMidYMid slice" className="bg-[var(--color-brand-surface)]">
      <path d={burst} className="fill-[white]" />
      <circle cx="188" cy="258" r="73" fill="none" strokeWidth="22" className="stroke-[var(--color-chart-categorical-5)]" />
      <path d="M188 218l40 40-40 40-40-40z" className="fill-[white]" />
    </svg>
  );
}

function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true" className={cn(flip && "-scale-x-100")}>
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The punctuation a run of plain words starts with. */
const closing = /^[.,;:!?…)’”]+/;

/* ---- Where a card is. Everything is a share of the card's own size, so a resize needs no sums. ---- */

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

interface Pose {
  /** Across and down, in card widths and heights; toward you, in px. */
  x: number;
  y: number;
  z: number;
  /** Degrees: round on the table, tipped back, and turned over. */
  roll: number;
  lay: number;
  turn: number;
}
type Track = Record<keyof Pose, number[]>;

/** How far from the top each column below is, in cards. */
const stops = [0, 0.5, 1, 2, 3];
/** The card on its way up or down: out to the side, tipped back and turning, then under its neighbours. */
const dealt: Track = {
  x: [0, 0.62, 0.77, 1.2, 1.5],
  y: [0, 0.1, 0.62, 0.9, 1.3],
  z: [0, 70, 0, 0, 0],
  roll: [0, 13, 20, 36, 50],
  lay: [0, 24, 0, 0, 0],
  turn: [0, 64, 180, 180, 180],
};
/** A card that is only being passed over on the way to another: it stays down in the hand, back up. */
const passed: Track = {
  x: [0, 0.62, 0.77, 1.2, 1.5],
  y: [0.66, 0.66, 0.62, 0.9, 1.3],
  z: [0, 0, 0, 0, 0],
  roll: [0, 11, 20, 36, 50],
  lay: [0, 0, 0, 0, 0],
  turn: [180, 180, 180, 180, 180],
};

/**
 * A smooth line through the stops that never swings past one (monotone cubic), so no card ever backs up on its way.
 * From the first card down both tracks are the same line, slope and all: a card can change track there and not move.
 */
function through(track: Track, key: keyof Pose, at: number) {
  const values = track[key];
  const last = stops.length - 1;
  const i = clamp(stops.findIndex((stop) => stop > at) - 1, 0, last - 1);
  if (at >= stops[last]) return values[last];
  const rise = (n: number, line = values) => (line[n + 1] - line[n]) / (stops[n + 1] - stops[n]);
  const slope = (n: number) => {
    if (n === 0) return key === "x" || key === "roll" ? rise(0) : 0;
    if (n === last) return 0;
    const line = n >= 2 ? dealt[key] : values;
    const [a, b] = [rise(n - 1, line), rise(n, line)];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const wide = stops[i + 1] - stops[i];
  const t = (at - stops[i]) / wide;
  const [t2, t3] = [t * t, t * t * t];
  return (
    (2 * t3 - 3 * t2 + 1) * values[i] + (t3 - 2 * t2 + t) * wide * slope(i) + (3 * t2 - 2 * t3) * values[i + 1] + (t3 - t2) * wide * slope(i + 1)
  );
}

/**
 * How far out to the side a card swings, `far` from the top. With room beside it, right out; on a phone (`room` 0) only
 * as far as keeps both cards in sight, side on, while they change places.
 */
const outAt = (far: number, room: number) => through(dealt, "x", far) - 0.23 * (1 - room) * Math.sin(Math.PI * clamp(far, 0, 1));

/**
 * The pose of a card `from` the top (negative: to the left). `up` is 1 for a card being dealt, 0 for one being passed.
 * `way` (1 or -1) is the way a passed card turns over if it is dealt after all: it keeps to it, even over the top.
 */
function poseAt(from: number, up: number, count: number, room: number, way: number): Pose {
  const far = Math.abs(from);
  const side = from < 0 ? -1 : 1;
  const read = (key: keyof Pose) => mix(through(passed, key, far), through(dealt, key, far), up);
  // The far side of the hand sinks out of sight, and that is where its two ends join up.
  const sink = 1.4 * smooth(clamp((far - (count / 2 - 0.5)) / 0.5, 0, 1));
  return {
    x: side * mix(through(passed, "x", far), outAt(far, room), up),
    y: read("y") + sink,
    z: read("z"),
    roll: side * read("roll"),
    lay: read("lay"),
    turn: mix(way * 180, side * through(dealt, "turn", far), up),
  };
}

/** How far card `index` is from the top when the hand is at `place`, the short way round. */
const distance = (index: number, place: number, count: number) => index - place - Math.round((index - place) / count) * count;

/** The light is above, a little to the left, on your side of the table. */
const light = { x: -0.28, y: -0.42, z: 0.86 };
/** How much darker a face is than when it stands square to you, 0 to 1. `side` is 1 for the face, -1 for the back. */
function shadeOf(turn: number, lay: number, side: 1 | -1) {
  const [t, l] = [(turn * Math.PI) / 180, (lay * Math.PI) / 180];
  const facing = side * (Math.sin(t) * light.x + Math.cos(t) * Math.sin(l) * -light.y + Math.cos(t) * Math.cos(l) * light.z);
  return clamp(0.56 * (1 - facing / light.z), 0, 0.42);
}

/* ---- The motion ---- */

/** About 0.7s to land, with the least settle; a card or two further takes a little longer. */
const dealSpring = (steps: number) => ({ type: "spring", visualDuration: 0.62 + 0.1 * Math.max(0, steps - 1), bounce: 0.14 }) as const;
const settleSpring = { type: "spring", visualDuration: 0.4, bounce: 0.2 } as const;
/** Degrees a card leans toward a mouse, and how high a back lifts when it's pointed at (in card heights). */
const lean = 3.5;
const nudgeUp = 0.035;
/** Pixels a hand travels before a press is a throw, and the speed (cards a second) that is a throw on its own. */
const slop = 6;
const flick = 0.7;

/** What the whole hand shares. One object for the life of the section. */
interface Hand {
  /** Where the hand has turned to, in cards. It only ever counts on: 7 of 5 cards is the third. */
  place: MotionValue<number>;
  /** 0 while the hand waits under the edge of the section, 1 once it's up. */
  raised: MotionValue<number>;
  /** 1 when there's room for a card to swing right out beside the top one, 0 when there's none. */
  room: MotionValue<number>;
  /** Per card: 1 when it's dealt as it comes to the top, 0 when it's only passed over. */
  up: MotionValue<number>[];
  /** Per card: which way it turns over on its way out of the pack, 1 or -1. */
  way: MotionValue<number>[];
  /** Per card: lifted by the pointer over it, 0 to 1. */
  nudge: MotionValue<number>[];
  /** The card in the hand: which, how far it's lifted (0 to 1), pulled up or down (card heights) and twisted (degrees). */
  held: MotionValue<number>;
  lift: MotionValue<number>;
  pull: MotionValue<number>;
  twist: MotionValue<number>;
  /** The top card's lean toward the mouse. */
  leanX: MotionValue<number>;
  leanY: MotionValue<number>;
  /** Reduced motion only: the card that is fading out, still on top, and how far the new one has faded in. */
  ghost: MotionValue<number>;
  fade: MotionValue<number>;
}

interface DealtCardProps {
  service: ServicesDealtCardsService;
  index: number;
  count: number;
  hand: Hand;
  on: boolean;
  anchor: string;
  heading: "h2" | "h3" | "h4";
  back: ReactNode;
  onDown: (index: number, event: PointerEvent<HTMLElement>) => void;
  onHover: (index: number, event: PointerEvent<HTMLElement> | null) => void;
}

function DealtCard({ service, index, count, hand, on, anchor, heading: Heading, back, onDown, onHover }: DealtCardProps) {
  // Every value is read on every run, whatever the result, or Motion stops listening to the ones that were skipped.
  const pose = useTransform(() => {
    const [place, raised, up, nudge] = [hand.place.get(), hand.raised.get(), hand.up[index].get(), hand.nudge[index].get()];
    const [held, lift, pull, twist] = [hand.held.get(), hand.lift.get(), hand.pull.get(), hand.twist.get()];
    const [leanX, leanY, ghost, room] = [hand.leanX.get(), hand.leanY.get(), hand.ghost.get(), hand.room.get()];
    const way = hand.way[index].get();
    const from = ghost === index ? 0 : distance(index, place, count);
    const far = Math.abs(from);
    const p = poseAt(from, up, count, room, way);
    const near = clamp(1 - far, 0, 1) * up;
    const grip = held === index ? 1 : 0;
    return {
      ...p,
      y: p.y + (1 - raised) * 0.7 - nudge * nudgeUp * (1 - near) + grip * pull * (0.25 + 0.75 * near),
      z: p.z + grip * lift * 46,
      roll: p.roll + grip * twist,
      lay: p.lay + leanX * near,
      turn: p.turn + leanY * near,
      far,
    };
  });
  const transform = useTransform(() => {
    const p = pose.get();
    const parts = [p.x, p.y, p.z, p.roll, p.lay, p.turn];
    // At rest the top card has no transform at all, so its words are drawn as sharply as any others on the page.
    if (parts.every((value) => Math.abs(value) < 0.0005)) return "none";
    return `translate3d(${(p.x * 100).toFixed(3)}%, ${(p.y * 100).toFixed(3)}%, ${p.z.toFixed(2)}px) rotateZ(${p.roll.toFixed(3)}deg) rotateX(${p.lay.toFixed(3)}deg) rotateY(${p.turn.toFixed(3)}deg)`;
  });
  // The nearer the top, the further in front. Two cards only change places while they are clear of each other.
  const zIndex = useTransform(() => {
    const { far } = pose.get();
    return hand.ghost.get() === index ? 98 : 100 - Math.round(far * 10);
  });
  const opacity = useTransform(() => {
    const [fade, place] = [hand.fade.get(), hand.place.get()];
    return Math.abs(distance(index, place, count)) < 0.5 ? fade : 1;
  });
  const faceShade = useTransform(() => shadeOf(pose.get().turn, pose.get().lay, 1));
  // The further down the hand, the more it is in the shade of the others.
  const backShade = useTransform(() => clamp(shadeOf(pose.get().turn, pose.get().lay, -1) + 0.11 * clamp(pose.get().far, 0, 2), 0, 0.46));
  // Side on, a line this thin breaks into dots, so it goes just before.
  const line = useTransform(() => clamp((74 - Math.abs(pose.get().turn)) / 14, 0, 1));
  const faceSeen = useTransform(() => (Math.abs(pose.get().turn) < 100 ? "visible" : "hidden"));
  const backSeen = useTransform(() => (Math.abs(pose.get().turn) > 80 ? "visible" : "hidden"));
  const edgeSeen = useTransform(() => (Math.abs(Math.abs(pose.get().turn) - 90) < 60 ? "visible" : "hidden"));
  // The shadow lies flat behind the card: it narrows as the card turns, and spreads and fades as the card lifts.
  const shadow = useTransform(() => {
    const p = pose.get();
    const wide = Math.max(0.06, Math.abs(Math.cos((p.turn * Math.PI) / 180)));
    return `translate(${(p.x * 100).toFixed(2)}%, ${(p.y * 100 + p.z * 0.06).toFixed(2)}%) rotate(${p.roll.toFixed(2)}deg) scale(${(wide * (1 + p.z / 900)).toFixed(3)}, ${(1 + p.z / 1800).toFixed(3)})`;
  });
  const contact = useTransform(() => clamp(1 - pose.get().z / 60, 0, 1));
  const lifted = useTransform(() => clamp(pose.get().z / 46, 0, 1) * (1 - 0.35 * clamp((pose.get().z - 46) / 70, 0, 1)));

  return (
    <motion.li id={anchor} className={slotClasses} style={{ zIndex, opacity }} data-slot="service" data-on={on ? "" : undefined}>
      <motion.span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ transform: shadow }} data-shadow="">
        <motion.span className={contactClasses} style={{ opacity: contact }} />
        <motion.span className={liftedClasses} style={{ opacity: lifted }} />
      </motion.span>
      <motion.div
        className={cardClasses}
        style={{ transform }}
        data-card=""
        onPointerDown={(event) => onDown(index, event)}
        onPointerMove={(event) => onHover(index, event)}
        onPointerLeave={() => onHover(index, null)}
        onDragStart={(event) => event.preventDefault()}
      >
        <motion.div className="h-full backface-hidden" style={{ visibility: faceSeen }} data-face="">
          <Card as="article" tone="light" variant="outlined" padding="bare" className="h-full">
            <div className={faceClasses}>
              <motion.span aria-hidden="true" className={lineClasses} style={{ opacity: line }} data-line="" />
              {/* With very large text the count goes above the name, so the name keeps the whole width. */}
              <div className="flex flex-wrap-reverse items-end justify-between gap-x-4">
                <Heading className="min-w-0 flex-1 basis-[5.5em] text-balance type-heading-1 text-fg">{service.name}</Heading>
                <span aria-hidden="true" className="mt-1.5 shrink-0 type-eyebrow tabular-nums text-muted">
                  {index + 1}/{count}
                </span>
              </div>
              <p className="mt-3 text-pretty type-large text-fg">
                <span className={selectableClasses} data-words="">
                  {service.text}
                </span>
              </p>
              {service.includes?.length ? (
                <ul role="list" className="mt-5 mb-5 border-t border-border" data-slot="includes" data-slot-optional="">
                  {service.includes.map((line) => (
                    <li key={line} className="border-b border-border py-2 type-body text-fg">
                      <span className={selectableClasses} data-words="">
                        {line}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="mt-auto flex flex-col gap-5">
                {service.facts?.length ? (
                  <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,6rem),1fr))] gap-4" data-slot="facts" data-slot-optional="">
                    {service.facts.map((fact) => (
                      <div key={fact.label} className="min-w-0">
                        <dt className="type-supporting text-muted">{fact.label}</dt>
                        <dd className="type-heading-2 text-fg">
                          <span className={selectableClasses} data-words="">
                            {fact.value}
                          </span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
                {service.action != null ? (
                  // Only the card on show can be tabbed to: a turned card's whole face is `visibility: hidden`. (Not `inert`,
                  // which no style can undo, so without JavaScript the other cards' links would be dead.)
                  <div data-slot="action" data-slot-optional="">
                    {service.action}
                  </div>
                ) : null}
              </div>
            </div>
          </Card>
          <motion.span aria-hidden="true" className={shadeClasses} style={{ opacity: faceShade }} data-shade="" />
        </motion.div>
        {/* A turned card's face is hidden from everyone, so its place in the list says only what it is. */}
        {on ? null : (
          <span className="sr-only" data-name="">
            {service.name}
          </span>
        )}
        <motion.span aria-hidden="true" className={cn(edgeClasses, "left-0 origin-left rotate-y-90")} style={{ visibility: edgeSeen }} data-edge="" />
        <motion.span aria-hidden="true" className={cn(edgeClasses, "right-0 origin-right -rotate-y-90")} style={{ visibility: edgeSeen }} data-edge="" />
        <motion.div
          aria-hidden="true"
          className={cn(backClasses, "backface-hidden")}
          style={{ visibility: backSeen, transform: "translateZ(-3px) rotateY(180deg)" }}
          data-slot="back"
          data-slot-optional=""
        >
          <div className={printClasses}>{back}</div>
          <motion.span className={shadeClasses} style={{ opacity: backShade }} />
        </motion.div>
      </motion.div>
    </motion.li>
  );
}

/* ---- The section ---- */

interface Hold {
  id: number;
  card: number;
  startX: number;
  startY: number;
  /** Where the hand was, and how far from the top the card was, when it was taken. */
  place: number;
  from: number;
  /** Where on the card it was taken, -1 (top) to 1 (bottom). */
  grip: number;
  wide: number;
  tall: number;
  touch: boolean;
  /** Pressed while moving: it stops there and then. */
  caught: boolean;
  moved: boolean;
}

export function ServicesDealtCards({
  eyebrow,
  sentence,
  as: Sentence = "h2",
  services,
  back,
  start = 0,
  anchorPrefix = "service",
  tone = "inverse",
  className,
}: ServicesDealtCardsProps) {
  const headingId = useId();
  const reduce = useReducedMotion();
  const count = services.length;
  const rootRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  const place = useMotionValue(start);
  const raised = useMotionValue(1);
  const room = useMotionValue(1);
  const held = useMotionValue(-1);
  const lift = useMotionValue(0);
  const pull = useMotionValue(0);
  const twist = useMotionValue(0);
  const ghost = useMotionValue(-1);
  const fade = useMotionValue(1);
  const leanX = useSpring(0, { stiffness: 180, damping: 22 });
  const leanY = useSpring(0, { stiffness: 180, damping: 22 });
  const hand = useMemo<Hand>(
    () => ({
      place, raised, room, held, lift, pull, twist, ghost, fade, leanX, leanY,
      up: Array.from({ length: count }, () => motionValue(1)),
      way: Array.from({ length: count }, () => motionValue(1)),
      nudge: Array.from({ length: count }, () => motionValue(0)),
    }),
    [count, place, raised, room, held, lift, pull, twist, ghost, fade, leanX, leanY],
  );

  /** The card on show, or on its way. */
  const [index, setIndex] = useState(start);
  const [spoken, setSpoken] = useState("");
  /** Where the hand is going, or is: a whole number, counting on like `place`. */
  const target = useRef(start);
  const going = useRef<AnimationPlaybackControls | null>(null);
  const hold = useRef<Hold | null>(null);
  const used = useRef(false);
  const cardAt = useCallback((at: number) => ((at % count) + count) % count, [count]);
  const setMoving = (moving: boolean) => rootRef.current?.toggleAttribute("data-moving", moving);

  /** Brings a passed card out of the pack, turning it over the nearer way round. */
  const raise = useCallback(
    (card: number, away: number) => {
      const up = hand.up[card];
      if (up.get() === 1) return;
      if (up.get() === 0) hand.way[card].jump(away < 0 ? -1 : 1);
      animate(up, 1, { type: "spring", visualDuration: 0.25, bounce: 0 });
    },
    [hand],
  );

  const go = useCallback(
    (to: number, { velocity, quiet = false }: { velocity?: number; quiet?: boolean } = {}) => {
      const from = place.get();
      const last = target.current;
      target.current = to;
      const card = cardAt(to);
      setIndex(card);
      going.current?.stop();
      raised.stop();
      raised.set(1);
      const settled = () => {
        setMoving(false);
        hand.up.forEach((up) => up.jump(1));
        if (!quiet) setSpoken(`${services[card].name}, ${card + 1} of ${count}`);
      };
      if (reduce) {
        // One short cross-fade: the old face stays where it is while the new one comes in over it.
        if (cardAt(last) !== card) {
          ghost.set(cardAt(last));
          fade.set(0);
        }
        place.jump(to);
        going.current = animate(fade, 1, { duration: 0.2, ease: "easeOut", onComplete: () => { ghost.set(-1); settled(); } });
        return;
      }
      // Cards that are only passed on the way stay down in the hand. From one card down it makes no difference to where a
      // card is, so that is where it's decided; one that is nearer already is dealt, over the top if need be.
      hand.up.forEach((up, i) => {
        const away = distance(i, from, count);
        const between = i !== card && Math.sign(away) === Math.sign(to - from) && Math.abs(away) < Math.abs(to - from);
        if (Math.abs(away) >= 1 && !up.isAnimating()) up.jump(between ? 0 : 1);
        else raise(i, away);
      });
      setMoving(true);
      going.current = animate(place, to, {
        ...dealSpring(Math.abs(to - from)),
        velocity: velocity ?? place.getVelocity(),
        restDelta: 0.0004,
        restSpeed: 0.004,
        onComplete: settled,
      });
    },
    [cardAt, count, fade, ghost, hand, place, raise, raised, reduce, services],
  );

  const step = (by: 1 | -1) => {
    used.current = true;
    go(target.current + by);
  };
  /** Deals a card by its place in the list, the short way round. */
  const deal = useCallback(
    (card: number, quiet = false) => {
      used.current = true;
      if (card !== cardAt(target.current)) go(target.current + distance(card, target.current, count), { quiet });
      else if (place.get() !== target.current) go(target.current, { quiet });
    },
    [cardAt, count, go, place],
  );

  /* ---- Taking hold of a card, throwing it, catching it. ---- */

  const letGo = (cancelled: boolean) => {
    const now = hold.current;
    if (!now) return;
    hold.current = null;
    animate(lift, 0, settleSpring);
    animate(pull, 0, settleSpring);
    animate(twist, 0, { ...settleSpring, velocity: clamp(twist.getVelocity(), -240, 240) });
    if (!now.moved || cancelled) {
      if (now.moved || now.caught) go(cancelled || now.moved ? Math.round(place.get()) : target.current);
      return;
    }
    // On to the next card the way it was going, or back to the nearest. Never more than one: a throw is one card.
    const at = place.get();
    const speed = place.getVelocity();
    const lead = clamp(at - now.place, -0.2, 0.2);
    const to = speed > flick ? Math.ceil(at) : speed < -flick ? Math.floor(at) : Math.round(at + lead);
    go(to, { velocity: clamp(speed, -9, 9) });
  };

  const onDown = (card: number, event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || !event.isPrimary) return;
    const touch = event.pointerType === "touch";
    // A mouse press on the button is the button's. A thumb may start a swipe there: a tap still opens it.
    const control = (event.target as HTMLElement).closest("a, button, input");
    if (control && !touch) return;
    // Pressing on words with a mouse selects them, unless the card is on the move.
    if (!touch && !place.isAnimating() && (event.target as HTMLElement).closest("[data-words]")) return;
    const element = tableRef.current?.querySelectorAll<HTMLElement>("[data-card]")[card];
    const box = event.currentTarget.getBoundingClientRect();
    // From here on the card hears about this pointer wherever it goes, out of the window too.
    if (!control) event.currentTarget.setPointerCapture(event.pointerId);
    used.current = true;
    const caught = place.isAnimating();
    hold.current = {
      id: event.pointerId,
      card,
      startX: event.clientX,
      startY: event.clientY,
      place: place.get(),
      from: distance(card, place.get(), count),
      grip: clamp(((event.clientY - box.top) / box.height) * 2 - 1, -1, 1),
      wide: element?.offsetWidth ?? 400,
      tall: element?.offsetHeight ?? 500,
      touch,
      caught,
      moved: false,
    };
    if (reduce) return;
    if (!touch) window.getSelection()?.removeAllRanges();
    if (caught) {
      going.current?.stop();
      place.jump(place.get());
    }
    leanX.set(0);
    leanY.set(0);
  };

  const onMove = (event: PointerEvent<HTMLElement>) => {
    const now = hold.current;
    if (!now || now.id !== event.pointerId) return;
    const [dx, dy] = [event.clientX - now.startX, event.clientY - now.startY];
    if (!now.moved) {
      if (Math.abs(dx) < slop || (now.touch && Math.abs(dx) < Math.abs(dy))) return;
      now.moved = true;
      now.startX = event.clientX;
      now.startY = event.clientY;
      if (now.touch) tableRef.current?.querySelectorAll("[data-card]")[now.card]?.setPointerCapture(event.pointerId);
      if (reduce) return;
      setMoving(true);
      hand.up.forEach((_, i) => raise(i, distance(i, place.get(), count)));
      held.set(now.card);
      lift.stop();
      pull.stop();
      twist.stop();
      animate(lift, 1, { type: "spring", visualDuration: 0.2, bounce: 0 });
      return;
    }
    if (reduce) return;
    // The card stays under the hand: how far from the top must it be to have moved this far across?
    const across = (from: number) => Math.sign(from) * (Math.abs(from) <= 0.5 ? outAt(Math.abs(from), room.get()) : outAt(0.5, room.get()) + (Math.abs(from) - 0.5) * 1.1);
    const wanted = across(now.from) + dx / now.wide;
    let [low, high] = [-3, 3];
    for (let i = 0; i < 18; i++) {
      const middle = (low + high) / 2;
      if (across(middle) < wanted) low = middle;
      else high = middle;
    }
    place.set(now.place + now.from - (low + high) / 2);
    const at = Math.round(place.get());
    if (at !== target.current) {
      target.current = at;
      setIndex(cardAt(at));
    }
    // Up and down it gives only a little, and on touch not at all: that way scrolls the page.
    const down = dy / now.tall;
    pull.set(now.touch ? 0 : (0.28 * down) / (0.4 + Math.abs(down)));
    // Held by its foot it trails one way, by its head the other.
    twist.set(clamp((-dx / now.wide) * now.grip * 16, -14, 14));
  };

  const onUp = (event: PointerEvent<HTMLElement>, cancelled = false) => {
    const now = hold.current;
    if (!now || now.id !== event.pointerId) return;
    if (reduce && now.moved && !cancelled) {
      const dx = event.clientX - now.startX;
      hold.current = null;
      if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
      return;
    }
    const pressed = !now.moved && !cancelled;
    letGo(cancelled);
    // A press on a back deals it.
    if (pressed && Math.abs(now.from) > 0.5) deal(now.card);
  };

  const onHover = (card: number, event: PointerEvent<HTMLElement> | null) => {
    if (reduce) return;
    const top = card === cardAt(target.current);
    if (!event || event.pointerType === "touch" || event.buttons || hold.current) {
      if (!event) hand.nudge.forEach((nudge) => nudge.get() && animate(nudge, 0, settleSpring));
      leanX.set(0);
      leanY.set(0);
      return;
    }
    if (!top) {
      if (hand.nudge[card].get() === 0) animate(hand.nudge[card], 1, settleSpring);
      return;
    }
    // Over the words the card lies flat, so they are easy to read and to select.
    const reading = (event.target as HTMLElement).closest("[data-words], a, button");
    const box = event.currentTarget.getBoundingClientRect();
    leanX.set(reading ? 0 : ((event.clientY - box.top) / box.height - 0.5) * -2 * lean);
    leanY.set(reading ? 0 : ((event.clientX - box.left) / box.width - 0.5) * 2 * lean);
  };

  /* ---- Keys, links, the arrival ---- */

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowRight") step(1);
    else if (event.key === "ArrowLeft") step(-1);
    else return;
    event.preventDefault();
  };

  // A link to `#service-gilding`, from here or another page, deals that card.
  useEffect(() => {
    const open = () => {
      const card = services.findIndex((service) => location.hash === `#${anchorPrefix}-${service.id}`);
      if (card >= 0) deal(card);
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [anchorPrefix, deal, services]);

  // How much room there is beside the card. It only shapes the way there, never where a card ends up.
  useEffect(() => {
    const [table, card] = [tableRef.current, tableRef.current?.querySelector<HTMLElement>("[data-card]")];
    if (!table || !card) return;
    const observer = new ResizeObserver(() => room.set(clamp((table.offsetWidth - card.offsetWidth) / (0.9 * card.offsetWidth), 0, 1)));
    observer.observe(table);
    observer.observe(card);
    return () => observer.disconnect();
  }, [room]);

  // Once: a hand still under the edge of the screen waits low and closed, then rises and deals its first card. One that
  // is already on screen when the script starts stays as it is, so nothing jumps.
  const seen = useInView(tableRef, { once: true, amount: 0.35 });
  useEffect(() => {
    if (reduce || used.current || !tableRef.current || tableRef.current.getBoundingClientRect().top < window.innerHeight) return;
    raised.set(0);
    hand.up[start].set(0);
    return () => {
      if (!used.current) {
        raised.set(1);
        hand.up[start].set(1);
      }
    };
  }, [hand, raised, reduce, start]);
  useEffect(() => {
    if (reduce || used.current || !seen || raised.get() === 1) return;
    used.current = true;
    setMoving(true);
    animate(raised, 1, { type: "spring", visualDuration: 0.5, bounce: 0.1 });
    animate(hand.up[start], 1, { type: "spring", visualDuration: 0.6, bounce: 0.12, delay: 0.28, restDelta: 0.0005, onComplete: () => setMoving(false) });
  }, [hand, raised, reduce, seen, start]);
  /** Focus came first (in a low window the words are on screen before the hand is): it's dealt at once, so Tab finds its button. */
  const onFocus = () => {
    if (used.current || raised.get() === 1) return;
    used.current = true;
    raised.jump(1);
    hand.up[start].jump(1);
  };
  useEffect(() => () => going.current?.stop(), []);

  const Name = ({ h1: "h2", h2: "h3", h3: "h4" } as const)[Sentence];

  return (
    <div ref={rootRef} className={cn("group/deal relative w-full overflow-clip", className)} onFocus={onFocus} data-pattern="services-dealt-cards">
      <noscript>
        <style>{plainStyles}</style>
      </noscript>
      {/* WMDS Band: full width, the page grid inside, Band `md` spacing (48 top and bottom; Spacing S8). */}
      <Band tone={tone} aria-labelledby={headingId}>
        <div className={introClasses}>
          {eyebrow != null ? (
            // Tight to the heading (12px, Eyebrow E5).
            <p className="mb-3 type-eyebrow text-muted" data-slot="eyebrow" data-slot-optional="">
              {eyebrow}
            </p>
          ) : null}
          <Sentence id={headingId} className={cn(sentenceClasses, quietClasses)} data-slot="sentence">
            {sentence.map((part, i) => {
              if (typeof part === "string") return sentence[i - 1] !== undefined && typeof sentence[i - 1] !== "string" ? part.replace(closing, "") : part;
              const card = services.findIndex((service) => service.id === part.service);
              const showing = card === index;
              // A comma or full stop never starts a line on its own: it stays with its word.
              const after = sentence[i + 1];
              return (
                <span key={i} className="whitespace-nowrap">
                  <button
                    type="button"
                    className={cn(wordClasses, showing ? wordOnClasses : wordOffClasses)}
                    aria-pressed={showing}
                    onClick={() => card >= 0 && deal(card)}
                    onKeyDown={onKeyDown}
                    data-word=""
                  >
                    {part.word}
                  </button>
                  {typeof after === "string" ? after.match(closing)?.[0] : null}
                </span>
              );
            })}
          </Sentence>
        </div>

        <div ref={tableRef} className={tableClasses}>
          {/* role: Safari drops a list with no bullets from the accessibility tree otherwise. */}
          <ul
            role="list"
            className={handClasses}
            data-slot="services"
            onPointerMove={onMove}
            onPointerUp={(event) => onUp(event)}
            onPointerCancel={(event) => onUp(event, true)}
          >
            {services.map((service, i) => (
              <DealtCard
                key={service.id}
                service={service}
                index={i}
                count={count}
                hand={hand}
                on={i === index}
                anchor={`${anchorPrefix}-${service.id}`}
                heading={Name}
                back={back ?? <Sunburst />}
                onDown={onDown}
                onHover={onHover}
              />
            ))}
          </ul>
          <div className={controlsClasses} onKeyDown={onKeyDown} data-slot="controls">
            <span className="pointer-events-auto flex gap-3 rounded-full bg-[var(--color-background-body)] p-1.5">
              <IconButton role="primary" size="lg" aria-label={`Previous: ${services[cardAt(index - 1)].name}`} icon={<Arrow flip />} onClick={() => step(-1)} />
              <IconButton role="primary" size="lg" aria-label={`Next: ${services[cardAt(index + 1)].name}`} icon={<Arrow />} onClick={() => step(1)} />
            </span>
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          {spoken}
        </p>
      </Band>
    </div>
  );
}
