# Features — Live Stage

status: approved

After Premotio's pinned features section (details.so, https://details.so/inspo/premotio-aff776). Nothing copied but the structure: one large pinned stage beside a short numbered list of features, where each feature changes the same piece of work in the stage and the camera moves in to the change.
**File:** `FeaturesLiveStage.tsx` (copy it). **Example:** `example.tsx`, a made-up website service for local shops building one made-up bakery's homepage. Every part of the page is a WMDS component or token, and the bread is a flat cut-paper SVG in WMDS chart colours, so nothing in it needs a licence. The page is drawn in the light palette whatever the site's theme (it is a picture of someone's website).

A heading, then a pinned screen: the stage on the left, the features on the right. As the visitor scrolls, the current feature moves down the list and changes the work in the stage: in the example the page's sections drop into place, its words are typed over their placeholders, its colour is chosen (three swatches the visitor can press; the new colour wipes across the page), and it reflows into a phone. The changes add up on one page, so the stage at the end shows what all the features do together. On phones and tablets nothing pins: each feature has its own stage under its words, which changes once as it comes on screen.

How it differs from its neighbours: Steps — Stacked Cards and Features — Bento give each item its own card or picture; Work — Pinned Index swaps a cover per name. Here there is one stage whose state carries over from feature to feature.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { FeaturesLiveStage } from "./FeaturesLiveStage";

<FeaturesLiveStage
  eyebrow="How it comes together"
  heading="Watch one homepage get made."
  intro="Scroll the four steps and see a bakery's page go from empty to the phone in a customer's pocket."
  features={[
    { title: "Lay out the page", description: "Start from sections made for a local shop…" },
    { title: "Write it your way", description: "Type what you'd say at the counter…", focus: { x: 0.28, y: 0.3, scale: 1.8 } },
    { title: "Choose your colours", description: "Every colour pair is checked…", controls: <SegmentedControl …/> },
    { title: "Check it on a phone", description: "The same page reflows for a phone…" },
  ]}
  stage={({ index, position }) => <YourWork step={index} position={position} />}
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2`, one line if it can (WMDS `type-heading-1`) |
| `eyebrow` | ReactNode | Optional: a short mono label over the heading |
| `intro` | ReactNode | Optional: one or two lines, on the list's columns from desktop |
| `features` | array | 3–5 features, in order: `title` (string, the `h3`, two to four words), `description` (one or two sentences), optional `focus` (`{ x, y, scale }`: where the camera moves while it's current; `x` and `y` are shares of the stage, `scale` 1 is the whole stage), optional `controls` (slot: something to try, under the words; label it) |
| `stage` | `(state) => ReactNode` | The work. Gets `index` (the current feature, from 0) and `position` (a Motion value: the scroll in features, 0 at the first, 1 at the second…, below 0 down to −1 while the section comes up the screen; whole steps under reduced motion). It is a picture: hidden from assistive tech and inert |
| `listLabel` | string, default "Features" | Names the list for screen readers |
| `anchorPrefix` | string, default "feature" | Starts each feature's address: `#feature-choose-your-colours` |
| `tone` | WMDS `BandTone`, default `default` | The band's tone |

## Behaviour

- **The pin (from 1024px):** the screen is one viewport tall and sticks while its track scrolls: 25svh before the first feature moves on, 70svh per feature, and a 30svh hold after the last. Four features are about 2.6 screens of scroll. The first feature is complete as the screen arrives.
- **The list** is an ordered list. The current feature's title is ink and its link carries `aria-current="step"`; the others sit at 62% of the text colour (AA on the band: 4.9:1 light, 7.5:1 dark). The list moves through a window soft at top and bottom so the current feature sits about a third of the way down.
- **Each title is a link to its feature's place in the scroll** (WMDS `TextLink`, a real `href`), so the list works by keyboard, by click and from a shared address. Following one scrolls there (smoothly unless reduced motion) and keeps focus on the title. Focusing a feature's `controls` brings that feature up first, so a swatch is never pressed out of sight of its change.
- **The ruler** beside the list (a tick every 8px, ink down to how far the section has run) is decorative, `aria-hidden`.
- **The camera** holds on a feature's `focus`, moves to the next one's in the first part of the scroll between them (before the stage changes), and goes back to the whole stage in the end hold. It never shows past the stage's edges.
- **Phones and tablets (< 1024px):** no pin, no ruler, no list window. Each feature is its number, title, description, controls and its own stage (square on phones, 4:3 on tablets). The stage shows the work as the feature before left it and changes once, as it comes on screen; its camera holds still on the feature's focus at half the zoom, so the whole change stays in frame. The example's colour control is a WMDS `SegmentedControl` at `size="lg"` (40px, with WMDS's 44px hit area on touch screens); nothing scrolls sideways (document width equals the viewport at 390 and 768).
- **Without JavaScript:** all the feature text is in the HTML; the stages show each feature's finished state.
- **Under a fixed page nav:** change `lg:top-0` and `lg:h-svh` on the screen in your copy to clear it (for a 64px nav: `lg:top-16 lg:h-[calc(100svh-4rem)]`).

## Motion

Motion (motion.dev, `motion/react`, the WMDS peer); no other library.

- **Scroll gives the position:** `useScroll` on the track twice (the arrival and the pin) and `useTransform` into one position value. Everything follows it, so scrolling back runs every change backwards.
- **The camera:** `scale` and `x`/`y` on one layer (transform only), from the features' focuses with an ease-in-out between them, through `useSpring` so it settles rather than stops.
- **The list:** its offset follows the current feature through a spring (`useSpring`); offsets are measured, and each measure bumps a counter motion value the transform reads.
- **The ruler:** `clip-path` on the ink ticks.
- **Reduced motion:** the same markup. The position snaps to whole features, so the stage's states swap at once, the camera stays still and the list jumps. Nothing branches markup on `useReducedMotion`; the setting is read inside the motion values.
- **Example stage:** sections rise 40px into place on arrival; words fade in over their placeholder bars a word at a time (opacity); the new colour wipes across the page from the left (`clip-path` on a second copy of the page over the first), tied to the scroll as the colour feature arrives (so it runs back when you scroll back) and 0.6s when a swatch is pressed; the reflow into a phone is a Motion `layout` animation (0.7s ease-in-out), with the parts that change column (the picture, the visit details, the row of pictures) faded out during the move and back in once it has settled, so nothing crosses anything. Reduced motion: the colour changes at once and nothing fades. No timers, no loops, nothing autoplays, and no pause or play control anywhere.
- **Example framing:** the page is drawn 44rem wide and scaled to fill the stage with a 5% margin on every side; its window takes the stage's proportions, so the page runs on under the window's bottom edge. The camera has two kinds of stop: the whole window with its margin (layout, colour, phone, end) or a clear close-up (the words, 1.8×). The phone has a bezel all round, and the page runs on under its screen's bottom edge.

## Knobs

- `START`, `PER_FEATURE`, `END` (25, 70, 30 svh): the pinned scroll. Under 50 per feature the typing and the camera feel rushed; over 90 it feels trapped.
- `ANCHOR` (0.32): where the current feature sits in the list's window.
- WMDS `type-heading-1` (heading), `type-heading-3` (titles), `type-large` (descriptions), `type-eyebrow` (numbers).
- The stage's ground (`StageGround`) is a WMDS `Card tone="inverse"`: the brand's deep surface in light and dark alike, so the work sits on a ground with presence (Premotio uses near-black). The quieter `Card variant="muted"` with the `accent-muted` fill was tried and set aside: in light it reads as the page colour again. Inside an inverse ground, set `data-theme="light"` on a stage that draws a light page, as the example does.

## Adapt it

The first item is the example the gallery's Copy prompt uses.

- **Your own product in the stage:** draw it once, from WMDS parts, and let `index` and `position` change it: what each feature adds stays added. Keep each change on the area its `focus` points at, and keep the stage a picture (put anything to press in `controls`).
- **Three features:** nothing to change; the track shortens with the list.
- **A still stage per feature:** use Work — Pinned Index or Features — Bento instead; this pattern earns its scroll only when the work carries over.
- **No camera:** leave every `focus` out and the stage stays whole.

## Spacing

Full width on the WMDS page grid. Section top 48 (Band md); heading row → pinned screen 64 (the screen's own padding); screen 64 top and bottom; feature → feature 40; number → title 12; title → description 8; description → controls 24. Unpinned: heading → first feature 40, feature → feature 48, words → stage 32, bottom 48.

## Grid

Desktop: heading on columns 1–7, intro on 9–12; stage on columns 1–7, list on 9–12, the ruler in column 8. Tablet and phone: everything spans the full width.

## WMDS

Built on **@thewhatmatters/wmds 0.4.54** (npm): `Band`, `Card`, `TextLink`; the example adds `Button`, `PriceList`, `SegmentedControl` and the WMDS colour pairs (`data-theme="soft"` Oat, `data-tone="field"` Slate, `data-theme="dark"` Rye). Navy (`data-tone="inverse"`) was dropped from the swatches because it is the stage's own ground, so the window's edge would vanish against it. The check's Features rule now accepts a numbered list (`ol`) and requires a `data-slot="stage"` to be hidden and inert. Checked against WMDS 0.6.2 (`npm run check`).

Measured text contrast in the example's page, per colour, the same in light and dark because the page is drawn in the light palette (lowest pairing first): Oat 6.5:1 (muted labels); Slate 8.9:1; Rye 5.1:1 (the button), 8.2:1 muted labels. The window's edge is the `border-emphasized` hairline and the light browser bar, clear on the navy ground at every swatch.

- **WMDS-GAP: Skeleton always shimmers.** The placeholder bars under the typed words should be WMDS `Skeleton`, but it runs a shimmer on an endless loop (and renders different markup under reduced motion). The example draws still bars on the `bg-skeleton` token instead. Proposed: `Skeleton` `animate={false}` (or a `still` prop) for drawings of a page, not loading states.
- **WMDS-GAP: no quiet text button.** The brief asked for each title to be a button; WMDS has no plain-text button at title size (a `Button` is a pill), so each title is a WMDS `TextLink` to its place in the scroll, as in Work — Pinned Index. It also works without JavaScript and from a shared link.
- **WMDS-GAP: no browser or phone frame.** The example's window and phone are a hand-drawn rounded box on WMDS tokens (as in Hero — Split). A WMDS `DeviceFrame` (browser, phone, with a `device` prop that can change) would serve both, and Hero — Phone Center.
