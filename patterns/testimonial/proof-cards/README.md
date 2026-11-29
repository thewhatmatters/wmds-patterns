# Testimonial — Proof Cards

status: approved

After Antimetal's testimonials (details.so, https://www.details.so/inspo/antimetal-aca29b). Nothing copied but the structure: a quote card whose right-hand panel shows the result behind the words, a figure and a small chart of how it got there, or a film of the client.
**File:** `TestimonialProofCards.tsx` (copy it). **Example:** `example.tsx`, whose people, quotes and numbers are made up; the picture is a flat SVG composition in WMDS chart colours (licence-free; use a real photo or film of the client).

A heading and intro, then one card per story down the middle of the page. Each card has the quote and who said it (WMDS `Avatar`, name, role and company) on the left, and a proof panel on the right: one figure, counted up from zero the first time it comes on screen, its label, and a small WMDS area chart with its first and last dates. A story can show a picture or film of the client in that panel instead. On phones the panel sits under the quote.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { TestimonialProofCards } from "./TestimonialProofCards";

<TestimonialProofCards
  eyebrow="Clients"
  heading="What changed, in their words."
  stories={[
    {
      quote: "We used to spend Sunday nights answering booking emails. Now the calendar fills itself.",
      name: "Maya Okafor",
      role: "Owner, Harbour Dental",
      avatar: "/clients/maya.jpg",
      figure: { value: 80, suffix: "%", label: "less time spent on bookings" },
      trend: { points: weeklyHours, label: "Hours a week on bookings, June to October", from: "June", to: "October" },
    },
    {
      quote: "The site just says what we do, and people order.",
      name: "Tomás Reyes",
      role: "Co-founder, Oda Bakery",
      media: <video src="/clients/oda.mp4" autoPlay muted loop playsInline poster="/clients/oda.jpg" />,
    },
  ]}
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2`, one short line |
| `eyebrow` | ReactNode | Optional: a short mono label over the heading |
| `intro` | ReactNode | Optional: a sentence under the heading |
| `stories` | array | 1–4 stories: `quote` (one to three sentences, no quote marks), `name`, `role` ("Owner, Harbour Dental"), optional `avatar` (photo URL; initials without), then either the proof (`figure` and/or `trend`) or `media` |
| `stories[].figure` | object | `value` (number), optional `prefix`, `suffix`, `decimals`, and `label` (what it measures) |
| `stories[].trend` | object | `points` (oldest first, `{date, value}`, 6–24 points), `label` (what the chart shows, for screen readers), optional `from` / `to` labels under it |
| `stories[].media` | ReactNode | A picture or film of the client, cropped to fill the panel. A film plays muted with no controls (no visible pause or play on any pattern) |
| `tone` | WMDS `BandTone`, default `default` | The band's tone |

## Behaviour

- **Each story is a `figure`:** the quote is a `blockquote`, the byline its `figcaption`. The proof panel sits beside it in the card, outside the figure.
- **The figure** renders as the final number. Only a figure that starts below the screen is set to zero and counts up when 60% of it is in view (once, 1.2s, a strong ease-out). Already on screen at load, without script, or with reduced motion, it just shows the result. Screen readers always hear the final number.
- **The chart** is WMDS `ChartCartesian` (`variant="sparkline"`) with its own draw-in on mount and a label that says what it shows and the change ("from 11 down to about 2"). Its end labels are decoration (`aria-hidden`); the label carries the dates.
- **Cards** are 8 columns wide on desktop (3–10), 6 on tablets, full width on phones; the quote takes 7 parts of the card and the panel 5.
- Keep quotes to three sentences. A long quote makes the card taller than its proof, and the panel becomes a block of empty fill.

## Motion

Motion (motion.dev, `motion/react`, already a WMDS peer) for the count; WMDS's chart draws itself. No other library. With reduced motion the figure doesn't count (WMDS's chart decides its own draw).

## Adapt it

- **Ask for the number when you ask for the quote.** "Copy the Testimonial — Proof Cards pattern for three clients, each with one result we can show: hours saved, bookings, sign-ups." The pattern is the pair; a quote with no figure belongs in Testimonial — Tilted Cards.
- One figure per card, in one unit, with a chart of the same measure. A percentage beside a chart of raw counts reads as two claims.
- Use real numbers the client agreed to share, with the period they cover.
- Mix in a film card when you have one; a page of only charts feels like a report.

## Spacing

- Section: WMDS Band `md` (48px top and bottom). Heading to cards: 40px on phones, 64px from md. Cards 32px apart on phones, 48px from md.
- Card: 24px padding on phones, 32px from md. Panel at least 224px tall on phones, 288px from md.

## WMDS

Checked against WMDS 0.4.50 (`npm run check`). Uses `Band`, `Avatar`, `ChartCartesian`.

- **WMDS-GAP: no muted Card fill.** The proof panel uses the text colour at 4% over the surface. Card `variant="muted"` (Task #166, on a branch) would replace it.
- **WMDS-GAP: no count-up figure.** `Stat` shows a static value; the count is done in the pattern with Motion's `animate`. A `Stat` `countUp` (or a small `CountUp` atom) would let every stats and proof pattern share one, with the reduced-motion and below-the-screen rules built in.
- **WMDS-GAP: Card has no split layout.** The card is a plain bordered box with the WMDS surface and radius, because `Card` has no side-by-side media region; Card.Media (Task #166) would cover it.
