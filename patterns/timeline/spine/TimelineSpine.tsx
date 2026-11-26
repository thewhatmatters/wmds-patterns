/**
 * Timeline — Spine: a company's story as dated entries along one vertical line (after the timeline on Eladio
 * Dieste's site, where the year nearest the middle of the screen lights up while a picture sits either side of the
 * line). A hairline runs down the page; as you scroll it fills in from the top, and the entry crossing the middle
 * of the screen takes the full ink (its year, its dot) while the others rest in the muted ink.
 *
 * Desktop: the picture in columns 1–5, the line down the middle, the year, title and text in columns 8–12. Phones:
 * the line at the left edge and everything stacked beside it. Nothing moves on its own: the fill and the lit entry
 * both follow the scroll position (motion.dev, `motion/react`, the WMDS peer; transform only), and with reduced
 * motion the line stays plain and only the ink changes.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { motion, useScroll } from "motion/react";
import { Band, cn, type BandTone } from "@thewhatmatters/wmds";

export interface TimelineSpineEntry {
  /** The date, short: "2018". Shown large, beside the line. */
  year: string;
  /** What happened, a short line. */
  title: string;
  /** Two or three sentences. */
  text: string;
  /** Slot: a picture for the entry (an `<img>` with `alt`, or an illustration). Optional. */
  media?: ReactNode;
}

export interface TimelineSpineProps {
  /** The section's heading, one short line. */
  heading: ReactNode;
  /** Optional: one or two sentences under the heading. */
  lead?: ReactNode;
  /** The entries, oldest first, 3–8. */
  entries: TimelineSpineEntry[];
  /** The WMDS Band tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

const headerClasses = "col-span-full flex flex-col gap-6 lg:col-span-7";
/** The list: the line is drawn inside it, so its box is the line's length. */
const stageClasses = "relative col-span-full mt-10 grid grid-cols-subgrid md:mt-16";
const listClasses = "col-span-full grid grid-cols-subgrid gap-y-16 lg:gap-y-24";
const trackClasses =
  "pointer-events-none absolute inset-y-0 left-2 w-px -translate-x-1/2 bg-[color-mix(in_srgb,var(--color-text-primary)_18%,transparent)] lg:left-1/2";
const fillClasses = "absolute inset-0 origin-top bg-[var(--color-text-primary)] motion-reduce:hidden";
/** One entry: a single column beside the line on phones, a split around it from lg. */
const entryClasses = "relative col-span-full grid grid-cols-subgrid pl-10 lg:pl-0";
const dotBase =
  "absolute left-2 top-[0.7em] size-3 -translate-x-1/2 rounded-full border border-[color-mix(in_srgb,var(--color-text-primary)_40%,transparent)] transition-[background-color,border-color] duration-300 ease-out motion-reduce:transition-none lg:left-1/2";
const dotOnClasses = "!border-[var(--color-text-primary)] bg-[var(--color-text-primary)]";
const dotOffClasses = "bg-[var(--color-background-body)]";
const textClasses = "col-span-full flex flex-col lg:col-span-5 lg:col-start-8";
const yearBase = "type-display-2 transition-colors duration-300 ease-out motion-reduce:transition-none";
const yearOnClasses = "text-fg";
const yearOffClasses = "text-[color-mix(in_srgb,var(--color-text-primary)_55%,transparent)]";
const titleClasses = "mt-4 text-balance type-heading-2 text-fg";
const bodyClasses = "mt-4 max-w-[34rem] text-pretty type-large text-muted";
const mediaClasses =
  "col-span-full mt-8 aspect-[4/3] w-full overflow-hidden rounded-md bg-[color-mix(in_srgb,var(--color-text-primary)_4%,transparent)] lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:mt-0 [&_img]:size-full [&_img]:object-cover [&_svg]:size-full";

export function TimelineSpine({ heading, lead, entries, tone = "default", className }: TimelineSpineProps) {
  const headingId = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const entryRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [active, setActive] = useState(0);

  // The line fills to a little below the middle of the screen, where the lit entry is read.
  const { scrollYProgress } = useScroll({ target: stageRef, offset: ["start 55%", "end 55%"] });

  // The entry crossing the middle of the screen is the lit one; between two entries the last one stays lit.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (items) => {
        for (const item of items) {
          if (item.isIntersecting) setActive(entryRefs.current.indexOf(item.target as HTMLLIElement));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const node of entryRefs.current) if (node) observer.observe(node);
    return () => observer.disconnect();
  }, [entries.length]);

  return (
    <div className={cn("relative w-full", className)} data-pattern="timeline-spine">
      {/* WMDS Band: full width, the page grid inside, Band `md` spacing (48 top and bottom; Spacing S8). */}
      <Band tone={tone} aria-labelledby={headingId}>
        <div className={headerClasses}>
          <h2 id={headingId} className="text-balance type-heading-1 text-fg" data-slot="heading">
            {heading}
          </h2>
          {lead != null ? (
            <p className="max-w-[34rem] text-pretty type-large text-fg" data-slot="lead" data-slot-optional="">
              {lead}
            </p>
          ) : null}
        </div>

        <div ref={stageRef} className={stageClasses}>
          <div aria-hidden="true" className={trackClasses} data-slot="spine">
            <motion.span className={fillClasses} style={{ scaleY: scrollYProgress }} />
          </div>
          <ol className={listClasses} data-slot="entries">
          {entries.map((entry, i) => (
            <li
              key={entry.year + entry.title}
              ref={(node) => {
                entryRefs.current[i] = node;
              }}
              className={entryClasses}
            >
              <span aria-hidden="true" className={cn(dotBase, i === active ? dotOnClasses : dotOffClasses)} />
              <div className={textClasses}>
                <p className={cn(yearBase, i === active ? yearOnClasses : yearOffClasses)}>{entry.year}</p>
                <h3 className={titleClasses}>{entry.title}</h3>
                <p className={bodyClasses}>{entry.text}</p>
              </div>
              {entry.media != null ? (
                <div className={mediaClasses} data-slot="media" data-slot-optional="">
                  {entry.media}
                </div>
              ) : null}
            </li>
          ))}
          </ol>
        </div>
      </Band>
    </div>
  );
}
