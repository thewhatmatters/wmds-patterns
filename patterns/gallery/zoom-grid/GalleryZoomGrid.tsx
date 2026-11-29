/**
 * Gallery — Zoom Grid: a studio's pictures as a 3 × 3 mosaic under a heading; as the page scrolls, the mosaic pins
 * and grows from its centre until the middle picture fills the screen, and a caption arrives on it (after Agency
 * Habitat's studio mosaic). Without motion it's a plain grid with the caption under it.
 *
 * Motion (motion.dev, `motion/react`, the WMDS peer): useScroll over the track drives one scale on the grid (a
 * transform, no re-render). The same markup and styles are rendered on the server and the client; reduced motion is
 * applied in CSS (`motion-reduce:`) and by never measuring the zoom, never by branching the markup.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { motion, useScroll, useTransform } from "motion/react";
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
/**
 * The mosaic's resting size: three across with the page gutter between. From md, as wide as the page's content (less
 * on short screens); on phones it runs past both edges, so the side pictures are cropped by the screen and the centre
 * one starts at half its width.
 */
const restingClasses =
  "grid w-[min(170vw,calc((100svh-6rem)*1.333))] grid-cols-3 gap-[var(--grid-gutter)] md:w-[min(calc(100vw-2*var(--grid-margin)),72rem,calc((100svh-6rem)*1.333))]";
/**
 * The mosaic itself. Once measured, it's laid out at its full, zoomed-in size and scaled down to rest, so the centre
 * picture is drawn at screen resolution when it fills the screen (scaling a small layer up would blur it).
 */
const gridClasses = `${restingClasses} shrink-0 origin-center will-change-transform motion-reduce:w-full motion-reduce:max-w-[72rem] motion-reduce:will-change-auto motion-reduce:md:w-full`;
const tileClasses =
  "aspect-[4/3] overflow-hidden rounded-[var(--tile-radius,var(--radius-md))] bg-[color-mix(in_srgb,var(--color-text-primary)_4%,transparent)] [&>*]:size-full [&>img]:object-cover [&>video]:object-cover";
/** The caption: a small surface card at the stage's foot, so its text never sits on the picture itself. */
const captionClasses =
  "absolute bottom-[var(--grid-margin)] left-[var(--grid-margin)] max-w-[24rem] rounded-md bg-[var(--color-background-surface)] px-4 py-3 type-body text-fg shadow-soft-sm motion-reduce:static motion-reduce:max-w-[72rem] motion-reduce:self-start motion-reduce:bg-transparent motion-reduce:p-0 motion-reduce:text-muted motion-reduce:shadow-none motion-reduce:!opacity-100 motion-reduce:![transform:none]";

export function GalleryZoomGrid({ eyebrow, heading, intro, pictures, caption, tone = "default", className }: GalleryZoomGridProps) {
  const headingId = useId();
  const track = useRef<HTMLDivElement>(null);
  const resting = useRef<HTMLDivElement>(null);
  /** The zoomed layout, once measured: the grid's resting width and gap, the corner radius, and how far it grows. */
  const [zoom, setZoom] = useState<{ width: number; gap: number; radius: number; fill: number } | null>(null);

  useEffect(() => {
    const probe = resting.current;
    const stage = probe?.closest<HTMLElement>("[data-slot='stage']");
    if (!probe || !stage) return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const measure = () => {
      if (query.matches) return setZoom(null);
      const width = probe.offsetWidth;
      const style = getComputedStyle(probe);
      const gap = parseFloat(style.columnGap) || 0;
      const radius = parseFloat(getComputedStyle(probe.firstElementChild as Element).borderTopLeftRadius) || 0;
      const tileWidth = (width - 2 * gap) / 3;
      if (!tileWidth) return;
      const fill = Math.max(stage.clientWidth / tileWidth, stage.clientHeight / (tileWidth * 0.75)) * 1.02;
      setZoom({ width, gap, radius, fill });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    query.addEventListener("change", measure);
    return () => {
      observer.disconnect();
      query.removeEventListener("change", measure);
    };
  }, []);

  const fill = zoom?.fill ?? 1;
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  /** How big the mosaic looks, from 1 (resting) to `fill` (the centre covers the stage), over the first 75% of the track. */
  const grown = useTransform(scrollYProgress, (p) => (!zoom ? 1 : 1 + (fill - 1) * ease(Math.min(p / 0.75, 1))));
  // The grid is laid out `fill` times bigger, so its scale is the look divided by that.
  const scale = useTransform(grown, (g) => g / fill);
  // Keep the centre tile's corners the same on screen as it grows, until it fills (then square).
  const radius = useTransform(grown, (g) => (!zoom ? undefined : g >= fill * 0.98 ? "0px" : `${(zoom.radius * fill) / g}px`));
  // With reduced motion the caption is simply shown (CSS overrides these; see captionClasses).
  const captionOpacity = useTransform(scrollYProgress, (p) => Math.min(Math.max((p - 0.78) / 0.1, 0), 1));
  const captionY = useTransform(captionOpacity, (o) => (1 - o) * 12);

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
            {/* An invisible copy of the resting grid, for measuring. */}
            <div ref={resting} className={cn(restingClasses, "pointer-events-none invisible absolute motion-reduce:hidden")} aria-hidden="true">
              <span className={tileClasses} />
            </div>
            <motion.ul
              className={gridClasses}
              style={{
                scale,
                ...(zoom
                  ? { width: zoom.width * fill, gap: zoom.gap * fill, ["--tile-radius" as string]: `${zoom.radius * fill}px` }
                  : null),
              }}
              data-slot="pictures"
            >
              {pictures.slice(0, 9).map((picture, i) => (
                <motion.li
                  key={i}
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
