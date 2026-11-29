# Testimonial — Portrait Stepper

status: approved

After Titan's "Why our clients choose Titan" (details.so, https://www.details.so/inspo/titan-4e28f7). Nothing copied but the structure: one client at a time, a short headline quote over the longer story and a byline, beside a large portrait, with marks and arrows to step through. Titan's runs on a timer; this one never moves on its own.
**File:** `TestimonialPortraitStepper.tsx` (copy it). **Example:** `example.tsx`, three made-up home-services clients; the portraits are flat SVG figures in WMDS chart colours (licence-free; use real photos of each client).

A centred heading (left on phones) with an optional action under it. Below, the current story: the headline quote in heading type, the longer quote in reading type, the name and role, and at the foot of the column a row of marks (the current one long and solid) and previous / next. The portrait sits on the right from desktop (columns 8–12, 4:5) and above the words on phones and tablets (4:3 on phones).

| Light | Dark | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { TestimonialPortraitStepper } from "./TestimonialPortraitStepper";

<TestimonialPortraitStepper
  heading="Why local crews choose us"
  action={<Button size="lg" role="outline" render={<a href="/work" />}>See the work</Button>}
  stories={[
    {
      headline: "The phone rings with the right jobs now",
      quote: "We used to get calls for work we don't do. Half the back-and-forth is gone.",
      name: "Dana Ruiz",
      role: "Owner, Bluebonnet Heating & Air",
      portrait: <img src="/clients/dana.jpg" alt="Dana Ruiz in the shop" />,
    },
    // …
  ]}
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2`, one short line |
| `action` | ReactNode | Optional: one action under the heading (WMDS `Button size="lg"`, outline) |
| `stories` | array | 2–6: `headline` (a short phrase from their words), `quote` (2–4 sentences), `name`, `role`, `portrait` (slot, an `<img>` with `alt`, cropped 4:5, 4:3 on phones) |
| `tone` | WMDS `BandTone`, default `default` | The band's tone |

## Behaviour

- **Each story is a `figure`:** the headline and quote in a `blockquote`, the name and role its `figcaption`. The words sit in a polite live region, so the new story is read when it changes.
- **Stepping:** previous / next (WMDS `IconButton`, named for the story they go to: "Next story: Lena Hamilton"), and ← → while focus is anywhere in the stories. The ends join up, so the buttons are never disabled; focus stays on the pressed button.
- **The marks** show where you are; screen readers hear "Story 2 of 3" instead.
- **Nothing moves on its own.** No timer, no autoplay, so there's no pause control to need (Randy's rule) and no WCAG 2.2.2 issue.

## Motion

Motion (motion.dev, `motion/react`, already a WMDS peer); no other library. The words fade out and in with a small rise (250ms, strong ease-out); the portrait slides 24px in from the side you're heading (350ms); the current mark grows from 16px to 40px. Transform, opacity and the mark's width only. With reduced motion everything swaps at once.

## Adapt it

- **Pick the headline from their own words.** "Copy the Testimonial — Portrait Stepper pattern for three clients, each with a short phrase they said and a photo we're allowed to use." Don't write the headline for them.
- Use real, consistent portraits (same framing and light); mixed snapshots make the slide feel like a slideshow.
- Keep it to six stories; past that, people stop pressing next.

## Spacing

- Section: WMDS Band `md` (48px top and bottom). Heading to stories: 40px on phones, 64px from md; action 24px under the heading. Quote 24px under the headline, byline 24px under the quote, controls 40px under the byline (pinned to the column's foot on desktop).

## WMDS

Checked against WMDS 0.4.54 (`npm run check`). Uses `Band`, `IconButton`, `Button` (example).

- **WMDS-GAP: no arrow icons.** The arrows are a small inline SVG, as in Work — Case Sheet.
- **WMDS-GAP: no step indicator.** The marks are drawn in the pattern; a WMDS `StepDots`/progress-marks atom (current mark, count for screen readers) would serve this, the case sheet's counter and any carousel.
