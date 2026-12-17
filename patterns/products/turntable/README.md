# Products — Turntable

status: approved

After Noho's products section (details.so, https://details.so/inspo/noho-5e2536): two products side by side, each standing in its own tall panel on a quiet ground; drag one and it turns in real 3D, let go and it glides to rest; swatches recolour the real object; name, price and actions along the panel's foot. The swatches follow Everyday (https://details.so/inspo/everyday-b5d131): the chosen one widens and the finish is named in words. Nothing copied but the structure and the feel: no code, models, pictures or copy.
**File:** `ProductsTurntable.tsx` (copy it). **Example:** `example.tsx`, a made-up two-person furniture workshop (Underhill) with a bent-ply dining chair and a turned counter stool. Both are built in code (`example-models.ts`), so there's no download and no licence question; the posters in `gallery/public/examples/turntable/` are renders of those models.

A WMDS `Band`: eyebrow and heading on the left, a short intro from column 8. Under them, one panel per product on the page grid: side by side from lg (two or three across), stacked below. Each panel is the stage (from lg the panel is the screen's height less 8rem, never past 50rem, so the whole panel fits a 1280 × 720 or 1440 × 900 screen; square on phones, 4:3 on tablets), a row of its own under the product with "Drag to turn" and the two turn buttons, then the foot: name and price, the finish swatches and one or two actions on one line from lg (wrapping onto two below).

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { Button } from "@thewhatmatters/wmds";
import { ProductsTurntable } from "./ProductsTurntable";

<ProductsTurntable
  eyebrow="Underhill workshop"
  heading="Made to be turned over in your hands."
  intro="Two pieces from our bench. Turn them round, choose a finish."
  products={[
    {
      name: "Ridge Chair",
      description: "A bent-ply dining chair on a solid ash frame",
      price: "$340",
      finishes: [
        { id: "ochre", name: "Ochre stain", swatch: "#dfa62a", poster: "/shop/ridge-ochre.webp", parts: { shell: { color: "#dfa62a" }, frame: { color: "#dfa62a" } } },
        { id: "smoked", name: "Smoked oak", swatch: "#6e4b33", price: "$380", poster: "/shop/ridge-smoked.webp", parts: { shell: { color: "#6e4b33" }, frame: { color: "#6e4b33" } } },
      ],
      model: () => loadGlb("/shop/ridge-chair.glb"),
      actions: (
        <>
          <Button role="outline" size="lg" render={<a href="/shop/ridge-chair" />}>Details</Button>
          <Button size="lg" render={<a href="/cart/add/ridge-chair" />}>Buy</Button>
        </>
      ),
    },
    // one to three products
  ]}
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2` (WMDS `type-heading-1`) |
| `eyebrow` | ReactNode | Optional: a short label above the heading |
| `intro` | ReactNode | Optional: a sentence or two beside the heading (`type-lead`) |
| `products` | array | One to three products (below). Two read best |
| `products[].name` | string | The product's name, its `h3` |
| `products[].price` | ReactNode | The price line ("$340", "From $290"). A finish can override it |
| `products[].description` | string | One line on what it is; read with the 3D view and the poster's alt text |
| `products[].finishes` | array | Two to five: `id`, `name` (in words, shown and read out), `swatch` (a CSS colour or gradient), `poster` (a square picture of the product in this finish, from the resting angle), optional `price`, and `parts`: `{ [meshName]: { color, roughness?, metalness? } }` |
| `products[].model` | `() => Promise<Object3D>` | Optional: loads the 3D model (below). Left out, the panel shows the posters only |
| `products[].actions` | ReactNode | One or two WMDS `Button`s, `size="lg"`, as links |
| `products[].ground` | `"neutral"`, `1`–`5` | The panel's ground: a soft step of the text colour, or a WMDS chart colour mixed into the page. Pick one the product stands out on (below) |
| `products[].view` | `{ turn?, zoom? }` | The resting view: degrees turned (default -35, the front and left side) and the product's size in the panel (default 1) |
| `finishLabel` | string | The swatches' label. Default "Finish" |
| `tone` | WMDS `BandTone` | The band's tone. Default `default` |

### The model

`model` is an async function that returns a three.js `Object3D`: in metres, standing on y = 0 (the stage centres it and sets it on the floor), with its meshes **named by part**. A finish's `parts` colour every mesh with that name (or that name plus GLTFLoader's `_1`, `_2`, or whose material has that name) (its material's `color`, `roughness`, `metalness`, eased over 300ms); a mesh not named in the finish keeps its own material, so give fixed details (a brass screw, a wedge) their own names. Textures (wood grain) stay and are tinted by the colour.

Load a glTF (`.glb`) with three's loader, imported inside the function so it's only fetched when the section comes near the screen:

```ts
model: async () => {
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const gltf = await new GLTFLoader().loadAsync("/shop/ridge-chair.glb");
  return gltf.scene; // meshes named "shell", "frame", … in Blender
},
```

**Verified once (2026-12-17):** the example chair exported with three's `GLTFExporter` to a `.glb` (in the browser, not committed), loaded back with exactly this snippet, turned, and recoloured by both finishes, with no errors. What it showed:

- **Part names survive, with suffixes.** GLTFLoader makes repeated names unique: the chair's eleven `frame` meshes come back as `frame`, `frame_1` … `frame_10`. The stage counts `name_N` as `name`, and also matches a part by its **material's** name, so either naming in Blender works.
- **Materials come back as `MeshPhysicalMaterial`** (glTF's PBR material; `MeshStandardMaterial` works too), so the finishes can change them. The grain texture and vertex colours came through.
- **Size:** the uncompressed export was 1.7 MB (vertex colours, the grain as a PNG, no compression). Keep a real file under about 500 KB with Draco or Meshopt compression and 1K textures, and load it with three's `DRACOLoader` or `MeshoptDecoder` (not tried here).

Rename after loading if the file's names don't fit: `gltf.scene.getObjectByName("Seat").name = "shell"`.

**Posters:** for each finish, a square WebP (about 960px, 30–50 KB with transparency) of the model at the resting view. The simplest way: open the section on a narrow screen (the stage is square below md), choose each finish with reduced motion on, and take a transparent screenshot of the stage (the example's posters were made that way with Playwright, `omitBackground`, then `ffmpeg -c:v libwebp -pix_fmt yuva420p`). The poster fills the same square the 3D frame fits in, so the swap to 3D doesn't move.

## Behaviour

- **Turning.** Dragging sideways turns the product freely (a drag across the whole stage turns it a little over half way); dragging up and down with a mouse or pen tilts the view between 4° and 55° above the floor (it opens at 20°, so a seat's top and its grain read), so it never goes under the floor or upside down. On release the speed carries on into a spring that settles; the tilt eases back. On touch the stage is `touch-action: pan-y`: a sideways drag turns it, an up-and-down one scrolls the page, so a finger on the product never traps the page.
- **One control, worded.** Once the 3D has loaded, the stage is a `slider` named "Ridge Chair, Ochre stain: turn to see every side", described by the product line and how to use it, with a worded value ("Back, turned 180 degrees", in eight sides) and a visible focus ring. ← → turn 30°, Page Up / Page Down 90°, ↑ ↓ tilt, Home goes back to the resting view the short way round.
- **One press, no drag (WCAG 2.5.7).** Two WMDS `IconButton`s (44px), in a row of their own under the product with the words "Drag to turn", turn it 45° left or right; they never sit on the product. They, the words and the slider only appear once the 3D is there (the row keeps its height, so nothing moves).
- **The "‹ ›" badge** follows a mouse pointer over the stage, as Noho's does. It's decoration (`aria-hidden`), never shows for touch or keyboard, and hides when the pointer comes within 40px of the turn buttons, so it never covers them. The buttons and the slider's description carry the hint too.
- **Finishes.** A real radio group of native radios, labelled by "Finish: Ochre stain" written above: arrow keys move the choice, the chosen swatch widens and gets a ring (not colour alone), each swatch has a hairline edge so a pale one shows on a pale ground. Choosing one eases the model's materials in 300ms and the price line changes if the finish has its own; a polite live region says "Ridge Chair in Smoked oak, $380".
- **Before 3D, without WebGL, without JavaScript.** The chosen finish's poster sits where the 3D will be, the same size and angle, with alt text ("Ridge Chair in Ochre stain. A bent-ply dining chair…"). Without WebGL (or if the model fails to load) the turn controls stay out, the stage is a picture, and the swatches swap posters. A lost WebGL context shows the poster and hides the controls until the context comes back; the stage then rebuilds its light and shadows.
- **Lazy and on demand.** three and the model are imported when the panel is within half a screen of the viewport, never in the first bundle. A frame is drawn only when the turn, tilt, a finish or the size changes, and none while the panel is off screen. Pixel ratio capped at 2. Everything (geometry, materials, textures, the renderer and its context) is disposed of on unmount; a fresh canvas each mount, so React StrictMode's double mount is fine.
- **Measured** (Chrome, the example): the lazy chunk is three (`three.module` 83 KB + `three.core` 51 KB gzipped) plus the example models (3.9 KB gzipped), about 139 KB in all; the page's first bundle has no three in it. The chair is about 53,000 triangles in 20 draw calls (twice that with its shadow pass), the stool about 29,000 in 14.

## Light and floor

The stage lights every model the same way, so a client's own model looks at home: a soft studio environment (a grey room with three round softboxes, blurred), one key light from the front left that casts a soft shadow on the product and back-right across the floor, a low fill from the front right so each finish keeps its own hue in shade, a rim light from behind so every round leg has a lit edge and a dark side, a faint sky-and-floor light for the undersides, and a contact shadow under it (the model seen from the floor up, blurred, baked once, turning with the product). The canvas is transparent, so the panel's ground shows through and the shadows fall on it. Neutral tone mapping keeps the finishes' colours true.

## Motion

Motion (`motion/react`, the WMDS peer) moves everything; three only draws.

- **Turn and tilt** are Motion values. A drag sets them; the release hands the pointer's speed to a spring (stiffness 70, damping 20) that runs on about a third of a second's worth and settles. Keys and buttons spring by steps (stiffness 140, damping 22).
- **Finishes** ease in 300ms (ease-out `0.23, 1, 0.32, 1`); the chosen swatch widens in 200ms.
- **The badge** fades and scales in 160ms.
- **Reduced motion:** turning still works (it's what the visitor asked for), but a drag stops where the pointer lets go, keys and buttons jump, and a finish changes at once. The markup is the same.
- Nothing moves on its own: no auto-spin, no float.

## Choosing grounds

Pale objects on a pale ground read as dull. Give each panel a ground the product stands out on, in both themes: the example puts the ochre chair on the neutral step (a light grey, a dark grey in dark) and the smoked-oak stool on chart colour 1 (a cool pale blue-grey, a slate in dark), so the warm wood carries against a cool ground. When the default finish is pale (natural ash), pick a deeper ground or make a darker finish the first one.

## Adapt it

The first item is the example the gallery's Copy prompt uses.

- **Your own models from glTF:** export each product as a `.glb` with its meshes named by the parts its finishes change (`seat`, `frame`, `legs`), load it in `model` with three's `GLTFLoader` (above), and render a poster per finish.
- **No 3D yet:** leave `model` out and give each finish a poster; the panels keep the swatches, prices and actions, with no turning.
- **One product:** a single panel runs the full width; give it a wider `view.zoom` or the stage feels empty.
- **Three products:** three across from lg; keep the finish names short so the foot stays on two lines.
- **Different light:** the softboxes, key, fill and rim are in `createStage` (`softbox(…)`, `key`, `fill`, `rim`); keep them soft (large, dim) so highlights stay round.

## Spacing

Full width; Band `md` (48px top and bottom). Header → panels 40 / 64 (phone / md up). Panels one grid gutter apart. Turn row 56 tall, 16 / 24 from the panel's side. Foot padding 24 / 32 (24 at lg, 32 from xl); finish label → swatches 4; groups 24 apart, rows 16; between buttons 12.

## WMDS

Checked against WMDS 0.4.54 (`npm run check`). Uses `Band`, `IconButton`, `cn`; the example adds `Button`. Motion 13 (already a dependency).

- **New library: `three` 0.187.0** (MIT, three.js authors; dependency here, not WMDS), with `@types/three` 0.187.0 as a dev dependency. Both checked: MIT licence, no install or postinstall scripts. three has no dependencies of its own. Imported only with `import type` and a dynamic `import("three")`, so it never lands in the first bundle; the check allows `three` in this folder only, and only that way (`example-models.ts`, which is only ever imported dynamically, may import it directly). Plain three over @react-three/fiber: fiber adds its own renderer layer and react-reconciler on top of three (tens of KB gzipped more; not measured here), and Motion already drives the values, so it would only wrap what the stage does in about 300 lines.
- **Check change:** a rule for this pattern within the Products type: the products as a list with an `h3` each, a labelled radio group of native radios, an action link, a poster with alt text in the server render, no slider before the 3D loads, and a polite live region.
- **WMDS-GAP: no swatch radio.** `RadioGroup` draws circles with text labels; a colour swatch that widens when chosen is hand-built here from native radios. Proposed: a `SwatchGroup` (or `RadioGroup variant="swatch"`) with a `swatch` per item, 44px hit areas and the chosen name beside it.
- **WMDS-GAP: no 3D viewer or rotary slider.** The stage is a hand-built `slider` (drag, keys, worded value). If more patterns want 3D, a WMDS `ModelStage` (the renderer, light, contact shadow, poster fallback and the slider) would serve them; see the dependency proposal below.
- **WMDS-GAP: no turn glyph.** The turn buttons draw a small arrow in SVG (patterns can't import lucide). Proposed: export lucide's `RotateCcw` / `RotateCw` through WMDS, or a `TurnButton`.
- **WMDS-GAP: primary Button on a dark ground reads muted** (the same open gap as the dark-section patterns).
- **WMDS dependency proposal: `three` as an optional peer of a `ModelStage` component.** What it unlocks: product turntables, a 3D hero object, configurators, from one tested stage (light, shadow, posters, accessibility) instead of per-pattern copies. Size: about 135 KB gzipped (three alone), loaded only when a stage comes near the screen. Licence: MIT. As an optional peer (like Motion), never bundled, so apps without 3D pay nothing.
