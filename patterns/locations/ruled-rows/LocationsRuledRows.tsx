/**
 * Locations — Ruled Rows: how to reach a business and where to find it (after ESR Bespoke's "Visit us"). A short
 * block of ways to get in touch (phone, email, hours) under the heading, then one ruled row per location on the page
 * grid: its name, its address and contact lines in mono, and a picture with a sentence and what it offers. Each
 * location says whether it's open now, from its own hours in its own time zone.
 *
 * Nothing animates. The open/closed line is worked out in the browser after the page loads (the server can't know
 * the visitor's moment), so the first paint shows the hours and the status joins them a beat later.
 */
import { useEffect, useId, useState, type ReactNode } from "react";
import { Band, Status, TextLink, cn, type BandTone } from "@thewhatmatters/wmds";

/** One opening span: days 0–6 (0 = Sunday) and 24-hour times, "08:00" to "17:30". Closing after midnight isn't supported. */
export interface LocationsHours {
  days: number[];
  opens: string;
  closes: string;
}

export interface LocationsContact {
  /** A short label: "Phone", "Email", "Hours". */
  label: string;
  /** The value: plain text or a WMDS TextLink (tel:, mailto:). */
  value: ReactNode;
}

export interface LocationsPlace {
  /** The location's name: "East Sixth", "Studio". */
  name: string;
  /** Address lines, as they'd be written on an envelope. */
  address: string[];
  /** Optional: phone, as dialled ("+1 512 555 0142") and as shown ("(512) 555-0142"). */
  phone?: { dial: string; show: string };
  /** Optional: the location's email. */
  email?: string;
  /** Optional: a map link (Google or Apple Maps) for directions. */
  directions?: string;
  /** The opening spans, used for the hours line and the open/closed status. */
  hours: LocationsHours[];
  /** The hours as they should read: "Mon–Fri 8am–5pm · Sat 9am–1pm". */
  hoursText: string;
  /** The location's IANA time zone, e.g. "America/Chicago", so "open now" is true for a visitor anywhere. */
  timeZone: string;
  /** Slot: a picture of the place (an `<img>` with `alt`), cropped 16:9. */
  picture: ReactNode;
  /** One or two sentences about this location. */
  about: ReactNode;
  /** Optional: what this location offers, a short list. */
  offers?: string[];
}

export interface LocationsRuledRowsProps {
  /** Optional: a short label above the heading, e.g. "Visit". */
  eyebrow?: ReactNode;
  /** The section's heading, one short line. */
  heading: ReactNode;
  /** Optional: the business-wide ways to get in touch, shown beside the heading (2–4 rows). */
  contact?: LocationsContact[];
  /** The locations, 1–4, each one ruled row. */
  places: LocationsPlace[];
  /** The WMDS Band tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

const headerClasses = "col-span-full lg:col-span-6";
/** Contact rows start where the second half starts (column 7, Grid rule): label in mono, value beside it. */
const contactClasses = "col-span-full mt-8 grid grid-cols-[6rem_minmax(0,1fr)] gap-x-[var(--grid-gutter)] md:grid-cols-[8rem_minmax(0,1fr)] gap-y-3 md:mt-10 lg:col-span-6 lg:col-start-7 lg:mt-0";
const contactLabelClasses = "type-eyebrow text-muted pt-1";
const contactValueClasses = "min-w-0 break-words type-body text-fg";
/** The rows share the page columns (subgrid), ruled on top, 48px apart. */
const listClasses = "col-span-full mt-12 grid grid-cols-subgrid md:mt-16";
const rowClasses = "col-span-full grid grid-cols-subgrid gap-y-6 border-t border-border py-8 md:py-10";
/** Phones: name, then details, then the picture. Tablets: name + details side by side over the picture. Desktop: 3 · 3 · 6 columns. */
const nameClasses = "col-span-full text-balance type-heading-2 text-fg md:col-span-4 lg:col-span-3";
const detailsClasses = "col-span-full flex flex-col gap-4 md:col-span-4 lg:col-span-3";
const addressClasses = "font-mono type-body text-fg not-italic";
const linesClasses = "flex flex-col gap-1 type-body";
const statusClasses = "flex items-center gap-2 type-body text-fg min-h-6";
const mediaClasses = "col-span-full flex flex-col gap-4 lg:col-span-6";
const pictureClasses = "aspect-[16/9] w-full overflow-hidden rounded-md bg-[color-mix(in_srgb,var(--color-text-primary)_4%,transparent)] [&>*]:size-full [&>img]:object-cover";
const aboutClasses = "max-w-[40rem] text-pretty type-large text-muted";
const offersClasses = "grid gap-x-[var(--grid-gutter)] gap-y-2 border-t border-border pt-4 type-body text-muted md:grid-cols-2";

/** Minutes since midnight and day of week, right now, in a time zone. */
function nowIn(timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
};

/** "Open now · until 5:30pm", "Closed · opens 9am" or "Closed · opens Tue 8am", for a location's hours. */
export function openLine(hours: LocationsHours[], timeZone: string) {
  const { day, minutes } = nowIn(timeZone);
  const label = (time: string) => {
    const total = toMinutes(time);
    const h = Math.floor(total / 60);
    const m = total % 60;
    const h12 = h % 12 || 12;
    return `${h12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
  };
  const today = hours.filter((span) => span.days.includes(day));
  const current = today.find((span) => minutes >= toMinutes(span.opens) && minutes < toMinutes(span.closes));
  if (current) return { open: true, text: `Open now · until ${label(current.closes)}` };
  const later = today.filter((span) => minutes < toMinutes(span.opens)).sort((a, b) => toMinutes(a.opens) - toMinutes(b.opens))[0];
  if (later) return { open: false, text: `Closed · opens ${label(later.opens)}` };
  // Look ahead through the week for the next opening.
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  for (let ahead = 1; ahead <= 7; ahead++) {
    const next = (day + ahead) % 7;
    const first = hours.filter((span) => span.days.includes(next)).sort((a, b) => toMinutes(a.opens) - toMinutes(b.opens))[0];
    if (first) return { open: false, text: `Closed · opens ${ahead === 1 ? "tomorrow" : names[next]} ${label(first.opens)}` };
  }
  return { open: false, text: "Closed" };
}

function OpenStatus({ place }: { place: LocationsPlace }) {
  // Worked out after mount, and every minute after, so the server and the first client paint agree.
  const [line, setLine] = useState<{ open: boolean; text: string } | null>(null);
  useEffect(() => {
    const update = () => setLine(openLine(place.hours, place.timeZone));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [place.hours, place.timeZone]);

  return (
    <p className={statusClasses} data-slot="status">
      {line ? (
        <>
          <Status variant="dot" tone={line.open ? "success" : "neutral"} besideLabel />
          <span>{line.text}</span>
        </>
      ) : null}
    </p>
  );
}

export function LocationsRuledRows({ eyebrow, heading, contact, places, tone = "default", className }: LocationsRuledRowsProps) {
  const headingId = useId();

  return (
    <div className={cn("relative w-full", className)} data-pattern="locations-ruled-rows">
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

        {contact?.length ? (
          <dl className={contactClasses} data-slot="contact">
            {contact.map((row) => (
              <div key={row.label} className="col-span-2 grid grid-cols-subgrid">
                <dt className={contactLabelClasses}>{row.label}</dt>
                <dd className={contactValueClasses}>{row.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        <ul className={listClasses} data-slot="places">
          {places.map((place) => (
            <li key={place.name} className={rowClasses}>
              <h3 className={nameClasses}>{place.name}</h3>
              <div className={detailsClasses}>
                <address className={addressClasses}>
                  {place.address.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </address>
                <p className="type-body text-muted">{place.hoursText}</p>
                <OpenStatus place={place} />
                <p className={linesClasses}>
                  {place.phone ? <TextLink href={`tel:${place.phone.dial}`}>{place.phone.show}</TextLink> : null}
                  {place.email ? (
                    <TextLink href={`mailto:${place.email}`}>
                      {place.email.split("@")[0]}
                      <wbr />@{place.email.split("@")[1]}
                    </TextLink>
                  ) : null}
                  {place.directions ? (
                    <TextLink href={place.directions}>
                      Directions<span className="sr-only"> to {place.name}</span>
                    </TextLink>
                  ) : null}
                </p>
              </div>
              <div className={mediaClasses}>
                <div className={pictureClasses}>{place.picture}</div>
                <p className={aboutClasses}>{place.about}</p>
                {place.offers?.length ? (
                  <ul className={offersClasses} aria-label={`At ${place.name}`}>
                    {place.offers.map((offer) => (
                      <li key={offer}>{offer}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </Band>
    </div>
  );
}
