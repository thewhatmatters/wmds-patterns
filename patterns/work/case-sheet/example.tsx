/**
 * Example content for Work — Case Sheet: five projects from a small studio. The clients and results are made up,
 * and the pictures are flat compositions drawn in SVG from WMDS chart colours (licence-free stand-ins for real
 * photos or screens); a client page uses its own.
 */
import type { ReactNode } from "react";
import { WorkCaseSheet, type WorkCaseSheetProject } from "./WorkCaseSheet";

export const meta = {
  type: "Work",
  name: "Work — Case Sheet",
  purpose: "Selected projects as a grid of covers; each opens its case study in a full-window sheet, with previous and next to read on.",
};

const c = (n: number) => `var(--color-chart-categorical-${n})`;

/** A picture that crops to fill its frame, like a photo would. */
function Picture({ label, field, children }: { label: string; field: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} className="block size-full">
      <rect width="800" height="600" fill={field} />
      {children}
    </svg>
  );
}

const projects: WorkCaseSheetProject[] = [
  {
    name: "Harbour Dental",
    services: "Brand identity, website",
    year: "2026",
    statement: "A calmer name, a new mark and a site where booking takes three taps. New-patient bookings doubled in four months.",
    facts: [
      { label: "Client", value: "Harbour Dental, Galveston" },
      { label: "Role", value: "Strategy, design, build" },
      { label: "Timeline", value: "Seven weeks" },
    ],
    results: [
      { value: "2×", label: "New-patient bookings" },
      { value: "3 taps", label: "From home page to booked" },
      { value: "−41%", label: "Calls to the front desk" },
    ],
    cover: (
      <Picture label="A large circle rising over a flat horizon" field={c(1)}>
        <circle cx="400" cy="340" r="180" fill={c(3)} />
        <rect y="340" width="800" height="260" fill={c(5)} />
      </Picture>
    ),
    gallery: [
      <Picture key="a" label="A booking screen drawn as three stacked bars" field={c(5)}>
        <rect x="250" y="120" width="300" height="80" rx="12" fill={c(3)} />
        <rect x="250" y="240" width="300" height="80" rx="12" fill={c(1)} />
        <rect x="250" y="360" width="300" height="80" rx="12" fill={c(3)} />
      </Picture>,
      <Picture key="b" label="The new mark: a half circle over a line" field={c(3)}>
        <path d="M250 340 A150 150 0 0 1 550 340 Z" fill={c(1)} />
        <rect x="250" y="370" width="300" height="16" fill={c(5)} />
      </Picture>,
      <Picture key="c" label="Signage on a wall, a wide band of colour" field={c(4)}>
        <rect x="80" y="200" width="640" height="200" rx="16" fill={c(1)} />
        <circle cx="200" cy="300" r="60" fill={c(3)} />
      </Picture>,
    ],
    href: "#harbour-dental",
  },
  {
    name: "Oda Bakery",
    services: "Website, online orders",
    year: "2026",
    statement: "Weekend pre-orders moved from a paper list to the site. They now sell out by Thursday.",
    facts: [
      { label: "Client", value: "Oda Bakery, Austin" },
      { label: "Role", value: "Design, build, launch" },
      { label: "Timeline", value: "Four weeks" },
    ],
    results: [
      { value: "Thursday", label: "When the weekend sells out" },
      { value: "0", label: "Paper order slips" },
    ],
    cover: (
      <Picture label="Three round loaves in a row on a shelf" field={c(4)}>
        <circle cx="210" cy="320" r="110" fill={c(2)} />
        <circle cx="400" cy="320" r="110" fill={c(1)} />
        <circle cx="590" cy="320" r="110" fill={c(2)} />
        <rect y="430" width="800" height="170" fill={c(5)} />
      </Picture>
    ),
    gallery: [
      <Picture key="a" label="An order list drawn as rows with round marks" field={c(2)}>
        <circle cx="240" cy="200" r="30" fill={c(1)} />
        <rect x="300" y="185" width="260" height="30" rx="8" fill={c(5)} />
        <circle cx="240" cy="300" r="30" fill={c(1)} />
        <rect x="300" y="285" width="200" height="30" rx="8" fill={c(5)} />
        <circle cx="240" cy="400" r="30" fill={c(1)} />
        <rect x="300" y="385" width="230" height="30" rx="8" fill={c(5)} />
      </Picture>,
      <Picture key="b" label="A paper bag, folded at the top" field={c(5)}>
        <rect x="300" y="160" width="200" height="300" rx="8" fill={c(4)} />
        <rect x="300" y="160" width="200" height="40" fill={c(2)} />
      </Picture>,
    ],
    href: "#oda-bakery",
  },
  {
    name: "Fieldnote",
    services: "Product design, launch site",
    year: "2025",
    statement: "A notes app for land surveyors, designed with six crews in the field and launched with a waitlist of 2,300.",
    facts: [
      { label: "Client", value: "Fieldnote" },
      { label: "Role", value: "Product design, site" },
      { label: "Timeline", value: "Twelve weeks" },
    ],
    results: [
      { value: "2,300", label: "On the waitlist at launch" },
      { value: "6", label: "Crews who shaped it" },
      { value: "4.8", label: "App Store rating" },
    ],
    cover: (
      <Picture label="Stacked sheets of paper fanned at an angle" field={c(2)}>
        <rect x="230" y="150" width="300" height="300" rx="16" fill={c(5)} transform="rotate(-12 380 300)" />
        <rect x="250" y="140" width="300" height="300" rx="16" fill={c(3)} transform="rotate(-4 400 290)" />
        <rect x="270" y="130" width="300" height="300" rx="16" fill={c(1)} transform="rotate(6 420 280)" />
      </Picture>
    ),
    gallery: [
      <Picture key="a" label="A map drawn as contour lines" field={c(1)}>
        <ellipse cx="400" cy="300" rx="300" ry="190" fill="none" stroke={c(5)} strokeWidth="14" />
        <ellipse cx="400" cy="300" rx="200" ry="120" fill="none" stroke={c(5)} strokeWidth="14" />
        <ellipse cx="400" cy="300" rx="90" ry="50" fill={c(3)} />
      </Picture>,
      <Picture key="b" label="A phone held level, one note on screen" field={c(5)}>
        <rect x="310" y="90" width="180" height="420" rx="28" fill={c(2)} />
        <rect x="335" y="140" width="130" height="24" rx="6" fill={c(1)} />
        <rect x="335" y="180" width="100" height="16" rx="6" fill={c(3)} />
      </Picture>,
    ],
    href: "#fieldnote",
  },
  {
    name: "Northline Gym",
    services: "Brand refresh, website, video",
    year: "2025",
    statement: "One timetable that's always right, and short films of every class. Trial sign-ups are up 64% on last year.",
    facts: [
      { label: "Client", value: "Northline Gym, Denver" },
      { label: "Role", value: "Brand, site, film" },
      { label: "Timeline", value: "Ten weeks" },
    ],
    results: [
      { value: "+64%", label: "Trial sign-ups, year on year" },
      { value: "22", label: "Class films" },
    ],
    cover: (
      <Picture label="Bold diagonal bands crossing the frame" field={c(5)}>
        <path d="M-50 600 L250 0 H400 L100 600 Z" fill={c(3)} />
        <path d="M200 600 L500 0 H650 L350 600 Z" fill={c(1)} />
        <path d="M450 600 L750 0 H900 L600 600 Z" fill={c(4)} />
      </Picture>
    ),
    gallery: [
      <Picture key="a" label="A timetable drawn as a grid of blocks" field={c(4)}>
        <rect x="160" y="160" width="140" height="80" rx="8" fill={c(1)} />
        <rect x="330" y="160" width="140" height="80" rx="8" fill={c(5)} />
        <rect x="500" y="160" width="140" height="80" rx="8" fill={c(3)} />
        <rect x="160" y="270" width="140" height="80" rx="8" fill={c(3)} />
        <rect x="330" y="270" width="140" height="80" rx="8" fill={c(1)} />
        <rect x="500" y="270" width="140" height="80" rx="8" fill={c(5)} />
        <rect x="160" y="380" width="140" height="80" rx="8" fill={c(5)} />
        <rect x="330" y="380" width="140" height="80" rx="8" fill={c(3)} />
      </Picture>,
      <Picture key="b" label="A film frame, a figure mid-jump" field={c(1)}>
        <circle cx="400" cy="200" r="50" fill={c(5)} />
        <path d="M400 260 L320 420 M400 260 L480 420 M400 300 L300 260 M400 300 L500 260" stroke={c(5)} strokeWidth="28" strokeLinecap="round" />
      </Picture>,
      <Picture key="c" label="A wide band of the new colours" field={c(3)}>
        <rect y="220" width="800" height="60" fill={c(1)} />
        <rect y="300" width="800" height="60" fill={c(4)} />
        <rect y="380" width="800" height="60" fill={c(5)} />
      </Picture>,
    ],
    href: "#northline-gym",
  },
  {
    name: "Pecan Legal",
    services: "Website, intake form",
    year: "2024",
    statement: "Plain answers to the ten questions every caller asked, and a short form that sends the right case to the right lawyer.",
    facts: [
      { label: "Client", value: "Pecan Legal, San Antonio" },
      { label: "Role", value: "Content, design, build" },
      { label: "Timeline", value: "Six weeks" },
    ],
    results: [
      { value: "−52%", label: "Calls that were the wrong fit" },
      { value: "1 day", label: "From form to first reply" },
    ],
    cover: (
      <Picture label="A pair of scales drawn in flat shapes" field={c(3)}>
        <rect x="390" y="140" width="20" height="300" fill={c(5)} />
        <rect x="220" y="160" width="360" height="16" fill={c(5)} />
        <path d="M200 300 A80 40 0 0 0 360 300 Z" fill={c(1)} />
        <path d="M440 300 A80 40 0 0 0 600 300 Z" fill={c(1)} />
        <rect x="320" y="440" width="160" height="30" rx="6" fill={c(5)} />
      </Picture>
    ),
    gallery: [
      <Picture key="a" label="A list of questions drawn as rows" field={c(5)}>
        <rect x="200" y="160" width="400" height="40" rx="8" fill={c(3)} />
        <rect x="200" y="230" width="340" height="40" rx="8" fill={c(1)} />
        <rect x="200" y="300" width="380" height="40" rx="8" fill={c(3)} />
        <rect x="200" y="370" width="300" height="40" rx="8" fill={c(1)} />
      </Picture>,
      <Picture key="b" label="A short form with one wide button" field={c(1)}>
        <rect x="260" y="150" width="280" height="50" rx="8" fill={c(5)} />
        <rect x="260" y="230" width="280" height="50" rx="8" fill={c(5)} />
        <rect x="260" y="340" width="280" height="60" rx="30" fill={c(3)} />
      </Picture>,
    ],
    href: "#pecan-legal",
  },
];

export default function Example() {
  return (
    <WorkCaseSheet
      eyebrow="Selected work"
      heading="Small businesses, better found."
      intro="Five recent projects. Open one to read what changed, then step through the rest without leaving the page."
      projects={projects}
    />
  );
}
