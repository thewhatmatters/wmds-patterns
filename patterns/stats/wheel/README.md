# Stats — Wheel

status: approved

After Abatable's results section (details.so, https://details.so/inspo/abatable-514592): one dark band, a short statement at the top start and, beside it, five figures stacked as rows on a wheel, each a large number with a one-line label. The middle row is lit; the rows above and below lean away, shrink and fade with distance, the outer ones cut off softly by the band's edges as if the wheel went on, and two small up / down buttons turn it one row. Nothing copied but the structure and the feel: no code, pictures or copy.
**File:** `StatsWheel.tsx` (copy it). **Example:** `example.tsx`, Hearthline, a made-up home-insulation co-op with six results of different kinds (a count, a sum of money, a percentage, a time, a ratio, a count of people).

This is the stats pattern for **mixed figures**: Stats — Pinned Counter holds one measure in one unit on a dial (Randy, 2026-11-03: "different kinds of figure belong in a different stats pattern"); here a count sits beside a percentage beside a sum, one in focus at a time, and the visitor turns it.

A WMDS `Band`, the brand's dark surface by default (`tone="inverse"`, as Testimonial — Tilted Cards), or the page's own light field (`tone="default"`). From lg the heading unit (optional eyebrow, the statement as the section's `h2`, optional lead and action) takes columns 1–5; the wheel takes 7–12, with the turn buttons at its right edge, level with the lit row. At md the wheel sits under the statement, full width. Under md it gives way to a plain ruled list of every figure, in the same type.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

Light and dark look alike on purpose: the band is the brand's inverse surface in both themes. `light.png` is the light theme; the light-field option (`tone="default"`) is in the night's contact sheet.

## Use it

```tsx
import { StatsWheel } from "./StatsWheel";

<StatsWheel
  eyebrow="Results"
  heading="Six years of warmer homes, and what they add up to."
  lead="Every figure comes from our own records and our members’ bills."
  action={<Button role="outline" size="lg" render={<a href="/report" />}>Read the yearly report</Button>}
  figures={[
    { id: "homes", value: "4,800", label: "Homes insulated since 2019", detail: "Lofts, walls and floors, most of them terraced houses built before 1930." },
    { id: "saved", value: "$2.1m", label: "Saved on members’ energy bills last year", source: "Meter readings, 2024–25" },
    // 3 to about 12, in the order they should come round
  ]}
/>
```

The app needs `motion` (the WMDS peer) installed.

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The statement: the section's `h2` (WMDS `type-heading-1`), one or two sentences |
| `eyebrow` | ReactNode | Optional: a short label above the statement (`type-eyebrow`) |
| `lead` | ReactNode | Optional: a line under the statement (`type-large`) |
| `action` | ReactNode | Optional slot: one action under the statement, a WMDS outline `Button size="lg"` |
| `figures` | array | 3 to about 12, in the order they come round: `id`, `value` (the string shown, already formatted: "18,000+", "$1.2bn", "1 in 4"), `label` (one line, two at most), optional `detail` (one sentence, shown under the lit row's label, and always in the phone list) and `source` (small, with the detail) |
| `tone` | `"inverse"` (default) or `"default"` | The brand's dark field, or the page's light one |
| `start` | number | Which figure is lit at first. Default 0 |
| `reach` | number | Rows fully shown either side of the lit one. Default 2: five rows, plus the next ones cut off by the band's edges |
| `wheelLabel` | string | The wheel's accessible name. Default "Figures" |

## Motion

- **One value drives it all:** the wheel's position in rows (a Motion value, fractional). Each row turns it into its offset from the middle (looping), then into a transform (`translateY` on a drum, `rotateX` up to 36° and a small scale, under a shared `perspective`), an opacity, and two colours: the number mixes from the brand accent to the muted ink and the label from the ink to the muted ink with closeness to the middle, so the light passes from row to row during a turn. Only transform, opacity and colour change per frame.
- **Rows are placed in CSS units** (`--wheel-pitch`, `--wheel-open`), measured from the rows after layout and written as CSS variables, with fallbacks from the display step. The server renders the resting pose from the same maths: with JavaScript off the wheel sits at rest with every figure in the markup, and the buttons (which would do nothing) are hidden.
- **Turning:** the buttons and Up / Down turn one row; Home / End go to the first and last figure the short way round. Each turn is a spring (stiffness 210, damping 30) towards a target that presses add to, so quick presses queue without a jolt. A mouse or pen drag moves it directly; the release carries its speed a little way (up to three rows) and the spring settles on a row, never between two. A click or tap on a row brings it to the middle.
- **Left to the page:** the mouse wheel and trackpad scroll, and vertical touch drags (touch never starts a drag), so a phone or a laptop always scrolls past.
- **Arrival:** if the section is off screen when the page loads, the wheel winds back two rows and rolls in to the first figure when 40% of it is in view. Nothing else moves until the visitor does.
- **Reduced motion:** no roll in; turns jump to the row; a drag still follows the pointer, then stops on the nearest row with no glide. Same markup either way (the branch is inside the turn, never in the render).
- **`will-change: transform`** only while a turn or a drag is under way.

## Accessibility

- **The pattern (APG Carousel, not Listbox):** the figures aren't choices that set a value, so a listbox would announce a selection that does nothing. The wheel is a `role="group"` named "Figures", one tab stop, described by a hint ("Turn with the up and down arrow keys, or the previous and next buttons"); the figures inside are one `dl` in data order (label as `dt`, figure and detail as `dd`), so a screen reader reads every figure in full without turning anything. A polite live region says the new figure ("38% Less heat lost after a retrofit. 3 of 6.") when a turn settles.
- **Copies:** the loop needs repeated rows; they are `aria-hidden` and `inert`, so the tree holds every figure once.
- **Buttons:** WMDS `IconButton` `size="md"` (44px), "Previous figure" and "Next figure".
- **Phones:** the wheel is `display: none` under md and the ruled `dl` takes its place, so only one list is ever in the tree.

## Knobs

- `STEP` (18° of drum per row), `LEAN` (13° lean a row, capped at `LEAN_MAX` 36°), `SHRINK` (8.5% smaller a row).
- `fade()`: 70% a row out, 60% two rows out (kept at 3:1 or better for the dimmest fully shown number), gone past `reach` + 1.5.
- `TURN`: the spring for every turn. `0.18`: how far a throw carries (seconds of its speed).
- The band's soft edges: the mask on the rows (`black_10%`, `black_90%`).

## Not tested yet

Checked in Playwright (Chromium and WebKit, touch emulated) and the accessibility tree; not yet with a real screen reader (VoiceOver, NVDA), on a real phone, or in a Safari window. The light field with a brand's own accent is untested: the base WMDS navy is the only accent there was.

## Adapt it

The first item is the example the gallery's Copy prompt uses.

- **Your own figures:** 5–8 reads best (3 to about 12 work), each already formatted as you want it shown, with a plain one-line label and, where you have one, a sentence of detail and a source. Mixed kinds are the point; one measure over time belongs in Stats — Pinned Counter.
- **On the page's light field:** `tone="default"`.
- **More or fewer rows showing:** `reach={1}` for three rows (a shorter band), `reach={3}` for seven.
- **No detail sentences:** leave `detail` out; the rows close up around the lit one.

## Spacing

Full width, Band `md` (48px top and bottom). From lg the heading unit sits 32px lower than the wheel's top, so the statement lines up with the upper rows. 24px between a number and its label, 24px between rows, 12px between the turn buttons.

## WMDS

Built on **@thewhatmatters/wmds 0.6.2** (npm): `Band`, `IconButton`, `Button` (example). Motion **13.5.1** (the WMDS peer). No other library.

- **Check change:** the Stats rule in `npm run check` now also checks the wheel: a labelled, focusable group with a hint, a polite live region, every figure once outside the copies, copies hidden and inert, two named turn buttons, and no listbox.
- **Stat** (WMDS) was the first choice for each figure: its label sits above its value inside an `article`, and its value size is fixed per `size`, so the wheel's rows (number beside label, one shared right edge, colour per frame) and a `dl` can't be built from it. The phone list uses the same display step as `Stat size="lg"` would at that width.
- **WMDS-GAP: no accent ink on the brand surface.** The base palette's only accent is the brand navy; on its own inverse band the readable accent is `--color-brand-outline` (the navy lifted toward white), close in hue to the muted ink. The lit row reads through brightness, size and the label's full ink more than through hue. A brand with a vivid accent sets `--color-brand-outline`; proposed: a WMDS `--color-brand-surface-accent` (with an AA check in `wmds-check`) for figures and highlights on an inverse band.
- **WMDS-GAP: no vertical wheel.** WMDS `Carousel` steps a flat horizontal row; there is no vertical, looping drum with a lit middle, so the turning (spring, drag throw, keys, click to row, live region) is built here on Motion. Proposed: a WMDS `Wheel` (or Carousel `orientation="vertical"` with a `drum` layout) that owns the position value, the loop's copies and the announcements, with the rows as a slot.
- **WMDS-GAP: no turn / step glyphs.** IconButton takes a lucide icon, but patterns import only WMDS, React and Motion, so the arrows are a small inline SVG (as Products — Turntable's turn glyph).
