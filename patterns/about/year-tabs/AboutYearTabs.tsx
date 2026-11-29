/**
 * About — Year Tabs: a company's story as a row of years. Choosing a year shows it large beside what happened that
 * year and an optional picture (after Ario's history). Content-led: the only interaction is choosing a year, and the
 * panel simply changes; nothing animates.
 */
import { useId, useState, type ReactNode } from "react";
import { Band, Tab, cn, type BandTone } from "@thewhatmatters/wmds";

export interface AboutYearTabsYear {
  /** The year, as its tab label: "2019". */
  year: string;
  /** What happened, in a few words: "Two people, one client". Read before the paragraph. */
  title: string;
  /** What happened that year, two to four sentences. */
  body: ReactNode;
  /** Slot, optional: a picture from that year, an `<img>` with `alt`, cropped 4:3. */
  picture?: ReactNode;
}

export interface AboutYearTabsProps {
  /** Optional: a short label above the heading, e.g. "Our story". */
  eyebrow?: ReactNode;
  /** The section's heading, one short line. */
  heading: ReactNode;
  /** The years, oldest first, 3–10. The newest is shown first unless `defaultYear` says otherwise. */
  years: AboutYearTabsYear[];
  /** The year shown first. Default: the newest. */
  defaultYear?: string;
  /** The WMDS Band tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

const headerClasses = "col-span-full lg:col-span-6";
const headingClasses = "text-balance type-heading-1 text-fg";
const tabsClasses = "col-span-full mt-10 md:mt-16";
/** The panel on the page grid: the year large on the left, the copy and picture on the right half (column 7). */
const panelClasses = "col-span-full mt-10 grid grid-cols-subgrid gap-y-6 md:mt-12";
const yearClasses = "col-span-full type-display-2 tabular-nums leading-none text-fg lg:col-span-5";
const copyClasses = "col-span-full flex flex-col items-start gap-4 lg:col-span-6 lg:col-start-7";
const titleClasses = "text-balance type-heading-3 text-fg";
const bodyClasses = "max-w-[36em] text-pretty text-fg type-large";
const pictureClasses = "mt-2 aspect-[4/3] w-full overflow-hidden rounded-lg [&>*]:size-full [&>img]:object-cover";

export function AboutYearTabs({ eyebrow, heading, years, defaultYear, tone = "default", className }: AboutYearTabsProps) {
  const headingId = useId();
  const panelId = useId();
  const [selected, setSelected] = useState(defaultYear ?? years[years.length - 1]?.year ?? "");
  const current = years.find((item) => item.year === selected) ?? years[years.length - 1];

  return (
    <div className={cn("relative w-full", className)} data-pattern="about-year-tabs">
      {/* WMDS Band: full width, the page grid inside, Band `md` spacing (48 top and bottom; Spacing S8). */}
      <Band tone={tone} aria-labelledby={headingId}>
        <div className={headerClasses}>
          {eyebrow != null ? (
            // Tight to the heading (12px, Eyebrow E5).
            <p className="mb-3 type-eyebrow text-muted" data-slot="eyebrow" data-slot-optional="">
              {eyebrow}
            </p>
          ) : null}
          <h2 id={headingId} className={headingClasses} data-slot="heading">
            {heading}
          </h2>
        </div>

        <div className={tabsClasses} data-slot="years">
          {/* WMDS Tab: arrow keys between years; years that don't fit move into its More menu. */}
          <Tab.Group aria-label="Years" value={selected} onValueChange={setSelected}>
            {years.map((item) => (
              <Tab key={item.year} value={item.year} panelId={panelId}>
                {item.year}
              </Tab>
            ))}
          </Tab.Group>
        </div>

        {current != null ? (
          <div id={panelId} role="tabpanel" aria-label={current.year} tabIndex={0} className={panelClasses} data-slot="panel">
            <p className={yearClasses} aria-hidden>
              {current.year}
            </p>
            <div className={copyClasses}>
              <h3 className={titleClasses}>{current.title}</h3>
              <p className={bodyClasses}>{current.body}</p>
              {current.picture != null ? <div className={pictureClasses}>{current.picture}</div> : null}
            </div>
          </div>
        ) : null}
      </Band>
    </div>
  );
}
