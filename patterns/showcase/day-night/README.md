# Showcase — Day to Night

status: approved

After Latente's lamp page (details.so, https://www.details.so/inspo/latentelight-fdbca3), where a time dial beside the piece relights it from day to evening and a large clock reads the hour. Nothing copied but the structure: one place seen at different times, a control to choose the time, and the hour set large.
**File:** `ShowcaseDayNight.tsx` (copy it). **Example:** `example.tsx`, a made-up café terrace whose four pictures are flat SVG compositions from WMDS colours (licence-free; use real photos taken from the same spot).

A large picture (7 columns on desktop, full width above the words on phones and tablets) beside the eyebrow, heading and intro. Under them, a time-of-day control (WMDS `SegmentedControl`): choosing a time cross-fades the picture to that moment, turns a large clock to its hour (forward through the day, back when you go back) and swaps a line about the moment. An optional action sits under it. Nothing moves on its own.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { ShowcaseDayNight } from "./ShowcaseDayNight";

<ShowcaseDayNight
  eyebrow="The terrace"
  heading="Open from first coffee to last glass."
  moments={[
    { id: "morning", label: "Morning", time: "08:00", note: "Coffee in the window seats.", picture: <img src="/terrace/0800.jpg" alt="The terrace in the morning, tables empty" /> },
    { id: "night", label: "Night", time: "22:00", note: "Wine under the string lights.", picture: <img src="/terrace/2200.jpg" alt="The terrace at night, every table lit" /> },
  ]}
  action={<Button size="lg" render={<a href="/book" />}>Book a table</Button>}
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2`, one or two short lines |
| `eyebrow` | ReactNode | Optional: a short mono label over the heading |
| `intro` | ReactNode | Optional: a sentence or two under the heading |
| `moments` | array | 2–4, in the order of the day: `id`, `label` (one word, it's a segment), `time` (as it should read, "19:30"), `note` (one line), `picture` (slot, an `<img>` or `<video>` with `alt`, cropped to fill: 4:5 on desktop and phones, 16:10 on tablets) |
| `defaultMoment` | string | Optional: the id shown first (default the first) |
| `action` | ReactNode | Optional: one action under the clock, a WMDS `Button size="lg"` |
| `controlLabel` | string, default "Time of day" | Names the control for screen readers |
| `tone` | WMDS `BandTone`, default `default` | The band's tone |

## Behaviour

- **The control** is WMDS `SegmentedControl` (`layout="stretch"`, a labelled radio group). Choosing a segment shows that moment; Tab moves between segments and Space chooses.
- **The pictures** are stacked in one frame. Only the current one is exposed to screen readers (the others are `aria-hidden`), so its `alt` is the one read.
- **The clock and the note** sit in a polite live region, read as "Evening, 19:30. The lights come on as the sun goes behind the roofs." The clock is the mono face with tabular figures, so digits don't shift as it turns.
- **Shoot every picture from the same spot,** at the same framing. The cross-fade then reads as time passing; from different angles it reads as a slideshow.
- Keep notes to one line; the note's box holds three lines on phones so the action below doesn't jump.

## Motion

Motion (motion.dev, `motion/react`, already a WMDS peer); no other library.

- **Cross-fade:** 600ms, a strong ease-in-out (`cubic-bezier(.77, 0, .175, 1)`), opacity only. It's a change on screen, so in-out, and long enough to read as light changing rather than a cut.
- **Clock:** the hour slides up out of view as the next slides in (350ms, strong ease-out), down when you go back.
- **Reduced motion:** both happen at once (duration 0). Nothing moves without the visitor's choice, so there's no pause control to need.

## Adapt it

- **Shoot the moments first.** "Copy the Showcase — Day to Night pattern for our terrace: four photos from the same corner at 08:00, 13:00, 19:30 and 22:00." Without matching photos the pattern doesn't work.
- Two moments (day and night) is often enough; four is the most a segmented control holds on a phone.
- Put the opening hours or the booking action in `action`; the clock is the mood, not the hours.

## Spacing

- Section: WMDS Band `md` (48px top and bottom). Words column: 32px under the picture on phones, 40px on tablets; beside it from lg, starting on column 9 and set to the picture's foot. Control 32px / 40px under the intro, clock 24px under the control.

## WMDS

Checked against WMDS 0.4.50 (`npm run check`). Uses `Band`, `SegmentedControl`, `Button` (example).

- **WMDS-GAP: no slider.** Latente scrubs the time continuously on a dial; WMDS has no Slider or range input, so the pattern steps between set moments. A WMDS `Slider` (keyboard, 44px thumb, value text) would let a continuous version blend two pictures by the minute.
- **WMDS-GAP: SegmentedControl has no arrow keys.** As a radio group it should move with ← →; today it's Tab and Space (fix on branch lead-engineer/segmented-arrow-keys, Task #166). Its segments are also 32px tall, under 44px on touch (fix on lead-engineer/segmented-tap-area).
- **WMDS-GAP: no display step for figures.** The clock uses `--font-size-7xl` with a 4rem fallback; that step is on WMDS main (unreleased after 0.4.53), not in 0.4.50.
