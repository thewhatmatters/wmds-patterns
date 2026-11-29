/**
 * Testimonial — Proof Cards: each client's words beside the result behind them (after Antimetal's testimonials).
 * A card holds the quote and who said it; its proof panel holds one figure that counts up as the card comes on
 * screen and a small chart of how it got there, or a picture or film of the client instead.
 */
import { useEffect, useId, useRef, type ReactNode } from "react";
import { animate, useInView, useReducedMotion } from "motion/react";
import { Avatar, Band, ChartCartesian, cn, type BandTone, type ChartCartesianPoint } from "@thewhatmatters/wmds";

export interface TestimonialProofFigure {
  /** The number itself: 80 for "80%". */
  value: number;
  /** Optional: what comes before it, e.g. "$". */
  prefix?: string;
  /** Optional: what comes after it, e.g. "%", "×", " hrs". */
  suffix?: string;
  /** Optional: decimal places shown, default 0. */
  decimals?: number;
  /** What the figure measures, one short line: "less time spent on bookings". */
  label: string;
}

export interface TestimonialProofTrend {
  /** The points, oldest first: a date and a value each. 6–24 points read best. */
  points: { date: Date; value: number }[];
  /** Says what the chart shows, for screen readers: "Hours a week on bookings, June to October". */
  label: string;
  /** Optional: the first and last labels under the chart, e.g. "June" and "October". */
  from?: string;
  to?: string;
}

export interface TestimonialProofStory {
  /** The client's words, one to three sentences, without quote marks (the pattern adds them). */
  quote: string;
  /** Who said it. */
  name: string;
  /** Their role and company: "Owner, Oda Bakery". */
  role: string;
  /** Optional: their photo URL; without one, WMDS Avatar shows their initials. */
  avatar?: string;
  /** Optional: the result, counted up as the card comes on screen. */
  figure?: TestimonialProofFigure;
  /** Optional: a small chart of the result over time, under the figure. */
  trend?: TestimonialProofTrend;
  /** Optional slot: a picture or film of the client in place of the figure and chart (cropped to fill). */
  media?: ReactNode;
}

export interface TestimonialProofCardsProps {
  /** Optional: a short label above the heading, e.g. "Clients". */
  eyebrow?: ReactNode;
  /** The section's heading, one short line. */
  heading: ReactNode;
  /** Optional: a sentence under the heading. */
  intro?: ReactNode;
  /** The stories, 1–4, each one card. */
  stories: TestimonialProofStory[];
  /** The WMDS Band tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

/** A centred header over the cards: the middle 6 columns on desktop (Grid rule), left-aligned. */
const headerClasses = "col-span-full md:col-span-6 md:col-start-2 lg:col-span-8 lg:col-start-3";
const introClasses = "mt-4 max-w-[40rem] text-pretty type-lead text-fg md:mt-6";
/** The cards run down the middle 8 columns on desktop, 48px apart. */
const listClasses = "col-span-full mt-10 flex flex-col gap-8 md:col-span-6 md:col-start-2 md:mt-16 md:gap-12 lg:col-span-8 lg:col-start-3";
/** One card: the quote and the proof side by side from md, stacked on phones (proof under the quote). */
const cardClasses =
  "grid grid-cols-1 overflow-hidden rounded-lg border border-border bg-[var(--color-background-surface)] md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]";
const quoteClasses = "flex flex-col justify-between gap-8 p-6 md:p-8";
const quoteTextClasses = "text-pretty type-heading-3 text-fg";
const bylineClasses = "flex items-center gap-3";
const nameClasses = "type-body text-fg";
const roleClasses = "type-body text-muted";
/** The proof panel: a quiet fill (the text colour at 4%; WMDS Card has no muted fill yet) with the figure on top. */
const proofClasses =
  "flex min-h-56 flex-col gap-4 border-t border-border bg-[color-mix(in_srgb,var(--color-text-primary)_4%,transparent)] p-6 md:min-h-72 md:border-l md:border-t-0 md:p-8";
const figureClasses = "type-display-3 text-fg tabular-nums";
const figureLabelClasses = "mt-1 max-w-[16rem] type-body text-muted";
const chartClasses = "mt-auto";
const chartEndsClasses = "mt-2 flex justify-between type-eyebrow text-muted";
const mediaClasses = "relative min-h-64 border-t border-border md:min-h-72 md:border-l md:border-t-0 [&>*]:absolute [&>*]:inset-0 [&>*]:size-full [&>img]:object-cover [&>video]:object-cover";

function format(figure: TestimonialProofFigure, value: number) {
  const digits = figure.decimals ?? 0;
  const number = value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${figure.prefix ?? ""}${number}${figure.suffix ?? ""}`;
}

/**
 * The figure counts up from zero the first time it comes on screen (1.2s, ease-out). The page first renders the
 * final figure, so without script, with reduced motion, or when the card is already on screen at load, it simply
 * shows the result. Screen readers always read the final figure.
 */
function CountUpFigure({ figure }: { figure: TestimonialProofFigure }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const armed = useRef(false);
  const final = format(figure, figure.value);

  // Arm the count only for a figure that starts below the screen, so nothing visible ever jumps to zero.
  useEffect(() => {
    const node = ref.current;
    if (!node || reduce) return;
    if (node.getBoundingClientRect().top > window.innerHeight) {
      armed.current = true;
      node.textContent = format(figure, 0);
    }
  }, [figure, reduce]);

  useEffect(() => {
    const node = ref.current;
    if (!node || !inView || !armed.current) return;
    armed.current = false;
    const controls = animate(0, figure.value, {
      duration: 1.2,
      ease: [0.23, 1, 0.32, 1],
      onUpdate: (v) => {
        node.textContent = format(figure, v);
      },
    });
    return () => controls.stop();
  }, [figure, inView]);

  return (
    <p className={figureClasses}>
      <span ref={ref} aria-hidden="true">
        {final}
      </span>
      <span className="sr-only">{final}</span>
    </p>
  );
}

function Trend({ trend }: { trend: TestimonialProofTrend }) {
  const data: ChartCartesianPoint[] = trend.points.map((point) => ({ date: point.date, value: point.value }));
  return (
    <div className={chartClasses}>
      <ChartCartesian
        data={data}
        config={{ value: { label: trend.label, color: "var(--color-chart-categorical-1)" } }}
        variant="sparkline"
        minHeight={96}
        verticalGrid={false}
        noData={false}
        aria-label={trend.label}
      />
      {trend.from != null || trend.to != null ? (
        <p className={chartEndsClasses} aria-hidden="true">
          <span>{trend.from}</span>
          <span>{trend.to}</span>
        </p>
      ) : null}
    </div>
  );
}

export function TestimonialProofCards({ eyebrow, heading, intro, stories, tone = "default", className }: TestimonialProofCardsProps) {
  const headingId = useId();

  return (
    <div className={cn("relative w-full", className)} data-pattern="testimonial-proof-cards">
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
          {intro != null ? (
            <p className={introClasses} data-slot="intro" data-slot-optional="">
              {intro}
            </p>
          ) : null}
        </div>

        <ul className={listClasses} data-slot="stories">
          {stories.map((story) => (
            <li key={story.name}>
              <div className={cardClasses}>
                <figure className={quoteClasses}>
                  <blockquote className={quoteTextClasses}>
                    <p>
                      “{story.quote}”
                    </p>
                  </blockquote>
                  <figcaption className={bylineClasses}>
                    <Avatar name={story.name} src={story.avatar} size="md" />
                    <span className="flex flex-col">
                      <span className={nameClasses}>{story.name}</span>
                      <span className={roleClasses}>{story.role}</span>
                    </span>
                  </figcaption>
                </figure>

                {story.media != null ? (
                  <div className={mediaClasses} data-slot="media">
                    {story.media}
                  </div>
                ) : story.figure != null || story.trend != null ? (
                  <div className={proofClasses} data-slot="proof">
                    {story.figure != null ? (
                      <div>
                        <CountUpFigure figure={story.figure} />
                        <p className={figureLabelClasses}>{story.figure.label}</p>
                      </div>
                    ) : null}
                    {story.trend != null ? <Trend trend={story.trend} /> : null}
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </Band>
    </div>
  );
}
