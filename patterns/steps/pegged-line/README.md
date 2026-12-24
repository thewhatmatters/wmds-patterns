# Steps — Pegged Line

status: approved

After Dovv Studio's process section (details.so, https://details.so/inspo/dovvstudio-0b8ccd). Nothing copied but the idea: tall one-colour cards hanging high and low along one thick line that runs off both edges of the page.
**File:** `StepsPeggedLine.tsx` (copy it). **Example:** `example.tsx`, how a made-up bike workshop collects, fixes and returns a bike, in four steps (no pictures needed).

A "how it works" section where every step is visible at once: an eyebrow and heading on the left half, a lead and one action on the right, then the steps as an ordered list of WMDS `Card`s pegged to one line. Each card has its number at the top, its title and a sentence or two at the bottom, one flat WMDS chart colour, and its own small tilt. From lg the cards hang in a row across the page; below lg the line runs down the page and they hang along it, left and right in turn.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { StepsPeggedLine } from "./StepsPeggedLine";

<StepsPeggedLine
  eyebrow="How it works"
  heading="Your bike, fixed by Friday."
  lead="Four steps, one price, and no waiting around in a workshop."
  steps={[
    { id: "tell", title: "Tell us what's wrong", text: "Send a photo or describe the noise…", tag: "Free quote" },
    // 3–5 steps
  ]}
/>
```

The app needs `motion` (the WMDS peer) installed.

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2`, one short line (WMDS `type-display-2`) |
| `eyebrow` | ReactNode | Optional: a short label above the heading (`type-eyebrow`) |
| `lead` | ReactNode | Optional: one sentence on the right half (`type-lead`, in ink) |
| `action` | slot, optional | One action under the lead: a WMDS `<Button size="lg">` |
| `steps` | array | 3–5 steps: `id`, `title` (an `h3`, two to four words), `text` (up to about 110 characters), and optionally `tag` (a sticker, WMDS `Chip`), `link` (one WMDS `TextLink`), `visual` (an icon or small picture under the number) and `color` (a WMDS chart colour, 1–12). The number comes from the order |
| `tone` | `"default"` (default), `"inverse"`, `"field"` | The section's WMDS Band tone; the cards keep their own colours |

## Motion

The motion is the pattern, and it only answers the visitor. All of it is Motion (`motion/react`, the WMDS peer); there is no physics library and no rope simulation.

- **Push:** a mouse or pen crossing a card pushes it the way it's going and as fast, more the lower down the card it is (`useVelocity` into one loose `useSpring` per card, up to 12°). The card swings past and settles in about 1.3 seconds. Its neighbours feel 24% of it, and theirs 6%.
- **Pull:** press anywhere on a card but its words or a link and drag. The peg moves about 40px at most and the card turns up to 5° toward the hand, both resisting more the further they go; on release it springs back and swings.
- **The line** is worked out from where the pegs are, on every frame, so it can't come off a card (measured on every frame, at every layout: within 0.04px). Each stretch keeps its length: pulled apart it goes tight, pushed together it sags.
- **Arrival:** cards below the screen wait about 50 to 75px high and drop onto the line once, one after the other in the row. A card already on screen when the script starts only settles, so nothing jumps.
- **At rest nothing runs:** no idle sway, and no frame callback (measured).
- **Words** can be selected, and links clicked, as usual (a link is 44px tall to press, though it looks no bigger): pressing on them never pulls the card, and a pressed button never pushes it.
- **Touch:** up and down always scrolls the page; a sideways drag pulls the card.
- **Keyboard:** the cards aren't controls, so they take no focus. Tabbing to a card's link gives that card a small swing.
- **Reduced motion:** the resting place only: no arrival, push, pull or swing.
- **No JavaScript, or before it loads:** the same resting place, line included, from the server's HTML.

## Not tested yet

Checked in Playwright (Chromium and WebKit, touch emulated in Chromium). Not yet tested: a real phone or tablet, Firefox, right-to-left pages (the line is drawn left to right), a screen reader, and the pull and keyboard in WebKit.

## Knobs

In the file:

- `tilts`: the resting tilts. Keep them under 4°, and neighbours within about 2.5° of each other, or their feet touch.
- `drops` and `hangs`: how high each peg sits from lg. They hold the same numbers, once for the line and once as classes; change both.
- `colors`: the chart colours the steps take in turn.
- `felt`: how much of a push or pull the neighbours feel. `rowSag`: how slack the line is.
- `pushPerSpeed`, `maxPush`, `reach`, `maxPull`, and the springs' `stiffness` and `damping`.

## Adapt it

The first item is the example the gallery's Copy prompt uses.

- **Your own process:** "Copy the Steps — Pegged Line pattern for how we work: four steps, each a two-to-four-word title and one or two short sentences, with a sticker on the first and the last." Write the titles as what happens for the customer ("We pick it up"), not as department names ("Logistics").
- **Brand colours:** set `color` per step, or change the order in `colors`. All 12 chart colours clear AA in both themes.
- **Calmer:** set `tilts` to zeros and `maxPush` to 4.
- **Three or five steps:** just pass them. With five, keep titles to short words: a card is about 170px wide at 1024.
- **No stickers:** leave `tag` out. One or two in a row is plenty.

## Spacing

Full width; Band `md` spacing (48 top and bottom); eyebrow→heading 12; heading→lead 24 below lg; lead→action 24; header→line 48 below lg, 40 from lg (the first peg hangs 24 lower); between cards 24 across; below lg 80 down on phones, 48 on tablets; card padding 20 / 24; title→text 8.

## WMDS

Built on **@thewhatmatters/wmds 0.6.2** (npm): `Band`, `Card` (`tone="field"`), `Chip` (`readOnly`); the example adds `Button` and `TextLink`. Motion **13.5.1** (the WMDS peer). Checked with `npm run check`.

- **Card colour:** each card is a field Card whose `--color-field` is its chart colour: darkened 25% with white words in light mode, as it is with near-black words in dark mode (the coloured tiles of Footer — Wordmark). In light mode the darkening makes the row deeper and less bright than in dark mode; WMDS's own Card tones were weaker still (slate, navy and white).
- **WMDS-GAP: no ink for chart colours.** WMDS has no "on" colour for `--color-chart-categorical-*`, so the pattern sets white and `#111111` itself, as Footer — Wordmark does. Proposed: `--color-on-chart` per theme, or a Card `tone` that takes a chart colour.
- **WMDS-GAP: no sticker.** `Badge` stops at 24px and reads as a status, so the tag is a read-only `Chip` (36px) turned 6° by its wrapper. Proposed: a `Badge` `size="lg"`.
- **WMDS-GAP: `Steps` has one look.** WMDS `Steps` is a ruled list with no slot for a card, a colour or a tag, so the pattern builds its own `ol`.
