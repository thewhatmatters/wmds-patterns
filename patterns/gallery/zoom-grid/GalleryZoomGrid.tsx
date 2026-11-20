/**
 * Gallery — Zoom Grid: a studio's pictures as a 3 × 3 mosaic under a heading; as the page scrolls, the mosaic pins
 * and grows from its centre until the middle picture fills the screen, and a caption arrives on it (after Agency
 * Habitat's studio mosaic). Without motion it's a plain grid with the caption under it.
 *
 * Motion (motion.dev, `motion/react`, the WMDS peer): useScroll over the track drives one scale on the grid (a
 * transform, no re-render). The same markup is rendered on the server and the client; reduced motion is applied in
 * CSS (`motion-reduce:`) and inside the transforms, never by branching the markup.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Band, cn, type BandTone } from "@thewhatmatters/wmds";

export interface GalleryZoomGridProps {
  /** Optional: a short label above the heading, e.g. "The studio". */
  eyebrow?: ReactNode;
  /** The section's heading, one short line. */
  heading: ReactNode;
  /** Optional: a sentence or two beside the heading. */
  intro?: ReactNode;
  /**
   * Slots: exactly nine pictures (an `<img>` or `<video>` each, with `alt` text), read left to right. The fifth is the
   * centre, the one that fills the screen, so make it the strongest. Each is cropped to fill a 4:3 tile.
   */
  pictures: ReactNode[];
  /** Optional: a line about the centre picture, shown on it once it fills the screen (under the grid without motion). */
  caption?: ReactNode;
  /** The WMDS Band tone for the header and the stage. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

const headerClasses = "col-span-full lg:col-span-6";
/** The intro starts where the second half starts (column 7, Grid rule). */
const introClasses = "col-span-full mt-4 text-pretty text-fg type-lead md:mt-6 lg:col-span-6 lg:col-start-7 lg:mt-0 lg:self-end";
/** The scroll the zoom runs over: two screens of travel under the pinned stage. Without motion, just the grid. */
const trackClasses = "relative m-0 h-[260svh] w-full motion-reduce:h-auto";
const stageClasses =
  "sticky top-0 flex h-svh items-center justify-center overflow-hidden motion-reduce:static motion-reduce:h-auto motion-reduce:flex-col motion-reduce:gap-6 motion-reduce:px-[var(--grid-margin)] motion-reduce:pb-[calc(var(--leading-base)*2)]";
/** The mosaic: three across, the page gutter between, as wide as the page's content (smaller on short screens). */
const gridClasses =
  "grid w-[min(calc(100vw-2*var(--grid-margin)),72rem,calc((100svh-6rem)*1.333))] origin-center grid-cols-3 gap-[var(--grid-gutter)] will-change-transform motion-reduce:w-full motion-reduce:max-w-[72rem] motion-reduce:will-change-auto";
const tileClasses = "aspect-[4/3] overflow-hidden rounded-md bg-[color-mix(in_srgb,var(--color-text-primary)_4%,transparent)] [&>*]:size-full [&>img]:object-cover [&>video]:object-cover";
/** The caption: a small surface card at the stage's foot, so its text never sits on the picture itself. */
const captionClasses =
  "absolute bottom-[var(--grid-margin)] left-[var(--grid-margin)] max-w-[24rem] rounded-md bg-[var(--color-background-surface)] px-4 py-3 type-body text-fg shadow-soft-sm motion-reduce:static motion-reduce:max-w-[72rem] motion-reduce:self-start motion-reduce:bg-transparent motion-reduce:p-0 motion-reduce:text-muted motion-reduce:shadow-none";

export function GalleryZoomGrid({ eyebrow, heading, intro, pictures, caption, tone = "default", className }: GalleryZoomGridProps) {
  const headingId = useId();
  const reduce = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const centre = useRef<HTMLLIElement>(null);
  /** How far the grid must grow for the centre tile to cover the stage. */
  const [fill, setFill] = useState(3);

  useEffect(() => {
    const tile = centre.current;
    const stage = tile?.closest<HTMLElement>("[data-slot='stage']");
    if (!tile || !stage) return;
    const measure = () => {
      // offsetWidth/Height ignore the transform, so this is the tile's own size at scale 1.
      const width = tile.offsetWidth;
      const height = tile.offsetHeight;
      if (width && height) setFill(Math.max(stage.clientWidth / width, stage.clientHeight / height) * 1.02);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  // The grow runs over the first 75% of the track; the rest holds the full picture with its caption.
  const scale = useTransform(scrollYProgress, (p) => (reduce ? 1 : 1 + (fill - 1) * ease(Math.min(p / 0.75, 1))));
  // Keep the centre tile's corners the same on screen as it grows, until it fills (then square).
  const radius = useTransform(scale, (s) => (reduce ? "var(--radius-md)" : s >= fill * 0.98 ? "0px" : `calc(var(--radius-md) / ${s})`));
  const captionOpacity = useTransform(scrollYProgress, (p) => (reduce ? 1 : Math.min(Math.max((p - 0.78) / 0.1, 0), 1)));
  const captionY = useTransform(captionOpacity, (o) => (reduce ? 0 : (1 - o) * 12));

  return (
    <div className={cn("relative w-full", className)} data-pattern="gallery-zoom-grid">
      {/* WMDS Band: full width, the page grid inside, Band `md` spacing (48 top and bottom; Spacing S8). */}
      <Band tone={tone} aria-labelledby={headingId}>
        <div className={headerClasses}>
          {eyebrow != null ? (
            // Tight to the heading (12px, Eyebrow E5).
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
      </Band>

      {/*
        The track runs the full width of the screen under the header band. It sits outside the Band because a Band
        keeps its children inside the page's max width (WMDS-GAP: no full-bleed child), so it takes the page's own
        background; on a toned band, wrap the pattern in that tone yourself.
      */}
      <figure ref={track} className={trackClasses}>
          <div className={stageClasses} data-slot="stage">
            <motion.ul className={gridClasses} style={{ scale }} data-slot="pictures">
              {pictures.slice(0, 9).map((picture, i) => (
                <motion.li
                  key={i}
                  ref={i === 4 ? centre : undefined}
                  className={tileClasses}
                  style={i === 4 ? { borderRadius: radius } : undefined}
                  data-centre={i === 4 ? "" : undefined}
                >
                  {picture}
                </motion.li>
              ))}
            </motion.ul>
            {caption != null ? (
              <motion.figcaption className={captionClasses} style={{ opacity: captionOpacity, y: captionY }} data-slot="caption">
                {caption}
              </motion.figcaption>
            ) : null}
          </div>
      </figure>
    </div>
  );
}

/** A strong ease-in-out, so the grow starts gently and lands softly. */
function ease(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}
