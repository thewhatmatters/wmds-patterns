/**
 * Example content for Steps — Pegged Line: how a made-up bike workshop collects, fixes and returns a bike, in four
 * steps. No pictures: the cards, their colours and the line are the picture.
 */
import { Button, TextLink } from "@thewhatmatters/wmds";
import { StepsPeggedLine, type StepsPeggedLineProps, type StepsPeggedLineStep } from "./StepsPeggedLine";

export const meta = {
  type: "Steps",
  name: "Steps — Pegged Line",
  purpose: "Every step at a glance: tall colour cards pegged to one line across the page, which swing when you brush past them.",
};

const steps: StepsPeggedLineStep[] = [
  {
    id: "tell",
    title: "Tell us what’s wrong",
    text: "Send a photo or describe the noise. We reply the same day with a fixed price.",
    tag: "Free quote",
  },
  {
    id: "collect",
    title: "We pick it up",
    text: "Choose an evening. We collect from your door and leave you a loan bike.",
    link: <TextLink href="#areas">See where we collect</TextLink>,
  },
  {
    id: "fix",
    title: "We fix it",
    text: "One mechanic does the whole job and sends you a photo of every part we change.",
  },
  {
    id: "return",
    title: "You ride it home",
    text: "It comes back clean and tested. If anything slips in 90 days, we fix it free.",
    tag: "Back in 3 days",
  },
];

export default function Example(props: Partial<StepsPeggedLineProps>) {
  return (
    <StepsPeggedLine
      eyebrow="How it works"
      heading="Your bike, fixed by Friday."
      lead="Four steps, one price, and no waiting around in a workshop."
      action={
        <Button role="primary" size="lg" render={<a href="#book" />}>
          Book a repair
        </Button>
      }
      steps={steps}
      {...props}
    />
  );
}
