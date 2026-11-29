/**
 * Example content for Testimonial — Portrait Stepper: three clients of a made-up home-services studio. The people and
 * quotes are invented; the portraits are flat SVG figures in WMDS chart colours (licence-free stand-ins for real
 * photos of each client).
 */
import { Button } from "@thewhatmatters/wmds";
import { TestimonialPortraitStepper, type TestimonialPortraitStory } from "./TestimonialPortraitStepper";

export const meta = {
  type: "Testimonial",
  name: "Testimonial — Portrait Stepper",
  purpose: "One client at a time: a headline quote, the longer story and a byline beside a large portrait, stepped with previous and next.",
};

const c = (n: number) => `var(--color-chart-categorical-${n})`;

function Portrait({ label, field, shirt, skin }: { label: string; field: string; shirt: string; skin: string }) {
  return (
    <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
      <rect width="400" height="500" fill={field} />
      <circle cx="200" cy="200" r="78" fill={skin} />
      <path d="M70 500 C80 360 140 310 200 310 C260 310 320 360 330 500 Z" fill={shirt} />
    </svg>
  );
}

const skin = `color-mix(in srgb, ${c(4)}, white 45%)`;

const stories: TestimonialPortraitStory[] = [
  {
    headline: "The phone rings with the right jobs now",
    quote: "We used to get calls for work we don't do. The new site says plainly what we fix and where we go, and the quote form asks the two questions we always ask. Half the back-and-forth is gone.",
    name: "Dana Ruiz",
    role: "Owner, Bluebonnet Heating & Air",
    portrait: <Portrait label="Dana Ruiz, smiling, in a navy work shirt" field={`color-mix(in srgb, ${c(1)}, black 45%)`} shirt={c(1)} skin={skin} />,
  },
  {
    headline: "It finally looks like the crew we are",
    quote: "Our old site was a template with someone else's roofs on it. Now it's our jobs, our trucks and our people, and customers mention the photos when they call.",
    name: "Marcus Bell",
    role: "Co-owner, Momma Bear Roofing",
    portrait: <Portrait label="Marcus Bell in a red company tee" field={`color-mix(in srgb, ${c(5)}, black 45%)`} shirt={c(5)} skin={`color-mix(in srgb, ${c(5)}, black 20%)`} />,
  },
  {
    headline: "Booked out three weeks ahead",
    quote: "Spring used to start slow. This year the estimate requests were already waiting in February, and they came from the neighbourhoods we actually want to work in.",
    name: "Lena Hamilton",
    role: "Owner, Hamilton Painting",
    portrait: <Portrait label="Lena Hamilton in a green painter's jacket" field={`color-mix(in srgb, ${c(3)}, black 45%)`} shirt={c(3)} skin={skin} />,
  },
];

export default function Example() {
  return (
    <TestimonialPortraitStepper
      heading="Why local crews choose us"
      action={
        <Button size="lg" role="outline" render={<a href="#work" />}>
          See the work
        </Button>
      }
      stories={stories}
    />
  );
}
