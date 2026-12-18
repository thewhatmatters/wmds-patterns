/**
 * Example content for Work — Globe: eight surveys by Soundline, a made-up hydrographic survey firm that measures the
 * seabed for ports, cables and wind farms on every ocean. Clients, people and figures are invented.
 *
 * The pictures are plates drawn in code: depth contours of an imagined seabed, stepped from the brand's deep surface
 * to a chart colour, so they follow the theme and need no licence. Swap in real work.
 */
import { WorkGlobe, type WorkGlobeProject } from "./WorkGlobe";

export const meta = {
  type: "Work",
  name: "Work — Globe",
  purpose: "Where a studio has worked, as markers on a globe the visitor turns; each opens its case in a sheet beside the globe, with a filter and a plain list of the same projects.",
};

const base = import.meta.env.BASE_URL;

/* A seeded random, so each plate is the same on every render (and on the server). */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** The depth steps, deep to shallow: the brand's surface mixed into a chart colour. Written out for Tailwind. */
const DEPTHS = [
  "fill-[color-mix(in_srgb,var(--color-chart-categorical-1)_18%,var(--color-brand-surface))]",
  "fill-[color-mix(in_srgb,var(--color-chart-categorical-1)_32%,var(--color-brand-surface))]",
  "fill-[color-mix(in_srgb,var(--color-chart-categorical-1)_48%,var(--color-brand-surface))]",
  "fill-[color-mix(in_srgb,var(--color-chart-categorical-2)_56%,var(--color-brand-surface))]",
  "fill-[color-mix(in_srgb,var(--color-chart-categorical-2)_74%,var(--color-brand-surface))]",
  "fill-[color-mix(in_srgb,var(--color-chart-categorical-4)_70%,var(--color-brand-surface))]",
];

/** A plate of depth contours around a shoal: closed wavy rings, deepest outside, a sounding line across. */
function Plate({ seed, label }: { seed: number; label?: string }) {
  const rand = random(seed);
  const cx = 120 + rand() * 160;
  const cy = 90 + rand() * 120;
  const waves = Array.from({ length: 4 }, (_, j) => ({ a: 0.05 + rand() * 0.12, k: j + 2, p: rand() * Math.PI * 2 }));
  const ring = (radius: number) => {
    const pts: string[] = [];
    for (let i = 0; i < 96; i += 1) {
      const t = (i / 96) * Math.PI * 2;
      const r = radius * (1 + waves.reduce((sum, w) => sum + w.a * Math.sin(w.k * t + w.p + radius / 60), 0));
      pts.push(`${(cx + Math.cos(t) * r * 1.3).toFixed(1)},${(cy + Math.sin(t) * r).toFixed(1)}`);
    }
    return `M${pts.join("L")}Z`;
  };
  const radii = [420, 300, 215, 150, 95, 48];
  const tilt = rand() * 40 - 20;
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <rect width="400" height="300" className={DEPTHS[0]} />
      {radii.map((r, i) => (
        <path key={r} d={ring(r)} className={DEPTHS[i]} />
      ))}
      {radii.slice(1).map((r) => (
        <path key={`line-${r}`} d={ring(r)} fill="none" className="stroke-[color-mix(in_srgb,var(--color-on-brand-surface)_35%,transparent)]" strokeWidth="0.8" />
      ))}
      <g transform={`rotate(${tilt} 200 150)`}>
        {Array.from({ length: 7 }, (_, i) => (
          <line key={i} x1="-40" x2="440" y1={30 + i * 42} y2={30 + i * 42} className="stroke-[color-mix(in_srgb,var(--color-on-brand-surface)_22%,transparent)]" strokeWidth="0.6" strokeDasharray="2 5" />
        ))}
      </g>
    </svg>
  );
}

const project = (p: Omit<WorkGlobeProject, "thumbnail" | "picture"> & { seed: number; alt: string }): WorkGlobeProject => ({
  ...p,
  thumbnail: <Plate seed={p.seed} />,
  picture: <Plate seed={p.seed} label={p.alt} />,
});

const projects: WorkGlobeProject[] = [
  project({
    id: "atlantic-cable",
    seed: 11,
    title: "Atlantic cable route",
    summary: "A 5,600 km route survey for a subsea data cable, Portugal to Brazil.",
    category: "cables",
    year: "2024",
    place: "Sesimbra, Portugal to Fortaleza, Brazil",
    lat: 38.44,
    lng: -9.1,
    route: [
      [38.44, -9.1],
      [32.4, -17.6],
      [16.4, -25.6],
      [4.2, -32.4],
      [-3.72, -38.52],
    ],
    alt: "Depth contours of the route's shelf break off Madeira",
    facts: [
      { label: "Client", value: "Meridia Subsea" },
      { label: "Vessel", value: "Soundline Keel, 74 m" },
      { label: "Duration", value: "Eleven weeks at sea" },
      { label: "Method", value: "Multibeam, sub-bottom profiler, grab samples" },
    ],
    body: (
      <>
        <p>A new data cable needed a route that stays off rock, out of trawling grounds and clear of three older cables. We ran a 500 m corridor from the Sesimbra landing to Fortaleza, with deep-water legs past Madeira and the Cape Verde rise.</p>
        <p>Two reroutes came out of the survey: one round a field of boulders on the Portuguese shelf, one along a gentler slope down from the Brazilian margin.</p>
      </>
    ),
    figures: [
      { value: "5,600 km", label: "Route surveyed" },
      { value: "2", label: "Reroutes found at sea" },
    ],
    quote: { text: "Their reroute off Sesimbra saved us a burial campaign we'd budgeted three months for.", by: "Inês Faria, route engineer, Meridia Subsea" },
    link: { href: "#atlantic-cable-report", label: "Read the route report" },
  }),
  project({
    id: "mombasa-berths",
    seed: 23,
    title: "Mombasa berth deepening",
    summary: "Before-and-after surveys for a container berth dredged to 15 m.",
    category: "coastal",
    year: "2025",
    place: "Mombasa, Kenya",
    lat: -4.06,
    lng: 39.68,
    alt: "Depth contours of a dredged berth pocket",
    facts: [
      { label: "Client", value: "Kilindini Port Works" },
      { label: "Vessel", value: "Launch Ndege, 9 m" },
      { label: "Duration", value: "Fourteen months, monthly visits" },
    ],
    body: (
      <>
        <p>Three berths were dredged from 11 to 15 m so larger ships could load fully. We surveyed every month, so the dredger always knew where it had left high spots, and signed off each berth to the harbour master.</p>
      </>
    ),
    figures: [
      { value: "15 m", label: "Depth signed off" },
      { value: "14", label: "Monthly surveys" },
    ],
    quote: { text: "Every Monday we had a chart we could plan the week on.", by: "Daniel Otieno, dredging manager" },
    link: { href: "#mombasa-report", label: "Read the berth report" },
  }),
  project({
    id: "wadden-channels",
    seed: 37,
    title: "Wadden channel watch",
    summary: "Shifting ferry channels between the islands, surveyed every spring.",
    category: "coastal",
    year: "2026",
    place: "Harlingen, Netherlands",
    lat: 53.17,
    lng: 5.41,
    alt: "Depth contours of a tidal channel bend",
    facts: [
      { label: "Client", value: "Waddenvaart ferries" },
      { label: "Vessel", value: "Survey launch Slenk, 11 m" },
      { label: "Duration", value: "Every spring since 2021" },
    ],
    body: (
      <>
        <p>The channels behind the Wadden islands move a few metres a month. Each spring we survey the ferry routes end to end and show the operator where the buoys should move before the summer timetable.</p>
      </>
    ),
    figures: [
      { value: "38 km", label: "Of channel each spring" },
      { value: "6", label: "Springs in a row" },
    ],
    quote: { text: "The buoys go where the chart says, and we haven't touched bottom since.", by: "Marit de Boer, fleet captain" },
    link: { href: "#wadden-report", label: "Read the channel report" },
  }),
  project({
    id: "nuuk-approaches",
    seed: 41,
    title: "Nuuk harbour approaches",
    summary: "The first full chart of the fjord approaches since the 1970s.",
    category: "coastal",
    year: "2024",
    place: "Nuuk, Greenland",
    lat: 64.17,
    lng: -51.74,
    alt: "Depth contours of a fjord mouth",
    facts: [
      { label: "Client", value: "Greenland harbour authority" },
      { label: "Vessel", value: "Soundline Keel, 74 m" },
      { label: "Duration", value: "Six weeks, July and August" },
    ],
    body: (
      <>
        <p>Cruise ships and a new deep-water quay needed a chart the old lead-line soundings couldn't give. We worked the short summer window and found two shoals the old chart had missed.</p>
      </>
    ),
    figures: [
      { value: "410 km²", label: "Charted" },
      { value: "2", label: "Uncharted shoals found" },
    ],
    quote: { text: "We now bring ships in with a margin we can show on paper.", by: "Aqqaluk Lynge, harbour master" },
    link: { href: "#nuuk-report", label: "Read the approaches report" },
  }),
  project({
    id: "humboldt-wind",
    seed: 53,
    title: "Humboldt floating wind",
    summary: "Seabed and soils for a floating wind lease in 700 m of water.",
    category: "offshore",
    year: "2026",
    place: "Eureka, California",
    lat: 40.9,
    lng: -124.6,
    alt: "Depth contours of a slope with mooring sites",
    facts: [
      { label: "Client", value: "Redwood Offshore Wind" },
      { label: "Vessel", value: "Soundline Keel, 74 m" },
      { label: "Duration", value: "Nine weeks" },
    ],
    body: (
      <>
        <p>Floating turbines are held by anchors, so the lease needed soils at every anchor site and a clear path for the export cable up the slope. We mapped the lease and cored 62 anchor sites.</p>
      </>
    ),
    figures: [
      { value: "62", label: "Anchor sites cored" },
      { value: "700 m", label: "Deepest site" },
    ],
    quote: { text: "The soils data let us drop a whole anchor type from the design.", by: "Priya Raman, geotechnical lead" },
    link: { href: "#humboldt-report", label: "Read the lease report" },
  }),
  project({
    id: "changhua-wind",
    seed: 67,
    title: "Changhua wind seabed",
    summary: "Unexploded-ordnance and boulder clearance for 48 turbine sites.",
    category: "offshore",
    year: "2025",
    place: "Changhua, Taiwan",
    lat: 24.1,
    lng: 119.9,
    alt: "Depth contours across a sandy strait floor",
    facts: [
      { label: "Client", value: "Strait Wind Partners" },
      { label: "Vessel", value: "Charter, Hai Yang 7" },
      { label: "Duration", value: "Seven weeks" },
    ],
    body: (
      <>
        <p>Before piling, every turbine site had to be clear of old ordnance and large boulders. We swept the sites with magnetometers and sonar and handed the contractor a cleared-site sheet for each.</p>
      </>
    ),
    figures: [
      { value: "48", label: "Sites cleared" },
      { value: "0", label: "Days lost to finds" },
    ],
    quote: { text: "Clean sheets, on time, for every site.", by: "Chen Wei-ting, installation manager" },
    link: { href: "#changhua-report", label: "Read the clearance report" },
  }),
  project({
    id: "red-sea-repair",
    seed: 79,
    title: "Red Sea cable repair",
    summary: "Finding a cut cable and the anchor drag that cut it.",
    category: "cables",
    year: "2025",
    place: "Off Djibouti",
    lat: 11.9,
    lng: 43.4,
    alt: "Depth contours of a channel floor with a drag scar",
    facts: [
      { label: "Client", value: "Bab Cable Consortium" },
      { label: "Vessel", value: "Charter, Ocean Sentinel" },
      { label: "Duration", value: "Twelve days" },
    ],
    body: (
      <>
        <p>A cable through the strait went dark. We found the break in four days, traced a 2 km anchor scar across it and gave the repair ship the cable's position to within a metre.</p>
      </>
    ),
    figures: [
      { value: "4 days", label: "To find the break" },
      { value: "2 km", label: "Anchor scar traced" },
    ],
    quote: { text: "They found it faster than the repair ship could get there.", by: "Yusuf Ali, network operations" },
    link: { href: "#red-sea-report", label: "Read the repair report" },
  }),
  project({
    id: "reef-passage",
    seed: 97,
    title: "Reef passage charting",
    summary: "A shallow-water passage through the reef, charted by laser from the air.",
    category: "coastal",
    year: "2023",
    place: "Cairns, Australia",
    lat: -16.6,
    lng: 146.0,
    alt: "Depth contours of a reef passage",
    facts: [
      { label: "Client", value: "Reef pilots' association" },
      { label: "Method", value: "Airborne lidar, launch checks" },
      { label: "Duration", value: "Three weeks" },
    ],
    body: (
      <>
        <p>The passage is too shallow and too full of coral heads for a survey ship. We flew it with a bathymetric lidar and checked the shallowest heads from a small launch.</p>
      </>
    ),
    figures: [
      { value: "1,200 km²", label: "Flown" },
      { value: "0.3 m", label: "Vertical accuracy" },
    ],
    quote: { text: "The first chart of the passage we trust at low water.", by: "Kate Moreno, senior pilot" },
    link: { href: "#reef-report", label: "Read the passage report" },
  }),
];

export default function Example() {
  return (
    <WorkGlobe
      eyebrow="Soundline Hydrographic"
      heading="Every coast we've measured."
      intro="Thirty years of charting the seabed for ports, cables and wind farms. Turn the globe, or pick from the list, to see where we've worked."
      projects={projects}
      categories={[
        { id: "coastal", label: "Coastal" },
        { id: "offshore", label: "Offshore" },
        { id: "cables", label: "Cables" },
      ]}
      poster={`${base}examples/globe/poster.webp`}
      posterAlt="A globe centred on the Atlantic, showing where Soundline has worked"
      view={{ lat: 30, lng: 10 }}
    />
  );
}
