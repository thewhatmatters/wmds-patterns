# Timeline — Spine

status: approved

After the timeline on Eladio Dieste's site (details.so, https://www.details.so/inspo/eladiodieste-09b85c): a company's story as dated entries along one vertical line, the year nearest the middle of the screen lit while the rest rest. Only the structure and feel are taken: the line, the lit year and the picture beside it; the words, pictures and layout details are ours.
**File:** `TimelineSpine.tsx` (copy it). **Example:** `example.tsx`, the story of a made-up painting crew; the pictures are flat SVG scenes in WMDS chart colours (licence-free; use real photos of the work).

A heading with an optional lead, then 3–8 entries, oldest first. Each entry has a year, a title, two or three sentences and, ideally, a picture. On desktop the picture sits in columns 1–5, the line runs down the middle and the year, title and text sit in columns 8–12; on phones the line moves to the left edge and everything stacks beside it. A hairline fills from the top as you scroll; the entry crossing the middle of the screen takes the full ink on its year and its dot.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { TimelineSpine } from "./TimelineSpine";

<TimelineSpine
  heading="Ten years of one crew"
  lead="From one van to a team of eleven, the same way of working."
  entries={[
    {
      year: "2016",
      title: "One van, two ladders",
      text: "Lena paints her first house on a weekend job, then buys a used van with the deposit.",
      media: <img src="/story/van.jpg" alt="The first van, parked outside a house" />,
    },
    // …
  ]}
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2`, one short line |
| `lead` | ReactNode | Optional: one or two sentences under the heading |
| `entries` | array | 3–8, oldest first: `year` (short: "2018", "Now"), `title`, `text` (two or three sentences) and `media` (optional slot, an `<img>` with `alt`, shown 4:3) |
| `tone` | WMDS `BandTone`, default `default` | The band's tone |

## Behaviour

- **Semantics:** an ordered list, one `li` per entry, each with an `h3` (the title) after its year. The line and dots are decoration and hidden from screen readers; the lit entry is a visual cue only, so nothing depends on scrolling to be read.
- **The lit entry** is the one crossing the middle of the screen (an IntersectionObserver with a thin band at mid-height). Between two entries the last one stays lit. The resting year is the primary ink at 55%, which keeps at least 3:1 for large type in light and dark.
- **Nothing moves on its own,** and there is no play or pause to need: the fill and the lit entry follow the visitor's own scrolling.

## Motion

Motion (motion.dev, `motion/react`, already a WMDS peer); no other library. The line fills with `useScroll` on the list, from the top of the list to 55% down the screen, as `scaleY` (transform only). The year and dot change ink over 300ms. With reduced motion the fill is hidden and only the ink changes.

## Adapt it

- **Keep real dates.** Entries without real dates are a process: use Steps instead.
- "Copy the Timeline — Spine pattern for our company history: five milestones, each with a year, a one-line title, two sentences and a photo from that time."
- Pictures need one shape (here 4:3). Mixed crops make the left column ragged.

## Spacing

- Section: WMDS Band `md` (48px top and bottom). Heading block to the list: 40px on phones, 64px from md. Between entries: 64px on phones, 96px from lg. Year to title 16px, title to text 16px; picture 32px under the text on phones.

## WMDS

Checked against WMDS 0.4.54 (`npm run check`). Uses `Band`.

- **WMDS-GAP: no timeline or progress-line part.** The track, the scroll-driven fill and the dots are drawn in the pattern. A WMDS `Timeline` (list, line, dot, lit state) would cover this and any step history.
