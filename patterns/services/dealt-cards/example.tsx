/**
 * Example content for Services — Dealt Cards: a made-up signwriter (Tansy Lane Signs) and its five services. Example
 * data: the names, times and prices are invented. No pictures needed: the cards are the picture.
 */
import { Button } from "@thewhatmatters/wmds";
import { ServicesDealtCards, type ServicesDealtCardsProps, type ServicesDealtCardsSentence, type ServicesDealtCardsService } from "./ServicesDealtCards";

export const meta = {
  type: "Services",
  name: "Services — Dealt Cards",
  purpose: "A sentence that names every service, over a hand of cards: press a word, or throw the card, and the next one is dealt face up.",
};

const sentence: ServicesDealtCardsSentence = [
  "We paint ",
  { word: "shopfronts", service: "shopfronts" },
  " and ",
  { word: "murals", service: "murals" },
  ", gild ",
  { word: "windows", service: "gilding" },
  ", letter ",
  { word: "vans", service: "vans" },
  " and restore ",
  { word: "old signs", service: "restoring" },
  ".",
];

const ask = (label: string) => (
  <Button role="primary" size="lg" render={<a href="#ask" />}>
    {label}
  </Button>
);

const services: ServicesDealtCardsService[] = [
  {
    id: "shopfronts",
    name: "Shopfronts",
    text: "Your name over the door, drawn for your building and painted by hand. We work early, so you can stay open.",
    includes: ["A visit to measure up", "Two drawings to choose from", "Three coats of enamel", "A free touch-up after a year"],
    facts: [
      { label: "Takes", value: "About 2 weeks" },
      { label: "Price", value: "From £1,400" },
    ],
    action: ask("Ask about a shopfront"),
  },
  {
    id: "murals",
    name: "Murals",
    text: "A whole wall, inside or out. We draw it to scale first, so you know how it will look before we open a tin.",
    includes: ["A scale drawing in colour", "Cleaning and priming the wall", "Scaffold and permits", "A clear coat against weather"],
    facts: [
      { label: "Takes", value: "3 to 5 weeks" },
      { label: "Price", value: "From £2,800" },
    ],
    action: ask("Ask about a mural"),
  },
  {
    id: "gilding",
    name: "Window gilding",
    text: "Gold leaf laid on the inside of the glass, where nobody can scratch it. It catches the light all day.",
    includes: ["A drawing on your own window", "23½ carat leaf, by hand", "A painted outline and shade", "Two coats of varnish behind"],
    facts: [
      { label: "Takes", value: "About 4 days" },
      { label: "Price", value: "From £650" },
    ],
    action: ask("Ask about gilding"),
  },
  {
    id: "vans",
    name: "Van lettering",
    text: "Your name, trade and number, easy to read from across the road. Paint outlasts a vinyl wrap and never peels.",
    includes: ["Both sides and the back doors", "A layout to approve first", "Enamel that survives a car wash", "Back on the road in 3 days"],
    facts: [
      { label: "Takes", value: "3 days" },
      { label: "Price", value: "From £450" },
    ],
    action: ask("Ask about a van"),
  },
  {
    id: "restoring",
    name: "Old signs",
    text: "Faded sign, or one hiding under paint? We find out what is there, then clean it, mend it or repaint it to match.",
    includes: ["A test patch before we start", "Colours matched by eye", "Repairs to wood and glass", "Photos of every stage"],
    facts: [
      { label: "Takes", value: "About 3 weeks" },
      { label: "Price", value: "From £800" },
    ],
    action: ask("Ask about an old sign"),
  },
];

export default function Example(props: Partial<ServicesDealtCardsProps>) {
  return <ServicesDealtCards sentence={sentence} services={services} {...props} />;
}
