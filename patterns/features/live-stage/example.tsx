/**
 * Example content for Features — Live Stage: a made-up website service for local shops, shown building one made-up
 * bakery's homepage. Each feature changes the same page: the sections drop into place, the words are typed over
 * their placeholders, the colour is chosen (three WMDS colour pairs the reader can press), and the page reflows into
 * a phone. Every part is a WMDS component or token, and the loaves are a flat SVG in WMDS chart colours, so nothing
 * here needs a licence.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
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
/* The colours a visitor can try: WMDS colour pairs, so the text on each keeps AA in light and dark.              */

type Colour = "oat" | "slate" | "navy";
const colours: { id: Colour; label: string; attributes: Record<string, string> }[] = [
  { id: "oat", label: "Oat", attributes: { "data-theme": "soft" } },
  { id: "slate", label: "Slate", attributes: { "data-tone": "field" } },
  { id: "navy", label: "Navy", attributes: { "data-tone": "inverse", "data-theme": "dark" } },
];

function Swatch({ colour }: { colour: Colour }) {
  const attributes = colours.find((item) => item.id === colour)?.attributes ?? {};
  return <span aria-hidden="true" className="block size-3 rounded-full border border-border-control bg-bg" {...attributes} />;
}

/* ------------------------------------------------------------------------------------------------------------ */
/* The stage: Halden Street Bakery's homepage, drawn at a fixed design size and scaled to fit the stage.          */

const EASE = [0.65, 0, 0.35, 1] as const;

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
  const from = -0.6 + order * 0.08;
  const y = useTransform(position, [from, from + 0.35], [40, 0]);
  const opacity = useTransform(position, [from, from + 0.25], [0, 1]);
  return (
    <motion.div layout="position" className={className} style={{ y, opacity }}>
      {children}
    </motion.div>
  );
}

function Loaves() {
  const c = (n: number) => `var(--color-chart-categorical-${n})`;
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="block size-full" aria-hidden="true">
      <rect width="400" height="300" fill={c(4)} />
      <rect y="208" width="400" height="92" fill={c(5)} />
      <ellipse cx="128" cy="196" rx="92" ry="58" fill={c(2)} />
      <path d="M72 180 q24 -20 48 0 M108 166 q24 -20 48 0 M144 180 q24 -20 48 0" stroke={c(4)} strokeWidth="6" fill="none" strokeLinecap="round" />
      <ellipse cx="284" cy="204" rx="70" ry="44" fill={c(1)} />
      <circle cx="330" cy="120" r="30" fill={c(6)} />
      <circle cx="80" cy="84" r="18" fill={c(3)} />
    </svg>
  );
}

const menu = [
  { name: "Country sourdough", price: "$9" },
  { name: "Cardamom buns", price: "$4.50" },
  { name: "Plum galette", price: "$6 a slice" },
];

/** Where each feature types, colours and reflows, in features (see FeaturesLiveStageState.position). */
const TYPE_HEADING: [number, number] = [0.5, 0.8];
const TYPE_REST: [number, number] = [0.62, 1];

function BakerySite({ index, position, colour }: FeaturesLiveStageState & { colour: Colour }) {
  const reduce = useReducedMotion() ?? false;
  const boxRef = useRef<HTMLDivElement>(null);
  const fit = useMotionValue(1);

  // The page is drawn at 48 × 40rem and scaled to fit the stage it's in.
  useEffect(() => {
    const box = boxRef.current;
    if (box == null) return;
    const measure = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      fit.set(Math.min(box.clientWidth / (48 * rem), box.clientHeight / (40 * rem)) * 0.9);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [fit]);

  const phone = index >= 3;
  const tone = index >= 2 ? (colours.find((item) => item.id === colour)?.attributes ?? {}) : {};
  const layout = { duration: reduce ? 0 : 0.7, ease: EASE };
  const [restFrom, restTo] = TYPE_REST;

  return (
    <div ref={boxRef} className="absolute inset-0 flex items-center justify-center">
      <motion.div className="flex h-[40rem] w-[48rem] shrink-0 justify-center" style={{ scale: fit }}>
        <motion.div
          layout
          transition={{ layout }}
          className={cn(
            "flex h-full flex-col overflow-clip border border-border bg-surface shadow-soft-sm",
            phone ? "w-[22.5rem] rounded-[2rem]" : "w-full rounded-[var(--radius-surface)]",
          )}
        >
          <motion.div layout="position" transition={{ layout }} className="flex h-9 shrink-0 items-center gap-1.5 border-b border-border px-4">
            <span className={cn("size-2 rounded-full bg-border-emphasized", phone && "hidden")} />
            <span className={cn("size-2 rounded-full bg-border-emphasized", phone && "hidden")} />
            <span className={cn("size-2 rounded-full bg-border-emphasized", phone && "hidden")} />
            <span className={cn("h-4 rounded-full bg-fill-selected", phone ? "mx-auto w-24" : "ml-3 w-48")} />
          </motion.div>

          <div className="min-h-0 flex-1 overflow-clip bg-bg text-fg" {...tone}>
            <Arrive order={0} position={position} className={cn("flex items-center justify-between py-4", phone ? "px-5" : "px-8")}>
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

            <motion.div
              layout
              transition={{ layout }}
              className={cn("grid gap-6 pt-4 pb-8", phone ? "grid-cols-1 px-5" : "grid-cols-[7fr_5fr] items-center px-8")}
            >
              <Arrive order={1} position={position} className="flex flex-col items-start gap-4">
                <p className="text-balance type-heading-1">
                  <Typed text="Bread out of the oven by seven." position={position} from={TYPE_HEADING[0]} to={TYPE_HEADING[1]} />
                </p>
                <p className="max-w-[28em] text-pretty type-body">
                  <Typed
                    text="Sourdough, buns and a short list of cakes, baked on Halden Street every morning but Monday."
                    position={position}
                    from={restFrom}
                    to={restTo}
                  />
                </p>
                <Button role="primary" size="sm" tabIndex={-1}>
                  <Typed text="Order for Saturday" position={position} from={restFrom + 0.1} to={restTo} />
                </Button>
              </Arrive>
              <Arrive order={2} position={position} className={cn("overflow-clip rounded-lg", phone ? "aspect-[16/10]" : "aspect-[4/3]")}>
                <Loaves />
              </Arrive>
            </motion.div>

            <motion.div layout transition={{ layout }} className={cn("grid gap-8", phone ? "grid-cols-1 px-5" : "grid-cols-[7fr_5fr] px-8")}>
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
              <Arrive order={4} position={position} className="flex flex-col gap-1 type-supporting">
                <p className="mb-2 type-eyebrow text-muted">
                  <Typed text="Visit" position={position} from={restFrom} to={restTo} />
                </p>
                <p>
                  <Typed text="14 Halden Street" position={position} from={restFrom + 0.15} to={restTo} />
                </p>
                <p>
                  <Typed text="Tuesday to Sunday, 7am to 2pm" position={position} from={restFrom + 0.2} to={restTo} />
                </p>
              </Arrive>
            </motion.div>

            <Arrive
              order={5}
              position={position}
              className={cn("mt-8 flex flex-wrap gap-x-6 gap-y-1 border-t border-border py-4 type-supporting text-muted", phone ? "mx-5" : "mx-8")}
            >
              <Typed text="Saturday orders close Thursday at 6pm" position={position} from={restFrom + 0.2} to={restTo} />
              <Typed text="Wholesale for cafés" position={position} from={restFrom + 0.25} to={restTo} />
            </Arrive>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */

export default function Example(props: Partial<FeaturesLiveStageProps>) {
  const [colour, setColour] = useState<Colour>("navy");

  const features: FeaturesLiveStageFeature[] = [
    {
      title: "Lay out the page",
      description: "Start from sections made for a local shop: a welcome, this week's menu, where to find you. Each one drops in ready to fill.",
    },
    {
      title: "Write it your way",
      description: "Type what you'd say at the counter. Headings, prices and opening hours take the house type as you go.",
      focus: { x: 0.3, y: 0.32, scale: 1.7 },
    },
    {
      title: "Choose your colours",
      description: "Every colour pair is checked for contrast in light and dark. Press one to try it on the page.",
      focus: { x: 0.5, y: 0.5, scale: 1.08 },
      controls: (
        <SegmentedControl aria-label="Colour for the bakery's page" value={colour} onValueChange={(value) => setColour(value as Colour)} size="lg" layout="stretch" className="w-full">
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
      focus: { x: 0.5, y: 0.5, scale: 1.15 },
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
