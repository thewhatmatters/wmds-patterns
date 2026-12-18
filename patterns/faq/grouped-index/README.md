# FAQ — Grouped Index

status: approved

After SAFDS's FAQ page (details.so, https://www.details.so/inspo/safds-26eab7). Nothing copied but the structure: questions sorted into lettered groups and set as a ruled index on the page grid, the group's letter and name on the left, its numbered questions on the right.
**File:** `FaqGroupedIndex.tsx` (copy it). **Example:** `example.tsx`, a made-up studio's thirteen questions in three groups.

A WMDS `Band`. The eyebrow sits on the label columns and the heading starts on the questions' first column, so the header lines up with the index below. Each group is one ruled band on the page's own columns (subgrid): its letter `(A)` and name (`h3`) on the left, and its questions on the right as a WMDS `Accordion` (`plain`, `flush`, `reading`), each with a two-digit number. Answers open in place, and several can be open at once. From md the group's name stays in view while its answers scroll. An optional closing band points anyone still unsure to a person.

| Light (second question open) | Dark (one open, one under the pointer) | Mobile (390) |
|---|---|---|
| ![](light.png) | ![](dark.png) | ![](mobile.png) |

## Use it

```tsx
import { Button } from "@thewhatmatters/wmds";
import { FaqGroupedIndex } from "./FaqGroupedIndex";

<FaqGroupedIndex
  eyebrow="FAQ"
  heading="Questions people ask before they write."
  groups={[
    {
      name: "Working together",
      questions: [
        { question: "How long does a project take?", answer: "Most sites take six weeks from the first call to launch." },
        // 3–7 questions
      ],
    },
    // 2–5 groups
  ]}
  contactHeading="Still have a question?"
  contact="Write to us and a person answers within one working day."
  actions={<Button role="outline" size="lg" render={<a href="/contact" />}>Ask a question</Button>}
/>
```

## Slots and props

| Prop | Kind | Notes |
|---|---|---|
| `heading` | ReactNode | The section's `h2`, one short line or two (WMDS `type-heading-1`) |
| `eyebrow` | ReactNode | Optional: a short label beside the heading (over it on phones) |
| `intro` | ReactNode | Optional: one sentence under the heading (`type-lead`) |
| `groups` | array | 2–5 groups: `name` (an `h3`, two or three words) and `questions`, 3–7 each: `question` (a string, short: see the WMDS-GAP below), `answer` (slot: text, or paragraphs with a WMDS `TextLink`), optional `id` and `defaultOpen` |
| `contactHeading` | ReactNode | Optional: the closing band's title (an `h3`) |
| `contact` | ReactNode | Optional: one sentence in the closing band: who answers, and how soon |
| `actions` | ReactNode | Slot, optional: the closing band's action, one WMDS `Button` (`role="outline"`, `size="lg"`) or `TextLink` |
| `anchorPrefix` | string (default `"faq"`) | The start of every question's address: `#faq-how-long-does-a-project-take` |
| `tone` | `"default"` (default), `"inverse"`, `"field"` | The WMDS Band tone |

## Behaviour

- **Open and close:** WMDS Accordion's own fold (its medium duration; instant under reduced motion). Each question is a button with `aria-expanded`; Enter or Space toggles it. Several answers can be open at once, so two can be compared.
- **A link to a question:** every question has an address made from its words (`#faq-who-owns-the-site`; set `id` to keep an address when the wording changes). Opening the page on that address, or following a link to it, opens the answer and scrolls to it. Use it in emails and from other pages ("see What does a site cost?").
- **Group in view:** from md the group's letter and name are sticky inside the group's band (`md:top-4`), so a reader deep in a long group still sees where they are. On phones they sit over the group's questions.
- **Answers are in the page:** closed answers stay in the HTML, so search engines read them. The browser's find-in-page doesn't reach a closed answer (see WMDS-GAP).

## Knobs

- Label and question columns: `labelSpanClasses` (3 of 8, 4 of 12) and `listSpanClasses`; keep the heading on `listSpanClasses`.
- `md:top-4` on the group label: raise it by the height of a fixed page nav (e.g. `md:top-20`); `scroll-mt-24` on the question does the same for links.
- `pb-10` on a group (space before the next rule), `max-w-[40em]` on the answer.

## Adapt it

The first item is the example the gallery's Copy prompt uses.

- **Your questions:** write them as customers ask them, sorted into the 2–5 topics they fall into, most asked first in each group.
- **One group:** with under six questions, skip this pattern and use one WMDS `Accordion` (`plain`, `size="reading"`) under a heading.
- **An answer open on arrival:** set `defaultOpen` on the one most people need (usually cost or timing).
- **No closing band:** leave out `contact` and `actions`.

## Spacing

Full width; Band `md` spacing (48 top and bottom); header → first group 64 / 88 (phone / md and up); question rows 44; last question → next group's rule 64; answer indent 34 (the question's own edge); closing band: rule → text 24 / 32, text → action 24.

## WMDS

Built on **@thewhatmatters/wmds 0.4.48** (npm): `Band`, `Accordion`; the example adds `Button` and `TextLink`. No Motion, no new library. Checked against WMDS 0.6.2 (`npm run check`); each question is an `h4` under its group's `h3` (Accordion `headingLevel`, new in 0.4.55), so screen readers can move between questions by heading.

- **Check change:** `npm run check` has a rule for the new FAQ type (one h2, an h3 per group, no h1, no nav; every question a button with `aria-expanded` and its answer in the HTML; one unique address per question).
- **WMDS-GAP: an Accordion label can't wrap.** `Accordion.Item` sets its label on one line in a fixed 44px row and cuts the rest with an ellipsis. At 390 a question has about 290px, roughly 34 characters at this size; a longer one loses its end, which an FAQ can't afford. The example's questions are written to fit down to 320. Fixed on the WMDS branch `lead-engineer/accordion-label-wrap` (not released): plain labels wrap, the row grows, and the number and chevron stay on the first line. Until it ships, keep questions short and check them at 390.
- **WMDS-GAP: find-in-page skips closed answers.** The collapsed panel is `visibility: hidden`. Proposed: `hidden="until-found"` on the panel, opening the item on `beforematch`.
- **WMDS-GAP: the label has no reading size.** With `size="reading"` the answer is 17px and the label stays 14px, so the question would read smaller than its answer. The pattern sets the question's type itself (`type-large`, medium), as Services — Split Index does for its titles. The same WMDS branch makes `size="reading"` set the label too; once it ships, drop `type-large` from `questionClasses`.
