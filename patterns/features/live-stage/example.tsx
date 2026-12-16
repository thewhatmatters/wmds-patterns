/**
 * Example content for Features — Live Stage: a made-up website service for local shops, shown building one made-up
 * bakery's homepage. Each feature changes the same page: the sections drop into place, the words are typed over
 * their placeholders, the colour is chosen (three WMDS colour pairs the reader can press; the new one wipes across
 * the page), and the page reflows into a phone. Every part is a WMDS component or token, and the bread is a flat
 * cut-paper SVG in WMDS chart colours, so nothing here needs a licence.
 *
 * The page is drawn in the light palette whatever the site's theme (it is a picture of someone's website), at a
 * fixed design width, and scaled to fill the stage with an even margin; its window takes the stage's proportions,
 * so the page runs on under the window's bottom edge as a real one would.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { Button, PriceList, SegmentedControl, cn } from "@thewhatmatters/wmds";
import { FeaturesLiveStage, type FeaturesLiveStageFeature, type FeaturesLiveStageProps, type FeaturesLiveStageState } from "./FeaturesLiveStage";

export const meta = {
  type: "Features",
  name: "Features — Live Stage",
  purpose:
    "One piece of work in a pinned stage, changed by each feature in turn as the visitor scrolls a short numbered list; the camera moves in to each change.",
  /** Moves as the page scrolls: the gallery shows it a screen tall and scrolls inside the frame. */
  scroll: true,
};

/* ------------------------------------------------------------------------------------------------------------ */
/* The colours a visitor can try: WMDS colour pairs, so the text on each keeps AA. "Paper" is the page before.     */

type Colour = "oat" | "slate" | "rye";
type Tone = Colour | "paper";
const tones: Record<Tone, Record<string, string>> = {
  paper: {},
  oat: { "data-theme": "soft" },
  slate: { "data-tone": "field" },
  rye: { "data-theme": "dark" },
};
const colours: { id: Colour; label: string }[] = [
  { id: "oat", label: "Oat" },
  { id: "slate", label: "Slate" },
  { id: "rye", label: "Rye" },
];

/** A dot of the colour as the page will show it (the light palette, like the page). */
function Swatch({ colour }: { colour: Colour }) {
  return (
    <span data-theme="light" className="block">
      <span aria-hidden="true" className="block size-3 rounded-full border border-border-control bg-bg" {...tones[colour]} />
    </span>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */
/* The stage: Halden Street Bakery's homepage.                                                                    */

const EASE = [0.65, 0, 0.35, 1] as const;
/** The page's design width, in rem, and the stage margin around its window, as a share of the stage's width. */
const DESIGN_WIDTH = 44;
const MARGIN = 0.05;

/** A word drawn first as a placeholder bar, then typed over it as the position runs from `from` to `to`. */
function Word({ word, position, from, to }: { word: string; position: MotionValue<number>; from: number; to: number }) {
  const ink = useTransform(position, [from, to], [0, 1]);
  const bar = useTransform(position, [from, to], [1, 0]);
  return (
    <span className="relative inline-block">
      <motion.span aria-hidden="true" className="absolute inset-x-0 inset-y-[0.25em] rounded-sm bg-skeleton" style={{ opacity: bar }} />
      <motion.span className="relative" style={{ opacity: ink }}>
        {word}
      </motion.span>
    </span>
  );
}

/** Text typed on a word at a time between `from` and `to` (in features). */
function Typed({ text, position, from, to }: { text: string; position: MotionValue<number>; from: number; to: number }) {
  const words = text.split(" ");
  const step = (to - from) / (words.length + 0.5);
  return (
    <span>
      {words.map((word, index) => (
        <span key={`${word}-${index}`}>
          <Word word={word} position={position} from={from + step * index} to={from + step * (index + 1.5)} />
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}

/** A section of the page that slides up into place while the section arrives (the first feature: the layout). */
function Arrive({ order, position, className, children }: { order: number; position: MotionValue<number>; className?: string; children: ReactNode }) {
  const from = -0.6 + order * 0.07;
  const y = useTransform(position, [from, from + 0.35], [40, 0]);
  const opacity = useTransform(position, [from, from + 0.25], [0, 1]);
  return (
    <motion.div layout="position" className={className} style={{ y, opacity }}>
      {children}
    </motion.div>
  );
}

/**
 * Bread on a board, in flat cut-paper shapes: a scored sourdough round, a baguette behind it and three cardamom
 * knots. Always in the light chart colours, so it stays the same whatever colour the page around it takes.
 */
function Bread({ view = "0 0 400 300", label }: { view?: string; label: string }) {
  const c = (n: number) => `var(--color-chart-categorical-${n})`;
  const flour = "var(--color-background-surface)";
  return (
    <svg data-theme="light" viewBox={view} preserveAspectRatio="xMidYMid slice" className="block size-full" role="img" aria-label={label}>
      <rect x="-200" y="-200" width="800" height="700" fill={c(10)} />
      {/* the board, on a table */}
      <rect x="-200" y="236" width="800" height="300" fill={c(9)} />
      <rect x="-20" y="214" width="440" height="30" rx="10" fill={c(12)} />
      {/* the baguette, leaning behind */}
      <g transform="rotate(-16 250 150)">
        <rect x="120" y="128" width="260" height="46" rx="23" fill={c(4)} />
        <path
          d="M160 140 l22 22 M206 140 l22 22 M252 140 l22 22 M298 140 l22 22"
          stroke={flour}
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.8"
        />
      </g>
      {/* the sourdough round: a golden dome, a darker base, two floured scores */}
      <path d="M52 218 C52 140 100 104 150 104 C200 104 248 140 248 218 Z" fill={c(12)} />
      <path d="M52 218 C52 204 54 194 58 186 L242 186 C246 194 248 204 248 218 Z" fill={c(9)} opacity="0.55" />
      <path d="M92 152 C118 126 152 120 184 128 M108 178 C136 158 172 154 210 166" stroke={flour} strokeWidth="7" strokeLinecap="round" fill="none" />
      {/* three cardamom knots */}
      {[284, 330, 376].map((x, index) => (
        <g key={x} transform={`translate(${x} ${index === 1 ? 194 : 202})`}>
          <circle r="24" fill={c(4)} />
          <path d="M-12 -4 C-4 -16 12 -12 10 0 C8 10 -6 12 -10 4" stroke={c(9)} strokeWidth="5" strokeLinecap="round" fill="none" />
        </g>
      ))}
    </svg>
  );
}

/** Close crops of the same picture, for the "from the oven" row. */
const tiles = [
  { view: "40 90 220 150", label: "The sourdough round" },
  { view: "250 150 150 102", label: "Cardamom knots" },
  { view: "150 70 220 150", label: "The baguette" },
];

const menu = [
  { name: "Country sourdough", price: "$9" },
  { name: "Seeded rye", price: "$8" },
  { name: "Cardamom knots", price: "$4.50" },
  { name: "Plum galette", price: "$6 a slice" },
];

/** When the words are typed, in features (see FeaturesLiveStageState.position). */
const TYPE_HEADING: [number, number] = [0.5, 0.8];
const TYPE_REST: [number, number] = [0.62, 1];
/** When the chosen colour wipes across the page as the colour feature arrives. */
const WIPE: [number, number] = [1.45, 1.85];

interface PageProps {
  tone: Tone;
  position: MotionValue<number>;
  phone: boolean;
  picture: MotionValue<number>;
  layout: object;
}

/** The page itself, in one colour. The stage draws it twice while a new colour wipes over the last. */
function Page({ tone, position, phone, picture, layout }: PageProps) {
  const [restFrom, restTo] = TYPE_REST;
  const pad = phone ? "px-5" : "px-8";
  return (
    <div className="h-full bg-bg text-fg" {...tones[tone]}>
      <Arrive order={0} position={position} className={cn("flex items-center justify-between py-4", pad)}>
        <span className="type-label font-semibold">Halden Street Bakery</span>
        <span className={cn("flex items-center gap-6 type-supporting", phone && "hidden")}>
          <Typed text="Menu" position={position} from={restFrom} to={restTo} />
          <Typed text="Order ahead" position={position} from={restFrom} to={restTo} />
          <Typed text="Visit" position={position} from={restFrom} to={restTo} />
        </span>
        <span className={cn("type-supporting", !phone && "hidden")}>
          <Typed text="Menu" position={position} from={restFrom} to={restTo} />
        </span>
      </Arrive>

      <motion.div layout transition={{ layout }} className={cn("grid gap-6 pt-4 pb-10", pad, phone ? "grid-cols-1" : "grid-cols-2 items-center")}>
        <Arrive order={1} position={position} className="flex flex-col items-start gap-4">
          <p className="text-balance type-heading-1">
            <Typed text="Bread out of the oven by seven." position={position} from={TYPE_HEADING[0]} to={TYPE_HEADING[1]} />
          </p>
          <p className="text-pretty type-body">
            <Typed
              text="Sourdough, rye and a short list of cakes, baked on Halden Street every morning but Monday."
              position={position}
              from={restFrom}
              to={restTo}
            />
          </p>
          <Button role="primary" size="sm" tabIndex={-1}>
            <Typed text="Order for Saturday" position={position} from={restFrom + 0.1} to={restTo} />
          </Button>
        </Arrive>
        <Arrive order={2} position={position}>
          <motion.div className={cn("overflow-clip rounded-lg", phone ? "aspect-[16/11]" : "aspect-[4/3]")} style={{ opacity: picture }}>
            <Bread label="A sourdough round, a baguette and three cardamom knots on a board" />
          </motion.div>
        </Arrive>
      </motion.div>

      <motion.div layout transition={{ layout }} className={cn("grid gap-8", pad, phone ? "grid-cols-1" : "grid-cols-2")}>
        <Arrive order={3} position={position}>
          <p className="mb-3 type-eyebrow text-muted">
            <Typed text="This week" position={position} from={restFrom} to={restTo} />
          </p>
          <PriceList layout="stacked" rule="dotted">
            {menu.map((item) => (
              <PriceList.Item
                key={item.name}
                name={<Typed text={item.name} position={position} from={restFrom + 0.1} to={restTo} />}
                price={<Typed text={item.price} position={position} from={restFrom + 0.2} to={restTo} />}
              />
            ))}
          </PriceList>
        </Arrive>
        <Arrive order={4} position={position}>
          <motion.div className="flex flex-col items-start gap-1 type-supporting" style={{ opacity: picture }}>
            <p className="mb-2 type-eyebrow text-muted">
              <Typed text="Visit" position={position} from={restFrom} to={restTo} />
            </p>
            <p>
              <Typed text="14 Halden Street" position={position} from={restFrom + 0.15} to={restTo} />
            </p>
            <p>
              <Typed text="Tuesday to Sunday, 7am to 2pm" position={position} from={restFrom + 0.2} to={restTo} />
            </p>
            <p className="mt-4 mb-2 type-eyebrow text-muted">
              <Typed text="Saturday boxes" position={position} from={restFrom + 0.2} to={restTo} />
            </p>
            <p className="text-pretty">
              <Typed text="Order by Thursday at 6pm and collect from 7am." position={position} from={restFrom + 0.25} to={restTo} />
            </p>
          </motion.div>
        </Arrive>
      </motion.div>

      <Arrive order={5} position={position} className={cn("mt-10", pad)}>
        <motion.div style={{ opacity: picture }}>
          <p className="mb-3 type-eyebrow text-muted">
            <Typed text="From the oven this morning" position={position} from={restFrom + 0.1} to={restTo} />
          </p>
          <div className={cn("grid gap-3", phone ? "grid-cols-2" : "grid-cols-3")}>
            {tiles.map((tile) => (
              <div key={tile.label} className="aspect-[3/2] overflow-clip rounded-lg">
                <Bread view={tile.view} label={tile.label} />
              </div>
            ))}
          </div>
        </motion.div>
      </Arrive>

      <Arrive
        order={6}
        position={position}
        className={cn("mt-10 flex flex-wrap gap-x-6 gap-y-1 border-t border-border py-4 type-supporting text-muted", phone ? "mx-5" : "mx-8")}
      >
        <Typed text="Wholesale for cafés" position={position} from={restFrom + 0.2} to={restTo} />
        <Typed text="Bake with us" position={position} from={restFrom + 0.25} to={restTo} />
        <Typed text="Newsletter" position={position} from={restFrom + 0.3} to={restTo} />
      </Arrive>
    </div>
  );
}

function BakerySite({ index, position, colour }: FeaturesLiveStageState & { colour: Colour }) {
  const reduce = useReducedMotion() ?? false;
  const boxRef = useRef<HTMLDivElement>(null);
  const fit = useMotionValue(1);
  const height = useMotionValue("40rem");

  // The page is drawn DESIGN_WIDTH wide and scaled to fill the stage with an even margin; its window takes the
  // stage's proportions.
  useEffect(() => {
    const box = boxRef.current;
    if (box == null) return;
    const measure = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const margin = box.clientWidth * MARGIN;
      const scale = (box.clientWidth - margin * 2) / (DESIGN_WIDTH * rem);
      fit.set(scale);
      height.set(`${Math.max(0, (box.clientHeight - margin * 2) / scale)}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [fit, height]);

  const phone = index >= 3;
  const layout = { duration: reduce ? 0 : 0.7, ease: EASE };

  // The parts that change column (the picture, the visit details, the row of pictures) step out while the page
  // reflows and back in once it has settled, so nothing crosses anything mid-move.
  const picture = useMotionValue(1);
  const lastPhone = useRef(phone);
  useEffect(() => {
    if (lastPhone.current === phone) return;
    lastPhone.current = phone;
    if (reduce) return;
    const controls = animate(picture, [0, 0, 1], {
      duration: 1,
      times: [0, 0.7, 1],
      ease: "easeOut",
    });
    return () => {
      controls.stop();
      picture.set(1);
    };
  }, [phone, reduce, picture]);

  // The colour: the chosen one wipes in from the left over the page below it. Scrolling drives the wipe as the
  // colour feature arrives (and back); pressing a swatch runs it over the colour before. Reduced motion: at once.
  const scrollWipe = useTransform(position, WIPE, [0, 1]);
  const pressWipe = useMotionValue(1);
  const [under, setUnder] = useState<Tone>("paper");
  const lastColour = useRef(colour);
  useEffect(() => {
    if (lastColour.current === colour) return;
    const before = lastColour.current;
    lastColour.current = colour;
    if (reduce) return;
    setUnder(before);
    pressWipe.set(0);
    const controls = animate(pressWipe, 1, {
      duration: 0.6,
      ease: EASE,
      onComplete: () => setUnder("paper"),
    });
    return () => {
      controls.stop();
      pressWipe.set(1);
      setUnder("paper");
    };
  }, [colour, reduce, pressWipe]);
  const clipPath = useTransform(() => {
    const wipe = Math.min(scrollWipe.get(), pressWipe.get());
    return `inset(0 ${((1 - wipe) * 100).toFixed(2)}% 0 0)`;
  });

  return (
    <div ref={boxRef} data-theme="light" className="absolute inset-0 flex items-center justify-center">
      <motion.div className="flex w-[44rem] shrink-0 justify-center" style={{ scale: fit, height }}>
        <motion.div
          layout
          transition={{ layout }}
          className={cn(
            "flex h-full flex-col overflow-clip bg-surface shadow-soft-card",
            phone
              ? "w-[22.5rem] rounded-[2.5rem] border-[0.5rem] border-fg"
              : "w-full rounded-[var(--radius-surface)] border border-border-emphasized",
          )}
        >
          <motion.div layout="position" transition={{ layout }} className="flex h-9 shrink-0 items-center gap-1.5 border-b border-border px-4">
            <span className={cn("size-2 rounded-full bg-border-emphasized", phone && "hidden")} />
            <span className={cn("size-2 rounded-full bg-border-emphasized", phone && "hidden")} />
            <span className={cn("size-2 rounded-full bg-border-emphasized", phone && "hidden")} />
            <span className={cn("h-4 rounded-full bg-fill-selected", phone ? "mx-auto w-24" : "ml-3 w-48")} />
          </motion.div>

          <div className="relative min-h-0 flex-1 overflow-clip">
            <Page tone={under} position={position} phone={phone} picture={picture} layout={layout} />
            <motion.div className="absolute inset-0" style={{ clipPath }}>
              <Page tone={colour} position={position} phone={phone} picture={picture} layout={layout} />
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */

export default function Example(props: Partial<FeaturesLiveStageProps>) {
  const [colour, setColour] = useState<Colour>("slate");

  const features: FeaturesLiveStageFeature[] = [
    {
      title: "Lay out the page",
      description: "Start from sections made for a local shop: a welcome, this week's menu, where to find you. Each one drops in ready to fill.",
    },
    {
      title: "Write it your way",
      description: "Type what you'd say at the counter. Headings, prices and opening hours take the house type as you go.",
      focus: { x: 0.28, y: 0.3, scale: 1.8 },
    },
    {
      title: "Choose your colours",
      description: "Every colour pair is checked for contrast in light and dark. Press one to try it on the page.",
      controls: (
        <SegmentedControl
          aria-label="Colour for the bakery's page"
          value={colour}
          onValueChange={(value) => setColour(value as Colour)}
          size="lg"
          layout="stretch"
          className="w-full"
        >
          {colours.map((item) => (
            <SegmentedControl.Item key={item.id} value={item.id} start={<Swatch colour={item.id} />}>
              {item.label}
            </SegmentedControl.Item>
          ))}
        </SegmentedControl>
      ),
    },
    {
      title: "Check it on a phone",
      description: "The same page reflows for a phone, where most of your customers will find it. Nothing gets built twice.",
    },
  ];

  return (
    <FeaturesLiveStage
      eyebrow="How it comes together"
      heading="Watch one homepage get made."
      intro="Scroll the four steps and see a bakery's page go from empty to the phone in a customer's pocket."
      features={features}
      stage={(state) => <BakerySite {...state} colour={colour} />}
      {...props}
    />
  );
}
