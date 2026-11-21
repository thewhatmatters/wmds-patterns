/**
 * Example content for Showcase — Day to Night: a café's terrace at four times of day. The café and its words are made
 * up; the pictures are flat SVG compositions from WMDS colours, dimmed toward black for the evening and night (a
 * licence-free stand-in for four real photos taken from the same spot).
 */
import { Button } from "@thewhatmatters/wmds";
import { ShowcaseDayNight, type ShowcaseMoment } from "./ShowcaseDayNight";

export const meta = {
  type: "Showcase",
  name: "Showcase — Day to Night",
  purpose: "One place or product at different times of day: a time-of-day control cross-fades the picture and turns a large clock.",
};

const c = (n: number) => `var(--color-chart-categorical-${n})`;
/** A colour taken toward black, for the light going down. */
const dim = (colour: string, by: number) => `color-mix(in srgb, ${colour}, black ${by}%)`;
const glow = "color-mix(in srgb, var(--color-chart-categorical-3), white 35%)";

/** The terrace, drawn the same each time; only the light changes. */
function Terrace({ label, sky, sun, wall, awning, lit, dark }: { label: string; sky: string; sun: { x: number; y: number; fill: string }; wall: string; awning: string; lit: boolean; dark: number }) {
  return (
    <svg viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} className="block size-full">
      <rect width="800" height="1000" fill={sky} />
      <circle cx={sun.x} cy={sun.y} r="70" fill={sun.fill} />
      {/* The building and its two windows. */}
      <rect x="0" y="300" width="800" height="700" fill={wall} />
      <rect x="90" y="420" width="250" height="300" rx="8" fill={lit ? glow : dim(c(4), 20 + dark)} />
      <rect x="460" y="420" width="250" height="300" rx="8" fill={lit ? glow : dim(c(4), 20 + dark)} />
      {/* The striped awning. */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect key={i} x={i * 100} y="330" width="100" height="70" fill={i % 2 ? awning : dim(awning, 25)} />
      ))}
      {/* Two tables with chairs. */}
      {[200, 580].map((x) => (
        <g key={x} fill={dim(c(5), dark)}>
          <rect x={x - 70} y="800" width="140" height="18" rx="9" />
          <rect x={x - 8} y="818" width="16" height="110" />
          <rect x={x - 130} y="840" width="40" height="90" rx="6" />
          <rect x={x + 90} y="840" width="40" height="90" rx="6" />
        </g>
      ))}
      {/* String lights, on after dark. */}
      {lit ? [60, 160, 260, 360, 460, 560, 660, 760].map((x, i) => <circle key={x} cx={x} cy={290 + (i % 2) * 14} r="9" fill={glow} />) : null}
      <rect y="930" width="800" height="70" fill={dim(c(5), 10 + dark)} />
    </svg>
  );
}

const moments: ShowcaseMoment[] = [
  {
    id: "morning",
    label: "Morning",
    time: "08:00",
    note: "Coffee in the window seats, the street still quiet.",
    picture: <Terrace label="The terrace in the morning: pale sky, the sun low on the left, tables empty" sky={dim(c(1), -10)} sun={{ x: 140, y: 200, fill: c(3) }} wall={c(4)} awning={c(5)} lit={false} dark={0} />,
  },
  {
    id: "midday",
    label: "Midday",
    time: "13:00",
    note: "Lunch under the awning, every table taken by one.",
    picture: <Terrace label="The terrace at midday: bright sky, the sun high, the awning out" sky={c(1)} sun={{ x: 400, y: 110, fill: c(3) }} wall={c(4)} awning={c(5)} lit={false} dark={0} />,
  },
  {
    id: "evening",
    label: "Evening",
    time: "19:30",
    note: "The lights come on as the sun goes behind the roofs.",
    picture: <Terrace label="The terrace in the evening: a dimming sky, the sun setting on the right, the lights coming on" sky={dim(c(5), 30)} sun={{ x: 660, y: 260, fill: c(3) }} wall={dim(c(4), 35)} awning={dim(c(5), 30)} lit dark={30} />,
  },
  {
    id: "night",
    label: "Night",
    time: "22:00",
    note: "Wine and the last of the kitchen, under the string lights.",
    picture: <Terrace label="The terrace at night: a dark sky, the windows and string lights glowing" sky={dim(c(1), 78)} sun={{ x: 640, y: 160, fill: dim(c(3), 20) }} wall={dim(c(4), 65)} awning={dim(c(5), 60)} lit dark={60} />,
  },
];

export default function Example() {
  return (
    <ShowcaseDayNight
      eyebrow="The terrace"
      heading="Open from first coffee to last glass."
      intro="Twelve tables on a quiet corner of East Sixth, with the awning out by day and the string lights on after dark."
      moments={moments}
      action={
        <Button size="lg" render={<a href="#book" />}>
          Book a table
        </Button>
      }
    />
  );
}
