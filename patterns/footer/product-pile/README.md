# Footer — Product Pile

status: approved

After the closing section of Sweet Tape's site (details.so, https://www.details.so/inspo/sweet-tape-81d90c), where the products drop in and settle along the bottom edge. Nothing copied but the idea: no code, model, picture, name or copy. There they are flat discs that come to rest on the words and say nothing when pressed; here they are solid, rest clear of the words, have weight, and each has a name and a link, over a complete footer.
**File:** `FooterProductPile.tsx` (copy it). **Example:** `example.tsx`, a made-up cheese shop (Rowan & Pike) with eleven cheeses built in code (`example-models.ts`), so there is no download and no licence question. The posters in `gallery/public/examples/product-pile/` are renders of the same pile.

The page ends on the goods. A closing line, the main action, links, address and hours; under them the shop's own products fall in, knock together and settle. Pick any of them up, carry it, throw it. A big wheel comes along later than a small ball and shoves the light things aside; round ones roll and stop. Press one and a card names it, with a line and a link.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { Button } from "@thewhatmatters/wmds";
import { FooterProductPile } from "./FooterProductPile";

<FooterProductPile
  headline="Go on, pick one up."
  subhead="Cut to order at the counter, or posted the same day."
  actions={<Button role="primary" size="lg" render={<a href="/shop" />}>Order cheese</Button>}
  columns={[{ label: "Shop", links: [{ label: "All cheese", href: "/cheese" }] }]}
  contact={<p>14 Saddler's Row</p>}
  hours={[{ days: "Tue to Fri", time: "9 to 6" }]}
  products={[
    {
      id: "old-harrow", name: "Old Harrow", text: "Two years in red wax.", href: "/cheese/old-harrow",
      shape: { kind: "box", width: 44, height: 17.5, corner: 2.6 }, mass: 9,
      model: () => loadGlb("/models/old-harrow.glb"),
    },
    // 8–12 products, clearly different in size
  ]}
  arrangements={{
    wide: { across: 210, rise: 43, from: 180, poster: "/pile/wide.webp", drops: [{ id: "old-harrow", x: -62, at: 0 }] },
    medium: { across: 150, rise: 45, from: 230, poster: "/pile/medium.webp", drops: [{ id: "old-harrow", x: -47, at: 0 }] },
    narrow: { across: 92, rise: 44, from: 330, poster: "/pile/narrow.webp", drops: [{ id: "old-harrow", x: -21, at: 0 }] },
  }}
  copyright="© 2026 Rowan & Pike"
  legal={[{ label: "Privacy", href: "/privacy" }]}
/>
```

The app needs `motion` (the WMDS peer), `three` and `planck` installed.

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `headline` | ReactNode | The closing line, an h2 in WMDS `type-display-xl`: a few words, two lines. It counts as the page's closing display moment |
| `subhead` | ReactNode | Optional: one or two short lines under it |
| `actions` | ReactNode | Optional: the main action, one WMDS `Button`, `size="lg"` |
| `columns` | `{ label, links: { label, href, external? }[] }[]` | One to three link columns (two fit best beside contact and hours) |
| `contact` | ReactNode | Optional: address, phone and email, in an `<address>` |
| `hours` | `{ days, time }[]` | Optional: opening hours, a row each |
| `contactLabel`, `hoursLabel` | string | Default "Visit" and "Hours" |
| `products` | array | The things in the pile (below) |
| `arrangements` | `{ wide, medium, narrow }` | A composed pile for desktops (from 1024), tablets (from 768) and phones (below) |
| `pileLabel` | string | Names the list of products for screen readers, and labels it as plain links. Default "In the pile" |
| `linkLabel` | `(name) => string` | The link on a card. Default "See Old Harrow" |
| `copyright` | ReactNode | The copyright line |
| `legal` | `{ label, href }[]` | Optional: small legal links |
| `tone` | WMDS `BandTone` | Default `inverse`, the brand's dark surface, the same in light and dark. `default` follows the theme |

Each item in `products`:

| Field | Notes |
|---|---|
| `id`, `name`, `text`, `href` | A stable id; its name; one line of about 45 characters; its page |
| `shape` | Its outline from the front, in centimetres: `{ kind: "round", radius }`, `{ kind: "box", width, height, corner? }`, or `{ kind: "outline", points }` (3 to 12 points, no hollows) |
| `mass` | In kilograms. What matters is the difference: 9 beside 0.35 is what makes a shove feel like one |
| `model` | `() => Promise<Object3D>`, its front facing +z, any size: it is fitted to `shape`. Called once, near the screen |
| `facing` | Optional: degrees it is turned at rest, to show some of its side |

Each arrangement: `across` (centimetres the width holds; smaller makes everything bigger), `rise` (centimetres kept clear for the pile), `from` (the height it drops from), `poster`, and `drops`: `{ id, x, at, turn?, toss? }`, a product, how far right of the middle, how many seconds after the first, how far it is turned, and how fast it is moving sideways.

## Bringing your own products

- **Simple shapes in code.** A bar of soap is a rounded box, a candle a cylinder, and a label drawn on a canvas does most of the work. `example-models.ts` has a turned wheel, a block, a cut wedge and the paper labels to start from.
- **glTF models.** Load them inside `model`, so nothing is fetched early. Compress them: 11 models of 50 KB are fine, 11 of 2 MB are not.

  ```ts
  model: async () => {
    const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
    return (await new GLTFLoader().loadAsync("/models/candle.glb")).scene;
  },
  ```

  The example's models are built in code; this pattern has not been tried with a real `.glb` yet.
- **Compose the pile.** Big things first and low, light things last and on top. Leave a few centimetres between neighbours on the floor, and let two or three round ones arrive with some `toss`, or the fall looks like parking. A round thing's `turn` only changes how its label ends up. The same drops always make the same pile.
- **Make the posters last,** from the running section with reduced motion on, at 1440, 1000 and 480 wide. Cut the canvas to the box marked `data-slot="pile"`, keep the ground clear, and save as WebP. The example's are 57 to 192 KB.

**Other trades it suits:** soap, candles, bread, paint tins, plant pots, hand tools. Anything small enough to pick up, in shapes a visitor can tell apart.

## Behaviour

- **Falls once,** when the pile comes into view, and lies still after about 2.6 seconds. Nothing moves again unless the visitor moves it. No sound.
- **Picking up:** drag any object. It hangs from where it was grabbed, lags the hand by its weight, and leaves the hand with the speed it had. Nothing gets out through the sides, the floor or the top.
- **Clear of the words:** objects pass in front of the words in the air. If one comes to rest up among them it slides off, or hops to an emptier place.
- **Links always win.** The canvas takes no press. A link behind a flying cheese still works.
- **Naming:** press without dragging. One card at a time; Escape or a press elsewhere puts it away. The card stays on the part of the section that is on screen, also on a phone held sideways, and a press never scrolls the page.
- **Keyboard:** each product's link is a Tab stop. Focus brings the object forward, shows its card and scrolls just far enough to show it. Escape puts the card away and keeps the place: a ring marks the object, and Tab goes on to the next one.
- **Screen readers:** the products are a labelled list with name, line and link; the canvas and poster are hidden.
- **Touch:** up and down always scrolls, from an object too. A tap names it and it gives a small hop; a sideways drag picks it up.
- **Narrower window:** the walls move in and anything outside comes back. Crossing 768 or 1024 builds that width's own pile, at rest.
- **Before 3D:** the poster, in the same place at the same size. If the visitor has already seen it, the pile takes over at rest instead of falling again. **Without WebGL or JavaScript:** the poster, and the products as a row of links. **A lost WebGL context** shows the poster until it comes back.

## Motion

- **The pile** is Planck (Box2D) in the plane facing the visitor, in fixed steps of 1/120 second with the drawing in between, so it moves the same at 60 and 120 Hz and carries on after a hidden tab. three.js draws the solid objects over it, each leaning a little into its own movement.
- **The cards** are Motion: 180 ms in, 120 ms out. A named object comes forward on a spring with no bounce.
- **Reduced motion:** the pile is at rest on arrival, nothing hops, and an object let go is set down instead of thrown. Same markup.
- **At rest nothing runs:** everything sleeps and no frame is drawn.

**Measured** (Chromium, M-series Mac mini, the example at 1440 × 900): 60 fps through the fall and through a throw at pixel ratio 1 and 2 (median 16.7 ms, longest 16.8), and at 390 with the processor slowed four times. At rest after 2.6 seconds at 1440, 2.4 at 768, 2.2 at 390. Ten loads gave the same resting pile to the last digit, and WebKit the same one as Chromium. Loaded near the section, gzipped: three 133 KB, planck 45 KB, the example's cheeses 8 KB.

## Adapt it

The first item is the example the gallery's Copy prompt uses.

- **A shop's own goods:** "Copy the Footer — Product Pile pattern for our soap shop: ten bars and tins as simple shapes with our labels, each linking to its page, with our address and opening hours."
- **Fewer products:** eight still makes a pile; five or six look lost at 1440, so lower `across`.
- **Another ground:** set `tone`. `default` gives soft shadows on the page colour; check the darkest product against it in dark mode.
- **Heavier or lighter hands:** the numbers are in `grab`, how fast the hand pulls and how much a big thing lags.
- **No hours or address:** leave `hours` and `contact` out and pass three columns.

## Spacing

Full width; Band `lg` at the top (64 on phones, 96 from 768), and the legal row closes 24 / 40 above the edge. Headline→subhead 24; subhead→action 32. From lg the words take columns 1–7 and the links 8–12; below it they stack, links first and the pile last.

## Not tested yet

Checked in Safari 26.6 on a Mac (mouse, keyboard and made-up touch throws, down to 320 wide and 320 high) and in Playwright's Chromium and WebKit (touch emulated in Chromium). Not yet tested: a real phone or tablet (how a sideways drag feels under a thumb, its frame rate, the address bar and a long press), Google Chrome itself, the system's own reduced motion setting in Safari (the page was told instead), a 120 Hz screen, Firefox, a screen reader, and a client's own `.glb`. If a pile is thrown about many times, one object in rare cases stays high enough to touch the words: the section stops moving it after eight tries.

## WMDS

Built on **@thewhatmatters/wmds 0.6.2** (npm): `Band`, `Card`, `TextLink`, `Button`, `cn`. Motion **13.5.1** (the WMDS peer). **three 0.187.0** (MIT), already in this repo. **planck 1.5.1** (MIT, no install script), new here, pinned exactly, never in WMDS. npm adds its peer `stage-js` 1.0.2 (MIT), which only Planck's own demo page uses; none of it is bundled. Planck's sleep and bounce limits are shared by every Planck world on a page, and this pattern sets them.

- **Check change:** `three` and `planck` are allowed in this folder, and the Footer rules have a case for this pattern.
- **WMDS-GAP: no 3D stage.** Hand-built here, as in Turntable and Taken Apart; Turntable's proposal (`ModelStage`, with `three` as an optional peer) would cover the lazy loading, poster swap and context loss.
- **WMDS-GAP: no floating card placed beside a point.** WMDS `Popover` opens from its own trigger button; nothing sets a `Card` beside a moving object and keeps it inside its section, so the placing is by hand. Proposed: let `Popover` take a point or box as its anchor.

**Display copy (Rule 3, D7):** shorten, don't shrink. If your headline runs past 2 lines on phones, cut the words; keep the type step.
