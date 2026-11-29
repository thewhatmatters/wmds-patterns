# Locations — Ruled Rows

status: approved

After ESR Bespoke's "Visit us" (details.so, https://www.details.so/inspo/esrbespoke-03dcd3). Nothing copied but the structure: business-wide contact rows beside the heading, then one ruled row per location with its name, its address and lines in mono, and a picture with a sentence and what it offers.
**File:** `LocationsRuledRows.tsx` (copy it). **Example:** `example.tsx`, a made-up bakery with two Austin shops; the pictures are flat SVG shopfronts in WMDS chart colours (licence-free; use real photos of each place).

A heading on the left and, from column 7, a few labelled contact rows (orders, email, catering). Under them, each location on the page grid: its name (3 columns), then its address in mono, its hours, a live open/closed line, and its phone, email and directions (3 columns), then a 16:9 picture, a sentence about the place and a two-column list of what it offers (6 columns). On tablets the name and details sit side by side above the picture; on phones everything stacks.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { LocationsRuledRows } from "./LocationsRuledRows";

<LocationsRuledRows
  eyebrow="Visit"
  heading="Two shops, both baking from seven."
  contact={[{ label: "Orders", value: <TextLink href="tel:+15125550142">(512) 555-0142</TextLink> }]}
  places={[
    {
      name: "East Sixth",
      address: ["1104 E 6th St", "Austin, TX 78702"],
      phone: { dial: "+15125550142", show: "(512) 555-0142" },
      email: "east@example.com",
      directions: "https://maps.google.com/?q=…",
      hours: [{ days: [1, 2, 3, 4, 5], opens: "07:00", closes: "15:00" }, { days: [0, 6], opens: "08:00", closes: "14:00" }],
      hoursText: "Mon–Fri 7am–3pm · Sat–Sun 8am–2pm",
      timeZone: "America/Chicago",
      picture: <img src="/visit/east-sixth.jpg" alt="The East Sixth shopfront" />,
      about: "The first shop, and still the busiest on a Saturday.",
      offers: ["Weekend pre-orders", "Coffee and pastries"],
    },
  ]}
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2`, one short line |
| `eyebrow` | ReactNode | Optional: a short mono label over the heading |
| `contact` | array | Optional: 2–4 `{label, value}` rows for the whole business (value can be a WMDS `TextLink` to `tel:` or `mailto:`) |
| `places` | array | 1–4 locations: `name` (the `h3`), `address` (lines), optional `phone` (`dial` for `tel:`, `show` as written), `email`, `directions` (a maps link), `hours` (spans: `days` 0–6 with 0 = Sunday, `opens` / `closes` as "HH:MM"), `hoursText` (the hours as they should read), `timeZone` (IANA), `picture` (slot, 16:9), `about` (a sentence or two), optional `offers` (a short list) |
| `tone` | WMDS `BandTone`, default `default` | The band's tone |

## Behaviour

- **Open now:** each location works out its status from its own `hours` in its own `timeZone`, so a visitor in London sees whether the Austin shop is open in Austin. It reads "Open now · until 3pm", "Closed · opens 9am", "Closed · opens tomorrow 7am" or "Closed · opens Tue 8am", with a WMDS `Status` dot (success when open, neutral when closed) beside the words. It updates every minute.
- **First paint:** the server can't know the visitor's moment, so the status line is empty on the server and the first client render, and fills in after mount. Its line keeps its height (24px) so nothing below moves.
- **Hours spans** close on the same day; a span past midnight (a bar open until 2am) isn't supported yet. Write those hours in `hoursText` and split the span at midnight.
- **Each address is an `<address>`;** phone and email are `tel:` and `mailto:` WMDS `TextLink`s; the email can break before its "@" on narrow columns. "Directions" names its location for screen readers.
- **The picture** is content (`alt` in your slot), cropped 16:9.

## Motion

None. The open/closed line changes with the clock, without animation.

## Adapt it

- **Start from the real hours.** "Copy the Locations — Ruled Rows pattern for our two shops, with their real hours and a photo of each front." The live status is only as good as the hours you give it.
- One location works too: drop the contact rows if they'd repeat its lines.
- Keep `offers` to four short items; it's a glance, not a menu.

## Spacing

- Section: WMDS Band `md` (48px top and bottom). Heading to the first rule: 48px on phones, 64px from md. Each row 32px / 40px top and bottom inside its rules; 24px between stacked parts on phones and tablets.

## WMDS

Checked against WMDS 0.4.50 (`npm run check`). Uses `Band`, `Status`, `TextLink`.

- **WMDS-GAP: no opening-hours helper.** The open/closed logic (time zone, next opening, minute updates) lives in the pattern. A small WMDS `OpenStatus` (hours in, `Status` + words out) would let restaurant and shop patterns share it, with midnight-crossing spans handled once.
- **WMDS-GAP: no media tile.** The picture sits in a plain rounded box; the same WMDS media frame the other drafts need would serve here.
