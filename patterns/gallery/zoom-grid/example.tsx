/**
 * Example content for Gallery — Zoom Grid: nine pictures of a small studio's days. The pictures are flat SVG
 * compositions in WMDS chart colours (licence-free stand-ins for real photos of the team and the room); a client page
 * uses its own.
 */
import type { ReactNode } from "react";
import { GalleryZoomGrid } from "./GalleryZoomGrid";

export const meta = {
  type: "Gallery",
  name: "Gallery — Zoom Grid",
  purpose: "A studio's pictures as a 3 × 3 mosaic that pins and grows on scroll until the centre picture fills the screen, then shows its caption.",
  /** Moves as the page scrolls: the gallery shows it a screen tall and scrolls inside the frame. */
  scroll: true,
};

const c = (n: number) => `var(--color-chart-categorical-${n})`;

function Picture({ label, field, children }: { label: string; field: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} className="block size-full">
      <rect width="800" height="600" fill={field} />
      {children}
    </svg>
  );
}

const pictures = [
  <Picture key="1" label="A long table with laptops open, seen from above" field={c(4)}>
    <rect x="120" y="200" width="560" height="200" rx="16" fill={c(5)} />
    <rect x="170" y="240" width="110" height="70" rx="6" fill={c(1)} />
    <rect x="345" y="240" width="110" height="70" rx="6" fill={c(3)} />
    <rect x="520" y="240" width="110" height="70" rx="6" fill={c(1)} />
  </Picture>,
  <Picture key="2" label="A wall of printed pages pinned in rows" field={c(5)}>
    {[0, 1, 2].map((r) => [0, 1, 2, 3].map((k) => <rect key={`${r}${k}`} x={150 + k * 135} y={110 + r * 135} width="100" height="110" rx="4" fill={(r + k) % 2 ? c(3) : c(2)} />))}
  </Picture>,
  <Picture key="3" label="Two people laughing on a sofa" field={c(2)}>
    <circle cx="320" cy="250" r="55" fill={c(5)} />
    <circle cx="480" cy="250" r="55" fill={c(5)} />
    <rect x="200" y="340" width="400" height="140" rx="40" fill={c(1)} />
  </Picture>,
  <Picture key="4" label="A camera on a tripod by the window" field={c(1)}>
    <rect x="560" y="80" width="160" height="300" fill={c(2)} />
    <rect x="300" y="220" width="160" height="100" rx="12" fill={c(5)} />
    <path d="M380 320 L320 520 M380 320 L380 520 M380 320 L440 520" stroke={c(5)} strokeWidth="14" />
  </Picture>,
  <Picture key="5" label="The whole team around the studio's big table, mid-review, sketches spread between them" field={c(3)}>
    <rect y="380" width="800" height="220" fill={c(5)} />
    <rect x="120" y="360" width="560" height="60" rx="10" fill={c(4)} />
    {[160, 290, 420, 550].map((x, i) => (
      <g key={x}>
        <circle cx={x + 45} cy="220" r="50" fill={i % 2 ? c(1) : c(2)} />
        <rect x={x} y="280" width="90" height="90" rx="30" fill={i % 2 ? c(1) : c(2)} />
      </g>
    ))}
    <rect x="200" y="372" width="90" height="36" rx="4" fill={c(5)} />
    <rect x="470" y="372" width="120" height="36" rx="4" fill={c(5)} />
  </Picture>,
  <Picture key="6" label="A shelf of plants and books" field={c(4)}>
    <rect x="100" y="300" width="600" height="20" fill={c(5)} />
    <circle cx="200" cy="250" r="50" fill={c(1)} />
    <rect x="300" y="190" width="40" height="110" fill={c(2)} />
    <rect x="350" y="210" width="40" height="90" fill={c(3)} />
    <circle cx="560" cy="240" r="60" fill={c(1)} />
  </Picture>,
  <Picture key="7" label="A sketchbook open on a desk with pens" field={c(2)}>
    <rect x="200" y="160" width="400" height="280" rx="8" fill={c(5)} />
    <rect x="398" y="160" width="4" height="280" fill={c(4)} />
    <rect x="620" y="200" width="16" height="200" rx="8" fill={c(3)} />
  </Picture>,
  <Picture key="8" label="Coffee cups lined up on the counter" field={c(5)}>
    {[180, 320, 460, 600].map((x, i) => (
      <rect key={x} x={x - 45} y="260" width="90" height="120" rx="14" fill={i % 2 ? c(3) : c(1)} />
    ))}
    <rect x="80" y="380" width="640" height="24" fill={c(4)} />
  </Picture>,
  <Picture key="9" label="The front door at dusk, the sign lit" field={c(1)}>
    <rect x="300" y="160" width="200" height="440" rx="100" fill={c(5)} />
    <rect x="320" y="90" width="160" height="40" rx="6" fill={c(3)} />
  </Picture>,
];

export default function Example() {
  return (
    <GalleryZoomGrid
      eyebrow="The studio"
      heading="Five people, one big table."
      intro="Most of the work happens around one table in east Austin: sketches out, laptops closed, everyone in the same conversation."
      pictures={pictures}
      caption="Thursday review: every project, every week, with everyone in the room."
    />
  );
}
