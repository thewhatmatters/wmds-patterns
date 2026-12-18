# About — Year Tabs

status: approved

After Ario's history section (details.so, https://www.details.so/inspo/ario-7de2db). Nothing copied but the structure: a row of years across the top; choosing one shows that year large beside what happened, with a picture.
**File:** `AboutYearTabs.tsx` (copy it). **Example:** `example.tsx`, a small studio's story in five years (made up), three with cut-paper SVG scenes standing in for real photos.

A WMDS `Band`: eyebrow and heading, a WMDS `Tab` row of years, then the chosen year's panel on the page grid: the year in `type-display-2` on the left, and on the right half (column 7) a short title (`h3`), the story and an optional 4:3 picture. The newest year is shown first. Content-led: the panel just changes; nothing animates.

| Light (2026) | Dark (2022 chosen) | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { AboutYearTabs } from "./AboutYearTabs";

<AboutYearTabs
  eyebrow="Our story"
  heading="From a spare room to 140 sites."
  years={[
    { year: "2019", title: "Two people, one client", body: "We started in a spare room…", picture: <img src="/story/2019.jpg" alt="The first studio, a spare room" /> },
    // 3–10 years, oldest first
  ]}
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2`, one short line (WMDS `type-heading-1`) |
| `eyebrow` | ReactNode | Optional: a short label above the heading |
| `years` | array | 3–10 years, oldest first: `year` (the tab label), `title` (an `h3`, a few words), `body` (two to four sentences), optional `picture` (slot: an `<img>` with `alt`, cropped 4:3) |
| `defaultYear` | string | The year shown first. Default: the newest |
| `tone` | `"default"` (default), `"inverse"`, `"field"` | The WMDS Band tone |

## Behaviour

- **Years:** WMDS `Tab` (`Tab.Group` "Years"): arrow keys move between years, and years that don't fit the width move into its More menu. Each tab controls the one panel (`role="tabpanel"`, named by its year, focusable).
- **Panel:** the year itself is decorative (`aria-hidden`; the panel's name says it); the title is the heading screen readers land on.
- **Motion:** none. Choosing a year swaps the panel.

## Knobs

- Year size `type-display-2`; copy from column 7 (`lg:col-start-7`); picture `aspect-[4/3]`.

## Adapt it

The first item is the example the gallery's Copy prompt uses.

- **Your milestones:** pick the 4–6 years that changed the business, each with a real photo from that year where you have one.
- **Oldest first on load:** `defaultYear={years[0].year}`.
- **No pictures:** leave `picture` out; the year and the story carry the panel.

## Spacing

Full width; Band `md` spacing (48 top and bottom); header → tabs 40 / 64 (phone / md and up); tabs → panel 40 / 48; title → body 16; body → picture 24.

## Display moment

The large year uses a display step. On a page that already has a display hero and a display footer, drop it to `type-heading-1` in your copy (Display rule: two display moments per page).

## WMDS

Built on **@thewhatmatters/wmds 0.4.48** (npm): `Band`, `Tab`. No Motion, no new library. Checked against WMDS 0.6.2 (`npm run check`).

- **Check change:** `npm run check` has a rule for the new About type: one h2, no h1, no nav, a tab list and a tab panel.
- No WMDS gap found: `Tab` covers the year row, keyboard and overflow.
