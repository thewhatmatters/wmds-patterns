/**
 * Work — Pinned Index: selected projects as a short ruled index of names over one large cover (after
 * Denormalized's work section). From lg the section pins for a screen: scrolling moves down the index, and the
 * current project's cover, services and one-line summary sit under it. The next name fills with ink, left to right,
 * as the current project's scroll runs out, so the index shows how far there is to go before the cover changes.
 * Each name is a link to its place in the scroll, so the index works by keyboard and can be linked to. Following
 * one keeps focus on the name, so the next Tab carries on down the index to the shown project's link.
 *
 * Below lg nothing pins: the index drops away and the projects are a plain list, each with its cover, name,
 * services and summary.
 *
 * Motion (motion.dev, `motion/react`, the WMDS peer): scroll position picks the project (useScroll) and drives the
 * name's fill (useTransform to clip-path, no re-render). The cover fades in over the last one in 300ms. Under
 * prefers-reduced-motion the section still pins, but the name and cover change at once, with no fill and no fade.
 */
import { useId, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { Band, TextLink, cn, type BandTone } from "@thewhatmatters/wmds";

export interface WorkPinnedIndexProject {
  /** The client or project name, one to three words: it must fit one line of the index. */
  name: string;
  /** What you did, as a short list: "Brand identity, website". */
  services: string;
  /** One or two sentences on the outcome. */
  summary: ReactNode;
  /** The cover: an `<img>`, a `<video>` or a composition. It's cropped to fill its frame. */
  cover: ReactNode;
  /** Optional: the project's own page. Shown as a link under the summary. */
  href?: string;
}

export interface WorkPinnedIndexProps {
  /** Optional: a short label above the heading. */
  eyebrow?: ReactNode;
  /** The section's heading (`h2`), short: "Selected work". */
  heading: ReactNode;
  /** The projects, 3–6, in the order they're shown. */
  projects: WorkPinnedIndexProject[];
  /** The text of each project's link, when it has an `href`. Default "View the project". */
  linkLabel?: string;
  /** Names the index of project names for screen readers. Default "Projects". */
  indexLabel?: string;
  /** Starts each project's address on the page: "work" gives `#work-harbour-dental`. Default "work". */
  anchorPrefix?: string;
  /** The WMDS Band tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

/** How much scroll each project gets while pinned, and the part of it at the end when the next name fills. */
const scrollPerProject = "60svh";
const fillShare = 0.4;

/** The scroll track: as tall as its content below lg; from lg, one screen plus each project's scroll. */
const trackClasses = "relative col-span-full grid grid-cols-subgrid py-12 lg:h-[var(--work-track)] lg:py-0";
/** A project's place in the scroll, which its name links to. */
const markerClasses = "pointer-events-none absolute left-0 hidden size-px lg:block";
/** The pinned screen from lg: heading and index on the first row, the current project filling the rest. */
const stageClasses =
  "col-span-full grid grid-cols-subgrid gap-y-10 lg:sticky lg:top-0 lg:h-svh lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-y-8 lg:py-16";
const headerClasses = "col-span-full lg:col-span-4";
const headingClasses = "text-balance type-display-3 text-fg";
/** The index: ruled rows of names, from lg only. */
const indexClasses = "col-span-full hidden self-end border-t border-border lg:col-span-8 lg:col-start-5 lg:block";
const indexRowClasses = "border-b border-border py-2 type-heading-1";
/** A name at rest: the text colour at 62%, which still passes AA on the band (4.9:1 light, 7.5:1 dark). */
const nameClasses =
  "relative inline-block whitespace-nowrap text-[color-mix(in_srgb,var(--color-text-primary)_62%,transparent)]";
/** The ink copy of a name over the muted one, clipped from the right as it fills. Gone once its project has passed. */
const nameFillClasses =
  "absolute inset-0 text-fg transition-opacity duration-200 data-[state=rest]:opacity-0 motion-reduce:transition-none";
/** The projects: a plain list below lg; from lg they share one cell and only the current one shows. */
const projectsClasses = "col-span-full grid grid-cols-subgrid gap-y-12 lg:min-h-0 lg:grid-rows-[minmax(0,1fr)]";
const projectClasses =
  "group col-span-full grid grid-cols-subgrid gap-y-4 lg:col-start-1 lg:row-start-1 lg:min-h-0 lg:grid-rows-[minmax(0,1fr)]";
/** Services at the top of the left column and the summary at its foot, either side of the cover's height. */
const textClasses =
  "col-span-full flex flex-col items-start gap-2 lg:col-span-3 lg:justify-between lg:gap-6 lg:transition-opacity lg:duration-200 lg:group-data-[active=false]:invisible lg:group-data-[active=false]:opacity-0 motion-reduce:transition-none";
const projectNameClasses = "text-balance type-heading-3 text-fg lg:sr-only";
const servicesClasses = "type-eyebrow text-muted";
const summaryClasses = "max-w-[36em] text-pretty text-fg type-large";
/**
 * The cover: above its text below lg (4:3 on phones, 16:9 on tablets); from lg it fills the row beside the text. The current cover fades in on
 * top; the one before it stays underneath until the fade is done (the delay), so the page never shows through.
 */
const coverClasses =
  "order-first col-span-full aspect-[4/3] overflow-hidden rounded-lg md:aspect-[16/9] lg:order-none lg:col-span-8 lg:col-start-5 lg:row-start-1 lg:aspect-auto lg:min-h-0 lg:transition-opacity lg:duration-300 lg:ease-out lg:group-data-[active=true]:z-10 lg:group-data-[active=false]:invisible lg:group-data-[active=false]:opacity-0 lg:group-data-[active=false]:transition-[opacity,visibility] lg:group-data-[active=false]:delay-300 lg:group-data-[active=false]:duration-0 motion-reduce:transition-none [&>*]:size-full [&>img]:object-cover [&>video]:object-cover";

/**
 * Follow a name's link without dropping focus. Left to the browser, a jump to a place on the page blurs the link,
 * and the next Tab starts again from the top of the index. Modified clicks (new tab, new window) are left alone.
 */
function goToProject(event: MouseEvent<HTMLAnchorElement>, id: string) {
  const marker = document.getElementById(id);
  if (marker == null || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  marker.scrollIntoView();
  window.history.pushState(null, "", `#${id}`);
}

/** A project's address on the page, from its name: "Kiln & Co" → `work-kiln-co`. Its place in the list if the name has no Latin letters or digits. */
function anchorFor(prefix: string, name: string, index: number) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${prefix}-${slug === "" ? index + 1 : slug}`;
}

interface IndexNameProps {
  name: string;
  index: number;
  count: number;
  /** The section's scroll, 0–1. */
  progress: MotionValue<number>;
  passed: boolean;
  reduce: boolean;
}

/** A name in the index: muted, with an ink copy on top that fills from the left as its project comes up. */
function IndexName({ name, index, count, progress, passed, reduce }: IndexNameProps) {
  // The fill runs over the last part of the project before this one, and is complete as this one takes over.
  // Reduced motion: no fill, the name turns to ink in one step as its project takes over. (Same markup either
  // way, so the server's HTML and the browser's agree.)
  const clipPath = useTransform(progress, (value) => {
    const at = value * count;
    const fill =
      index === 0 ? 1 : reduce ? (at >= index ? 1 : 0) : Math.min(1, Math.max(0, (at - (index - 1) - (1 - fillShare)) / fillShare));
    return `inset(-10% ${((1 - fill) * 100).toFixed(2)}% -10% 0)`;
  });
  return (
    <span className={nameClasses}>
      {name}
      <motion.span aria-hidden="true" className={nameFillClasses} data-state={passed ? "rest" : "ink"} style={{ clipPath }}>
        {name}
      </motion.span>
    </span>
  );
}

export function WorkPinnedIndex({
  eyebrow,
  heading,
  projects,
  linkLabel = "View the project",
  indexLabel = "Projects",
  anchorPrefix = "work",
  tone = "default",
  className,
}: WorkPinnedIndexProps) {
  const headingId = useId();
  const trackRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion() ?? false;
  const count = projects.length;
  const anchors = projects.map((project, index) => anchorFor(anchorPrefix, project.name, index));
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });

  // Which project: each gets the same share of the pinned scroll.
  const [active, setActive] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    setActive(Math.floor(Math.min(count - 0.0001, Math.max(0, progress * count))));
  });

  const trackStyle = { "--work-track": `calc(100svh + ${count} * ${scrollPerProject})` } as CSSProperties;

  return (
    <div className={cn("relative w-full", className)} data-pattern="work-pinned-index">
      <Band tone={tone} spacing="none" aria-labelledby={headingId}>
        <div ref={trackRef} className={trackClasses} style={trackStyle}>
          {projects.map((project, index) => (
            <span
              key={project.name}
              id={anchors[index]}
              aria-hidden="true"
              className={markerClasses}
              style={{ top: `calc(${index} * ${scrollPerProject} + 2px)` }}
            />
          ))}
          <div className={stageClasses}>
            <div className={headerClasses}>
              {eyebrow != null ? (
                <p className="mb-3 type-eyebrow text-muted" data-slot="eyebrow" data-slot-optional="">
                  {eyebrow}
                </p>
              ) : null}
              <h2 id={headingId} className={headingClasses} data-slot="heading">
                {heading}
              </h2>
            </div>

            <ol className={indexClasses} aria-label={indexLabel} data-slot="index">
              {projects.map((project, index) => (
                <li key={project.name} className={indexRowClasses}>
                  <TextLink
                    variant="quiet"
                    href={`#${anchors[index]}`}
                    aria-current={index === active ? "true" : undefined}
                    onClick={(event: MouseEvent<HTMLAnchorElement>) => goToProject(event, anchors[index])}
                  >
                    <IndexName
                      name={project.name}
                      index={index}
                      count={count}
                      progress={scrollYProgress}
                      passed={index < active}
                      reduce={reduce}
                    />
                  </TextLink>
                </li>
              ))}
            </ol>

            <ul className={projectsClasses} data-slot="projects">
              {projects.map((project, index) => (
                <li key={project.name} className={projectClasses} data-active={index === active ? "true" : "false"}>
                  <div className={textClasses}>
                    <div className="flex flex-col gap-2">
                      <h3 className={projectNameClasses}>{project.name}</h3>
                      <p className={servicesClasses}>{project.services}</p>
                    </div>
                    <div className="flex flex-col items-start gap-3">
                      <p className={summaryClasses}>{project.summary}</p>
                      {project.href != null ? (
                        <TextLink href={project.href} aria-label={`${linkLabel}: ${project.name}`}>
                          {linkLabel}
                        </TextLink>
                      ) : null}
                    </div>
                  </div>
                  <div className={coverClasses}>{project.cover}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Band>
    </div>
  );
}
