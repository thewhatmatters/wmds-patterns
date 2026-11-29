# Work — Case Sheet

status: approved

After Anders Drage's case-study sheet (details.so, https://www.details.so/inspo/andersdrage-b63d98). Nothing copied but the structure: a project opens over the page as a full-window sheet that leads with one centred sentence about the outcome, then the facts, the pictures and a way on to the next project.
**File:** `WorkCaseSheet.tsx` (copy it). **Example:** `example.tsx`, whose clients and results are made up and whose pictures are flat SVG compositions in WMDS chart colours (licence-free; swap in real work).

A heading and intro, then the projects as a grid of covers (one across on phones, two on tablets, three on desktop), each with its name, year and services. Picking one opens its case in a WMDS `Dialog` (`size="full"`): the case in one or two sentences, centred; a ruled row of facts (services, client, role, timeline); the cover at 16:9; the results as figures; more pictures; then a link to the project's own page and the next case. The sheet's header counts where you are (`02 / 05`) and steps back and forward; ← and → do the same. Each case has its own address (`#case-oda-bakery`), so a shared link opens it.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { WorkCaseSheet } from "./WorkCaseSheet";

<WorkCaseSheet
  eyebrow="Selected work"
  heading="Small businesses, better found."
  projects={[
    {
      name: "Harbour Dental",
      services: "Brand identity, website",
      year: "2026",
      statement: "A calmer name, a new mark and a site where booking takes three taps.",
      facts: [{ label: "Client", value: "Harbour Dental, Galveston" }, { label: "Timeline", value: "Seven weeks" }],
      results: [{ value: "2×", label: "New-patient bookings" }],
      cover: <img src="/work/harbour-dental.jpg" alt="The Harbour Dental home page on a phone" />,
      gallery: [<img key="1" src="/work/harbour-dental-2.jpg" alt="The booking screen" />],
      href: "/work/harbour-dental",
    },
    // …
  ]}
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2`, one short line (WMDS `type-heading-1`) |
| `eyebrow` | ReactNode | Optional: a short mono label over the heading |
| `intro` | ReactNode | Optional: a sentence beside the heading (from column 7 on desktop) |
| `projects` | array | 3–9 projects, in the order shown and stepped through: `name` (one to three words), `services`, optional `year`, `cover` (slot, cropped to fill: 4:3 on the card, 16:9 in the sheet), `statement` (the case in one or two sentences), optional `facts` (2–3 `{label, value}`; Services is always first), `results` (2–3 `{value, label}`), `gallery` (slots, cropped 4:3; an odd last one runs full width at 16:9), `href` (the project's own page) |
| `openLabel` | string, default "Read the case" | The call under each card; the card's button is named "Read the case: Harbour Dental" |
| `linkLabel` | string, default "The full case study" | The sheet's link to `href`; its accessible name adds the project's name |
| `anchorPrefix` | string, default "case" | Starts each case's address: `#case-harbour-dental` |
| `tone` | WMDS `BandTone`, default `default` | The band's tone |

## Behaviour

- **The card** is one target: the project's name is the button inside its `h3`, and its hit area stretches over the cover and text. The focus ring goes round the whole card.
- **The sheet** is WMDS `Dialog` with `size="full"`: the window less a 24px margin (up to 90rem × 60rem), the whole screen on phones. It brings the scrim, the focus trap, scroll lock, Escape and the × close. Its title is the project's name (`h2`, named on the dialog).
- **Stepping:** previous and next in the header (named for the case they go to), the "Next case" link at the bottom, and ← → anywhere in the sheet. The ends join up, so the buttons are never disabled. A new case starts at the top of the sheet.
- **Focus on close** goes back to the card of the case you were reading, which may not be the one you opened.
- **Addresses:** opening a case replaces the address with `#case-<name>` (replaced, not pushed: Back still leaves the page, as before); closing clears it. Loading a page with that address opens the case.
- **Results** are a `dl`: a screen reader hears the label, then the figure; on screen the figure sits above its label.
- **Pictures in the sheet** are content (`alt` text in your slots); on the card the cover is decoration (`aria-hidden`), since the name says it.

## Motion

Motion (motion.dev, `motion/react`, already a WMDS peer); no other library.

- The sheet's own entrance and exit are WMDS Dialog's (fade and a small rise).
- **Stepping** slides the case out and the next one in from the side you're heading (32px, 220ms, a strong ease-out `cubic-bezier(.23, 1, .32, 1)`), transform and opacity only. With reduced motion it only cross-fades.
- **Hover** lifts the card's cover 2% (300ms, transform only); none with reduced motion.

## Adapt it

- **Write the statement first.** "Copy the Work — Case Sheet pattern for our selected work: five projects, each opening with one sentence on what changed for the client." The sentence is the pattern; if it doesn't read as an outcome, the sheet is only pictures.
- Keep 3–9 projects. One or two read better as a plain case list; more than nine wants a filtered index (Blog — Filtered Index).
- Link each case to its own page when it has one (`href`): the sheet is a preview, and a page is what search finds.
- For a fixed page nav, nothing changes: the sheet sits above it.

## Spacing

- Section: WMDS Band `md` (48px top and bottom). Heading to grid: 40px on phones, 64px from md. Cards: 40px apart in rows, the page gutter between columns.
- Sheet: a centred column up to 60rem, 48px between its parts (64px from md).

## WMDS

Checked against WMDS 0.4.50 (`npm run check`). Uses `Band`, `Dialog`, `IconButton`, `TextLink`.

- **WMDS-GAP: no arrow icons.** WMDS IconButton takes a Lucide icon, but patterns import only WMDS, React and Motion, so the arrows are a 16px inline SVG drawn in the pattern (as Footer — Over Image draws its social marks). WMDS could export the few glyphs patterns need (arrows, chevrons, external).
- **WMDS-GAP: Dialog's close returns focus to the opening trigger only.** After stepping, the pattern moves focus to the current case's card itself once the Dialog has closed. A `returnFocus` prop (or a ref) on `Dialog` would do it cleanly.
- **WMDS-GAP: a title-only Dialog header sits off-centre.** With a `title` and no `description`, the header's start (counter and title) is top-aligned while its end (step buttons and ×) is centred, so the title reads about 9px above the buttons. Seen on every title-only Dialog, not just this one; the fix belongs in WMDS's overlay header (centre the start when there's no description).
