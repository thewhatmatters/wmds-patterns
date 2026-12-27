# Products — Taken Apart

status: approved

After the "How the pieces come together" section on Latente's site (details.so, https://details.so/inspo/latentelight-1147d2): one product standing very large, a short dotted track with a handle beside it, a heading and a few lines at the right. There the handle changes the light; here it does what that heading promises and takes the product apart. Nothing copied but the structure: no code, model, picture, name or copy.
**File:** `ProductsTakenApart.tsx` (copy it). **Example:** `example.tsx`, a hand coffee grinder by a made-up two-person workshop (Hollin & Reeve), built in code (`example-model.ts`), so there is no download and no licence question. The posters in `gallery/public/examples/taken-apart/` are renders of the same model.

What one product is made of. It stands whole, large, beside the heading. Drag the handle from "Together" to "Apart" and it comes apart into its real pieces along its own axis, the outer ones first, each in its own overlapping part of the drag; drag back and it goes together the same way. From lg it lies down as it opens, so the pieces run across the page, each over its own name. Below lg it stays upright with the names beside it. Press a name or a piece and that piece comes forward while the others step back in tone.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { Button } from "@thewhatmatters/wmds";
import { ProductsTakenApart } from "./ProductsTakenApart";

<ProductsTakenApart
  eyebrow="The Hollin coffee grinder"
  heading="Seven pieces, and you can replace every one."
  lead="We make it to come apart with your bare hands…"
  actions={<Button size="lg" render={<a href="/grinder" />}>See the grinder</Button>}
  parts={[
    { id: "crank", name: "Crank", text: "Long enough that a full cup takes no effort.", meshes: ["crank"], offset: 0.1665, order: 0 },
    { id: "body", name: "Body", text: "Walnut, waisted to fit your hand.", meshes: ["body"], offset: 0, order: 3 },
    { id: "jar", name: "Jar", text: "Holds two cups. Goes in the dishwasher.", meshes: ["jar"], offset: -0.1824, order: 1 },
    // 4–8 pieces, from the top of the product down
  ]}
  model={() => loadGlb("/grinder.glb")}
  posters={{
    wide: { together: "/grinder/wide-together.webp", apart: "/grinder/wide-apart.webp" },
    tall: { together: "/grinder/tall-together.webp", apart: "/grinder/tall-apart.webp" },
  }}
  alt="A hand coffee grinder: a waisted walnut body with a steel crank on top, a brass dial and a glass jar below"
/>
```

The app needs `motion` (the WMDS peer) and `three` installed.

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2`, one to three short lines (WMDS `type-heading-1`) |
| `eyebrow` | ReactNode | Optional: a short label above the heading |
| `lead` | ReactNode | Optional: a sentence or two under the heading |
| `actions` | ReactNode | Optional: one or two WMDS `Button`s, `size="lg"` |
| `parts` | array | 4–8 pieces, from the top of the product down (below) |
| `model` | `() => Promise<Object3D>` | Loads the 3D model (below). Called once, when the section is near the screen |
| `posters` | `{ wide, tall }`, each `{ together, apart }` | Four pictures with transparent grounds: `wide` from lg, `tall` below it (below) |
| `alt` | string | The product in a sentence, read out in place of the picture |
| `ends` | `{ together, apart }` | The two end buttons. Default "Together" and "Apart" |
| `handleLabel` | string | Names the handle for screen readers. Default "Take it apart" |
| `valueText` | `(percent, clear, total) => string` | The handle's place in words, for screen readers. Default "Together", "45% apart, 3 of 7 pieces clear", "Apart, 7 pieces". Change it with `ends`, or to translate |
| `tone` | WMDS `BandTone` | The band's tone. Default `default` |

Each piece in `parts`:

| Field | Notes |
|---|---|
| `id`, `name` | A stable id, and a word or two |
| `text` | What it does for the buyer, one line of about 45 characters |
| `meshes` | The model's meshes or groups that make up the piece, by name (GLTFLoader's `name_1`, `name_2` count too) |
| `offset` | How far it travels along the axis, in metres. Up is positive, 0 stays put |
| `order` | When it leaves: 0 first, then 1, 2 … Pieces may share a number |
| `twist` | Optional: how far it turns about the axis as it leaves, in degrees, for a piece that unscrews |

## Preparing your own model

1. **Name the pieces.** In Blender (or the CAD export), put each piece's meshes under one named object: `lid`, `body`, `burr`. Anything not named in `parts` stays where it is. The product stands on y = 0 with its long axis up y, in metres. Export a `.glb`.
2. **Load it** inside `model`, so nothing is fetched before the section is near:

   ```ts
   model: async () => {
     const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
     return (await new GLTFLoader().loadAsync("/grinder.glb")).scene;
   },
   ```

   The example's model is built in code. Turntable, whose name matching this follows, was tried with a real `.glb`; this pattern has not been yet.
3. **Set the offsets.** Start with the body at 0 and give each piece room. For straight lines from lg, the pieces' middles want to be evenly spaced, as the names are: adjust until each piece hangs over its name. A line stays straight while its name is within the middle of the piece, and otherwise takes one 45° bend.
4. **Leave no two surfaces in the same place.** A liner and a collar with the same radius flicker once the product opens.
5. **Make the posters last,** from the running section with reduced motion on: 1440 wide for `wide`, 390 for `tall`, the handle at each end. Take the canvas alone on a transparent page (Playwright, `omitBackground`), cut to the box marked `data-aspect` (that attribute is the product's proportions) plus 8% on every side, and save as WebP. The example's are 49–77 KB. The same picture then sits exactly where the 3D will be.

## Behaviour

- **Dragging:** the handle, or anywhere on the track. The pieces are tied to the hand, both ways. Letting go near an end settles on it; in the middle it stays where it was left.
- **One press instead of a drag:** the "Together" and "Apart" buttons, or a press anywhere on the track.
- **Keyboard:** the handle is a native range input. Arrow keys move a tenth, Page Up and Page Down a quarter, Home and End to the ends. Each name is a button; Escape lets the chosen piece go.
- **Choosing a piece:** press its name, its text or the piece itself; press again to let go. If the product is shut it opens far enough to show the piece. Dragged back together, the piece is let go.
- **Screen readers:** the canvas is one named picture. The pieces are a list, each a button with its line of text beside it. A chosen piece is read out once; a drag says nothing but the range input's own value.
- **Touch:** up and down always scrolls the page, from the product and the track too. Only a sideways move on the track drags.
- **Phones:** product, names and track are 712px tall together, so all three fit a 390 × 844 screen.
- **Before 3D:** the poster of the whole product, in the same place at the same size. **Without WebGL or JavaScript:** the poster of the pieces apart over the same list, with no track.
- **A lost WebGL context** shows the poster until it comes back.

## Motion

Motion (`motion/react`, the WMDS peer) moves everything; three only draws. One motion value, 0 to 1, gives every piece, the view, the lines and the handle their place.

- **Pieces** each take half of the handle's way, staggered by `order`: quick to answer, slow to arrive.
- **Lying down** (from lg) is one movement over the first 46% of the way. The camera never moves: the lens is fitted for 73 points of the way and smoothed, so the framing glides.
- **Settling and end buttons:** a spring with no bounce, 0.3 to 0.9 seconds by distance. A piece comes forward in 0.32.
- **Arrival:** once, when the track is first seen, the product opens 7% and closes, with the handle. Skipped if the visitor has already touched the section.
- **Reduced motion:** the handle still works, tied to the hand. No springs, no arrival, and presses change at once. Same markup.
- **At rest nothing runs:** no frame, no drawing, no page change; nor off screen.

**Measured** (Chrome, M-series Mac mini, the example at 1440 × 900): a 6 second drag there and back ran at 60 fps at pixel ratio 1 and 2 (median 16.7ms, longest 16.8), with no React render. Loaded near the section: three 136.6 KB and the example's model 3.8 KB, gzipped.

## Adapt it

The first item is the example the gallery's Copy prompt uses.

- **One product, its real pieces:** "Copy the Products — Taken Apart pattern for our cordless drill: chuck, gearbox, motor, handle and battery, with one line each on why it lasts. The model is `drill.glb`, its pieces named." Every piece should be something the buyer cares about; leave screws out or put them with the piece they hold.
- **Something that comes apart in layers** (a mattress, a window, a solar panel): lay the model so its layers stack along y. Thin, wide layers read better upright; set `poses.wide.apart` to `roll: 0` and check the names from lg.
- **Fewer pieces:** four is enough, with bigger gaps. More than eight and the names from lg get too narrow.
- **Another resting view:** `poses` in the file holds the turn, tilt and spin at both ends. Make the posters again after any change.
- **Different light:** the light cards are in `buildEnvironment`. Keep a dark gap between them, or metal goes flat.

## Spacing

Full width; Band `md` (48 top and bottom). From lg the section is one screen tall, between 752 and 912px: heading in columns 8–12, names across all 12 under the pieces, track 32 under them. Eyebrow→heading 12; heading→lead 12; lead→actions 24. Below lg: actions→product 24, product→track 24.

## Not tested yet

Checked in Playwright (Chromium and WebKit; touch emulated in Chromium). Not yet tested: a real phone or tablet, Firefox, a screen reader, a client's own `.glb`, and right-to-left pages (the track and the row run left to right).

## WMDS

Built on **@thewhatmatters/wmds 0.6.2** (npm): `Band`, `Button`, `cn`. Motion **13.5.1** (the WMDS peer). **three 0.187.0** (MIT), already in this repo for Turntable: types only and a dynamic `import("three")` here, so it is never in the first bundle.

- **Check change:** `three` is allowed in this folder, and the Products rules have a case for this pattern.
- **WMDS-GAP: no Slider.** The handle is a native range input with the track drawn over it. Same proposal as Timeline — Print Stack: a WMDS `Slider` on Base UI's, with value text and a slot for the track.
- **WMDS-GAP: no button in the look of plain text.** Each name is a plain button whose whole item takes the press. Proposed: a `Button role="text"`, or a pressable list item.
- **WMDS-GAP: no 3D viewer.** The stage is hand-built, as in Turntable, whose proposal (`ModelStage`, with `three` as an optional peer) covers this one.
- **WMDS-GAP: primary Button on a dark ground reads muted** (the same open gap as in Turntable).
