/**
 * Showcase — Day to Night: one place or product seen at different times of day (after Latente's lamp page, where a
 * time dial relights the piece from day to evening). A large picture beside the words; choosing a time (WMDS
 * SegmentedControl) cross-fades the picture to that moment and turns a large clock to its hour.
 *
 * Motion (motion.dev, `motion/react`, the WMDS peer) does the cross-fade and the clock's turn. Nothing moves on its
 * own: every change follows the visitor's choice, so there's nothing to pause.
 */
import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Band, SegmentedControl, cn, type BandTone } from "@thewhatmatters/wmds";

export interface ShowcaseMoment {
  /** A short, stable id: "morning". */
  id: string;
  /** The control's label, one word: "Morning". */
  label: string;
  /** The hour shown on the clock, as it should read: "09:00". */
  time: string;
  /** One line about this moment: "Coffee in the window seats, the street still quiet." */
  note: string;
  /** Slot: the picture at this time (an `<img>` or `<video>` with `alt`), cropped to fill the frame. */
  picture: ReactNode;
}

export interface ShowcaseDayNightProps {
  /** Optional: a short label above the heading, e.g. "The terrace". */
  eyebrow?: ReactNode;
  /** The section's heading, one or two short lines. */
  heading: ReactNode;
  /** Optional: a sentence or two under the heading. */
  intro?: ReactNode;
  /** The moments, 2–4, in the order of the day. Shoot every picture from the same spot so the cross-fade reads as time passing. */
  moments: ShowcaseMoment[];
  /** Optional: the moment shown first (its id). Default: the first. */
  defaultMoment?: string;
  /** Optional slot: one action under the clock, e.g. a WMDS `<Button size="lg">` to book a table. */
  action?: ReactNode;
  /** Names the time control for screen readers. Default "Time of day". */
  controlLabel?: string;
  /** The WMDS Band tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

/** The picture takes the first 7 columns on desktop, the full width above the words on phones and tablets. */
const frameClasses =
  "relative col-span-full aspect-[4/5] overflow-hidden rounded-md bg-[color-mix(in_srgb,var(--color-text-primary)_4%,transparent)] md:aspect-[16/10] lg:col-span-7 lg:aspect-[4/5]";
const pictureClasses = "absolute inset-0 [&>*]:size-full [&>img]:object-cover [&>video]:object-cover";
/** The words start on column 9 on desktop (one column of air after the picture), set to the frame's foot. */
const wordsClasses = "col-span-full mt-8 flex flex-col md:mt-10 lg:col-span-4 lg:col-start-9 lg:mt-0 lg:justify-end";
const introClasses = "mt-4 text-pretty text-fg type-lead md:mt-6";
const controlClasses = "mt-8 w-full md:mt-10";
/** The clock: the hour large, in the mono face with tabular figures, so the digits don't shift as it turns. */
const clockClasses = "relative mt-6 h-[1.1em] overflow-hidden font-mono text-[length:var(--font-size-7xl,4rem)] leading-none tracking-[-0.02em] text-fg tabular-nums";
const noteClasses = "mt-3 min-h-[3lh] text-pretty type-body text-muted";

export function ShowcaseDayNight({
  eyebrow,
  heading,
  intro,
  moments,
  defaultMoment,
  action,
  controlLabel = "Time of day",
  tone = "default",
  className,
}: ShowcaseDayNightProps) {
  const headingId = useId();
  const reduce = useReducedMotion();
  const [current, setCurrent] = useState(defaultMoment ?? moments[0]?.id);
  const index = Math.max(0, moments.findIndex((moment) => moment.id === current));
  const [previous, setPrevious] = useState(index);
  const moment = moments[index];
  /** The clock turns forward through the day, back when you go back. */
  const direction = index >= previous ? 1 : -1;

  function choose(id: string) {
    setPrevious(index);
    setCurrent(id);
  }

  const fade = { duration: reduce ? 0 : 0.6, ease: [0.77, 0, 0.175, 1] as const };
  const turn = { duration: reduce ? 0 : 0.35, ease: [0.23, 1, 0.32, 1] as const };

  return (
    <div className={cn("relative w-full", className)} data-pattern="showcase-day-night">
      {/* WMDS Band: full width, the page grid inside, Band `md` spacing (48 top and bottom; Spacing S8). */}
      <Band tone={tone} aria-labelledby={headingId}>
        <div className={frameClasses} data-slot="pictures">
          {moments.map((item, i) => (
            <motion.div
              key={item.id}
              className={pictureClasses}
              initial={false}
              animate={{ opacity: i === index ? 1 : 0 }}
              transition={fade}
              aria-hidden={i === index ? undefined : true}
              data-moment={item.id}
            >
              {item.picture}
            </motion.div>
          ))}
        </div>

        <div className={wordsClasses}>
          {eyebrow != null ? (
            // Tight to the heading (12px, Eyebrow E5).
            <p className="mb-3 type-eyebrow text-muted" data-slot="eyebrow" data-slot-optional="">
              {eyebrow}
            </p>
          ) : null}
          <h2 id={headingId} className="text-balance type-heading-1 text-fg" data-slot="heading">
            {heading}
          </h2>
          {intro != null ? (
            <p className={introClasses} data-slot="intro" data-slot-optional="">
              {intro}
            </p>
          ) : null}

          <SegmentedControl aria-label={controlLabel} value={moment.id} onValueChange={choose} layout="stretch" className={controlClasses}>
            {moments.map((item) => (
              <SegmentedControl.Item key={item.id} value={item.id}>
                {item.label}
              </SegmentedControl.Item>
            ))}
          </SegmentedControl>

          {/* The hour and the note are read out when they change. */}
          <div aria-live="polite" aria-atomic="true" data-slot="moment">
            <p className={clockClasses}>
              <span className="sr-only">{moment.label}, </span>
              <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                <motion.span
                  key={moment.id}
                  className="absolute inset-x-0 top-0 block"
                  initial={{ y: `${direction * 100}%`, opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  exit={{ y: `${direction * -100}%`, opacity: 0 }}
                  transition={turn}
                >
                  {moment.time}
                </motion.span>
              </AnimatePresence>
            </p>
            <p className={noteClasses}>{moment.note}</p>
          </div>

          {action != null ? (
            <div className="mt-6" data-slot="action" data-slot-optional="">
              {action}
            </div>
          ) : null}
        </div>
      </Band>
    </div>
  );
}
