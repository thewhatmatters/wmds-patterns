# Timeline — Print Stack

status: approved

After the "Better Over Time" section on Watts' site (details.so, https://details.so/inspo/category/timeline), where a stack of photo prints sits over a ruler of days and a marker drags through them. Nothing copied but the idea: prints, a ruler, and the hand moving one with the other.
**File:** `TimelinePrintStack.tsx` (copy it). **Example:** `example.tsx`, one garden by a made-up studio from planting day to its third summer, in five moments.

What a client can expect over time. A large stack of photo prints stands beside the moment's name in large type ("Month 8"), a short title and a sentence; a ruler runs under both, with a tick per unit, taller ones at the moments, and a marker to drag. As the marker moves, the top print lifts, slides off to the side, goes behind the stack and is tucked in with its edge showing, and the next moment is there, seen whole. Back again works the same way.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { TimelinePrintStack } from "./TimelinePrintStack";

<TimelinePrintStack
  heading="A garden takes three summers. Here is one of ours."
  moments={[
    { id: "planting-day", at: 1, title: "Planting day", text: "It looks bare, and it should…", picture: <img src="/garden/01.webp" alt="The garden on planting day: bare soil and small plants" /> },
    { id: "first-flowers", at: 4, title: "The first flowers", text: "Lavender and daisies open…", picture: <img src="/garden/04.webp" alt="The same garden in its first summer" /> },
    // 3–6 moments, evenly spaced or not
  ]}
  ruler={{ from: 1, to: 27, unit: "Month", fromLabel: "Planted in April", toLabel: "Third summer" }}
/>
```

The app needs `motion` (the WMDS peer) installed.

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2`, one or two short lines (WMDS `type-heading-1`: the large type is the moment's name) |
| `eyebrow` | ReactNode | Optional: a short label above the heading |
| `lead` | ReactNode | Optional: a sentence under the heading |
| `action` | slot, optional | One action: a WMDS outline `<Button size="lg">` |
| `note` | slot, optional | One line of small print under the ruler, for when results vary from client to client |
| `moments` | array | 3–6, earliest first: `id`, `at` (its place in the ruler's units), `label` ("Week 6"; leave it out when the ruler has a `unit`), `title` (an `h3`, a few words), `text` (one or two short sentences), `picture` (slot, an `<img>` with `alt`, cropped to fill 4:5) |
| `ruler` | object | `from` and `to` (put the first and last moments on them), `fromLabel` and `toLabel`, `tick` (one tick every so many units, default 1), and optionally `unit`, the word before the number |
| `start` | number, default 0 | Which moment is on top at first |
| `rulerLabel` | string, default "Time" | Names the ruler for screen readers: "Months since planting" |
| `tone` | WMDS `BandTone`, default `default` | The section's tone; prints keep a print's border in all of them |

**With a `unit`** the large label counts along with the marker (Month 9, 10, 11 …). **Without one** ("Day 1", "Week 10", "A year on") it changes with the words, halfway between two moments; the names under the ruler then show from `md`, so keep neighbours at least a tenth of the ruler apart.

**Never promise a result the business can't back.** Show real clients, in the order it really happened, and use `note` to say so when results vary. If the law or a regulator has a say (clinics, weight loss, money), have the words and pictures checked first.

## Behaviour

- **Dragging:** the marker, or anywhere on the ruler. The prints are tied to the hand at every point in between, and letting go settles on the nearest moment. A print can be pulled as well: to the right for the next moment, to the left for the one before.
- **One press instead of a drag:** press a tick, a number or anywhere on the ruler to go to the nearest moment. No extra tab stops.
- **Keyboard:** one tab stop. Arrow keys (and Page Up / Down) go from moment to moment, Home and End to the ends.
- **Screen readers:** all the moments are in the page as an ordered list, each with its picture. The ruler is a native range input that says "Month 8: Roots before winter"; when a moment settles, its words are read out once.
- **The words are never covered.** Prints only ever move to the far side of the stack from the words (below `lg`, the words are under the stack).
- **Touch:** up and down always scrolls the page, from the ruler and the stack too; only a sideways move drags.
- **Phones:** heading, stack, words, ruler. The stack, the words and the ruler fit on one screen at 390 × 844. Prints laid aside run off the right edge and are cut there.
- **No JavaScript:** a plain list down the page, every moment with its words and its picture.

## Motion

Motion (`motion/react`, the WMDS peer); no other library. One motion value, the place counted in moments, gives every print its position, tilt, lift and order, so forwards and backwards are the same path and a drag never waits for React.

- **The order changes out of sight.** A print goes behind the others only once it is wholly clear of them (4.8% of its width at the tightest).
- **Letting go:** a spring with no bounce that keeps the hand's speed: about 0.35 to 0.5 seconds to the next moment, a little longer for each one passed.
- **Arrival:** once, when the stack is first seen, the top print and the marker move aside a little and come back, to show what the marker does. It is skipped if the visitor has already touched the section.
- **At rest nothing runs:** no frame callback, no change to the page, no `will-change`.
- **Reduced motion:** no nudge and no travel: moments change at once, during a drag too.

## Adapt it

The first item is the example the gallery's Copy prompt uses.

- **One subject, one spot:** "Copy the Timeline — Print Stack pattern for our kitchen refits: day 1, week 2, week 5 and a year on, four photos of one kitchen from the same doorway." Mark the spot on the first day. Photos of different places turn the stack into a slideshow.
- **Fewer than five moments:** three is enough if each one looks different at a glance.
- **Uneven time is fine,** but give each moment at least a tenth of the ruler, or the drag between two of them gets hurried on a phone.
- **No numbers to count:** leave `unit` out and write each `label`.
- **Turn the prints more or less:** `topTilts`, `waitTilts` and `asideTilt` in the file. Keep the waiting tilts under 3°, or raise `clearX` with them, so the order still changes in the clear.
- **How much of the earlier prints shows:** `asideX`, in shares of a print's width.

## The example's pictures

`gallery/public/examples/print-stack/month-*.webp` (800 × 1000, 97 to 151 KB each). They are renders of one small garden modelled and lit in three.js for this example: the same plants from the same seeds, older each time. The script lives outside the repo; the pattern itself doesn't use three. No downloaded photo or texture, so nothing to license.

## Spacing

Full width; Band `md` spacing (48 top and bottom). From lg: words in columns 1–4, the stack from column 5, the ruler across all 12. Eyebrow→heading 12; heading→lead 12; lead→action 24; label→title 16; title→text 8; stack→ruler 48. Below lg: heading→stack 40 (56 from md), stack→words 40 (56), words→ruler 32.

## Not tested yet

Checked in Playwright (Chromium and WebKit, touch emulated in Chromium). Not yet tested: a real phone or tablet, Firefox, a screen reader, and right-to-left pages (the ruler and the slide run left to right).

**A very fast sweep:** the browser skips frames, so a print can change order between two of them while still partly over the stack. In quick, coarse sweeps the overlap read up to 194px; in slow 700-step drags at 1440 (Chromium and WebKit) the order never changed with less than 21px of clear space.

## WMDS

Built on **@thewhatmatters/wmds 0.6.2** (npm): `Band`; the example adds `Button`. Motion **13.5.1** (the WMDS peer).

- **WMDS-GAP: no Slider.** The marker is a native range input with the ruler drawn over it. Proposed: a WMDS `Slider` on Base UI's Slider (already a WMDS dependency), with named stops, value text and a slot for the track, so a ruler can be drawn on it.
- **WMDS-GAP: no photo print.** `Media` has a frame and a caption but no paper border or lifted shadow, and WMDS shadows are too light for one print lying on another. The paper, its shadows and its dimmed white in dark are set here. Proposed: a `Media` `frame="print"`, or a paper surface token that stays light in dark mode.
