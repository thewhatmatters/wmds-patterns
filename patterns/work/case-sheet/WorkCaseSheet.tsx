/**
 * Work — Case Sheet: selected projects as a grid of covers; picking one opens its case study in a full-window
 * WMDS Dialog without leaving the page, with previous and next to read on through the work (after Anders Drage's
 * case-study sheet). The section is plain; the motion is the sheet itself and a short slide when you step from one
 * project to the next.
 */
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Band, Dialog, IconButton, TextLink, cn, type BandTone } from "@thewhatmatters/wmds";

export interface WorkCaseSheetFact {
  /** A short label: "Client", "Role", "Timeline". */
  label: string;
  value: ReactNode;
}

export interface WorkCaseSheetResult {
  /** The figure, short: "2×", "+64%", "3 taps". */
  value: string;
  /** What it measures, one line. */
  label: string;
}

export interface WorkCaseSheetProject {
  /** The project's name, one to three words: the card's h3 and the sheet's title. */
  name: string;
  /** What was made, short: "Brand identity, website". */
  services: string;
  /** Optional: the year it shipped. */
  year?: string;
  /** Slot: the cover, an `<img>`, a `<video>` or a composition, cropped to fill (4:3 on the card, 16:9 in the sheet). */
  cover: ReactNode;
  /** The case in one or two sentences: what changed for the client. Opens the sheet. */
  statement: ReactNode;
  /** Optional: 2–4 facts under the statement (client, role, timeline). */
  facts?: WorkCaseSheetFact[];
  /** Optional: 2–3 results, as figures. */
  results?: WorkCaseSheetResult[];
  /** Optional: more pictures of the work, each a slot cropped to fill; two across from md, an odd last one runs full width. */
  gallery?: ReactNode[];
  /** Optional: the project's own page, for the whole story. */
  href?: string;
}

export interface WorkCaseSheetProps {
  /** Optional: a short label above the heading, e.g. "Selected work". */
  eyebrow?: ReactNode;
  /** The section's heading, one short line. */
  heading: ReactNode;
  /** Optional: a sentence beside the heading. */
  intro?: ReactNode;
  /** The projects, 3–9, in the order shown and stepped through. */
  projects: WorkCaseSheetProject[];
  /** The text on each card's call to read, default "Read the case". Each card's button is named "Read the case: <name>". */
  openLabel?: string;
  /** The text of the sheet's link to the project's own page, default "The full case study". */
  linkLabel?: string;
  /** Starts each case's address on the page, default "case": `#case-harbour-dental` opens that case. */
  anchorPrefix?: string;
  /** The WMDS Band tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

const headerClasses = "col-span-full lg:col-span-6";
const introClasses = "col-span-full mt-4 text-pretty text-fg type-lead md:mt-6 lg:col-span-6 lg:col-start-7 lg:mt-0 lg:self-end";
/** Cards share the page columns: one across on phones, two on tablets, three on desktop (4 of 12 each). */
const gridClasses = "col-span-full mt-10 grid grid-cols-1 gap-x-[var(--grid-gutter)] gap-y-10 md:mt-16 md:grid-cols-2 lg:grid-cols-3";
/**
 * The name is the button (inside its h3); its hit area stretches over the whole card, and the card draws the focus
 * ring outside the cover's corners.
 */
const cardClasses =
  "group/case relative flex flex-col rounded-md has-[button:focus-visible]:ring-2 has-[button:focus-visible]:ring-[var(--color-focus-ring)] has-[button:focus-visible]:ring-offset-4 has-[button:focus-visible]:ring-offset-[var(--color-background-primary)]";
const cardButtonClasses = "cursor-pointer text-left outline-none after:absolute after:inset-0 after:content-['']";
/** A 2% lift under the pointer, transform only; still with reduced motion. */
const coverClasses =
  "aspect-[4/3] w-full overflow-hidden rounded-md bg-[color-mix(in_srgb,var(--color-text-primary)_4%,transparent)] [&>*]:size-full [&>*]:transition-transform [&>*]:duration-300 [&>*]:ease-out group-hover/case:[&>*]:scale-[1.02] motion-reduce:[&>*]:transition-none motion-reduce:group-hover/case:[&>*]:scale-100 [&>img]:object-cover [&>video]:object-cover";
const metaClasses = "mt-4 flex items-baseline justify-between gap-4";
const nameClasses = "text-balance type-heading-3 text-fg";
const servicesClasses = "mt-1 type-body text-muted";
/** Reads like a link: the card's call, underlined on hover and focus. */
const openClasses = "mt-3 type-body text-fg underline decoration-[color-mix(in_srgb,currentColor_40%,transparent)] underline-offset-4 group-hover/case:decoration-current group-has-[button:focus-visible]/case:decoration-current";

/** The sheet's body: a centred column, 48px between parts. */
const sheetColumnClasses = "mx-auto flex w-full max-w-[60rem] flex-col gap-12 px-0 pb-12 pt-4 md:gap-16 md:pt-8";
const statementClasses = "mx-auto max-w-[40rem] text-balance text-center type-heading-1 text-fg";
const factsClasses = "grid grid-cols-2 gap-x-[var(--grid-gutter)] gap-y-6 border-t border-border pt-6 md:grid-cols-4";
const factLabelClasses = "type-eyebrow text-muted";
const factValueClasses = "mt-2 type-body text-fg";
const sheetCoverClasses = "aspect-[16/9] w-full overflow-hidden rounded-md [&>*]:size-full [&>img]:object-cover [&>video]:object-cover";
const resultsClasses = "grid grid-cols-1 gap-y-8 border-t border-border pt-6 md:grid-cols-3 md:gap-x-[var(--grid-gutter)]";
const resultValueClasses = "type-display-3 text-fg";
const resultLabelClasses = "mt-2 type-body text-muted";
/** The figure reads first on screen; the label comes first for a screen reader (dt, then dd). */
const resultClasses = "flex flex-col-reverse";
const galleryClasses = "grid grid-cols-1 gap-[var(--grid-gutter)] md:grid-cols-2";
const galleryItemClasses = "aspect-[4/3] w-full overflow-hidden rounded-md [&>*]:size-full [&>img]:object-cover [&>video]:object-cover";
const galleryWideClasses = "md:col-span-2 md:aspect-[16/9]";
const endClasses = "flex flex-col items-start gap-6 border-t border-border pt-6 md:flex-row md:items-center md:justify-between";
const nextClasses =
  "group/next flex cursor-pointer flex-col items-start text-left outline-none rounded-sm focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-background-surface)] md:items-end md:text-right";

const stepHitArea = "relative before:absolute before:-inset-1 md:before:hidden";

/** "Harbour Dental" → "harbour-dental": a stable address for each case. */
function slug(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true" className={flip ? "-scale-x-100" : undefined}>
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function WorkCaseSheet({
  eyebrow,
  heading,
  intro,
  projects,
  openLabel = "Read the case",
  linkLabel = "The full case study",
  anchorPrefix = "case",
  tone = "default",
  className,
}: WorkCaseSheetProps) {
  const headingId = useId();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  /** +1 stepping forward, -1 back: the direction the next case slides in from. */
  const [direction, setDirection] = useState(1);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const body = useRef<HTMLDivElement>(null);
  const count = projects.length;
  const project = projects[index];

  const address = useCallback((i: number) => `#${anchorPrefix}-${slug(projects[i].name)}`, [anchorPrefix, projects]);

  const show = useCallback(
    (i: number) => {
      setIndex(i);
      setOpen(true);
      // The case gets its own address (replaced, not pushed, so Back still leaves the page as before).
      history.replaceState(history.state, "", address(i));
    },
    [address],
  );

  const step = useCallback(
    (by: 1 | -1) => {
      // The ends join up, so neither button ever has to be disabled (Buttons U6).
      const next = (index + by + count) % count;
      setDirection(by);
      setIndex(next);
      history.replaceState(history.state, "", address(next));
      // A new case starts at its top.
      body.current?.closest("[class*='overflow-y']")?.scrollTo({ top: 0 });
    },
    [address, count, index],
  );

  const close = useCallback(() => {
    setOpen(false);
    history.replaceState(history.state, "", `${location.pathname}${location.search}`);
    // The Dialog hands focus back to the card that opened it; after stepping, the case you were reading is another
    // card, so focus that one once the Dialog has finished.
    const i = index;
    window.setTimeout(() => cards.current[i]?.focus({ preventScroll: false }), 0);
  }, [index]);

  // A shared link opens its case.
  useEffect(() => {
    const i = projects.findIndex((_, n) => location.hash === address(n));
    if (i >= 0) {
      setIndex(i);
      setOpen(true);
    }
  }, [address, projects]);

  // ← and → step through the cases anywhere in the sheet (its header included), unless focus is somewhere that
  // uses them.
  useEffect(() => {
    if (!open || count < 2) return;
    function onKey(event: globalThis.KeyboardEvent) {
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (!target?.closest("[role='dialog']") || target.closest("input, textarea, select, [contenteditable='true']")) return;
      if (event.key === "ArrowRight") step(1);
      else if (event.key === "ArrowLeft") step(-1);
      else return;
      event.preventDefault();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [count, open, step]);

  const slide = reduce ? 0 : 32;
  const next = projects[(index + 1) % count];

  return (
    <div className={cn("relative w-full", className)} data-pattern="work-case-sheet">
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

        <ul className={gridClasses} data-slot="projects">
          {projects.map((item, i) => (
            <li key={item.name} className={cardClasses}>
              <div className={coverClasses} aria-hidden="true">
                {item.cover}
              </div>
              <div className={metaClasses}>
                <h3 className={nameClasses}>
                  <button
                    type="button"
                    ref={(node) => {
                      cards.current[i] = node;
                    }}
                    className={cardButtonClasses}
                    aria-haspopup="dialog"
                    aria-label={`${openLabel}: ${item.name}`}
                    onClick={() => show(i)}
                  >
                    {item.name}
                  </button>
                </h3>
                {item.year != null ? <span className="type-eyebrow text-muted">{item.year}</span> : null}
              </div>
              <p className={servicesClasses}>{item.services}</p>
              <span className={openClasses} aria-hidden="true">
                {openLabel}
              </span>
            </li>
          ))}
        </ul>
      </Band>

      <Dialog open={open} onOpenChange={(value) => (value ? setOpen(true) : close())}>
        <Dialog.Content
          size="full"
          title={project.name}
          headerStart={
            <span className="type-eyebrow text-muted tabular-nums">
              <span aria-hidden="true">
                {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
              </span>
              <span className="sr-only">
                Case {index + 1} of {count}
              </span>
            </span>
          }
          headerEnd={
            count > 1 ? (
              // 36px buttons; on phones each has an invisible 44px hit area, 8px apart so they don't overlap (Links K6).
              <span className="mr-2 flex gap-2">
                <IconButton size="sm" className={stepHitArea} aria-label={`Previous case: ${projects[(index - 1 + count) % count].name}`} icon={<Arrow flip />} onClick={() => step(-1)} />
                <IconButton size="sm" className={stepHitArea} aria-label={`Next case: ${next.name}`} icon={<Arrow />} onClick={() => step(1)} />
              </span>
            ) : null
          }
        >
          <div ref={body} data-slot="sheet" className="relative overflow-x-clip">
            <AnimatePresence mode="popLayout" initial={false} custom={direction}>
              <motion.article
                key={project.name}
                aria-label={project.name}
                className={sheetColumnClasses}
                initial={{ opacity: 0, x: direction * slide }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -slide, transition: { duration: 0.15, ease: [0.23, 1, 0.32, 1] } }}
                transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              >
                <p className={statementClasses}>{project.statement}</p>

                {project.facts?.length ? (
                  <dl className={factsClasses}>
                    <div>
                      <dt className={factLabelClasses}>Services</dt>
                      <dd className={factValueClasses}>{project.services}</dd>
                    </div>
                    {project.facts.map((fact) => (
                      <div key={fact.label}>
                        <dt className={factLabelClasses}>{fact.label}</dt>
                        <dd className={factValueClasses}>{fact.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}

                <div className={sheetCoverClasses}>{project.cover}</div>

                {project.results?.length ? (
                  <dl className={resultsClasses}>
                    {project.results.map((result) => (
                      <div key={result.label} className={resultClasses}>
                        <dt className={resultLabelClasses}>{result.label}</dt>
                        <dd className={resultValueClasses}>{result.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}

                {project.gallery?.length ? (
                  <div className={galleryClasses}>
                    {project.gallery.map((picture, n, all) => (
                      <div key={n} className={cn(galleryItemClasses, all.length % 2 === 1 && n === all.length - 1 && galleryWideClasses)}>
                        {picture}
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className={endClasses}>
                  {project.href != null ? (
                    <TextLink href={project.href}>
                      {linkLabel}
                      <span className="sr-only">: {project.name}</span>
                    </TextLink>
                  ) : (
                    <span />
                  )}
                  {count > 1 ? (
                    <button type="button" className={nextClasses} onClick={() => step(1)}>
                      <span className="type-eyebrow text-muted">Next case</span>
                      <span className="mt-2 flex items-center gap-2 type-heading-3 text-fg">
                        {next.name}
                        <Arrow />
                      </span>
                    </button>
                  ) : null}
                </div>
              </motion.article>
            </AnimatePresence>
          </div>
        </Dialog.Content>
      </Dialog>
    </div>
  );
}
