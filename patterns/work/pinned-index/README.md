# Work — Pinned Index

status: approved

After Denormalized's work section (details.so, https://www.details.so/inspo/denormalized-e87fc4). Nothing copied but the structure: a short ruled index of project names over one large cover, pinned while the scroll moves down the index.
**File:** `WorkPinnedIndex.tsx` (copy it). **Example:** `example.tsx`, whose clients are made up and whose covers are flat SVG compositions in WMDS chart colours (licence-free; swap in real work).

A heading on the left, a ruled index of project names on the right, and under them the current project: its services and a one-line summary in the left margin, one large cover beside them. From desktop width the section pins for a screen and scrolling moves down the index; the next name fills with ink, left to right, as the current project's scroll runs out, so the index shows how far there is to go before the cover changes. On phones and tablets nothing pins: the index drops away and the projects are a plain list.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { WorkPinnedIndex } from "./WorkPinnedIndex";

<WorkPinnedIndex
  eyebrow="Selected work"
  heading="Small businesses, better found."
  projects={[
    {
      name: "Harbour Dental",
      services: "Brand identity, website",
      summary: "A calmer name, a new mark and a site where booking takes three taps.",
      href: "/work/harbour-dental",
      cover: <img src="/work/harbour-dental.jpg" alt="The Harbour Dental home page on a phone" />,
    },
    // …
  ]}
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2`, short, one or two lines (WMDS `type-display-3`) |
| `eyebrow` | ReactNode | Optional: a short mono label over the heading |
| `projects` | array | 3–6 projects, in the order shown: `name` (string, one to three words, one line), `services` (string, "Brand identity, website"), `summary` (one or two sentences), `cover` (slot: an `<img>`, a `<video>` or a composition, cropped to fill), optional `href` (the project's own page) |
| `linkLabel` | string, default "View the project" | The text of each project's link; its accessible name adds the project's name |
| `indexLabel` | string, default "Projects" | Names the index for screen readers |
| `anchorPrefix` | string, default "work" | Starts each project's address on the page: `#work-harbour-dental` |
| `tone` | WMDS `BandTone`, default `default` | The band's tone |

## Behaviour

- **The pin (from 1024px):** the section is one screen tall (`100svh`) and sticks to the top while its track scrolls: one screen plus 60svh for each project. With five projects that is four screens of scroll; keep to 3–6 projects so it never feels like a trap.
- **The index** is an ordered list of WMDS `TextLink`s, one per project. The current name is in ink and carries `aria-current`; names still to come sit at 62% of the text colour (4.9:1 on the band in light, 7:1 in dark), and names already passed go back to that rest colour.
- **Each name links to its project's place in the scroll** (a real `href`, made from its name: `#work-harbour-dental`), so the index works by keyboard, by click and from a shared link. Following one keeps focus on the name, so the next Tab carries on down the index and then to the shown project's link.
- **One project shows at a time** from desktop. The others stay in the page for screen readers (each has its `h3`, visually hidden at this width because the index already shows the name) but are `visibility: hidden`, so their links can't take focus.
- **Covers fill their frame** and are cropped (`object-cover` for an `<img>` or `<video>`); keep the subject near the middle. The frame takes whatever height the screen leaves under the index: about 16:10 at 1440 × 900, wider and shorter on a short laptop (643 × 294 at 1024 × 700).
- **Names stay on one line.** Keep them to about 24 characters; the index is the pattern, and a wrapped name breaks its rhythm.
- **Phones and tablets (< 1024px):** no pin and no index. Each project is its cover (4:3 on phones, 16:9 on tablets), then its name, services, summary and link, 48px apart.
- **Under a fixed page nav:** the pinned screen starts at the top of the viewport. With a fixed nav, change `lg:top-0` and `lg:h-svh` on the stage in your copy to clear it (for a 64px nav: `lg:top-16 lg:h-[calc(100svh-4rem)]`).

## Motion

Motion (motion.dev, `motion/react`, already a WMDS peer); no other library.

- **Scroll picks the project:** `useScroll` on the track, and each project gets an equal share.
- **The name's fill:** over the last 40% of a project's scroll, the next name's ink copy is revealed from the left with `clip-path`, driven straight from the scroll value (`useTransform`, no React re-render per frame). It is tied to the scroll, so it has no duration of its own and runs backwards when you scroll back.
- **The cover:** the new one fades in over the old in 300ms ease-out; the text beside it swaps in 200ms.
- **Reduced motion:** the section still pins, but there is no fill and no fade: the name turns to ink and the cover swaps in one step as the project changes.
- **No JavaScript / before hydration:** the first project shows, with the first name in ink.

## Knobs

- `scrollPerProject` (`"60svh"`): how much scroll each project gets. Less feels quicker; under 40svh the fill is hard to read.
- `fillShare` (`0.4`): the last part of a project's scroll during which the next name fills.
- WMDS `type-heading-1` (index names), `--text-display-3-size` (heading), `type-large` (summary), `type-eyebrow` (services).
- Rules use `border-border`; the cover's corners are `rounded-lg`.

## Adapt it

The first item is the example the gallery's Copy prompt uses.

- **Real covers:** pass an `<img>` or a muted, looping `<video>` per project (no controls); both are cropped to fill the frame.
- **No project pages yet:** leave `href` off and the link under the summary goes away.
- **Three projects:** nothing to change; the track shortens with the list.
- **A bigger index:** change `type-heading-1` on the rows to `type-display-3`, and check five names plus a cover still fit a 700px-tall screen.

## Spacing

Full width on the WMDS page grid. Pinned: 64 top and bottom inside the screen; heading row→project 32; index rows 8 above and below the name. Unpinned: section padding 48 top and bottom, heading→first project 40, project→project 48, cover→text 16.

## Grid

Heading on columns 1–4 and the index on 5–12; under them the services and summary on columns 1–3 and the cover on 5–12, so the cover starts on the same column as the index above it. Everything is a `grid-cols-subgrid` of the page columns. Below desktop every part spans the full width.

## WMDS

Built on **@thewhatmatters/wmds 0.4.48** (npm): `Band`, `TextLink`. Motion comes from `motion`, the WMDS peer. The check gains a rule for the new `Work` type (one `h2`, no `h1` or nav, projects as a list with an `h3` each, the index as an ordered list of in-page links). Checked against WMDS 0.6.2 (`npm run check`).

- **WMDS-GAP: `IndexList` can't show a current or part-filled row.** The ruled index should be WMDS `IndexList`, but `IndexList.Item` takes its `title` as a string and has no current state, so it can't mark the shown project or carry the scroll-driven fill. The pattern uses a plain ruled `<ol>` of WMDS `TextLink`s instead. Proposed: `IndexList.Item` `current` (sets `aria-current` and the ink colour) and a `progress` value (0–1, or a CSS variable) that fills the title, so scroll-linked and auto-advancing indexes can use the real component.
