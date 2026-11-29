/**
 * Example content for About — Year Tabs: a small studio's story in five years. The history is made up, and the
 * pictures are flat cut-paper scenes drawn in SVG from WMDS chart colours (licence-free stand-ins for real photos).
 */
import type { ReactNode } from "react";
import { AboutYearTabs, type AboutYearTabsProps, type AboutYearTabsYear } from "./AboutYearTabs";

export const meta = {
  type: "About",
  name: "About — Year Tabs",
  purpose: "A company's story as a row of years; choosing one shows it large beside what happened and a picture.",
};

const c = (n: number) => `var(--color-chart-categorical-${n})`;

function Scene({ label, field, children }: { label: string; field: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 400 300" width={400} height={300} role="img" aria-label={label} className="block size-full">
      <rect width="400" height="300" fill={field} />
      {children}
    </svg>
  );
}

const years: AboutYearTabsYear[] = [
  {
    year: "2019",
    title: "Two people, one client",
    body: "We started in a spare room with one bakery's website and a borrowed camera. It sold out its weekend orders in the first month, and the bakery told its neighbours.",
    picture: (
      <Scene label="A small window with a single lamp lit inside" field={c(2)}>
        <rect x="120" y="70" width="160" height="160" rx="8" fill={c(4)} />
        <circle cx="200" cy="150" r="30" fill={c(1)} />
      </Scene>
    ),
  },
  {
    year: "2020",
    title: "Everyone moved online",
    body: "Restaurants and gyms needed bookings and takeaway on their sites in weeks, not months. We built eleven that year and learned to ship fast without cutting corners.",
  },
  {
    year: "2022",
    title: "Video and social",
    body: "Clients kept asking who could film their space. Priya joined, and short videos became part of every site we launch.",
    picture: (
      <Scene label="Three overlapping frames like film stills" field={c(5)}>
        <rect x="60" y="80" width="150" height="110" rx="6" fill={c(2)} />
        <rect x="130" y="110" width="150" height="110" rx="6" fill={c(3)} />
        <rect x="200" y="140" width="150" height="110" rx="6" fill={c(4)} />
      </Scene>
    ),
  },
  {
    year: "2024",
    title: "A care plan",
    body: "We started looking after the sites we'd built: hosting, updates and small changes for a flat monthly fee, so owners never have to think about it.",
  },
  {
    year: "2026",
    title: "140 sites and counting",
    body: "Four people, one studio, and the same promise as the spare room: the people on your first call are the people who build your site.",
    picture: (
      <Scene label="A row of rooftops under a low sun" field={c(4)}>
        <circle cx="300" cy="90" r="40" fill={c(1)} />
        <path d="M0 300V200l60-50 60 50v-30l50-40 50 40v-20l60-50 60 50 60-40v140z" fill={c(2)} />
      </Scene>
    ),
  },
];

export default function Example(props: Partial<AboutYearTabsProps>) {
  return <AboutYearTabs eyebrow="Our story" heading="From a spare room to 140 sites." years={years} {...props} />;
}
