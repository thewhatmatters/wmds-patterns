/**
 * Example content for Locations — Ruled Rows: a made-up bakery with two shops in Austin. The addresses, numbers and
 * hours are invented; the pictures are flat SVG compositions in WMDS chart colours (licence-free stand-ins for real
 * photos of each shop).
 */
import type { ReactNode } from "react";
import { TextLink } from "@thewhatmatters/wmds";
import { LocationsRuledRows, type LocationsPlace } from "./LocationsRuledRows";

export const meta = {
  type: "Locations",
  name: "Locations — Ruled Rows",
  purpose: "How to reach a business and where to find it: contact rows beside the heading, then a ruled row per location with its address, hours, a live open/closed line and a picture.",
};

const c = (n: number) => `var(--color-chart-categorical-${n})`;

function Shopfront({ label, wall, awning, door }: { label: string; wall: string; awning: string; door: string }) {
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} className="block size-full">
      <rect width="1600" height="900" fill={`color-mix(in srgb, ${c(1)}, white 55%)`} />
      <rect x="200" y="220" width="1200" height="680" fill={wall} />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
        <rect key={i} x={200 + i * 100} y="220" width="100" height="90" fill={i % 2 ? awning : `color-mix(in srgb, ${awning}, black 25%)`} />
      ))}
      <rect x="300" y="380" width="460" height="360" rx="10" fill={`color-mix(in srgb, ${c(1)}, black 35%)`} />
      <rect x="880" y="380" width="200" height="520" rx="10" fill={door} />
      <rect x="1140" y="380" width="160" height="360" rx="10" fill={`color-mix(in srgb, ${c(1)}, black 35%)`} />
      <rect y="860" width="1600" height="40" fill={`color-mix(in srgb, ${c(5)}, black 30%)`} />
    </svg>
  );
}

const weekdays = [1, 2, 3, 4, 5];
const places: LocationsPlace[] = [
  {
    name: "East Sixth",
    address: ["1104 E 6th St", "Austin, TX 78702"],
    phone: { dial: "+15125550142", show: "(512) 555-0142" },
    email: "east@odabakery.example",
    directions: "https://maps.google.com/?q=1104+E+6th+St+Austin+TX",
    hours: [
      { days: weekdays, opens: "07:00", closes: "15:00" },
      { days: [0, 6], opens: "08:00", closes: "14:00" },
    ],
    hoursText: "Mon–Fri 7am–3pm · Sat–Sun 8am–2pm",
    timeZone: "America/Chicago",
    picture: <Shopfront label="The East Sixth shop: a striped awning over a wide window" wall={`color-mix(in srgb, ${c(5)}, white 55%)`} awning={c(5)} door={c(4)} />,
    about: "The first shop, and still the busiest on a Saturday. The ovens are behind the counter, so you can watch the morning bake.",
    offers: ["Weekend pre-orders", "Coffee and pastries", "Bread by the loaf", "Six seats in the window"],
  },
  {
    name: "Mueller",
    address: ["1900 Aldrich St, Suite 120", "Austin, TX 78723"],
    phone: { dial: "+15125550188", show: "(512) 555-0188" },
    email: "mueller@odabakery.example",
    directions: "https://maps.google.com/?q=1900+Aldrich+St+Austin+TX",
    hours: [{ days: [2, 3, 4, 5, 6], opens: "08:00", closes: "18:00" }],
    hoursText: "Tue–Sat 8am–6pm · Closed Sun–Mon",
    timeZone: "America/Chicago",
    picture: <Shopfront label="The Mueller shop: a blue awning on a quiet corner" wall={`color-mix(in srgb, ${c(1)}, white 65%)`} awning={c(1)} door={c(3)} />,
    about: "A bigger room by the park, with a long table for lunch and the cake counter. Pick up pre-orders here after work.",
    offers: ["Lunch, 11am–3pm", "Cakes to order", "Evening pick-up until 6pm", "Parking behind the building"],
  },
];

const contact: { label: string; value: ReactNode }[] = [
  { label: "Orders", value: <TextLink href="tel:+15125550142">(512) 555-0142</TextLink> },
  { label: "Email", value: <TextLink href="mailto:hello@odabakery.example">hello@odabakery.example</TextLink> },
  { label: "Catering", value: "Office breakfasts and events for 10 to 200 people, with a week's notice." },
];

export default function Example() {
  return <LocationsRuledRows eyebrow="Visit" heading="Two shops, both baking from seven." contact={contact} places={places} />;
}
