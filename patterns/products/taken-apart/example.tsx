/**
 * Example content for Products — Taken Apart: a hand coffee grinder by Hollin & Reeve, a made-up two-person workshop. The
 * model is built in code (`example-model.ts`, loaded only when the section is near the screen), so the example has no
 * download and no licence question; the posters are renders of the same model.
 *
 * Offsets are in metres along the grinder's axis. They are chosen so that, apart, the pieces' middles are evenly spaced,
 * each over its own name.
 */
import { Button } from "@thewhatmatters/wmds";
import { ProductsTakenApart, type ProductsTakenApartPart } from "./ProductsTakenApart";

export const meta = {
  type: "Products",
  name: "Products — Taken Apart",
  purpose: "One product in real 3D that a handle takes apart into its pieces, each over its own name and what it does, and puts back together.",
};

const base = import.meta.env.BASE_URL;
const poster = (name: string) => `${base}examples/taken-apart/${name}.webp`;

const parts: ProductsTakenApartPart[] = [
  { id: "crank", name: "Crank", text: "Long enough that a full cup takes no effort.", meshes: ["crank"], offset: 0.1665, order: 0 },
  { id: "lid", name: "Lid", text: "Lifts off to fill, and keeps the beans in.", meshes: ["lid"], offset: 0.1227, order: 1 },
  { id: "axle", name: "Axle", text: "Two bearings, so the grind stays even.", meshes: ["axle"], offset: 0.0695, order: 2 },
  { id: "body", name: "Body", text: "Walnut, waisted to fit your hand.", meshes: ["body"], offset: 0, order: 3 },
  { id: "burr", name: "Burrs", text: "Cut steel. Resharpened free, for life.", meshes: ["burr"], offset: -0.0693, order: 3 },
  { id: "dial", name: "Dial", text: "Sixty clicks, from espresso to press.", meshes: ["dial"], offset: -0.1273, order: 2, twist: 150 },
  { id: "jar", name: "Jar", text: "Holds two cups. Goes in the dishwasher.", meshes: ["jar"], offset: -0.1824, order: 1 },
];

export default function Example() {
  return (
    <ProductsTakenApart
      eyebrow="The Hollin coffee grinder"
      heading="Seven pieces, and you can replace every one."
      lead="We make it to come apart with your bare hands, for a clean on Sunday or a new burr in ten years."
      actions={
        <Button size="lg" render={<a href="#hollin-grinder" />}>
          See the grinder
        </Button>
      }
      parts={parts}
      model={() => import("./example-model").then((module) => module.buildGrinder())}
      posters={{
        wide: { together: poster("wide-together"), apart: poster("wide-apart") },
        tall: { together: poster("tall-together"), apart: poster("tall-apart") },
      }}
      alt="A hand coffee grinder: a waisted walnut body with a steel crank on top, a brass dial and a glass jar below"
    />
  );
}
