/**
 * Products — Shape Hover: a row of products, each on a quiet tile; pointing at one (or tabbing to it) fills its tile
 * with the product's colour and a handful of flat, cut-paper shapes spring out from behind it while the product tips
 * and lifts (after Agrumea Farm's "other products" row). House-taste visual style 4, made in SVG with Motion.
 *
 * Motion (motion.dev, `motion/react`, the WMDS peer): one hover state per tile drives variants on the fill, the shapes
 * (springs, staggered) and the product. It runs on a mouse pointer and on keyboard focus, never on touch (a tap
 * just follows the link), and with reduced motion the fill and shapes fade in without moving.
 */
import { useId, useState, type ReactNode } from "react";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { Band, cn, type BandTone } from "@thewhatmatters/wmds";

export interface ProductsShapeHoverItem {
  /** The product's name, one to three words. */
  name: string;
  /** One short line under the name: what it is, or the price. */
  line: string;
  /** Where the tile goes: the product's page. */
  href: string;
  /** Slot: the product, cut out on a transparent background (a PNG/WebP/SVG `<img>`), contained in the tile. */
  picture: ReactNode;
  /** Which WMDS chart colour (1–5) fills the tile and colours the shapes. Pick from the product's own label. */
  tint: 1 | 2 | 3 | 4 | 5;
}

export interface ProductsShapeHoverProps {
  /** Optional: a short label above the heading, e.g. "The range". */
  eyebrow?: ReactNode;
  /** The section's heading, one short line, centred. */
  heading: ReactNode;
  /** Optional: one action under the row, e.g. a WMDS `<TextLink>` to the full shop. */
  action?: ReactNode;
  /** The products, 2–8: two across on phones, four from lg. */
  products: ProductsShapeHoverItem[];
  /** The WMDS Band tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

const headerClasses = "col-span-full md:text-center";
const headingClasses = "max-w-[20ch] text-balance type-heading-1 text-fg md:mx-auto";
const listClasses = "col-span-full mt-10 grid grid-cols-2 gap-[var(--grid-gutter)] md:mt-16 lg:grid-cols-4";
/** The whole tile and its words are one link; the focus ring goes round the tile. */
const linkClasses = "group/product block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--color-background-primary)]";
const tileClasses = "relative isolate aspect-[4/5] overflow-hidden rounded-md bg-[color-mix(in_srgb,var(--color-text-primary)_4%,transparent)]";
const pictureClasses = "absolute inset-[12%] z-10 flex items-center justify-center [&>img]:max-h-full [&>img]:max-w-full [&>img]:object-contain [&>svg]:max-h-full [&>svg]:max-w-full";
const nameClasses = "mt-4 text-balance type-heading-3 text-fg";
const lineClasses = "mt-1 type-body text-muted";

/** The tile's fill: the tint, softened toward the page so the product still stands out. Written out per tint. */
const fills: Record<ProductsShapeHoverItem["tint"], string> = {
  1: "color-mix(in srgb, var(--color-chart-categorical-1) 38%, var(--color-background-primary))",
  2: "color-mix(in srgb, var(--color-chart-categorical-2) 38%, var(--color-background-primary))",
  3: "color-mix(in srgb, var(--color-chart-categorical-3) 38%, var(--color-background-primary))",
  4: "color-mix(in srgb, var(--color-chart-categorical-4) 38%, var(--color-background-primary))",
  5: "color-mix(in srgb, var(--color-chart-categorical-5) 38%, var(--color-background-primary))",
};
const inks: Record<ProductsShapeHoverItem["tint"], string> = {
  1: "var(--color-chart-categorical-1)",
  2: "var(--color-chart-categorical-2)",
  3: "var(--color-chart-categorical-3)",
  4: "var(--color-chart-categorical-4)",
  5: "var(--color-chart-categorical-5)",
};

/**
 * The cut-paper shapes: flat, slightly irregular blobs and a leaf, placed round the middle of a 400 × 500 tile so they
 * peek out from behind the product. Swap these paths for the brand's own silhouettes (fruit, tools, flowers) in your copy.
 */
const shapes = [
  { d: "M70 120c38-46 112-40 130 8 16 44-22 92-74 92-58 0-90-54-56-100Z", x: -10, y: 20, turn: -18 },
  { d: "M268 70c44-10 88 22 86 66-2 40-46 62-84 46-42-18-48-102-2-112Z", x: 18, y: -12, turn: 14 },
  { d: "M300 300c52 2 84 58 54 100-30 40-104 34-118-14-12-42 18-88 64-86Z", x: 20, y: 16, turn: 22 },
  { d: "M60 330c40-30 104-8 108 42 4 46-52 80-98 54-38-22-44-70-10-96Z", x: -18, y: 14, turn: -24 },
  { d: "M190 400c30-60 90-70 110-40-24 10-56 44-110 40Z", x: 0, y: 24, turn: 30 },
  { d: "M150 40c20-30 70-34 80 0-16 16-50 24-80 0Z", x: -4, y: -20, turn: -12 },
] as const;

function Product({ product, index }: { product: ProductsShapeHoverItem; index: number }) {
  const reduce = useReducedMotion();
  const [on, setOn] = useState(false);
  const state = on ? "on" : "off";

  const fill: Variants = { off: { opacity: 0 }, on: { opacity: 1, transition: { duration: 0.25, ease: [0.23, 1, 0.32, 1] } } };
  const shape: Variants = {
    off: () => ({ opacity: 0, scale: reduce ? 1 : 0.4, x: 0, y: 0, rotate: 0, transition: { duration: 0.18, ease: [0.23, 1, 0.32, 1] } }),
    on: (i: number) =>
      reduce
        ? { opacity: 1, scale: 1, x: 0, y: 0, rotate: 0, transition: { duration: 0.2 } }
        : {
            opacity: 1,
            scale: 1,
            x: shapes[i].x,
            y: shapes[i].y,
            rotate: shapes[i].turn,
            transition: { type: "spring", duration: 0.5, bounce: 0.3, delay: i * 0.03 },
          },
  };
  const lift: Variants = {
    off: { rotate: 0, y: 0, transition: { type: "spring", duration: 0.4, bounce: 0 } },
    on: reduce ? { rotate: 0, y: 0 } : { rotate: index % 2 ? 4 : -4, y: -10, transition: { type: "spring", duration: 0.45, bounce: 0.25 } },
  };

  return (
    <li>
      <a
        href={product.href}
        className={linkClasses}
        onPointerEnter={(event) => event.pointerType === "mouse" && setOn(true)}
        onPointerLeave={() => setOn(false)}
        onFocus={(event) => event.currentTarget.matches(":focus-visible") && setOn(true)}
        onBlur={() => setOn(false)}
      >
        <motion.div className={tileClasses} initial={false} animate={state} data-slot="tile" data-on={on ? "" : undefined}>
          <motion.div className="absolute inset-0 -z-10" style={{ backgroundColor: fills[product.tint] }} variants={fill} />
          <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
            {shapes.map((s, i) => (
              <motion.path key={i} d={s.d} fill={inks[product.tint]} custom={i} variants={shape} style={{ transformBox: "fill-box", transformOrigin: "center" }} />
            ))}
          </svg>
          <motion.div className={pictureClasses} variants={lift} aria-hidden="true">
            {product.picture}
          </motion.div>
        </motion.div>
        <h3 className={nameClasses}>{product.name}</h3>
        <p className={lineClasses}>{product.line}</p>
      </a>
    </li>
  );
}

export function ProductsShapeHover({ eyebrow, heading, action, products, tone = "default", className }: ProductsShapeHoverProps) {
  const headingId = useId();

  return (
    <div className={cn("relative w-full", className)} data-pattern="products-shape-hover">
      {/* WMDS Band: full width, the page grid inside, Band `md` spacing (48 top and bottom; Spacing S8). */}
      <Band tone={tone} aria-labelledby={headingId}>
        <div className={headerClasses}>
          {eyebrow != null ? (
            // Tight to the heading (12px, Eyebrow E5).
            <p className="mb-3 type-eyebrow text-muted" data-slot="eyebrow" data-slot-optional="">
              {eyebrow}
            </p>
          ) : null}
          <h2 id={headingId} className={headingClasses} data-slot="heading">
            {heading}
          </h2>
        </div>

        <ul className={listClasses} data-slot="products">
          {products.map((product, index) => (
            <Product key={product.name} product={product} index={index} />
          ))}
        </ul>

        {action != null ? (
          <div className="col-span-full mt-10 flex md:mt-12 md:justify-center" data-slot="action" data-slot-optional="">
            {action}
          </div>
        ) : null}
      </Band>
    </div>
  );
}
