/**
 * Testimonial — Portrait Stepper: one client at a time, in their own words and face (after Titan's "Why our clients
 * choose Titan"). A short headline quote, the longer story under it and a byline sit beside a large portrait; previous
 * and next step through the others, and a row of marks shows where you are.
 *
 * It never moves on its own: every change follows the visitor's press (or ← → while focus is in the section), so
 * there's no timer and nothing to pause. Motion (motion.dev, `motion/react`, the WMDS peer) cross-fades the words and
 * slides the portrait in from the side you're heading; with reduced motion they simply swap.
 */
import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Band, IconButton, cn, type BandTone } from "@thewhatmatters/wmds";

export interface TestimonialPortraitStory {
  /** The headline: a short phrase from their words, without quote marks. */
  headline: string;
  /** The longer quote, two to four sentences, without quote marks. */
  quote: string;
  /** Who said it. */
  name: string;
  /** Their role and company: "Owner, Harbour Dental". */
  role: string;
  /** Slot: their portrait (an `<img>` with `alt`), cropped 4:5 (4:3 on phones; keep the face in the middle). */
  portrait: ReactNode;
}

export interface TestimonialPortraitStepperProps {
  /** The section's heading, one short line, centred. */
  heading: ReactNode;
  /** Optional: one action under the heading, e.g. a WMDS `<Button>` to the case studies. */
  action?: ReactNode;
  /** The stories, 2–6, in the order they step. */
  stories: TestimonialPortraitStory[];
  /** The WMDS Band tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

const headerClasses = "col-span-full flex flex-col items-start gap-6 md:items-center md:text-center";
/** The story: words in columns 1–6, portrait in 8–12 on desktop; portrait first on phones. */
const stageClasses = "col-span-full mt-10 grid grid-cols-subgrid gap-y-8 md:mt-16";
const wordsClasses = "col-span-full flex flex-col lg:col-span-6 lg:row-start-1";
const portraitFrameClasses =
  "relative col-span-full row-start-1 aspect-[4/3] w-full md:aspect-[4/5] max-w-[28rem] overflow-hidden rounded-md bg-[color-mix(in_srgb,var(--color-text-primary)_4%,transparent)] md:col-span-4 md:col-start-3 lg:col-span-5 lg:col-start-8 lg:max-w-none [&_img]:size-full [&_img]:object-cover [&_svg]:size-full";
const headlineClasses = "text-balance type-heading-1 text-fg";
const quoteClasses = "mt-6 max-w-[34rem] text-pretty type-large text-muted";
const bylineClasses = "mt-6 flex flex-col type-body";
/** Marks and arrows at the foot of the words column. */
const controlsClasses = "mt-10 flex items-center justify-between gap-6 lg:mt-auto lg:pt-10";
const markClasses = "h-1 rounded-full bg-[color-mix(in_srgb,var(--color-text-primary)_18%,transparent)] transition-[width,background-color] duration-300 ease-out motion-reduce:transition-none";
const markOnClasses = "w-10 !bg-[var(--color-text-primary)]";
const markOffClasses = "w-4";
const stepHitArea = "relative before:absolute before:-inset-1 md:before:hidden";

function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true" className={flip ? "-scale-x-100" : undefined}>
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TestimonialPortraitStepper({ heading, action, stories, tone = "default", className }: TestimonialPortraitStepperProps) {
  const headingId = useId();
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const count = stories.length;
  const story = stories[index];

  function step(by: 1 | -1) {
    // The ends join up, so neither button is ever disabled (Buttons U6).
    setDirection(by);
    setIndex((i) => (i + by + count) % count);
  }

  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") step(1);
    else if (event.key === "ArrowLeft") step(-1);
    else return;
    event.preventDefault();
  }

  const fade = { duration: reduce ? 0 : 0.25, ease: [0.23, 1, 0.32, 1] as const };
  const slide = reduce ? 0 : 24;

  return (
    <div className={cn("relative w-full", className)} data-pattern="testimonial-portrait-stepper">
      {/* WMDS Band: full width, the page grid inside, Band `md` spacing (48 top and bottom; Spacing S8). */}
      <Band tone={tone} aria-labelledby={headingId}>
        <div className={headerClasses}>
          <h2 id={headingId} className="text-balance type-heading-1 text-fg" data-slot="heading">
            {heading}
          </h2>
          {action != null ? (
            <div data-slot="action" data-slot-optional="">
              {action}
            </div>
          ) : null}
        </div>

        <div className={stageClasses} onKeyDown={onKey} data-slot="stories">
          <div className={wordsClasses}>
            {/* Polite: the new story is read when it changes. */}
            <div aria-live="polite" aria-atomic="true">
              <AnimatePresence mode="wait" initial={false}>
                <motion.figure
                  key={index}
                  initial={{ opacity: 0, y: reduce ? 0 : 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: reduce ? 0 : -8 }}
                  transition={fade}
                >
                  <blockquote>
                    <p className={headlineClasses}>“{story.headline}”</p>
                    <p className={quoteClasses}>“{story.quote}”</p>
                  </blockquote>
                  <figcaption className={bylineClasses}>
                    <span className="text-fg">{story.name}</span>
                    <span className="text-muted">{story.role}</span>
                  </figcaption>
                </motion.figure>
              </AnimatePresence>
            </div>

            {count > 1 ? (
              <div className={controlsClasses}>
                <p className="flex items-center gap-2">
                  <span className="sr-only">
                    Story {index + 1} of {count}
                  </span>
                  {stories.map((item, i) => (
                    <span key={item.name} className={cn(markClasses, i === index ? markOnClasses : markOffClasses)} aria-hidden="true" />
                  ))}
                </p>
                <span className="flex gap-2">
                  <IconButton size="sm" className={stepHitArea} aria-label={`Previous story: ${stories[(index - 1 + count) % count].name}`} icon={<Arrow flip />} onClick={() => step(-1)} />
                  <IconButton size="sm" className={stepHitArea} aria-label={`Next story: ${stories[(index + 1) % count].name}`} icon={<Arrow />} onClick={() => step(1)} />
                </span>
              </div>
            ) : null}
          </div>

          <div className={portraitFrameClasses} data-slot="portrait">
            <AnimatePresence mode="popLayout" initial={false} custom={direction}>
              <motion.div
                key={index}
                className="absolute inset-0"
                initial={{ opacity: 0, x: direction * slide }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -slide }}
                transition={{ duration: reduce ? 0 : 0.35, ease: [0.23, 1, 0.32, 1] }}
              >
                {story.portrait}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </Band>
    </div>
  );
}
