# Locations — Neighbourhood Model

status: approved

After Belgrade Arbor's "What's around" (details.so, https://details.so/inspo/belgradearbor-21b385): a list of nearby places in large type on the left; on the right the neighbourhood as an architect's model in real 3D, running off the page's right edge and fading into it, with the business as the one coloured building. Choose a place and its building takes colour, the walk draws itself along the streets from the front door, and the camera eases so both ends are in view. Nothing copied but the structure and the feel: no code, models, pictures, names or copy.
**File:** `LocationsNeighbourhoodModel.tsx` (copy it). **Example:** `example.tsx`, the Hotel Ostrel, a made-up hotel in a made-up riverside district, and six places near it. The district is drawn in `example-area.ts` (streets by hand, buildings filled in along them from a fixed seed), so there is no map data, no download and no licence question.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { LocationsNeighbourhoodModel } from "./LocationsNeighbourhoodModel";
import { area, hotel } from "./area";

<LocationsNeighbourhoodModel
  eyebrow="Around the hotel"
  heading="Fennmoor starts at our front door."
  description="A model of the streets round the Hotel Ostrel. The park is to the south, the station to the north, the river to the east."
  business={{ name: "Hotel Ostrel", position: [-42, 8], building: hotel }}
  area={area}
  accent={5}
  places={[
    {
      id: "market",
      name: "Fennmoor Market Hall",
      kind: "Food market",
      minutes: { walk: 2 },
      text: "Forty stalls under one roof, open until four.",
      position: [28, 93],
      directions: "https://maps.example.com/directions?to=Fennmoor+Market+Hall",
    },
    // four to eight places
  ]}
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2` (WMDS `type-display-3`) |
| `eyebrow` | ReactNode | Optional: a short label above the heading |
| `business` | object | `name` (over its building), `position` (its front door, where every walk starts) and `building` (`{ footprint, height }`) |
| `places` | array | Four to eight (below). The first is chosen at the start |
| `places[].name` | string | The place, its `h3` |
| `places[].kind` | string | What it is in a word or two: "Bakery" |
| `places[].minutes` | `{ walk, drive?, transit? }` | Minutes on foot, and by car or public transport if you give them |
| `places[].text` | ReactNode | One or two sentences. A plain string is also read out with the choice |
| `places[].position` | `[x, y]` | Its front door. The nearest building within 40 m takes the colour |
| `places[].directions` | string | Optional: a map link |
| `places[].picture` | ReactNode | Optional: an `<img>` with `alt`, cropped 3:2 |
| `area` | object | `streets`, `buildings`, and optionally `water`, `greens`, `squares`, `trees` (below) |
| `description` | string | One sentence for the model as a picture: what's where. Read out in place of the canvas |
| `accent` | `"brand"`, `1`–`5` | The one colour in the model: the brand's, or a WMDS chart colour. Default `brand` |
| `turn` | number | The resting view in degrees: 0 looks north. Default 20 |
| `credit` | ReactNode | Optional: the map data's credit, under the detail (required with OpenStreetMap data) |
| `tone` | WMDS `BandTone` | The band's tone. Default `default` |

### The area

Everything is in **metres**, `[x, y]`, x to the east and y to the north, from any origin near the business. About 500 m each way is enough for walks up to six or seven minutes; the outer third thins out into the page.

- `streets`: `{ line, width? }`, the middle line and the metres across (default 10). **Streets that meet must share the point where they meet**, or the walk can't turn from one into the other.
- `buildings`: `{ footprint, height }`, the outline corner by corner, no holes. Leave the business's own out.
- `water`, `greens`, `squares`: outlines. `trees`: single points.

Pass `area`, `business` and `places` as constants (module scope or memoised): a new object on each render rebuilds the model.

### The walk: found on the streets, not given

`findWalk` steps from the front door to the nearest street, takes the shortest way along the street lines (Dijkstra over the points streets share) and steps in at the other door. Found rather than given as points, because it needs nothing extra per place, it can't cut through a block the streets go round, and its length is real: `npm run check` holds each example walk against the minutes shown, at 80 m a minute, and checks that no metre of it is inside a building. It knows only the streets you give it: add a footpath as a narrow street if people use it. `findWalk` and `walkLength` are exported, so an app can run the same check on its own data.

## A client's real area

The example is made up. A client's real streets can come in three ways; **the second and third are untested here**.

1. **By hand.** Trace the main streets and the blocks from a survey, a site plan or the architect's model. Forty streets and a few hundred boxes read as a neighbourhood.
2. **From OpenStreetMap (untested).** Export the area once (the site's Export, or an Overpass query for `highway`, `building`, `natural=water`, `leisure=park` in a box of about 1 km), convert it, and commit the result as a data file; never query it from the page. In the export, streets that cross share a node, which is the shared point the walk needs. Buildings often have no `height`; use `building:levels` × 3.2 m, and 10 m when that's missing too. The data is under the ODbL: **the page must show "© OpenStreetMap contributors"**, linked to openstreetmap.org/copyright. Pass it as `credit`:

   ```tsx
   credit={<TextLink href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</TextLink>}
   ```

3. **From the city's open data (untested).** Many publish footprints with heights; check the licence and use `credit` the same way.

To turn longitude and latitude into metres round the business (untested; the usual flat approximation, within 1% at any latitude):

```ts
const toMetres = (lon: number, lat: number): [number, number] => [
  (lon - home.lon) * 111_320 * Math.cos((home.lat * Math.PI) / 180),
  (lat - home.lat) * 110_574,
];
```

Round to 0.1 m to keep the file small, but round shared points the same way so they still match.

## Behaviour

- **The list is the control: a radio group.** Exactly one place is always chosen, which is what a radio group says; six buttons would need `aria-pressed` and six tab stops. Native radios give one tab stop, arrow keys that choose, and "2 of 6" read out, with no key handling of our own. The chosen name is in full ink with a bar in the model's colour beside it.
- **Choosing** colours the building, draws the walk from the front door (0.8–1.3 s here, by length), names the place over its roof and eases the camera. Choosing again part-way starts the new walk from the door; it never jumps. A polite live region reads the place, its minutes and its text once.
- **Pointing** with a mouse at a name or a pin names that building and tints it. It never draws a walk, moves the camera or changes the detail.
- **Pins** on the model can be pressed too. They're a shortcut for mouse and touch, hidden from screen readers and not tab stops: the list does the same job.
- **Turning.** Drag sideways to turn the model up to 40° either way; let go and it glides to rest. Two 44px WMDS `IconButton`s turn it 20° a press (WCAG 2.5.7); at the end of the arc the model gives a little and comes back, and that it turns no further is read out.
- **Phones and tablets (below lg).** The model comes first and stays at the top of the screen while the list scrolls under it, so a choice and what it changes are seen together. Each detail opens under its own name. When the open detail above closes, the chosen name is held just below the model. A vertical swipe on the model scrolls the page; only a sideways one turns it.
- **Names** stay inside the frame and off each other at every turn; a pin steps aside when a name covers it.
- **Before 3D, without WebGL, without JavaScript.** An SVG of the same data through the same camera stands in the same place, so the change to 3D moves nothing. Without WebGL, choosing still works: the still shows the place and its walk, and the turn buttons stay out. Without JavaScript every place's detail is open, as a plain list. A lost WebGL context brings the still back until the context returns.
- **Lazy and on demand.** three is imported when the section is within half a screen, never in the first bundle. A frame is drawn only when something changes, none at rest and none off screen. Shadows are drawn once per theme. Pixel ratio capped at 2. Everything is disposed of on unmount, and React StrictMode's double mount is fine.
- **Measured** (Chrome on an M-series Mac, 1440 × 900, the example's 459 buildings): 16.7 ms a frame through a choice and a drag (60 fps, no frame over 20 ms); 18 draw calls and 15,407 triangles at rest view, at most 22 during a choice, 27 and 30,453 in the one frame that draws the shadows. The lazy chunk is three, 136 KB gzipped. The still adds about 25 KB gzipped to server-rendered HTML.

## Light and colour

The model is mixed from WMDS tokens at run time and repainted when the theme changes, so it follows the brand. White card on a pale ground, with one colour: the business in full, the chosen place in 62% of it, and the walk. In the dark theme it's the same model in the evening: a low warm sun, lamplit streets, a few lit windows, and the business glowing on the ground round it. Pick an `accent` that stands out in both; a very dark brand colour reads as black on the model's shaded sides.

## Motion

Motion (`motion/react`, the WMDS peer) moves everything; three only draws. The camera eases over 0.9 s (`0.45, 0, 0.15, 1`), colours over 0.3 s; the turn is a spring with no overshoot. **Reduced motion:** a choice changes everything at once with the walk fully drawn, the buttons turn the model at once, and a drag stops where it's let go. The markup is the same. Nothing moves on its own.

## Adapt it

The first item is the example the gallery's Copy prompt uses.

- **Your own neighbourhood:** replace `example-area.ts` with your streets and buildings in metres (above), then set each place's door and minutes, and check the walks with `walkLength`.
- **An office or a venue:** use the places guests ask about: the station, parking, lunch, the nearest hotel.
- **With pictures:** give every place a `picture` or none, so the detail keeps one shape.
- **Longer walks:** the camera moves back to fit them; past about eight minutes the buildings get small, so give those places minutes by car and leave them off the model.
- **Another language:** "On foot", "By car", "By public transport", "Directions", "Drag to turn" and the read-out sentences are in the component; translate them there.

## Spacing

Full width; Band `md` (48px top and bottom). Eyebrow → heading 12. Heading → model 24 on phones; heading → list 8 from lg, plus the names' own padding. Names 44px tall from lg, 56 below. List → rule → detail 16 / 24. In the detail 16 between parts, 32 between minutes. The model starts 32% in from the left and bleeds off the right edge; the turn buttons end on the page grid.

## WMDS

Checked against WMDS 0.6.2 (`npm run check`). Uses `Band`, `IconButton`, `TextLink`, `cn`. Motion 13 and `three` 0.187.0 (MIT) are already dependencies here; nothing new was added.

- **Check change:** a branch for this pattern within the Locations type (radios, still, live region, no canvas or turn buttons in the server render), the walk test on the example, and `three` allowed in this folder too, only as types or behind a dynamic import.
- **WMDS-GAP: no large-type single choice.** `RadioGroup` draws circles with text labels; a list of headings that is one choice, with a detail each, is hand-built here from native radios. Proposed: `RadioGroup variant="list"` with a `detail` per item.
- **WMDS-GAP: no 3D stage.** Second pattern to build its own renderer, on-demand frames, theme paint, lost-context and dispose handling (after Products — Turntable). Proposed: a `ModelStage` that owns those, with `three` (MIT, about 136 KB gzipped, loaded near the screen) as an optional peer.
- **WMDS-GAP: no turn glyph.** The turn buttons draw a small arrow in SVG (patterns can't import lucide). Proposed: export lucide's `RotateCcw` / `RotateCw` through WMDS.
- **WMDS-GAP: no quieter heading ink.** `text-muted` on heading type reads as body text here, so waiting names mix 62% of `--color-text-primary` into the page (4.9:1 in light, 7.0:1 in dark). Proposed: a `text-quiet` token for large type.
