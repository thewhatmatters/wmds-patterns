# Work — Globe

status: approved

After Seasats' "Mission after mission" section (details.so, https://details.so/inspo/seasats-b51c6c): a heading and a short lead at the top start; below, a large globe cropped at its foot so only its upper cap shows. The visitor turns it to find where the work is: projects sit on it as markers, a journey is drawn as a dotted route, pointing at a marker shows a small callout, and choosing one turns the globe to the place, moves it aside and opens the case in a sheet from the end side. Nothing copied but the structure and the feel: no code, textures, pictures or copy. The globe is drawn from public-domain Natural Earth land in the section's own two colours, not a satellite photo.
**File:** `WorkGlobe.tsx` (copy it) and `world-land.ts` (the land outline, loaded with the 3D). **Example:** `example.tsx`, Soundline, a made-up hydrographic survey firm with eight surveys on four continents and one cable route from Portugal to Brazil. Clients, people and figures are invented; the pictures are depth-contour plates drawn in code in WMDS chart colours. The poster in `gallery/public/examples/globe/` is a render of the same globe.

A WMDS `Band` in the `inverse` tone (the brand's deep surface, in both themes): eyebrow, heading and lead at the top start, the globe under them (from lg the header sits over the globe's empty corner), cropped by a horizon line. Under the line, the filter (WMDS `SegmentedControl`, All plus categories with counts) and the turn buttons, then the list of every project (title, place, year) in one, two or three columns. On phones the same order: a cropped cap of the globe above the filter and a ruled list.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

Light and dark look the same on purpose: the section is the brand's inverse surface in both themes, so the globe always has a deep ground. The sheet follows the theme.

## Use it

```tsx
import { WorkGlobe } from "./WorkGlobe";

<WorkGlobe
  eyebrow="Soundline Hydrographic"
  heading="Every coast we've measured."
  intro="Thirty years of charting the seabed for ports, cables and wind farms."
  categories={[{ id: "coastal", label: "Coastal" }, { id: "offshore", label: "Offshore" }, { id: "cables", label: "Cables" }]}
  projects={[
    {
      id: "atlantic-cable",
      title: "Atlantic cable route",
      summary: "A 5,600 km route survey for a subsea data cable, Portugal to Brazil.",
      category: "cables",
      year: "2024",
      place: "Sesimbra, Portugal to Fortaleza, Brazil",
      lat: 38.44,
      lng: -9.1,
      route: [[38.44, -9.1], [32.4, -17.6], [16.4, -25.6], [-3.72, -38.52]],
      thumbnail: <img src="/work/cable-thumb.webp" alt="" />,
      picture: <img src="/work/cable.webp" alt="Multibeam image of the shelf break off Madeira" />,
      facts: [{ label: "Client", value: "Meridia Subsea" }, { label: "Duration", value: "Eleven weeks at sea" }],
      body: <p>A new data cable needed a route that stays off rock…</p>,
      figures: [{ value: "5,600 km", label: "Route surveyed" }, { value: "2", label: "Reroutes found at sea" }],
      quote: { text: "Their reroute saved us a burial campaign.", by: "Inês Faria, Meridia Subsea" },
      link: { href: "/work/atlantic-cable", label: "Read the route report" },
    },
    // 6–9 projects
  ]}
  poster="/work/globe-poster.webp"
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2` (WMDS `type-display-3`, as Work — Pinned Index) |
| `eyebrow` | ReactNode | Optional: a short label above the heading |
| `intro` | ReactNode | Optional: a sentence or two under the heading (`type-lead`); say the globe turns and the list works too |
| `projects` | array | 6–9 reads best, in the list's order (below) |
| `projects[].id` | string | Stable id: the project's address `#work-<id>` (a shared link opens it) |
| `projects[].title` | string | Short: the list's `h3`, the marker's name and the sheet's title |
| `projects[].summary` | string | One line: the callout's text |
| `projects[].category` | string | The id of one of `categories` |
| `projects[].year`, `place` | string | Shown in the list, the callout, the sheet and the marker's name |
| `projects[].lat`, `lng` | number | Where, in degrees (north and east positive) |
| `projects[].route` | `[lat, lng][]` | Optional: a journey or line, drawn as dotted great-circle arcs from point to point; fades with its project's filter |
| `projects[].thumbnail` | ReactNode | The callout's round picture (decoration, cropped to a circle) |
| `projects[].picture` | ReactNode | The sheet's picture, with its own alt text, cropped 4:3 |
| `projects[].facts` | `{ label, value }[]` | Optional: 2–4 facts, a WMDS `DescriptionList` |
| `projects[].body` | ReactNode | The case: a paragraph or two |
| `projects[].figures` | `{ value, label }[]` | Optional: two WMDS `Stat`s |
| `projects[].quote` | `{ text, by }` | Optional: a quote and who said it |
| `projects[].link` | `{ href, label }` | Optional: the project's own page; `label` says where it goes |
| `categories` | `{ id, label }[]` | Two to four filter options after "All" |
| `allLabel` | string | Default "All" |
| `listLabel` | string | The list's label, default "Every project" |
| `poster` | string | A render of the globe from the resting view (below) |
| `posterAlt` | string | The poster's alt text |
| `view` | `{ lat, lng }` | The resting view: the longitude facing you and the latitude at the cap's centre. Default 30° N, 10° E |
| `anchorPrefix` | string | Default "work": `#work-atlantic-cable` |

### How a client supplies projects

Projects are plain data: copy `example.tsx`, replace the array. Get `lat` / `lng` from any map (right-click → coordinates); for an offshore job use a point at sea, so the marker doesn't sit on a city. A route is the stops in order; the globe draws the shortest path between each pair, lifted a little off the surface, so give a stop wherever the real line turns (a cable's landing, a repeater, a port of call). Pick `view` so the resting cap shows where most of the work is.

### The poster

The poster is the same globe at the resting view, square, transparent around the sphere, about 1400px (WebP, ~90 KB). Open the section with reduced motion, wait for it to load, and screenshot the sphere's box (`[data-slot="stage"] .aspect-square`) with the stage made tall enough to show the whole sphere and the markers hidden; the example's poster was made that way with Playwright (`omitBackground`), then `ffmpeg -c:v libwebp -pix_fmt yuva420p`. Re-render it when the brand's surface colour or the resting view changes.

## Behaviour

- **The globe is the content.** It answers "where have you worked?" and the visitor turns it to find out. Nothing else moves: no auto-spin beyond one short settle on arrival (it comes to rest from 14° east), no stars, no glow, no float.
- **Turning.** Dragging sideways turns it freely; dragging up and down with a mouse or pen tilts it, within ±78° so a pole never flips over. On release the pointer's speed carries into a Motion spring that settles. On touch the globe is `touch-action: pan-y`: a sideways drag turns it, an up-and-down one scrolls the page.
- **One press, no drag (WCAG 2.5.7).** Two WMDS `IconButton`s (44px), "Turn the globe left / right", turn it 30°; choosing a project anywhere turns the globe to it.
- **Markers** are real buttons over the canvas (44px targets, a 12px dot ringed in the ground's colour, a focus ring), named "Wadden channel watch, Harlingen, Netherlands, 2026" and placed by the globe every frame. Behind the globe or below the horizon they're hidden and leave the tab order; near the edge they fade. Their order follows the list's.
- **Callout.** Pointing at a marker or focusing it (or a row in the list) shows a WMDS `Card` in the light tone beside it: the round thumbnail, place and year, title and the one line. It's decoration (`aria-hidden`; the marker carries the name) and holds no button; it sits on the side with room, never over the marker, and hides while dragging.
- **Filter.** WMDS `SegmentedControl` with counts. Other projects' markers and routes fade out (200ms), leave the tab order and drop from the list; a polite live region says "2 projects in Cables".
- **Opening a project** (a marker, a row, or a shared link): the globe springs (about 700ms) to bring the place to the middle of the visible cap, from lg the stage slides toward the start so the globe sits centred in the room the sheet leaves, and the case opens in a WMDS `Sheet` from the end side (`size="lg"`, full screen on phones). Opened from a row below the fold, the page first jumps (no scroll animation: the sheet's scroll lock would cut it) so the whole stage is in view. Inside: category badge, year and place, the picture, facts (`DescriptionList`), the body, two `Stat`s, a quote and an outline `Button` to the project's page. Previous / next in the sheet's header step through the projects the filter shows and turn the globe behind it.
- **Focus.** The Sheet moves focus in, traps it, makes the page inert and closes on Escape or ×. On close, focus goes to the marker of the project on screen (if it was opened from a marker and the marker is visible) or its list row, even after stepping.
- **Without the globe.** The list of every project (title, place, year; each a button in an `h3` that opens the same sheet) is the keyboard and screen-reader route; the canvas is `aria-hidden`. Before three has loaded, without WebGL (or after a lost context) and without JavaScript, the poster fills the sphere's box with alt text, in the same place and size, the turn buttons and markers stay out, and the list and sheet work as usual.
- **Lazy and on demand.** three and the land are imported when the stage is within half a screen of the viewport, never in the first bundle. A frame is drawn only when the turn, tilt, a route's fade, the size or the theme changes, and none while the stage is off screen. Pixel ratio capped at 2. The map texture is 4096 × 2048 when the sphere is over 1300 device pixels wide (1440 on a 2× screen), 2048 × 1024 otherwise. Everything is disposed of on unmount; a fresh canvas each mount (StrictMode's double mount is fine).
- **Measured** (Vite production build of the example): the lazy chunks are three (`three.module`, 187 KB gzipped) and the land (`world-land`, 30.6 KB gzipped); the first bundle has no three in it. The globe is 25,280 triangles (a 160 × 80 sphere) plus a 2-triangle halo and one point list per route: 3 draw calls in the example.

## The globe's look

Every colour is read at runtime from the section's tokens (`--color-background-body` and `--color-text-primary` inside the inverse band) and drawn as values between them, so the globe follows a brand kit and redraws when the theme changes: sea 10% of the way from the ground to the ink, the shallows along every coast 20% (a soft blur), land 34%, a soft light along the coasts and a crisp rim at 62%, and a faint graticule every 15°. The sphere is lit softly from the upper start (a wrapped light that never goes black or blows out), darkens towards its edge, and has a thin edge of the ink where it turns away, plus a hairline halo outside it. Routes and markers are the ink itself.

Contrast, measured on the example (WMDS navy `#011272`, white ink; the same in both themes): marker dot to sea 12:1 and to land 5:1 at the brightest lit point (12.5:1 and 5.7:1 unlit), and its 3px ring in the ground colour (9:1 against land) keeps it apart from both; route dots to sea 12:1; the sea itself only 1.3:1 to the ground, so the sphere's edge is held by its shading and a hairline halo; the callout is a light Card (WMDS text tokens, AA); "Drag to turn" and the list's muted text on the ground 8.7:1.

**Restyle the globe:** change the mixes in `readPalette` (sea, shelf, land, coast, route), the light in the sphere's shader (`light`, the `0.6 + 0.48 * smoothstep(…)` wrap and the `0.28` edge darkening), or the map's layers in `paintMap` (shallows, graticule, coast light). Keep the land at least a third of the way to the ink, or it reads as pale-on-pale.

## Motion

Motion (`motion/react`, the WMDS peer) moves everything; three only draws.

- **Turn and tilt** are Motion values. A drag sets them; the release hands the pointer's speed to a spring (stiffness 60, damping 20 for the turn). Opening a project springs both to the place (0.7s, no bounce); the turn buttons spring 30° in 0.5s; the arrival settle is 1.1s.
- **The stage's shift** while a sheet is open is a 0.7s spring; it comes back in 0.6s.
- **Filter** fades markers and routes in 200ms (ease-out `0.23, 1, 0.32, 1`); the callout fades in 150ms.
- **Reduced motion:** dragging still turns the globe (the visitor asked for it) but stops where the pointer lets go; no arrival settle; opening a project, stepping and the turn buttons jump; the stage's shift is instant; the Sheet fades without travel (WMDS). The markup is the same.

## Adapt it

The first item is the example the gallery's Copy prompt uses.

- **Your own projects and places:** replace the projects array with the client's work (6–9, each with a real place, year and one line), add a route only where there is a real journey or line, and re-render the poster from the new resting view.
- **No routes:** leave `route` out everywhere; the globe is markers only.
- **A different ground:** the band is `inverse`; for a brand whose inverse surface is pale, set `--color-brand-surface` in the brand kit rather than changing the tone, or the globe loses its ground.
- **Fewer than six projects:** consider Work — Case Sheet instead; a globe with three markers is mostly sea.
- **Many projects in one region:** zoom isn't built in; markers closer than about 44px overlap. Use the list, or a regional map.

**Tested:** Chrome at 1440, 1280 × 720, 1024, 768 and 390, light and dark, reduced motion, keyboard only, touch emulation, WebGL disabled, a forced lost context, and once in Playwright WebKit. **Not tested:** a real phone or tablet (touch was emulated), Firefox, Safari on macOS (only Playwright's WebKit), and a screen reader (names, roles and the live region were checked in code and the DOM, not with VoiceOver or NVDA).

## Spacing

Full width; Band `md` (48px top and bottom). Eyebrow → heading 12; heading → lead 16. Header → stage 32 below lg; from lg the header sits over the stage's top start. Stage: from lg the screen's height less 4rem (38–50rem), 30rem on tablets, up to 22rem on phones. Horizon → filter row 24; filter row gaps 24 / 16; filter → list label 40 / 48; label → rows 16; rows 56 tall at least. Sheet: 32 between parts.

## WMDS

Checked against WMDS 0.6.2 (`npm run check`; drafted on 0.4.54, and the light, dark and phone screenshots are pixel-identical on 0.6.2). Uses `Band`, `Badge`, `Button`, `Card`, `DescriptionList`, `IconButton`, `SegmentedControl`, `Sheet`, `Stat`, `cn`. Motion 13; three 0.187.0 (already a dependency, from Products — Turntable).

- **Data added:** `world-land.ts`, Natural Earth 1:50m land (public domain, naturalearthdata.com) from the `world-atlas` 2.0.2 build (ISC, Mike Bostock), simplified to 0.06°, small islands dropped, quantised to 0.02°: 85 KB, 30.6 KB gzipped, loaded only with the 3D. No new package: the conversion was a one-off script, and the file says how to read it.
- **Check change:** `three` is allowed in `work/globe` too, as in `products/turntable`, and only as types or behind a dynamic import.
- **WMDS-GAP: no map marker.** Each marker is a hand-built button (44px, dot, ring, focus ring) placed over the canvas. Proposed: a `MapMarker` (a positioned `IconButton` variant with a dot and a selected state).
- **WMDS-GAP: no hovercard anchored to a point.** `Tooltip` is for short labels and anchors to its trigger's box; the callout is a `Card` placed by the globe each frame. Proposed: a `Hovercard` with a virtual anchor (x, y).
- **WMDS-GAP: Sheet returns focus only to its own `Sheet.Trigger`.** The pattern focuses the current project's marker or row itself after closing. A `returnFocus` ref on `Sheet` would do it cleanly (the same gap as Dialog in Work — Case Sheet).
- **WMDS-GAP: Sheet's title is header-sized.** The case's title sits in the sheet's header at the header's size, beside previous / next; the reference sets it large above the picture. A `titleSize` (or a body title slot that still names the dialog) would allow it.
- **WMDS-GAP: no turn or arrow glyphs** (as in Products — Turntable and Work — Case Sheet): small inline SVGs here.
- **WMDS dependency proposal** (as in Products — Turntable): `three` as an optional peer of a WMDS 3D stage would let this globe and the turntable share one tested renderer, poster fallback and disposal, rather than per-pattern copies.
