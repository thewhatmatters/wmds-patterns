/**
 * Example content for Products — Shape Hover: four preserves from a made-up farm shop. The jars are flat SVG drawings
 * in WMDS colours (licence-free stand-ins for cut-out product photos on transparent backgrounds).
 */
import { TextLink } from "@thewhatmatters/wmds";
import { ProductsShapeHover, type ProductsShapeHoverItem } from "./ProductsShapeHover";

export const meta = {
  type: "Products",
  name: "Products — Shape Hover",
  purpose: "A row of products on quiet tiles; pointing at one fills its tile with the product's colour and flat cut-paper shapes spring out behind it.",
};

const c = (n: number) => `var(--color-chart-categorical-${n})`;

/** A jar: lid, glass, a label in the product's colour with its name. */
function Jar({ label, colour, name }: { label: string; colour: string; name: string }) {
  return (
    <svg viewBox="0 0 200 260" role="img" aria-label={label} className="h-full w-auto">
      <rect x="44" y="10" width="112" height="34" rx="8" fill="color-mix(in srgb, var(--color-text-primary) 55%, var(--color-background-primary))" />
      <rect x="36" y="44" width="128" height="200" rx="22" fill="color-mix(in srgb, var(--color-text-primary) 8%, var(--color-background-primary))" />
      <rect x="36" y="96" width="128" height="110" fill={colour} />
      <text x="100" y="158" textAnchor="middle" fontSize="20" fontFamily="var(--font-family-heading, serif)" fill="white">
        {name}
      </text>
    </svg>
  );
}

const products: ProductsShapeHoverItem[] = [
  { name: "Green Fig", line: "Fig and pistachio jam · $12", href: "#green-fig", tint: 3, picture: <Jar label="A jar of green fig jam" colour={c(3)} name="Fig" /> },
  { name: "Blood Orange", line: "Marmalade, thick cut · $11", href: "#blood-orange", tint: 5, picture: <Jar label="A jar of blood orange marmalade" colour={c(5)} name="Orange" /> },
  { name: "Plum & Bay", line: "Spiced plum preserve · $13", href: "#plum-bay", tint: 1, picture: <Jar label="A jar of plum and bay preserve" colour={c(1)} name="Plum" /> },
  { name: "Golden Pear", line: "Pear and ginger jam · $12", href: "#golden-pear", tint: 4, picture: <Jar label="A jar of pear and ginger jam" colour={c(4)} name="Pear" /> },
];

export default function Example() {
  return (
    <ProductsShapeHover
      eyebrow="The pantry"
      heading="Made from what the orchard gives us."
      products={products}
      action={<TextLink href="#shop">See the whole pantry</TextLink>}
    />
  );
}
