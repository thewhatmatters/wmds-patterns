/**
 * Example content for FAQ — Grouped Index: a small studio's questions in three groups. The studio, its prices and
 * its timings are made up; a client page uses the questions its own customers ask, in their words.
 */
import { Button, TextLink } from "@thewhatmatters/wmds";
import { FaqGroupedIndex, type FaqGroupedIndexGroup, type FaqGroupedIndexProps } from "./FaqGroupedIndex";

export const meta = {
  type: "FAQ",
  name: "FAQ — Grouped Index",
  purpose: "Questions sorted into lettered groups, as a ruled index: the group stays in view, each answer opens in place and has its own link.",
  // The group labels stay in view while their answers scroll, so the gallery frame scrolls like a page.
  scroll: true,
};

const groups: FaqGroupedIndexGroup[] = [
  {
    name: "Working together",
    questions: [
      {
        question: "Who will I work with?",
        answer: "The two people on your first call. They design and build the site themselves, and one of them answers every message you send.",
      },
      {
        question: "How long does a project take?",
        answer: (
          <>
            <p>Most sites take six weeks from the first call to launch: two for the sketch and the words, three to build, one to test.</p>
            <p>A single page can be ready in two.</p>
          </>
        ),
      },
      {
        question: "What do you need from us?",
        answer: "An hour for the first call, your logo and photos if you have them, and one person who can say yes. We write a list of anything else in week one.",
      },
      {
        question: "Do you work with any business?",
        answer: "We work best with service businesses of up to fifty people: studios, clinics, trades, restaurants. If we're the wrong fit we say so on the first call.",
      },
      {
        question: "Can we meet in person?",
        answer: "In Austin, yes. Everywhere else we meet on a call and share the work on a private link you can open at any time.",
      },
    ],
  },
  {
    name: "Scope and cost",
    questions: [
      {
        question: "What does a site cost?",
        answer: (
          <>
            <p>A five-page site starts at $6,000. The price is fixed before we start and doesn't move unless the scope does.</p>
            <p>
              The <TextLink href="#pricing">pricing page</TextLink> lists what each package holds.
            </p>
          </>
        ),
      },
      {
        question: "Do you write the words?",
        answer: "Yes. Every package includes the copy, written from the first call and edited with you until it sounds like you.",
      },
      {
        question: "Can you use our photos?",
        answer: "If they're sharp and they're yours, yes. If not, we plan a half-day shoot or find licensed pictures that fit.",
      },
      {
        question: "What if we need more later?",
        answer: "New pages and features are quoted one by one, at the same day rate as the first build.",
      },
    ],
  },
  {
    name: "After launch",
    questions: [
      {
        question: "Who owns the site?",
        answer: "You do: the design, the code, the words and the domain. We hand over every login on launch day.",
      },
      {
        question: "Can we edit it ourselves?",
        answer: "Yes. Text, pictures, prices and posts change in an editor that takes ten minutes to learn, and we record a short video of yours.",
      },
      {
        question: "What happens if it breaks?",
        answer: "The first thirty days of fixes are free. After that a care plan covers updates, backups and a reply within one working day.",
      },
      {
        question: "Do you host it?",
        answer: "We set up hosting in your name, so the bill and the keys are yours. Most sites cost about $20 a month to run.",
      },
    ],
  },
];

/** The pattern filled with the example content. */
export default function Example(props: Partial<FaqGroupedIndexProps>) {
  return (
    <FaqGroupedIndex
      eyebrow="FAQ"
      heading="Questions people ask before they write."
      intro="Thirteen short answers. If yours isn't here, ask us."
      groups={groups}
      contactHeading="Still have a question?"
      contact="Write to us and a person answers within one working day."
      actions={
        <Button role="outline" size="lg" render={<a href="#contact" />}>
          Ask a question
        </Button>
      }
      {...props}
    />
  );
}
