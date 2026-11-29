# Not Found — Particles

status: approved

After Infracorp's 404 (details.so, https://www.details.so/inspo/infracorp-c06328, live at infracorp.global): the big "404" is a cloud of fine dots that the pointer pushes aside. Only the idea is taken; it is rebuilt as a plain 2D canvas in our own type, with real words, one way home and a few useful pages under it.
**File:** `NotFoundParticles.tsx` (copy it). **Example:** `example.tsx`, the 404 of a made-up painting crew's site.

The page's numerals are drawn in about 5,000 dots sampled from the display type's own glyphs, so they always match the site's heading face. When the page opens the dots gather into the numerals (about a second). Moving the pointer over them pushes them aside and they spring back; a tap on a phone scatters them. Under the numerals: the h1 (what happened), a sentence, the action row and an optional line of links.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
// app/not-found.tsx (Next.js)
import { Button, TextLink } from "@thewhatmatters/wmds";
import { NotFoundParticles } from "@/components/NotFoundParticles";

export default function NotFound() {
  return (
    <NotFoundParticles
      heading="We can't find that page"
      message="The link may be old, or the page may have moved. Here's the way back."
      actions={<Button size="lg" render={<a href="/" />}>Back to home</Button>}
      links={<><TextLink href="/services">Services</TextLink><TextLink href="/work">Recent work</TextLink></>}
    />
  );
}
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The page's `h1`: what happened, in a line |
| `message` | ReactNode | One or two sentences: why, and what to do |
| `actions` | ReactNode | The whole action row, usually one WMDS `Button` home |
| `links` | ReactNode | Optional: a few useful pages as WMDS `TextLink`s (give each a 44px tap area: `inline-block -my-1 py-1`) |
| `code` | string | The numerals. Default `"404"`; "500" works too |
| `tone` | WMDS `BandTone`, default `default` | The band's tone |

## Behaviour

- **Semantics:** the h1 is the heading; the canvas and the numerals text are `aria-hidden` (a screen reader hears "We can't find that page", not "four oh four"). There is no second nav: the optional links are a plain row.
- **Without JavaScript or canvas** the numerals show as plain display text in the same place and size; nothing else changes.
- **Pointer:** a mouse parts the dots within about 40% of the numerals' height; a touch or tap scatters them harder for a moment. Both spring back.
- **Nothing moves on its own** once the dots have gathered: the animation loop stops when they settle and wakes only for the pointer. No timers, no play or pause to need.

## Motion

No library. A canvas 2D loop: each dot is pulled home by a spring (0.045) and pushed out by the pointer; damping 0.86; the loop sleeps when every dot is within 0.3px of home and almost still. About 5,000 dots on desktop (more on phones, where the rows are closer); spacing is set from the numerals' height (about 90 rows) and capped at 16,000 dots, so a huge screen gets wider spacing, not a heavier loop. With reduced motion the dots are drawn in place: no gathering and no pointer response.

## Adapt it

- **Our own words:** "Copy the Not Found — Particles pattern as `app/not-found.tsx`. Heading: [what happened, in our voice]. One action home, and links to our three most visited pages."
- Keep the words plain and the way home obvious: the dots are the decoration, the button is the page.
- Use it only when the brand can be a little playful; for a serious product keep a quiet 404.

## Spacing

- Section: WMDS Band `md` plus 32px (phones) / 64px (md up) of padding above and below the stack. Numerals to heading 32px (48px from md); heading to message 16px; message to actions 32px; actions to links 24px.

## WMDS

Checked against WMDS 0.4.54 (`npm run check`). Uses `Band`; the example uses `Button` and `TextLink`.

- **WMDS-GAP: no not-found page part.** A WMDS `NotFound` (the numerals slot, heading, message, actions) would give every site the same landmarks; until then this pattern is the starting point.
