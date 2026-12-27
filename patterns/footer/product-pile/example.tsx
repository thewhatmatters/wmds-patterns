/**
 * Example content for Footer — Product Pile: Rowan & Pike, a made-up cheese shop. The cheeses are built in code
 * (`example-models.ts`, loaded only when the section is near the screen), so the example has no download and no licence
 * question; the posters are renders of the same pile.
 *
 * Sizes are in centimetres and kilograms, about what the real thing would be.
 */
import { Button, TextLink } from "@thewhatmatters/wmds";
import { FooterProductPile, type FooterProductPileProduct, type FooterProductPileProps } from "./FooterProductPile";

export const meta = {
  type: "Footer",
  name: "Footer — Product Pile",
  purpose: "A footer that ends on the shop's own products: solid 3D objects that drop in, settle along the bottom, and can be picked up, thrown and named.",
};

const base = import.meta.env.BASE_URL;
const poster = (name: string) => `${base}examples/product-pile/${name}.webp`;
const models = () => import("./example-models");

const products: FooterProductPileProduct[] = [
  { id: "old-harrow", name: "Old Harrow", text: "Two years in red wax. Sharp, with a crunch.", href: "#old-harrow", shape: { kind: "box", width: 44, height: 17.5, corner: 2.6 }, mass: 9, facing: 6, model: () => models().then((m) => m.oldHarrow()) },
  { id: "black-latch", name: "Black Latch", text: "Aged in a cellar. Deep, dark and savoury.", href: "#black-latch", shape: { kind: "round", radius: 15.5 }, mass: 6, facing: -12, model: () => models().then((m) => m.blackLatch()) },
  { id: "tollgate", name: "Tollgate", text: "Nutty and sweet. The one for melting.", href: "#tollgate", shape: { kind: "box", width: 31, height: 13, corner: 1.4 }, mass: 2.4, facing: -10, model: () => models().then((m) => m.tollgate()) },
  { id: "butterlow", name: "Butterlow", text: "Young, mild and good on toast.", href: "#butterlow", shape: { kind: "round", radius: 12.5 }, mass: 3.6, facing: 14, model: () => models().then((m) => m.butterlow()) },
  { id: "fernside", name: "Fernside", text: "Chives and wild garlic, under green wax.", href: "#fernside", shape: { kind: "box", width: 31, height: 11.5, corner: 2 }, mass: 3.2, facing: -4, model: () => models().then((m) => m.fernside()) },
  { id: "long-barn", name: "Long Barn", text: "Bound in cloth and turned by hand each week.", href: "#long-barn", shape: { kind: "box", width: 19.2, height: 22, corner: 1.7 }, mass: 4.4, facing: 8, model: () => models().then((m) => m.longBarn()) },
  { id: "blue-quarry", name: "Blue Quarry", text: "Creamy first, then the blue arrives.", href: "#blue-quarry", shape: { kind: "box", width: 20, height: 16.5, corner: 1.4 }, mass: 2.6, facing: 12, model: () => models().then((m) => m.blueQuarry()) },
  { id: "alder-smoke", name: "Alder Smoke", text: "Smoked over alder for a day and a half.", href: "#alder-smoke", shape: { kind: "box", width: 25, height: 11, corner: 1.5 }, mass: 2.2, facing: 10, model: () => models().then((m) => m.alderSmoke()) },
  { id: "little-moon", name: "Little Moon", text: "Soft and white. Ready when it gives to a thumb.", href: "#little-moon", shape: { kind: "box", width: 22, height: 6.4, corner: 0.6 }, mass: 0.6, facing: -6, model: () => models().then((m) => m.littleMoon()) },
  { id: "white-ember", name: "White Ember", text: "Fresh goat's cheese, rolled in ash.", href: "#white-ember", shape: { kind: "round", radius: 6.4 }, mass: 0.8, facing: -20, model: () => models().then((m) => m.whiteEmber()) },
  { id: "pip", name: "Pip", text: "A pocket-sized round for lunchboxes.", href: "#pip", shape: { kind: "round", radius: 5.6 }, mass: 0.35, facing: 0, model: () => models().then((m) => m.pip()) },
];

const arrangements: FooterProductPileProps["arrangements"] = {
  wide: {
    across: 210,
    rise: 41,
    from: 180,
    poster: poster("wide"),
    drops: [
      { id: "old-harrow", x: -62, at: 0, turn: 1.5 },
      { id: "tollgate", x: 2, at: 0.12, turn: -1 },
      { id: "long-barn", x: 32, at: 0.26, turn: 0 },
      { id: "blue-quarry", x: 55, at: 0.4, turn: 0 },
      { id: "black-latch", x: 62, at: 0.6, turn: 171, toss: 30 },
      { id: "fernside", x: -65, at: 0.62, turn: -2 },
      { id: "butterlow", x: -8, at: 0.74, turn: -125, toss: -34 },
      { id: "alder-smoke", x: 56, at: 1.0, turn: -1 },
      { id: "little-moon", x: -60, at: 1.02, turn: 2 },
      { id: "white-ember", x: -80, at: 1.2, turn: -60, toss: -24 },
      { id: "pip", x: -36, at: 1.3, turn: -8, toss: 50 },
    ],
  },
  medium: {
    across: 150,
    rise: 41,
    from: 230,
    poster: poster("medium"),
    drops: [
      { id: "old-harrow", x: -47, at: 0, turn: 1 },
      { id: "tollgate", x: -5, at: 0.14, turn: 0 },
      { id: "blue-quarry", x: 25, at: 0.28, turn: 0 },
      { id: "black-latch", x: 34, at: 0.44, turn: 92, toss: 30 },
      { id: "fernside", x: -50, at: 0.56, turn: -2 },
      { id: "alder-smoke", x: 25, at: 0.86, turn: -1 },
      { id: "little-moon", x: -45, at: 0.9, turn: 2 },
      { id: "pip", x: -34, at: 1.1, turn: 84, toss: 45 },
    ],
  },
  narrow: {
    across: 92,
    rise: 40,
    from: 330,
    poster: poster("narrow"),
    drops: [
      { id: "old-harrow", x: -21, at: 0, turn: 1 },
      { id: "tollgate", x: 26, at: 0.14, turn: 0 },
      { id: "fernside", x: -23, at: 0.32, turn: -2 },
      { id: "alder-smoke", x: 28, at: 0.5, turn: -1 },
      { id: "little-moon", x: -19, at: 0.72, turn: 2 },
      { id: "pip", x: 20, at: 0.95, turn: -149, toss: -20 },
    ],
  },
};

export default function Example(props: Partial<FooterProductPileProps>) {
  return (
    <FooterProductPile
      headline="Go on, pick one up."
      subhead="Cut to order at the counter, or wrapped in paper and posted the same day."
      actions={
        <Button role="primary" size="lg" render={<a href="#order" />}>
          Order cheese
        </Button>
      }
      columns={[
        { label: "Shop", links: [{ label: "All cheese", href: "#cheese" }, { label: "Gift boxes", href: "#gifts" }, { label: "Crackers and chutney", href: "#pantry" }, { label: "Cheese club", href: "#club" }] },
        { label: "About", links: [{ label: "Our makers", href: "#makers" }, { label: "Tastings", href: "#tastings" }, { label: "Wholesale", href: "#wholesale" }, { label: "Delivery", href: "#delivery" }] },
      ]}
      contact={
        <>
          <p>14 Saddler's Row</p>
          <p>Marlow Bridge</p>
          <TextLink href="tel:+15125550163" variant="quiet">
            (512) 555 0163
          </TextLink>
          <br />
          <TextLink href="mailto:hello@rowanandpike.example" variant="quiet">
            hello
            <wbr />
            @rowanandpike.example
          </TextLink>
        </>
      }
      hours={[
        { days: "Tue to Fri", time: "9 to 6" },
        { days: "Saturday", time: "9 to 5" },
        { days: "Sunday", time: "10 to 2" },
      ]}
      products={products}
      arrangements={arrangements}
      pileLabel="On the counter"
      copyright="© 2026 Rowan & Pike, cheesemongers"
      legal={[
        { label: "Terms", href: "#terms" },
        { label: "Privacy", href: "#privacy" },
        { label: "Accessibility", href: "#accessibility" },
      ]}
      {...props}
    />
  );
}
