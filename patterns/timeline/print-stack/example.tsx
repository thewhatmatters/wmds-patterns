/**
 * Example content for Timeline — Print Stack: one small garden, from planting day to its third summer, by Fallow & Finch,
 * a made-up garden studio. The five pictures are renders of one garden modelled in code for this example (the same spot,
 * the same plants, older each time), so there is no licence question; a client page uses its own photos, taken from one
 * marked spot.
 */
import { Button } from "@thewhatmatters/wmds";
import { TimelinePrintStack, type TimelinePrintStackMoment, type TimelinePrintStackProps } from "./TimelinePrintStack";

export const meta = {
  type: "Timeline",
  name: "Timeline — Print Stack",
  purpose: "What a client can expect over time: a ruler the visitor drags lifts one photo print off the stack to show the next moment.",
};

const picture = (month: string, alt: string) => (
  <img src={`${import.meta.env.BASE_URL}examples/print-stack/month-${month}.webp`} alt={alt} width={800} height={1000} decoding="async" draggable={false} />
);

const moments: TimelinePrintStackMoment[] = [
  {
    id: "planting-day",
    at: 1,
    title: "Planting day",
    text: "It looks bare, and it should. Every plant has the room it will need later.",
    picture: picture("01", "The garden on planting day: a gravel path to a bench, bare soil on both sides, small plants with labels and a young staked tree"),
  },
  {
    id: "first-flowers",
    at: 4,
    title: "The first flowers",
    text: "Lavender and daisies open. Water twice a week while the roots go down.",
    picture: picture("04", "The same garden in its first summer: small clumps of lavender and daisies in flower, with soil still showing between them"),
  },
  {
    id: "first-autumn",
    at: 8,
    title: "Roots before winter",
    text: "The top growth fades to gold. Leave the seed heads standing for the birds.",
    picture: picture("08", "The same garden in its first autumn: the young tree has turned orange and the grasses are gold"),
  },
  {
    id: "second-summer",
    at: 15,
    title: "The gaps close",
    text: "Plants meet and shade out most weeds. You can stop watering the beds.",
    picture: picture("15", "The same garden in its second summer: fuller planting, purple alliums and roses climbing the fence"),
  },
  {
    id: "third-summer",
    at: 27,
    title: "Time to sit in it",
    text: "The path has soft edges and the bench has shade. One tidy a season keeps it here.",
    picture: picture("27", "The same garden in its third summer: lavender spills toward the path, roses cover the fence and the tree shades a bench with two cushions"),
  },
];

export default function Example(props: Partial<TimelinePrintStackProps>) {
  return (
    <TimelinePrintStack
      eyebrow="What to expect"
      heading="A garden takes three summers. Here is one of ours."
      lead="Same path, same bench, same spot each time."
      action={
        <Button role="outline" size="lg" render={<a href="#visit" />}>
          Book a garden visit
        </Button>
      }
      moments={moments}
      ruler={{ from: 1, to: 27, unit: "Month", fromLabel: "Planted in April", toLabel: "Third summer" }}
      rulerLabel="Months since planting"
      note="One garden, not a promise: soil, light and weather set the pace of yours."
      {...props}
    />
  );
}
