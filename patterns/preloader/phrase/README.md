# Preloader — Phrase

status: approved

After Santalarch's opening screen (details.so, https://www.details.so/inspo/santalarch-3bb4bd): a short sentence that arrives a few words at a time across one line, a small "Loading 51%" label, then the screen lifts away to the page. Only the idea is taken; the words, the type and the timing are ours.
**File:** `PreloaderPhrase.tsx` (copy it). **Example:** `example.tsx`, a web studio's first screen under the opening, with a "Replay the opening" button (example only).

It is an opening, not a loading bar, so it is built to be short and honest:

- **Real count.** The count follows the time the phrases take and holds at 99% until the page has really loaded (`window.load`); it never holds longer than `maxMs` (2.5s) after the phrases end. It then shows 100% for a quarter of a second and lifts.
- **Once per session.** The first page of a browser session shows it; later pages and return visits within the session don't (a `sessionStorage` flag, set when the opening ends).
- **Never in the way.** With reduced motion it doesn't show at all. Without JavaScript it's hidden by a `<noscript>` style, and the page is plain HTML underneath. The whole thing, phrases and lift, takes about 3 seconds, under the WCAG 2.2.2 limit for moving content.

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { PreloaderPhrase } from "./PreloaderPhrase";

// In the root layout (or the home page) around the page content:
<PreloaderPhrase phrases={[["We make websites", "for crews", "that show up"], ["Ready", "when you are"]]}>
  {children}
</PreloaderPhrase>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `phrases` | string[][] | One to three phrases; each is 2–5 short parts that arrive one after another across a line (on phones they wrap and sit left). Plain strings, not slots |
| `children` | ReactNode | The page. It is in the HTML from the first byte, so search and no-JS visitors get it; it is `inert` while the screen is up |
| `label` | string | The small label beside the count. Default "Loading" |
| `phraseMs` | number | How long each phrase stays. Default 1100 |
| `maxMs` | number | The longest it waits for the page after the phrases end. Default 2500 |
| `storageKey` | string | The sessionStorage key. Default `wmds-preloader` |

## Behaviour

- **The screen** is `role="status"` with the word "Loading" for screen readers; the words and the count are `aria-hidden`. The page behind is `inert` (no focus, no clicks) and the document can't scroll while the screen is up; both come back as the lift starts.
- **Returning visitors in the same session:** the server renders the screen (so a first visit never flashes the page), so a return visit can see it for a frame before it is taken away without a lift. If that frame matters, render the pattern only on the home page.
- **Replay:** clear `sessionStorage` (the example's button does) and reload.

## Motion

Motion (motion.dev, `motion/react`, already a WMDS peer); no other library. Each part rises 10px and fades in (450ms, strong ease-out) 140ms after the one before; the phrase fades out (200ms) before the next; the screen lifts off the top over 700ms with an ease-in-out curve (`transform` and `opacity` only). With reduced motion none of it runs.

## Adapt it

- **A studio's opening.** "Copy the Preloader — Phrase pattern: two phrases of three parts, 'Websites' then 'for crews that show up', and 'Ready when you are'." Write phrases a visitor can read in a second each.
- Keep it to the home page, or the first page of a session; never over a tool or a checkout.
- Don't lengthen it. If the page loads fast, the screen still plays its phrases (about 2.5 seconds); shorten `phraseMs` or use one phrase for a brisker opening.

## Spacing

- The phrase row sits on the page grid, centred in the screen at mid-height; the count sits 32px above the bottom edge (48px from md), aligned with the grid's left edge.

## WMDS

Checked against WMDS 0.4.54 (`npm run check`). Uses the page grid, type styles and tokens; the pattern has no WMDS component to reach for, which is right for a screen that is not part of the page.

- **WMDS-GAP: none for this pattern.** A WMDS `PageTransition`/`Preloader` part would help when more than one pattern needs the same cover, lift and session logic.
