# Gallery — Zoom Grid

status: approved

After Agency Habitat's studio mosaic (details.so, https://www.details.so/inspo/agencyhabitat-d9432f). Nothing copied but the structure: a mosaic of the studio's pictures under a heading, which pins as you scroll and grows from its centre until one picture fills the screen.
**File:** `GalleryZoomGrid.tsx` (copy it). **Example:** `example.tsx`, whose pictures are flat SVG compositions in WMDS chart colours (licence-free; use real photos of the team, the room and the work).

A heading and intro, then nine pictures in a 3 × 3 grid. As the page scrolls, the grid pins to the screen and grows from its centre: the outer pictures slide off the edges and the middle one fills the screen, its corners squaring as it lands. A caption then rises onto it in a small surface card, and the picture holds for a moment before the page moves on. With reduced motion nothing pins or grows: it's a plain grid with the caption under it.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { GalleryZoomGrid } from "./GalleryZoomGrid";

<GalleryZoomGrid
  eyebrow="The studio"
  heading="Five people, one big table."
  intro="Most of the work happens around one table in east Austin."
  pictures={[
    <img key="1" src="/studio/table.jpg" alt="The long table, laptops open" />,
    // … nine in all; the fifth fills the screen
  ]}
  caption="Thursday review: every project, every week, with everyone in the room."
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2`, one short line |
| `eyebrow` | ReactNode | Optional: a short mono label over the heading |
| `intro` | ReactNode | Optional: a sentence or two beside the heading (from column 7 on desktop) |
| `pictures` | ReactNode[] | Exactly nine, left to right, each an `<img>` or `<video>` with `alt`, cropped to fill a 4:3 tile. The fifth is the centre that fills the screen: give it your best picture, with its subject in the middle (it's cropped to the screen's shape) |
| `caption` | ReactNode | Optional: one line about the centre picture (the figure's `figcaption`) |
| `tone` | WMDS `BandTone`, default `default` | The band's tone |

## Behaviour

- **The track** is 260svh tall: one screen to grow (the first 75%), then a short hold with the caption. The stage inside it sticks to the top of the screen.
- **The grow** is one CSS transform on the grid (Motion `useScroll` → `useTransform`, no re-render). Once measured, the grid is laid out at its full zoomed-in size and scaled *down* to rest, so the centre picture is drawn at screen resolution when it lands (scaling a small layer up blurs it). The zoom is measured from an invisible copy of the resting grid on every resize. A strong ease-in-out starts it gently and lands it softly. The centre tile's corners stay the same size on screen as it grows and square off when it fills.
- **The grid at rest:** from md, as wide as the page's content, up to 72rem, narrower on short screens so all three rows fit. On phones it runs past both screen edges (170vw), so the side pictures are cropped and the centre one starts at half the screen's width.
- **Full width:** the track sits outside the header's Band, because a Band keeps its children inside the page's 80rem max width and the centre picture has to reach the screen's edges. It takes the page's background; for a toned section, wrap the pattern in that tone.
- **The caption** sits in a small surface card in the stage's corner, so its text never lies on the picture (AA on any photo).
- **Pictures are content:** they're a list inside a `figure`, each named by its `alt`; the caption is the figure's `figcaption`. Nothing in the section takes focus.
- **Reduced motion:** the track collapses to the grid's height, nothing pins or scales, and the caption shows under the grid in muted text. The markup is the same; only CSS and the transforms change, so there's no hydration flip.
- **Under a fixed page nav:** the stage pins at the top of the viewport, behind the nav. Offset it in your copy (`top-16 h-[calc(100svh-4rem)]` for a 64px nav).

## Motion

Motion (motion.dev, `motion/react`, already a WMDS peer); no other library. Transform and opacity only.

## Adapt it

- **Shoot for the centre first.** "Copy the Gallery — Zoom Grid pattern for our About page: nine photos of the studio, the team around the table in the middle." The pattern lands on one picture; if the centre is weak, the scroll ends on nothing.
- Use real photos: people, the room, work in progress. Stock photos or screenshots make the grow feel like a gimmick.
- Keep the caption to one line about what the centre picture shows.
- One per page, at most. It takes three screens of scroll.

## Spacing

- Header: WMDS Band `md` spacing above; 40px (phones) / 64px (from md) between the header and the track. The grid uses the page gutter between pictures.

## WMDS

Checked against WMDS 0.4.50 (`npm run check`). Uses `Band`.

- **WMDS-GAP: no full-bleed child in a Band.** Band always holds its content in the page grid (80rem max). The zoom's track has to reach the screen's edges, so it sits outside the Band and can't take the band's tone. A `bleed` slot (or a full-width child option) on Band would fix it.
- **WMDS-GAP: no media tile.** Each picture sits in a plain rounded box (WMDS radius, the text colour at 4% behind it while it loads). A WMDS media frame (ratio, crop, radius, loading fill) would serve this, the bento, the case sheet and the work patterns alike.
