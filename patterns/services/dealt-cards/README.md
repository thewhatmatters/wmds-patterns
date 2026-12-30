# Services — Dealt Cards

status: approved

After the services section on Eduard Bodak's site (details.so, https://www.details.so/inspo/eduardbodak-9b79fe). Nothing copied but the structure and the feel: a big sentence that names the services, over a card that turns in space as the next one arrives.
**File:** `ServicesDealtCards.tsx` (copy it). **Example:** `example.tsx`, a made-up signwriter (Tansy Lane Signs) and its five services. Its names, times and prices are example data.

One large sentence says what you do, and its key words are buttons. Under it is a hand of cards, one per service: one stands face up at reading size, the others are backs fanned behind and below it, partly out of sight. Press a word, use previous / next or the arrow keys, or throw the card, and the next one is dealt. The word for the card on show is in full ink; the rest of the sentence is quieter.

**No pictures needed.** The cards are the picture, so this is the services section for a business with 3 to 6 services and nothing to photograph yet. With a good picture of each service, use Services — Split Index.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { Button } from "@thewhatmatters/wmds";
import { ServicesDealtCards } from "./ServicesDealtCards";

<ServicesDealtCards
  sentence={["We paint ", { word: "shopfronts", service: "shopfronts" }, " and gild ", { word: "windows", service: "gilding" }, "."]}
  services={[
    {
      id: "gilding",
      name: "Window gilding",
      text: "Gold leaf laid on the inside of the glass, where nobody can scratch it. It catches the light all day.",
      includes: ["A drawing on your own window", "23½ carat leaf, by hand"],
      facts: [{ label: "Takes", value: "About 4 days" }, { label: "Price", value: "From £650" }],
      action: <Button role="primary" size="lg" render={<a href="/services/gilding" />}>Ask about gilding</Button>,
    },
    // 3–6 services
  ]}
/>
```

The app needs `motion` (the WMDS peer) installed.

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `sentence` | array | The section's heading. Plain words are strings; a key word is `{ word, service }`, where `service` is the id of the card it deals. Two words may deal the same card, and both light up. Name every service. Up to about 12 words keeps to two lines at 1440 |
| `services` | array | 3–6: `id`, `name` (one to four words), `text` (two short sentences), and optionally `includes` (3–4 short lines), `facts` (one or two: how long, how much) and `action` (one WMDS `Button` or `TextLink`). Leave any of them out and the card closes up; every card is as tall as the tallest |
| `eyebrow` | ReactNode | Optional: a short label above the sentence |
| `back` | slot, optional | The picture on every card's back. Default: a sunburst drawn in the file. Decoration only; make it the same either way up |
| `as` | `"h1"`, `"h2"` (default), `"h3"` | The sentence's heading level. The card names are one below it |
| `start` | number, default 0 | Which card is dealt first |
| `anchorPrefix` | string, default `"service"` | A link to `#service-gilding` deals that card, on load or later. Dealing a card doesn't change the address |
| `tone` | WMDS Band tone, default `"inverse"` | The ground |

## How it differs from Services — Flip Cards

Flip Cards (an unapproved draft on `services/flip-cards`) also has cards that turn. The two do different jobs:

| | Flip Cards | Dealt Cards |
|---|---|---|
| On show | All the cards, in a row | One card, at reading size |
| A turn means | The same card shows its other side | Another card takes its place |
| The back of a card | Holds the words | Is only a card back, never words |
| What moves it | Pointing at it | A word in the sentence, a throw, previous / next |
| Pictures | One per service | None |

## Motion

All of it is Motion (`motion/react`). One value, `place`, says how far round the hand has turned, counted in cards, and each card works out its own pose from it. So a press, a throw and a catch are one thing, and any of them can take over from any other.

- **The way there:** the leaving card swings out to its side, tips back and turns over, then drops into the fan. The new one makes the same trip backwards on the other side. They cross half way, when both are side on and beside each other: that is the one moment they change places front to back, so neither passes through the other.
- **Why an arc:** a straight slide would push one card through the other. An arc gives each its own side, and it's how a hand turns a card over.
- **How far it lifts:** 70px toward you at the top of the arc, 46px in the hand. Enough for the perspective and the shadow to show it left the table, not so much that the words swell.
- **The turn:** a stiff card. Real perspective (1500px), one light from above left that shades face and back as they turn, a cut edge 3px thick, seen side on. The back is a separate face, so it never shows the words in reverse.
- **The shadow:** close and dark on the table; as the card lifts it goes wide, soft and pale, and it narrows as the card turns.
- **The spring:** lands in about 0.7 seconds with a slight settle (`dealSpring`). A far card takes 0.1 longer per step, and the cards in between stay low as backs. Choose another word half way and a card already on its way up is carried over the top and down the other side; nothing turns back or jumps.
- **Throwing:** left brings the next card, right the previous, the way you'd turn a page. The throw's own speed goes into the spring, and a card held by its foot twists the other way from one held by its head. A throw is always one card, however hard. A small nudge comes back. The hand is a ring: after the last comes the first, joined out of sight below the section.
- **Catching:** press a moving card and it stops there. Let go and it carries on.
- **At rest:** the top card leans up to 3.5° toward a mouse, and lies flat over its words so they're easy to read. A back lifts a little when pointed at. With the pointer still, nothing runs.
- **Arrival:** once, as the section scrolls in, the hand rises and the first card is dealt. If keyboard focus gets there first, as it can in a low window, the card is dealt at once, so Tab finds its button.
- **Reduced motion:** a 0.2 second cross-fade between faces. No turn, lean, lift or arrival. A sideways swipe still works.

## Behaviour

- **Words, not throws, first.** Every card can be reached with the words, previous / next (WMDS `IconButton`), or the left and right arrow keys while focus is on any of them. Focus stays where it was.
- **Text on the card can be selected** with a mouse: pressing on the text, the list and the facts selects; everywhere else on the card, the name included, takes hold of it. On touch a sideways swipe throws from anywhere on the card; a tap on the button still opens it.
- **Up and down always scrolls the page** on touch.
- **Screen readers** get the sentence as a heading, a list with one item per service, the words as buttons that say which is pressed, and the new card announced once it lands ("Murals, 2 of 5"). A turned card is only its name: its face is hidden and its button can't be tabbed to. Backs are decoration.
- **Without JavaScript** every service is a plain card in a grid, buttons working.
- **All cards share the tallest one's height,** so nothing under the section moves.
- **With four services** three cards show at rest: the fourth is the far side of the ring, below the edge.

## Not tested yet

Checked in Playwright: Chromium and WebKit, touch emulated in Chromium. A real phone still has to prove the feel of a throw under a thumb, a throw that starts near the screen's edge (iOS uses that for Back), and smoothness on an older phone. Also not tested: Firefox, a screen reader by ear, and right-to-left pages.

## Knobs

In the file:

- `dealt` and `passed`: the arc, at 0, ½, 1, 2 and 3 cards from the top. Keep the first and last columns.
- `dealSpring`, `settleSpring`: how long it takes to land, and how much it settles.
- `lean`, `nudgeUp`: the lean toward the pointer and the lift of a back.
- `slop`, `flick`: when a press becomes a drag, and a drag a throw.
- `light`: where the light is.

## Adapt it

The first item is the example the gallery's Copy prompt uses.

- **Your own trade:** "Copy the Services — Dealt Cards pattern for my business: one sentence that names all my services, and a card for each with two short sentences, three things it includes, how long it takes, what it costs and a button to ask about it."
- **Trades it suits:** electricians, bookkeepers, translators, piano tuners, tutors, solicitors, cleaners, garden designers: a few clear services, and work that is hard to photograph.
- **Your own back:** pass an SVG or image that fills the card to `back`. A repeating pattern or one centred mark works; words don't.
- **Quieter ground:** `tone="default"` puts the hand on the page colour, in light and dark. White cards stand off it less.
- **No prices:** leave `facts` out, or keep only how long it takes.
- **More than six services:** group them, or use Services — Split Index.

## Spacing

Full width; Band `md` spacing (48 top and bottom); eyebrow→sentence 12; sentence→card 48 on phones, 56 from md (24 / 32 and the grid's own gap); card at most 400 wide and at least 432 / 480 tall, padding 24 / 32; name→text 12; text→list 20; facts→button 20; card→buttons about 56, inside the fan.

## WMDS

Built on **@thewhatmatters/wmds 0.6.2** (npm): `Band`, `Card` (`tone="light"`, `variant="outlined"`, `padding="bare"`), `IconButton`; the example adds `Button`. Motion **13.5.1** (the WMDS peer). No other library. Checked with `npm run check`.

- **Ground:** `inverse`, the brand's dark surface, in light and dark alike. White cards need something to stand off. The quieter words are 64% of the section's ink: 6.9:1 on `inverse`, 5.3:1 and 7.4:1 on `default` (light, dark), 4.8:1 and 3.1:1 on `field`. The last passes only because the type is large.
- **WMDS-GAP: no word-in-a-sentence button.** `Button` and `TextLink` bring their own size, weight and colour, so the key words are plain `<button>`s with the WMDS focus ring and a 44px target. Proposed: a `TextButton` that inherits its type.
- **WMDS-GAP: no two-sided or liftable card.** `Card` has no back, thickness or raised state, so the pattern adds the back, the edge and both shadows. Proposed: a `Card` `elevation` (resting, raised).
- **WMDS-GAP: no light surface token that stays light.** `Card tone="light"` stays white in dark mode, but nothing names that white, so the back and edge say `white`. Proposed: `--color-surface-light`.
