/**
 * Example content for Work — Pinned Index: five projects from a small studio. The clients and results are made up,
 * and the covers are flat compositions drawn in SVG from WMDS chart colours (licence-free stand-ins for real
 * photos or screens); a client page uses its own.
 */
import type { ReactNode } from "react";
import { WorkPinnedIndex, type WorkPinnedIndexProject, type WorkPinnedIndexProps } from "./WorkPinnedIndex";

export const meta = {
  type: "Work",
  name: "Work — Pinned Index",
  purpose: "Selected projects as a ruled index of names over one large cover; the section pins and scrolling moves down the index.",
  /** Moves as the page scrolls: the gallery shows it a screen tall and scrolls inside the frame. */
  scroll: true,
};

const c = (n: number) => `var(--color-chart-categorical-${n})`;

/** A cover that crops to fill its frame, like a photo would. */
function Cover({ label, field, children }: { label: string; field: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} className="block size-full">
      <rect width="800" height="500" fill={field} />
      {children}
    </svg>
  );
}

const projects: WorkPinnedIndexProject[] = [
  {
    name: "Harbour Dental",
    services: "Brand identity, website",
    summary: "A calmer name, a new mark and a site where booking takes three taps. New-patient bookings doubled in four months.",
    href: "#harbour-dental",
    cover: (
      <Cover label="A large circle rising over a flat horizon" field={c(1)}>
        <circle cx="400" cy="300" r="170" fill={c(3)} />
        <rect y="300" width="800" height="200" fill={c(5)} />
      </Cover>
    ),
  },
  {
    name: "Oda Bakery",
    services: "Website, online orders",
    summary: "Weekend pre-orders moved from a paper list to the site. They now sell out by Thursday.",
    href: "#oda-bakery",
    cover: (
      <Cover label="Three round loaves in a row on a shelf" field={c(4)}>
        <circle cx="210" cy="270" r="110" fill={c(2)} />
        <circle cx="400" cy="270" r="110" fill={c(1)} />
        <circle cx="590" cy="270" r="110" fill={c(2)} />
        <rect y="380" width="800" height="120" fill={c(5)} />
      </Cover>
    ),
  },
  {
    name: "Fieldnote",
    services: "Product design, launch site",
    summary: "A notes app for land surveyors, designed with six crews in the field and launched with a waitlist of 2,300.",
    href: "#fieldnote",
    cover: (
      <Cover label="Stacked sheets of paper fanned at an angle" field={c(2)}>
        <rect x="230" y="110" width="300" height="300" rx="16" fill={c(5)} transform="rotate(-12 380 260)" />
        <rect x="250" y="100" width="300" height="300" rx="16" fill={c(3)} transform="rotate(-4 400 250)" />
        <rect x="270" y="90" width="300" height="300" rx="16" fill={c(1)} transform="rotate(6 420 240)" />
      </Cover>
    ),
  },
  {
    name: "Northline Gym",
    services: "Brand refresh, website, video",
    summary: "One timetable that's always right, and short films of every class. Trial sign-ups are up 64% on last year.",
    href: "#northline-gym",
    cover: (
      <Cover label="Bold diagonal bands crossing the frame" field={c(5)}>
        <path d="M-50 500 L250 0 H400 L100 500 Z" fill={c(3)} />
        <path d="M200 500 L500 0 H650 L350 500 Z" fill={c(1)} />
        <path d="M450 500 L750 0 H900 L600 500 Z" fill={c(4)} />
      </Cover>
    ),
  },
  {
    name: "Kiln & Co",
    services: "Website, photography",
    summary: "A studio shop for a potter who sells in small batches. Each drop has its own page, and the last one went in a day.",
    href: "#kiln-and-co",
    cover: (
      <Cover label="Two vases side by side on a table" field={c(3)}>
        <rect x="250" y="150" width="120" height="250" rx="60" fill={c(2)} />
        <rect x="430" y="210" width="150" height="190" rx="75" fill={c(4)} />
        <rect y="400" width="800" height="100" fill={c(1)} />
      </Cover>
    ),
  },
];

export default function Example(props: Partial<WorkPinnedIndexProps>) {
  return <WorkPinnedIndex eyebrow="Selected work" heading="Small businesses, better found." projects={projects} {...props} />;
}
