# Products — Shape Hover

status: approved

After Agrumea Farm's "other products" row (details.so, https://www.details.so/inspo/agrumeafarm-9ac7ac; Agrumea Farm is also on the Inspiration board). Nothing copied but the structure and the feel: products on quiet tiles, and pointing at one fills its tile with the product's colour while flat, cut-paper shapes burst out from behind it. That's house-taste visual style 4 (flat cut-paper shapes), made in SVG with Motion.
**File:** `ProductsShapeHover.tsx` (copy it). **Example:** `example.tsx`, a made-up farm shop's four preserves, drawn as flat SVG jars (licence-free; use cut-out product photos).

A centred eyebrow and heading (left-aligned on phones), then the products: two across on phones, four from lg. Each is one link: a 4:5 tile with the product in it, then its name and a short line. Pointing at a tile with a mouse, or tabbing to it, fills the tile with a soft version of the product's colour, springs six flat shapes out from behind the product in its full colour, and tips and lifts the product. Leaving puts it all back. On touch nothing fills: a tap follows the link.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { ProductsShapeHover } from "./ProductsShapeHover";

<ProductsShapeHover
  eyebrow="The pantry"
  heading="Made from what the orchard gives us."
  products={[
    { name: "Green Fig", line: "Fig and pistachio jam · $12", href: "/shop/green-fig", tint: 3, picture: <img src="/shop/green-fig.webp" alt="" /> },
    // …
  ]}
  action={<TextLink href="/shop">See the whole pantry</TextLink>}
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2`, one short line, centred from md |
| `eyebrow` | ReactNode | Optional: a short mono label over the heading |
| `products` | array | 2–8: `name` (the `h3`), `line` (one short line: what it is, or the price), `href`, `picture` (slot: a cut-out on a transparent background, contained in the tile), `tint` (1–5: which WMDS chart colour; match the product's own label) |
| `action` | ReactNode | Optional: one action under the row, e.g. a WMDS `TextLink` to the shop |
| `tone` | WMDS `BandTone`, default `default` | The band's tone |

## Behaviour

- **One link per product,** named by its name and line (the picture is decoration, `aria-hidden`, since the name says it). The focus ring goes round the tile.
- **The hover state** comes on for a mouse pointer (`pointerType === "mouse"`) and for keyboard focus (`:focus-visible`), never for touch, so a tap doesn't leave a tile filled before the page changes.
- **The fill** is the tint mixed 38% into the page colour (`--color-background-body`), so the product still stands out; the shapes are the tint at full strength. Both follow the theme.
- **The shapes** are six paths in the component (`shapes`), placed round the middle of the tile so they peek out from behind the product. Swap them for the brand's own silhouettes (fruit, tools, flowers) in your copy; keep them flat, one colour, no outline.
- Text never sits on the fill: the name and line are under the tile, on the page.

## Motion

Motion (motion.dev, `motion/react`, already a WMDS peer); no other library. Transform and opacity only.

- **Fill:** fades in over 250ms (strong ease-out); out on leave.
- **Shapes:** spring out from 40% size to their spot, turned a little, 30ms apart (spring, 0.5s, bounce 0.3); back out fast (180ms) on leave, so a pointer crossing the row doesn't leave a trail.
- **Product:** tips 4° (alternating left and right along the row) and lifts 10px on a light spring.
- **Reduced motion:** the fill and shapes fade in where they rest; nothing scales, turns or lifts.

## Adapt it

- **Get cut-out photos first.** "Copy the Products — Shape Hover pattern for our four jams, each tile in the colour of its label." The hover only works with products cut out on transparent backgrounds.
- Pick each `tint` from the product's own label, and replace the shapes with the brand's ingredients or marks.
- Keep the row to one line on desktop (4, or 8 as two rows); more wants a shop grid with filters.

## Spacing

- Section: WMDS Band `md` (48px top and bottom). Heading to row: 40px on phones, 64px from md. Tiles: the page gutter apart. Name 16px under the tile, line 4px under the name. Action 40px / 48px under the row.

## WMDS

Checked against WMDS 0.4.50 (`npm run check`). Uses `Band`, `TextLink` (example).

- **WMDS-GAP: no media tile.** The tile is a plain rounded box (WMDS radius, the text colour at 4%); a WMDS media frame (ratio, crop or contain, radius, loading fill) would serve this and four other patterns.
- **WMDS-GAP: no tint fill token.** The soft fill is `color-mix` of a chart colour into the page colour, written out per tint; a WMDS `--color-chart-categorical-N-muted` set (light and dark) would replace it and match Badge and Card tints.
