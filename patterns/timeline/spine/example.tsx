/**
 * Example content for Timeline — Spine: the story of a made-up painting crew, 2016 to now. The people and dates are
 * invented; the pictures are flat SVG scenes in WMDS chart colours (licence-free stand-ins for real photos).
 */
import type { ReactNode } from "react";
import { TimelineSpine, type TimelineSpineEntry, type TimelineSpineProps } from "./TimelineSpine";

export const meta = {
  type: "Timeline",
  name: "Timeline — Spine",
  purpose: "A company's story as dated entries along one vertical line that fills as you scroll; the entry in the middle of the screen is lit.",
  /** Moves as the page scrolls: the gallery shows it a screen tall and scrolls inside the frame. */
  scroll: true,
};

const c = (n: number) => `var(--color-chart-categorical-${n})`;
const deep = (n: number) => `color-mix(in srgb, ${c(n)}, black 45%)`;
const pale = (n: number) => `color-mix(in srgb, ${c(n)}, white 55%)`;

/** A flat scene: a deep field, a lighter ground and one object. */
function Scene({ label, hue, children }: { label: string; hue: number; children: ReactNode }) {
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
      <rect width="400" height="300" fill={deep(hue)} />
      <rect y="220" width="400" height="80" fill={c(hue)} />
      {children}
    </svg>
  );
}

const entries: TimelineSpineEntry[] = [
  {
    year: "2016",
    title: "One van, two ladders",
    text: "Lena paints her first house on a weekend job from a neighbour's recommendation, and buys a used van with the deposit. It still smells of primer.",
    media: (
      <Scene label="A small van parked on a street" hue={1}>
        <rect x="110" y="150" width="150" height="70" rx="8" fill={pale(1)} />
        <rect x="260" y="170" width="50" height="50" rx="6" fill={pale(1)} />
        <circle cx="150" cy="225" r="18" fill={deep(1)} />
        <circle cx="275" cy="225" r="18" fill={deep(1)} />
      </Scene>
    ),
  },
  {
    year: "2018",
    title: "A crew of three",
    text: "Word of mouth fills the calendar, so Lena hires two painters who trained with her. Every job now has a written quote and a clean-up at the end.",
    media: (
      <Scene label="Three painters standing in front of a house" hue={3}>
        <rect x="90" y="130" width="220" height="90" fill={pale(3)} />
        <path d="M80 130 L200 60 L320 130 Z" fill={c(5)} />
        <circle cx="150" cy="190" r="14" fill={deep(3)} />
        <circle cx="200" cy="190" r="14" fill={deep(3)} />
        <circle cx="250" cy="190" r="14" fill={deep(3)} />
      </Scene>
    ),
  },
  {
    year: "2020",
    title: "Staying local, staying busy",
    text: "While everyone stays home, the crew takes on interiors: kitchens, nurseries, home offices. Two thirds of the work now comes from past customers.",
    media: (
      <Scene label="A freshly painted room with a window" hue={4}>
        <rect x="120" y="60" width="160" height="110" rx="6" fill={pale(4)} />
        <rect x="140" y="80" width="56" height="70" fill={deep(4)} />
        <rect x="204" y="80" width="56" height="70" fill={deep(4)} />
      </Scene>
    ),
  },
  {
    year: "2023",
    title: "A shop of our own",
    text: "The crew moves out of the garage into a small unit with room for the paint, the ladders and a table where customers pick their colours.",
    media: (
      <Scene label="A shopfront with a striped awning" hue={5}>
        <rect x="100" y="110" width="200" height="110" fill={pale(5)} />
        <path d="M90 110 H310 L295 80 H105 Z" fill={c(2)} />
        <rect x="175" y="150" width="50" height="70" fill={deep(5)} />
      </Scene>
    ),
  },
  {
    year: "Now",
    title: "Booked three weeks ahead",
    text: "Eleven painters, one office, and the same promise as the first job: a written quote, a start date and a clean finish.",
    media: (
      <Scene label="A row of paint cans" hue={2}>
        <rect x="90" y="150" width="52" height="70" rx="6" fill={pale(2)} />
        <rect x="174" y="130" width="52" height="90" rx="6" fill={c(5)} />
        <rect x="258" y="160" width="52" height="60" rx="6" fill={pale(2)} />
      </Scene>
    ),
  },
];

export default function Example(props: Partial<TimelineSpineProps>) {
  return (
    <TimelineSpine
      heading="Ten years of one crew"
      lead="From one van to a team of eleven, the same way of working: a clear quote, a start date and a tidy finish."
      entries={entries}
      {...props}
    />
  );
}
