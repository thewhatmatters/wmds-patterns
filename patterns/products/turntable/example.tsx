/**
 * Example content for Products — Turntable: two pieces from Underhill, a made-up two-person furniture workshop. The
 * models are built in code (`example-models.ts`, loaded only when the section is near the screen), so the example has
 * no download and no licence question; the posters are renders of the same models.
 *
 * The finish colours are the products' own (stains, oils, brass), so they are content and live here as real values.
 */
import { Button } from "@thewhatmatters/wmds";
import { ProductsTurntable, type ProductsTurntableItem } from "./ProductsTurntable";

export const meta = {
  type: "Products",
  name: "Products — Turntable",
  purpose: "Two or three products side by side, each in its own tall panel; drag one and it turns in real 3D, and swatches change its finish.",
};

const base = import.meta.env.BASE_URL;
const poster = (name: string) => `${base}examples/turntable/${name}.webp`;

/* Wood colours multiply a greyscale grain, so they read a little darker on the model than in the swatch. */
const ochre = "#dfa62a";
const ash = "#e6cfa6";
const smoked = "#6e4b33";
const ink = "#34312d";
const brass = "#c9a063";
const steel = "#3a3a3a";

const chair: ProductsTurntableItem = {
  name: "Ridge Chair",
  description: "A bent-ply dining chair on a solid ash frame",
  price: "$340",
  finishes: [
    { id: "ochre", name: "Ochre stain", swatch: ochre, poster: poster("ridge-ochre"), parts: { shell: { color: ochre, roughness: 0.42 }, frame: { color: ochre, roughness: 0.42 } } },
    { id: "ash", name: "Natural ash", swatch: ash, poster: poster("ridge-ash"), parts: { shell: { color: ash, roughness: 0.55 }, frame: { color: ash, roughness: 0.55 } } },
    { id: "smoked", name: "Smoked oak", swatch: smoked, price: "$380", poster: poster("ridge-smoked"), parts: { shell: { color: smoked, roughness: 0.5 }, frame: { color: smoked, roughness: 0.5 } } },
  ],
  model: () => import("./example-models").then((models) => models.buildChair()),
  ground: "neutral",
  view: { turn: -35 },
  actions: (
    <>
      <Button role="outline" size="lg" render={<a href="#ridge-chair" />}>
        Details<span className="sr-only"> of the Ridge Chair</span>
      </Button>
      <Button size="lg" render={<a href="#buy-ridge-chair" />}>
        Buy<span className="sr-only"> the Ridge Chair</span>
      </Button>
    </>
  ),
};

const stool: ProductsTurntableItem = {
  name: "Perch Stool",
  description: "A three-legged counter stool with a turned seat and a metal footring",
  price: "$290",
  finishes: [
    {
      id: "smoked-brass",
      name: "Smoked oak, brass ring",
      swatch: `linear-gradient(135deg, ${smoked} 55%, ${brass} 55%)`,
      poster: poster("perch-smoked"),
      parts: { seat: { color: smoked, roughness: 0.5 }, frame: { color: smoked, roughness: 0.5 }, endgrain: { color: "#583b29" }, ring: { color: brass, roughness: 0.3, metalness: 1 } },
    },
    {
      id: "ash-steel",
      name: "Natural ash, black steel",
      swatch: `linear-gradient(135deg, ${ash} 55%, ${steel} 55%)`,
      price: "$260",
      poster: poster("perch-ash"),
      parts: { seat: { color: ash, roughness: 0.55 }, frame: { color: ash, roughness: 0.55 }, endgrain: { color: "#cdb085" }, ring: { color: steel, roughness: 0.45, metalness: 0.85 } },
    },
    {
      id: "ink-brass",
      name: "Ink-black ash, brass ring",
      swatch: `linear-gradient(135deg, ${ink} 55%, ${brass} 55%)`,
      poster: poster("perch-ink"),
      parts: { seat: { color: ink, roughness: 0.48 }, frame: { color: ink, roughness: 0.48 }, endgrain: { color: "#2a2724" }, ring: { color: brass, roughness: 0.3, metalness: 1 } },
    },
  ],
  model: () => import("./example-models").then((models) => models.buildStool()),
  ground: 1,
  view: { turn: -20 },
  actions: (
    <>
      <Button role="outline" size="lg" render={<a href="#perch-stool" />}>
        Details<span className="sr-only"> of the Perch Stool</span>
      </Button>
      <Button size="lg" render={<a href="#buy-perch-stool" />}>
        Buy<span className="sr-only"> the Perch Stool</span>
      </Button>
    </>
  ),
};

export default function Example() {
  return (
    <ProductsTurntable
      eyebrow="Underhill workshop"
      heading="Made to be turned over in your hands."
      intro="Two pieces from our bench, in ash and oak from the valley. Turn them round, choose a finish, and see the grain before it reaches your door."
      products={[chair, stool]}
    />
  );
}
