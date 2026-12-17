/**
 * Features — Live Stage: what a product does, shown as one piece of work being changed by each feature in turn
 * (after Premotio's pinned features section). From lg a large stage pins on the left with the work in it; on the
 * right a short numbered list of features moves through a soft-edged window, the current one in full ink, with a
 * thin ruler of ticks showing how far the section has run. Scrolling moves the current feature; each change lands
 * on the SAME work in the stage, so what it shows at the end is everything the features did together. The camera
 * moves in to the part a feature changes and back out at the end.
 *
 * The pattern is the layout, the scroll logic and the camera. The stage is a slot (`stage`), a function that gets
 * the current feature and the scroll position as a motion value, so the work drawn in it can change on each
 * feature and follow the scroll between them. A feature can also give a `focus` (where the camera goes) and
 * `controls` (something to try, under its words).
 *
 * Below lg nothing pins: each feature is its words, its controls and its own stage, which changes once as it
 * arrives. All the feature text is in the HTML, so the section reads without JavaScript.
 *
 * Motion (motion.dev, `motion/react`, the WMDS peer): useScroll gives the position, useTransform drives the
 * camera, the list and the ruler (transform and clip-path, no re-render per frame), useSpring settles the list.
 * Under prefers-reduced-motion the markup is the same: the position snaps to whole features, so the stage's
 * states swap at once, the camera stays still and the list jumps.
 */
import { useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import {
  animate,
  easeInOut,
  motion,
  transform,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { Band, Card, TextLink, cn, type BandTone } from "@thewhatmatters/wmds";

/** Where the camera looks: the point to centre, as shares of the stage (0–1 across, 0–1 down), and the zoom. */
export interface FeaturesLiveStageFocus {
  x: number;
  y: number;
  /** 1 shows the whole stage; 1.5 is half as much again. The camera never shows past the stage's edges. */
  scale: number;
}

export interface FeaturesLiveStageFeature {
  /** The feature's name (an h3), two to four words: "Choose your colours". */
  title: string;
  /** One or two sentences on what it does for the reader. */
  description: ReactNode;
  /** Optional: where the camera moves while this feature is current. Left out, the whole stage. */
  focus?: Partial<FeaturesLiveStageFocus>;
  /** Optional: something to try, under the words (a WMDS SegmentedControl of colours). Label it. */
  controls?: ReactNode;
}

/** What the stage is drawn from. */
export interface FeaturesLiveStageState {
  /** The current feature, from 0. */
  index: number;
  /**
   * The scroll, in features: 0 at the first, 1 at the second… Below 0 (down to −1) while the section is still
   * coming up the screen, so the work can arrive. Under reduced motion it moves in whole steps.
   */
  position: MotionValue<number>;
}

export interface FeaturesLiveStageProps {
  /** Optional: a short label above the heading. */
  eyebrow?: ReactNode;
  /** The section's heading (an h2). */
  heading: ReactNode;
  /** Optional: one or two lines beside the heading. */
  intro?: ReactNode;
  /** The features, 3–5, in order. */
  features: FeaturesLiveStageFeature[];
  /** The work, drawn from the current feature and the scroll. It is a picture: hidden from assistive tech and inert. */
  stage: (state: FeaturesLiveStageState) => ReactNode;
  /** Names the list of features for screen readers. Default "Features". */
  listLabel?: string;
  /** Starts each feature's address on the page: "feature" gives `#feature-choose-your-colours`. */
  anchorPrefix?: string;
  /** The band's WMDS tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

/** Pinned scroll, in svh: a little before the first feature moves on, each feature's share, and a hold at the end. */
const START = 25;
const PER_FEATURE = 70;
const END = 30;
/** Where the current feature's top sits in the list's window, as a share of its height. */
const ANCHOR = 0.32;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const headerClasses = "col-span-full grid grid-cols-subgrid gap-y-4 pt-[calc(var(--leading-base)*2)]";
const headingWrapClasses = "col-span-full lg:col-span-7";
const introClasses = "col-span-full max-w-[36em] text-pretty type-lead text-fg lg:col-span-4 lg:col-start-9 lg:self-end";
/** As tall as its content below lg; from lg one screen plus the pinned scroll. */
const trackClasses = "relative col-span-full grid grid-cols-subgrid pt-10 pb-[calc(var(--leading-base)*2)] lg:h-[var(--live-track)] lg:py-0";
const markerClasses = "pointer-events-none absolute left-0 hidden size-px lg:block";
const screenClasses = "col-span-full grid grid-cols-subgrid lg:sticky lg:top-0 lg:h-svh lg:py-16";
const stageColumnClasses = "hidden lg:col-span-7 lg:block lg:min-h-0";
const listColumnClasses = "relative col-span-full lg:col-span-4 lg:col-start-9 lg:min-h-0";
/** The window the list moves through: soft at the top and bottom, from lg. */
const windowClasses =
  "lg:h-full lg:overflow-clip lg:[mask-image:linear-gradient(to_bottom,transparent,black_14%,black_82%,transparent)]";
const listClasses = "flex flex-col gap-y-12 lg:gap-y-10 lg:translate-y-(--live-list-y)";
const itemClasses = "group/feature flex flex-col";
const numberClasses = "mb-3 type-eyebrow text-muted";
/** The current feature's name is ink; the others are the text colour at 62% (AA on the band). Under lg all are ink. */
const titleClasses = "text-balance type-heading-3 text-fg";
/** The title's ink inside its link (WMDS TextLink keeps its own colour, so the colour sits on the text). */
const titleInkClasses =
  "text-[color-mix(in_srgb,var(--color-text-primary)_62%,transparent)] transition-colors duration-200 group-data-[current=true]/feature:text-fg motion-reduce:transition-none";
/** Muted; from lg, the features not current step back to the same 62% ink as their titles. */
const descriptionClasses =
  "mt-2 max-w-[30em] text-pretty type-large text-muted transition-colors duration-200 lg:group-data-[current=false]/feature:text-[color-mix(in_srgb,var(--color-text-primary)_62%,transparent)] motion-reduce:transition-none";
const controlsClasses = "mt-6 md:max-w-96 lg:max-w-none";
const stackedStageClasses = "mt-8 aspect-square md:aspect-[4/3] lg:hidden";
/** The ruler: a tick every 8px, ink down to how far the section has run. Decorative. */
const rulerClasses =
  "pointer-events-none absolute inset-y-0 -left-12 hidden w-3 lg:block lg:[mask-image:linear-gradient(to_bottom,transparent,black_14%,black_82%,transparent)]";
const ticksClasses = "absolute inset-0 bg-[repeating-linear-gradient(to_bottom,var(--color-border-emphasized)_0_1px,transparent_1px_8px)]";
const inkTicksClasses = "absolute inset-0 bg-[repeating-linear-gradient(to_bottom,var(--color-text-primary)_0_1px,transparent_1px_8px)]";
/** The stage's frame and the camera inside it. */
const frameClasses = "relative size-full overflow-clip";
const cameraClasses = "absolute inset-0 origin-center will-change-transform";

const identity: FeaturesLiveStageFocus = { x: 0.5, y: 0.5, scale: 1 };
const focusOf = (feature: FeaturesLiveStageFeature | undefined): FeaturesLiveStageFocus => ({ ...identity, ...feature?.focus });
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** The camera's sideways or vertical shift, in % of the stage, that centres `at` at `scale` without showing past an edge. */
function shift(scale: number, at: number) {
  const reach = (scale - 1) * 50;
  return clamp(scale * (0.5 - at) * 100, -reach, reach);
}

/** A feature's address on the page, from its title: "Choose your colours" → `feature-choose-your-colours`. */
function anchorFor(prefix: string, title: string, index: number) {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${prefix}-${slug === "" ? index + 1 : slug}`;
}

/**
 * Scroll to a feature's place without dropping focus (a jump to a place on the page blurs the link, and the next
 * Tab would start again from the top). Modified clicks are left alone. Below lg the markers aren't shown and the
 * feature is already in the page, so nothing happens.
 */
function goTo(id: string, reduce: boolean, event?: MouseEvent<HTMLAnchorElement>) {
  const marker = document.getElementById(id);
  if (marker == null || marker.offsetParent == null) return;
  if (event != null) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
  }
  marker.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  window.history.replaceState(null, "", `#${id}`);
}

/**
 * The stage's ground: a WMDS Card in the inverse tone (the brand's deep surface, in light and dark alike), so the
 * work sits on a ground with presence, as a product does on a dark stage. Its contents re-skin to the inverse
 * tone; a stage that draws a light page sets `data-theme="light"` on it (the example does).
 */
function StageGround({ children }: { children: ReactNode }) {
  return (
    <Card tone="inverse" padding="bare" className="size-full">
      <div className={frameClasses}>{children}</div>
    </Card>
  );
}

/** The camera: scales and shifts the stage's contents. `focus` values are motion values so they can follow the scroll. */
function Camera({ scale, x, y, children }: { scale: MotionValue<number>; x: MotionValue<string>; y: MotionValue<string>; children: ReactNode }) {
  return (
    <motion.div className={cameraClasses} style={{ scale, x, y }}>
      {children}
    </motion.div>
  );
}

interface StackedStageProps {
  index: number;
  focus: FeaturesLiveStageFocus;
  stage: FeaturesLiveStageProps["stage"];
  reduce: boolean;
}

/**
 * One feature's own stage below lg: it shows the work as the feature before left it, and changes once, as it comes
 * on screen. The camera holds still on the feature's focus, at half its zoom. The server and the first render show the changed state, so it reads without JavaScript.
 */
function StackedStage({ index, focus, stage, reduce }: StackedStageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const position = useMotionValue(index);
  const [shown, setShown] = useState(index);
  const armed = useRef(false);

  useEffect(() => {
    if (reduce || inView) return;
    position.set(index - 1);
    setShown(Math.max(0, index - 1));
    armed.current = true;
  }, [reduce, inView, index, position]);

  useEffect(() => {
    if (!inView || !armed.current) return;
    setShown(index);
    const controls = animate(position, index, { duration: 0.9, ease: EASE_OUT, delay: 0.15 });
    return () => controls.stop();
  }, [inView, index, position]);

  // A smaller stage, so the camera goes half as close: the whole of what changes stays in frame.
  const zoom = 1 + (focus.scale - 1) / 2;
  const scale = useMotionValue(zoom);
  const x = useMotionValue(`${shift(zoom, focus.x)}%`);
  const y = useMotionValue(`${shift(zoom, focus.y)}%`);

  return (
    <div ref={ref} className={stackedStageClasses} aria-hidden="true" inert data-slot="stage">
      <StageGround>
        <Camera scale={scale} x={x} y={y}>
          {stage({ index: shown, position })}
        </Camera>
      </StageGround>
    </div>
  );
}

export function FeaturesLiveStage({
  eyebrow,
  heading,
  intro,
  features,
  stage,
  listLabel = "Features",
  anchorPrefix = "feature",
  tone = "default",
  className,
}: FeaturesLiveStageProps) {
  const headingId = useId();
  const trackRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion() ?? false;
  const count = features.length;
  const last = count - 1;
  const anchors = features.map((feature, index) => anchorFor(anchorPrefix, feature.title, index));

  // Settings the transforms read as motion values, so they can change without new transforms (and the markup never
  // depends on them): reduced motion, and "mounted" (before it, the first feature shows finished, as on the server).
  const reduceValue = useMotionValue(reduce ? 1 : 0);
  const mounted = useMotionValue(0);
  useEffect(() => reduceValue.set(reduce ? 1 : 0), [reduce, reduceValue]);
  useEffect(() => mounted.set(1), [mounted]);

  const { scrollYProgress: pinned } = useScroll({ target: trackRef, offset: ["start start", "end end"] });
  const { scrollYProgress: approach } = useScroll({ target: trackRef, offset: ["start end", "start start"] });

  // The scroll in features, running on past the last feature through the end hold (for the camera's way out).
  // Every motion value is read on every call, so the transform keeps listening to all of them.
  const total = START + last * PER_FEATURE + END;
  const runout = last + END / PER_FEATURE;
  const travel = useTransform(() => {
    const p = pinned.get();
    const a = approach.get();
    const r = reduceValue.get();
    const m = mounted.get();
    const value = a < 1 ? a - 1 : Math.max(0, (p * total - START) / PER_FEATURE);
    const clamped = clamp(value, -1, runout);
    if (m === 0) return 0;
    return r === 1 ? Math.max(0, Math.round(clamped)) : clamped;
  });
  const position = useTransform(() => Math.min(last, travel.get()));

  const [active, setActive] = useState(0);
  const activeValue = useMotionValue(0);
  useMotionValueEvent(position, "change", (value) => {
    const next = clamp(Math.round(value), 0, last);
    activeValue.set(next);
    setActive(next);
  });

  // The camera: it holds on a feature's focus, moves to the next one's in the first part of the move (before the
  // stage changes), and goes back to the whole stage during the end hold.
  const keys: number[] = [0];
  const focuses: FeaturesLiveStageFocus[] = [focusOf(features[0])];
  for (let index = 1; index < count; index++) {
    keys.push(index - 0.9, index - 0.5);
    focuses.push(focusOf(features[index - 1]), focusOf(features[index]));
  }
  keys.push(last + 0.1, last + (END / PER_FEATURE) * 0.8);
  focuses.push(focusOf(features[last]), identity);
  const lookScale = transform(keys, focuses.map((focus) => focus.scale), { ease: easeInOut });
  const lookX = transform(keys, focuses.map((focus) => focus.x), { ease: easeInOut });
  const lookY = transform(keys, focuses.map((focus) => focus.y), { ease: easeInOut });
  const spring = { stiffness: 260, damping: 40, restDelta: 0.0005 };
  const cameraScale = useSpring(useTransform(() => (reduceValue.get() === 1 ? 1 : lookScale(travel.get()))), spring);
  const cameraAtX = useSpring(useTransform(() => (reduceValue.get() === 1 ? 0.5 : lookX(travel.get()))), spring);
  const cameraAtY = useSpring(useTransform(() => (reduceValue.get() === 1 ? 0.5 : lookY(travel.get()))), spring);
  const cameraX = useTransform(() => `${shift(cameraScale.get(), cameraAtX.get()).toFixed(3)}%`);
  const cameraY = useTransform(() => `${shift(cameraScale.get(), cameraAtY.get()).toFixed(3)}%`);

  // The list's window: the current feature's top sits at ANCHOR of the window's height. Offsets are measured, and
  // each measure bumps `measured` so the transform runs again with them.
  const offsets = useRef<number[]>([]);
  const windowHeight = useRef(0);
  const measured = useMotionValue(0);
  useEffect(() => {
    const list = listRef.current;
    const frame = windowRef.current;
    if (list == null || frame == null) return;
    const measure = () => {
      offsets.current = Array.from(list.children, (child) => (child as HTMLElement).offsetTop);
      windowHeight.current = frame.clientHeight;
      measured.set(measured.get() + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [measured]);
  const listTarget = useTransform(() => {
    measured.get();
    const at = activeValue.get();
    const top = offsets.current[at] ?? 0;
    return windowHeight.current * ANCHOR - top;
  });
  const listSpring = useSpring(listTarget, { stiffness: 170, damping: 30 });
  const listY = useTransform(() => {
    const target = listTarget.get();
    const settled = listSpring.get();
    return `${(reduceValue.get() === 1 ? target : settled).toFixed(2)}px`;
  });

  // The ruler fills with the whole run, end hold included.
  const rulerClip = useTransform(() => `inset(0 0 ${((1 - clamp(travel.get() / runout, 0, 1)) * 100).toFixed(2)}% 0)`);

  const trackStyle = { "--live-track": `calc(100svh + ${total}svh)` } as CSSProperties;
  const listStyle = { "--live-list-y": listY } as unknown as CSSProperties;

  return (
    <div className={cn("relative w-full", className)} data-pattern="features-live-stage">
      <Band tone={tone} spacing="none" aria-labelledby={headingId}>
        <div className={headerClasses}>
          <div className={headingWrapClasses}>
            {eyebrow != null ? (
              <p className="mb-3 type-eyebrow text-muted" data-slot="eyebrow" data-slot-optional="">
                {eyebrow}
              </p>
            ) : null}
            <h2 id={headingId} className="text-balance type-heading-1 text-fg" data-slot="heading">
              {heading}
            </h2>
          </div>
          {intro != null ? (
            <p className={introClasses} data-slot="intro" data-slot-optional="">
              {intro}
            </p>
          ) : null}
        </div>

        <div ref={trackRef} className={trackClasses} style={trackStyle}>
          {features.map((feature, index) => (
            <span
              key={feature.title}
              id={anchors[index]}
              aria-hidden="true"
              className={markerClasses}
              style={{ top: `calc(${START + index * PER_FEATURE}svh + 2px)` }}
            />
          ))}
          <div className={screenClasses}>
            <div className={stageColumnClasses} aria-hidden="true" inert data-slot="stage">
              <StageGround>
                <Camera scale={cameraScale} x={cameraX} y={cameraY}>
                  {stage({ index: active, position })}
                </Camera>
              </StageGround>
            </div>

            <div className={listColumnClasses}>
              <div className={rulerClasses} aria-hidden="true">
                <div className={ticksClasses} />
                <motion.div className={inkTicksClasses} style={{ clipPath: rulerClip }} />
              </div>
              <div ref={windowRef} className={windowClasses}>
                <motion.ol ref={listRef} className={listClasses} style={listStyle} aria-label={listLabel} data-slot="features">
                  {features.map((feature, index) => (
                    <li key={feature.title} className={itemClasses} data-current={index === active ? "true" : "false"}>
                      <p className={numberClasses} aria-hidden="true">
                        {String(index + 1).padStart(2, "0")}
                      </p>
                      <h3 className={titleClasses}>
                        <span className="lg:hidden">{feature.title}</span>
                        <span className="hidden lg:inline">
                          <TextLink
                            variant="quiet"
                            href={`#${anchors[index]}`}
                            aria-current={index === active ? "step" : undefined}
                            onClick={(event: MouseEvent<HTMLAnchorElement>) => goTo(anchors[index], reduce, event)}
                          >
                            <span className={titleInkClasses}>{feature.title}</span>
                          </TextLink>
                        </span>
                      </h3>
                      <p className={descriptionClasses}>{feature.description}</p>
                      {feature.controls != null ? (
                        <div
                          className={controlsClasses}
                          data-slot="controls"
                          data-slot-optional=""
                          onFocus={() => {
                            if (index !== active) goTo(anchors[index], reduce);
                          }}
                        >
                          {feature.controls}
                        </div>
                      ) : null}
                      <StackedStage index={index} focus={focusOf(feature)} stage={stage} reduce={reduce} />
                    </li>
                  ))}
                </motion.ol>
              </div>
            </div>
          </div>
        </div>
      </Band>
    </div>
  );
}
