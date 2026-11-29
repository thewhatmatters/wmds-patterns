/**
 * Example content for Testimonial — Proof Cards: three clients of a small studio. The people, quotes and numbers are
 * made up; the picture is a flat SVG composition in WMDS chart colours (a licence-free stand-in for a real photo or
 * film of the client).
 */
import { TestimonialProofCards, type TestimonialProofStory } from "./TestimonialProofCards";

export const meta = {
  type: "Testimonial",
  name: "Testimonial — Proof Cards",
  purpose: "Each client's words beside the result behind them: a figure that counts up on arrival and a small chart, or a picture of the client.",
};

/** A weekly series from June to October, falling (or rising) from `from` to `to` with a little week-to-week noise. */
function weekly(from: number, to: number, wobble: number[]) {
  const start = new Date(2026, 5, 1);
  return wobble.map((w, i) => {
    const t = i / (wobble.length - 1);
    const date = new Date(start);
    date.setDate(start.getDate() + i * 7);
    return { date, value: Math.round((from + (to - from) * (1 - (1 - t) ** 2) + w) * 10) / 10 };
  });
}

const c = (n: number) => `var(--color-chart-categorical-${n})`;

const stories: TestimonialProofStory[] = [
  {
    quote: "We used to spend Sunday nights answering booking emails. Now the calendar fills itself, and the phone only rings for the questions that need a person.",
    name: "Maya Okafor",
    role: "Owner, Harbour Dental",
    figure: { value: 80, suffix: "%", label: "less time spent on bookings" },
    trend: {
      points: weekly(11, 2.2, [0, 0.6, -0.4, 0.8, 0.2, -0.6, 0.4, 0, -0.3, 0.5, -0.2, 0.3, 0, -0.2, 0.1, 0, -0.1, 0.1, 0, 0, 0, 0]),
      label: "Hours a week spent on bookings, June to October: from 11 down to about 2",
      from: "June",
      to: "October",
    },
  },
  {
    quote: "They asked better questions about the bakery than we'd asked ourselves. The site just says what we do, and people order.",
    name: "Tomás Reyes",
    role: "Co-founder, Oda Bakery",
    media: (
      <svg viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Tomás behind the counter, loaves on the shelf behind him" className="block size-full">
        <rect width="600" height="600" fill={c(4)} />
        <rect y="120" width="600" height="24" fill={c(5)} />
        <circle cx="140" cy="100" r="40" fill={c(2)} />
        <circle cx="240" cy="100" r="40" fill={c(1)} />
        <circle cx="440" cy="100" r="40" fill={c(2)} />
        <circle cx="300" cy="300" r="80" fill={c(5)} />
        <path d="M150 600 C160 440 220 400 300 400 C380 400 440 440 450 600 Z" fill={c(3)} />
        <rect y="500" width="600" height="100" fill={c(5)} />
      </svg>
    ),
  },
  {
    quote: "The new timetable is the first thing members open. Trial sign-ups went from a trickle to the busiest month we've had.",
    name: "Priya Shah",
    role: "General manager, Northline Gym",
    figure: { value: 2.4, suffix: "×", decimals: 1, label: "trial sign-ups a month" },
    trend: {
      points: weekly(18, 43, [0, -1, 2, -2, 1, 3, -1, 2, 0, 3, -2, 1, 2, -1, 0, 2, 1, -1, 0, 1, 0, 0]),
      label: "Trial sign-ups a week, June to October: from 18 up to 43",
      from: "June",
      to: "October",
    },
  },
];

export default function Example() {
  return (
    <TestimonialProofCards
      eyebrow="Clients"
      heading="What changed, in their words."
      intro="Three owners on what their new site did for the business, and the number that shows it."
      stories={stories}
    />
  );
}
