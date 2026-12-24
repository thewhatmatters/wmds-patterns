/**
 * Locations — Neighbourhood Model: what's around a business, as an architect's model of its streets (after Belgrade
 * Arbor's "What's around"). A list of nearby places in large type on the left; on the right the neighbourhood in real
 * 3D, with the business as the one coloured building. Choose a place and its building takes colour, the walk draws
 * itself along the streets from the business's door, and the camera eases so both ends are in view. The chosen
 * place's minutes, a few lines, a picture and directions sit under the list (in place, on phones).
 *
 * Everything is data in metres: streets as lines, buildings as footprints with heights, water and green areas. The
 * walk isn't data: `findWalk` finds the shortest way along the street lines, so it can't cut through a building and
 * its length can be checked against the minutes you print.
 *
 * three.js draws, Motion moves. The camera, the turn, each building's colour and each walk are Motion values; three
 * draws one frame when one of them changes and none at rest or off screen. three (`three`, MIT) is imported when the
 * section comes near the screen, so it is never in the page's first bundle.
 *
 * Until then, without WebGL and without JavaScript, an SVG of the same area stands in its place. It's drawn from the
 * same data with the same camera (`project`), so the change to 3D doesn't move anything, and it shows the chosen place
 * and its walk too.
 *
 * Reduced motion: a choice changes everything at once, with the walk fully drawn. The markup is the same either way.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { animate, motionValue, useReducedMotion, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { Band, IconButton, TextLink, cn, type BandTone } from "@thewhatmatters/wmds";
import type { BufferGeometry as ThreeGeometry, Material as ThreeMaterial } from "three";

/** A point in metres: x to the east, y to the north, from any origin near the business. */
export type NeighbourhoodPoint = [x: number, y: number];

export interface NeighbourhoodStreet {
  /** The street's middle line. Streets that meet must share the point where they meet. */
  line: NeighbourhoodPoint[];
  /** Metres across. Default 10. */
  width?: number;
}

export interface NeighbourhoodBuilding {
  /** The outline on the ground, corner by corner (either way round; no holes). */
  footprint: NeighbourhoodPoint[];
  /** Metres tall. */
  height: number;
}

export interface NeighbourhoodArea {
  streets: NeighbourhoodStreet[];
  /** Every ordinary building, including the ones your places are in. Leave the business itself out. */
  buildings: NeighbourhoodBuilding[];
  /** Rivers, lakes, the sea: outlines. */
  water?: NeighbourhoodPoint[][];
  /** Parks and gardens: outlines. */
  greens?: NeighbourhoodPoint[][];
  /** Paved squares: outlines. */
  squares?: NeighbourhoodPoint[][];
  /** Single trees. */
  trees?: NeighbourhoodPoint[];
}

export interface NeighbourhoodBusiness {
  /** The name over its building: "Hotel Ostrel". */
  name: string;
  /** Its front door, where every walk starts. */
  position: NeighbourhoodPoint;
  building: NeighbourhoodBuilding;
}

export interface NeighbourhoodPlace {
  id: string;
  name: string;
  /** What it is, in a word or two: "Bakery", "Tram and train". */
  kind: string;
  /** Minutes from the business: on foot, and by car or by public transport if you give them. */
  minutes: { walk: number; drive?: number; transit?: number };
  /** One or two sentences. */
  text: ReactNode;
  /** Its front door. The nearest building in the area takes the colour. */
  position: NeighbourhoodPoint;
  /** Optional: a map link for directions. */
  directions?: string;
  /** Optional slot: a picture of the place (an `<img>` with `alt`), cropped 3:2. */
  picture?: ReactNode;
}

export interface LocationsNeighbourhoodModelProps {
  /** Optional: a short label above the heading. */
  eyebrow?: ReactNode;
  /** The section's heading, an `h2`. */
  heading: ReactNode;
  business: NeighbourhoodBusiness;
  /** Four to eight places reads best. The first is chosen at the start. */
  places: NeighbourhoodPlace[];
  area: NeighbourhoodArea;
  /** One sentence for the model as a picture: what's where. Read out in place of the canvas. */
  description: string;
  /** The one colour in the model: the brand's, or a WMDS chart colour (1–5). Default `brand`. */
  accent?: "brand" | 1 | 2 | 3 | 4 | 5;
  /** The resting view in degrees: 0 looks north, positive walks round to the east. Default 20. */
  turn?: number;
  /** Optional: the map data's credit, e.g. "© OpenStreetMap contributors" (required with OpenStreetMap data). */
  credit?: ReactNode;
  /** The WMDS Band tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Classes. Every one is written out in full (never interpolated) so Tailwind sees it.                                 */
/* ------------------------------------------------------------------------------------------------------------------ */

const HEADER = "relative z-20 col-span-full lg:pointer-events-none lg:col-start-1 lg:col-span-5";
const HEADING = "text-balance type-display-3 text-fg";
/** Below lg the model stays at the top of the screen while the list scrolls under it, so a choice and what it changes are
 * seen together. From lg it fills the section's height and runs off the right edge, starting behind the list. */
const STAGE =
  "sticky top-0 z-10 col-span-full -mx-[var(--grid-margin)] mt-6 h-[min(75vw,46svh)] touch-pan-y overflow-clip bg-bg select-none data-[ready]:cursor-grab data-[dragging]:cursor-grabbing lg:absolute lg:-inset-y-[calc(var(--leading-base)*2)] lg:right-[calc((100%_-_100vw)/2)] lg:left-[32%] lg:z-0 lg:mx-0 lg:mt-0 lg:h-auto lg:bg-transparent";
/** The model is a picture, so forced-colours mode leaves its colours alone. It fades into the page at every edge; from lg the left fade is wide enough to keep the list on clean ground. */
const FADE =
  "absolute inset-0 forced-color-adjust-none mask-t-from-82% mask-b-from-84% mask-x-from-90% lg:mask-t-from-78% lg:mask-r-from-86% lg:mask-l-from-74% lg:mask-l-to-86%";
const LAYER = "absolute inset-0 size-full";
const MARKERS = "pointer-events-none absolute inset-0 overflow-clip [container-type:size]";
const TURN =
  "absolute right-[var(--grid-margin)] bottom-3 flex items-center rounded-full bg-[var(--color-background-surface)] p-0.5 text-fg shadow-[var(--shadow-raised)] lg:right-[max(var(--grid-margin),calc((100vw_-_var(--grid-max))/2_+_var(--grid-margin)))] lg:bottom-[calc(var(--leading-base)*2)]";
const CHOICES = "relative z-0 col-span-full mt-4 lg:pointer-events-none lg:z-10 lg:col-start-1 lg:col-span-5 lg:mt-2";
const LIST = "flex flex-col divide-y divide-border lg:grid lg:divide-y-0";
const ITEM = "lg:contents";
/** The names. Scrolled into view (by a tab or an arrow key) they stop below the model, not under it. */
const NAME =
  "relative flex min-h-14 cursor-pointer scroll-mt-[calc(min(75vw,46svh)_+_1rem)] scroll-mb-8 flex-wrap items-baseline gap-x-3 py-3 type-heading-1 transition-colors duration-150 ease-out lg:pointer-events-auto lg:min-h-11 lg:w-fit lg:scroll-mt-8 lg:py-1.5 lg:hover:text-fg";
const NAME_ON = "text-fg";
/** The rest wait in a quieter ink (4.9:1 on the page in light, 6.9:1 in dark). */
const NAME_OFF = "text-[color-mix(in_srgb,var(--color-text-primary)_62%,var(--color-background-body))]";
const RADIO = "peer absolute -inset-x-3 inset-y-0 h-full w-[calc(100%_+_1.5rem)] cursor-pointer appearance-none rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]";
/** The chosen name's mark: a bar in the model's colour at its start, so the choice isn't told by ink alone. A
 * border, not a fill, so it stays in forced-colours mode. */
const MARK =
  "pointer-events-none absolute inset-y-3 -left-3 border-l-2 origin-center scale-y-0 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] peer-checked:scale-y-100 motion-reduce:transition-none lg:inset-y-2";
/** Below lg a detail opens under its own name; from lg all of them share one cell under the list, so the tallest sets
 * the height and changing place moves nothing. */
const DETAIL =
  "invisible grid grid-rows-[0fr] transition-[grid-template-rows,visibility,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none lg:col-start-1 lg:grid-rows-[1fr] lg:opacity-0 lg:duration-200";
const DETAIL_ON = "visible grid-rows-[1fr] lg:opacity-100 lg:pointer-events-auto";
const DETAIL_BODY = "relative -mx-1 min-h-0 overflow-clip px-1 lg:mx-0 lg:overflow-visible lg:px-0";
const DETAIL_INNER = "flex flex-col gap-4 pb-6 lg:mt-4 lg:border-t lg:border-border lg:pt-6 lg:pb-0";
const PICTURE = "aspect-[3/2] w-full max-w-60 overflow-hidden rounded-md [&>*]:size-full [&>img]:object-cover";
const PILL =
  "absolute left-0 flex h-8 origin-bottom -translate-x-1/2 items-center gap-2 rounded-full px-3 type-label whitespace-nowrap shadow-[var(--shadow-raised)] transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";
const STEM = "absolute bottom-0 left-0 w-px -translate-x-1/2 bg-fg";

/* ------------------------------------------------------------------------------------------------------------------ */
/* The walk: the shortest way along the street lines.                                                                  */
/* ------------------------------------------------------------------------------------------------------------------ */

type P = NeighbourhoodPoint;
const gap = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const keyOf = (p: P) => `${p[0]},${p[1]}`;

/** Metres along a line. */
export const walkLength = (line: P[]) => line.reduce((sum, p, i) => (i ? sum + gap(line[i - 1], p) : 0), 0);

/**
 * The way on foot from one door to another: out to the nearest street, along the streets by the shortest route
 * (Dijkstra over the points streets share), and in to the other door. If the streets don't connect the two, the line
 * stops at the end of the network it can reach (for the example, `npm run check` fails).
 */
export function findWalk(streets: NeighbourhoodStreet[], from: P, to: P): P[] {
  const links = new Map<string, { at: P; next: Map<string, number> }>();
  const node = (p: P) => {
    const key = keyOf(p);
    if (!links.has(key)) links.set(key, { at: p, next: new Map() });
    return links.get(key)!;
  };
  const join = (a: P, b: P) => {
    node(a).next.set(keyOf(b), gap(a, b));
    node(b).next.set(keyOf(a), gap(a, b));
  };
  for (const { line } of streets) line.forEach((p, i) => i > 0 && join(line[i - 1], p));
  /** The closest point on any street, joined to that stretch's two ends. */
  const step = (door: P) => {
    let best = { distance: Infinity, at: door, a: door, b: door };
    for (const { line } of streets) {
      for (let i = 1; i < line.length; i += 1) {
        const [a, b] = [line[i - 1], line[i]];
        const long = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
        const t = Math.max(0, Math.min(1, ((door[0] - a[0]) * (b[0] - a[0]) + (door[1] - a[1]) * (b[1] - a[1])) / long));
        const at: P = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
        if (gap(door, at) < best.distance) best = { distance: gap(door, at), at, a, b };
      }
    }
    return best;
  };
  const start = step(from);
  const end = step(to);
  for (const s of [start, end]) {
    if (keyOf(s.at) !== keyOf(s.a)) join(s.at, s.a);
    if (keyOf(s.at) !== keyOf(s.b)) join(s.at, s.b);
  }
  // Both doors on the same stretch of street: straight along it.
  if (keyOf(start.a) === keyOf(end.a) && keyOf(start.b) === keyOf(end.b) && keyOf(start.at) !== keyOf(end.at)) join(start.at, end.at);

  const best = new Map<string, { cost: number; via?: string }>([[keyOf(start.at), { cost: 0 }]]);
  const open = new Set([keyOf(start.at)]);
  while (open.size) {
    const here = [...open].reduce((a, b) => (best.get(b)!.cost < best.get(a)!.cost ? b : a));
    if (here === keyOf(end.at)) break;
    open.delete(here);
    for (const [next, cost] of links.get(here)?.next ?? []) {
      const total = best.get(here)!.cost + cost;
      if (total >= (best.get(next)?.cost ?? Infinity)) continue;
      best.set(next, { cost: total, via: here });
      open.add(next);
    }
  }
  const way: P[] = [];
  for (let key: string | undefined = best.has(keyOf(end.at)) ? keyOf(end.at) : keyOf(start.at); key; key = best.get(key)?.via) way.unshift(links.get(key)?.at ?? start.at);
  const whole = [from, ...way, ...(best.has(keyOf(end.at)) ? [to] : [])];
  return whole.filter((p, i) => i === 0 || gap(p, whole[i - 1]) > 0.5);
}

/** The same line with its corners rounded, as people cut them. */
function rounded(line: P[], radius: number): P[] {
  const out: P[] = [line[0]];
  for (let i = 1; i < line.length - 1; i += 1) {
    const [a, b, c] = [line[i - 1], line[i], line[i + 1]];
    const cut = (to: P): P => {
      const t = Math.min(radius, gap(b, to) / 2) / gap(b, to);
      return [b[0] + (to[0] - b[0]) * t, b[1] + (to[1] - b[1]) * t];
    };
    const [p, q] = [cut(a), cut(c)];
    for (let s = 0; s <= 4; s += 1) {
      const t = s / 4;
      out.push([(1 - t) ** 2 * p[0] + 2 * t * (1 - t) * b[0] + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * b[1] + t * t * q[1]]);
    }
  }
  out.push(line[line.length - 1]);
  return out;
}

/** The two edges of a band of a given width along a line. */
function edges(line: P[], width: number): { left: P[]; right: P[] } {
  const left: P[] = [];
  const right: P[] = [];
  line.forEach((p, i) => {
    const before = line[i - 1] ?? p;
    const after = line[i + 1] ?? p;
    const d1 = gap(before, p) || 1;
    const d2 = gap(p, after) || 1;
    const a: P = i ? [(p[0] - before[0]) / d1, (p[1] - before[1]) / d1] : [(after[0] - p[0]) / d2, (after[1] - p[1]) / d2];
    const b: P = i < line.length - 1 ? [(after[0] - p[0]) / d2, (after[1] - p[1]) / d2] : a;
    let nx = -(a[1] + b[1]);
    let ny = a[0] + b[0];
    const n = Math.hypot(nx, ny) || 1;
    nx /= n;
    ny /= n;
    // Longer at a corner, so the band keeps its width round it (never more than double).
    const reach = Math.min(2, 1 / Math.max(0.5, nx * -b[1] + ny * b[0])) * (width / 2);
    left.push([p[0] + nx * reach, p[1] + ny * reach]);
    right.push([p[0] - nx * reach, p[1] - ny * reach]);
  });
  return { left, right };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* The camera, shared by the SVG and three: a frame 1200 × 900 around the middle, fitted inside the stage.             */
/* ------------------------------------------------------------------------------------------------------------------ */

const HALF_W = 600;
const HALF_H = 450;
/** Half the vertical field of view, as a tangent (24° in all): long, like a photo of a model on a table. */
const LENS = Math.tan((12 * Math.PI) / 180);
/** How far down the camera looks. Steep enough that a street isn't hidden by the houses in front of it. */
const PITCH = (47 * Math.PI) / 180;
/** How far the visitor can turn the model either way, and one press of a turn button. */
const ARC = 40;
const STEP = 20;

interface View {
  /** The point on the ground in the middle of the frame. */
  x: number;
  y: number;
  /** Metres from there to the camera. */
  distance: number;
  /** Degrees round from looking north. */
  turn: number;
}

/** Where a point (metres, `up` above the ground) lands in the frame, from its middle, and how far away it is. */
function project(view: View, x: number, y: number, up = 0) {
  const a = (view.turn * Math.PI) / 180;
  const [sin, cos] = [Math.sin(a), Math.cos(a)];
  const [px, py] = [x - view.x, y - view.y];
  const depth = view.distance - (px * sin * Math.cos(PITCH) - py * cos * Math.cos(PITCH) + up * Math.sin(PITCH));
  const scale = HALF_H / LENS / Math.max(depth, 1);
  return {
    x: (px * cos + py * sin) * scale,
    y: -(-px * sin * Math.sin(PITCH) + py * cos * Math.sin(PITCH) + up * Math.cos(PITCH)) * scale,
    depth,
  };
}

/** The view that holds both ends of a walk, at any turn: the middle of it, and further back for a longer one. */
function viewOf(walk: P[], turn: number): View {
  const xs = walk.map((p) => p[0]);
  const ys = walk.map((p) => p[1]);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  const y = (Math.min(...ys) + Math.max(...ys)) / 2;
  const reach = Math.max(...walk.map((p) => gap(p, [x, y])));
  return { x, y, distance: Math.max(880, (reach + 40) * 5.9), turn };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* What the SVG and three both draw.                                                                                   */
/* ------------------------------------------------------------------------------------------------------------------ */

interface Plan {
  /** Ordinary buildings, without the places' own. */
  others: NeighbourhoodBuilding[];
  /** Per place: its building (if one stands within 40 m of its door), the walk, and the marker's foot. */
  places: { building?: NeighbourhoodBuilding; walk: P[]; path: P[]; anchor: [number, number, number] }[];
  home: { building: NeighbourhoodBuilding; anchor: [number, number, number] };
  /** The model thins out into the page between these distances from the business. */
  fade: [number, number];
  centre: P;
}

const middle = (ring: P[]): P => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
/** Corners the same way round everywhere (anticlockwise from above). */
const turned = (b: NeighbourhoodBuilding): NeighbourhoodBuilding => {
  const area = b.footprint.reduce((s, p, i) => s + p[0] * b.footprint[(i + 1) % b.footprint.length][1] - b.footprint[(i + 1) % b.footprint.length][0] * p[1], 0);
  return area < 0 ? { ...b, footprint: [...b.footprint].reverse() } : b;
};
/** How close a point is to a building's outline. */
const toOutline = (p: P, ring: P[]) =>
  Math.min(
    ...ring.map((a, i) => {
      const b = ring[(i + 1) % ring.length];
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (gap(a, b) ** 2 || 1)));
      return gap(p, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }),
  );

function planOf(area: NeighbourhoodArea, business: NeighbourhoodBusiness, places: NeighbourhoodPlace[]): Plan {
  const all = area.buildings.map(turned);
  const home = turned(business.building);
  const own = new Set<number>();
  const planned = places.map((place) => {
    let best = -1;
    let near = 40;
    all.forEach((b, i) => {
      const d = toOutline(place.position, b.footprint);
      if (d < near) [near, best] = [d, i];
    });
    if (best >= 0) own.add(best);
    const building = best >= 0 ? all[best] : undefined;
    const walk = findWalk(area.streets, business.position, place.position);
    const foot = building ? middle(building.footprint) : place.position;
    return { building, walk, path: rounded(walk, 7), anchor: [foot[0], foot[1], building?.height ?? 0] as [number, number, number] };
  });
  const centre = business.position;
  const reach = Math.max(...all.map((b) => gap(middle(b.footprint), centre)));
  const foot = middle(home.footprint);
  // The outer third thins out, but never a place someone can choose.
  const furthest = Math.max(...planned.map((p) => gap([p.anchor[0], p.anchor[1]], centre))) + 30;
  return {
    others: all.filter((_, i) => !own.has(i)),
    places: planned,
    home: { building: home, anchor: [foot[0], foot[1], home.height] },
    fade: [Math.min(reach * 0.92, Math.max(reach * 0.62, furthest)), reach],
    centre,
  };
}

/** The model's materials, mixed from WMDS tokens so they follow the brand and the theme. three reads the same strings
 * through a probe (`readColour`). */
const page = "var(--color-background-body)";
const ink = "var(--color-text-primary)";
/** Lamplight, for the evening theme's streets and windows. */
const lamp = "color-mix(in srgb, var(--color-chart-categorical-5) 45%, var(--color-chart-categorical-4))";
const PAINT = {
  page,
  ink,
  ground: `color-mix(in srgb, ${ink} 6%, ${page})`,
  card: `light-dark(color-mix(in srgb, ${page} 40%, white), color-mix(in srgb, white 25%, ${page}))`,
  street: `light-dark(color-mix(in srgb, ${ink} 13%, ${page}), color-mix(in srgb, ${lamp} 24%, ${page}))`,
  square: `light-dark(color-mix(in srgb, ${ink} 9%, ${page}), color-mix(in srgb, ${lamp} 34%, ${page}))`,
  water: `color-mix(in srgb, var(--color-chart-categorical-1) 34%, ${page})`,
  green: `color-mix(in srgb, var(--color-chart-categorical-3) 30%, ${page})`,
  tree: `color-mix(in srgb, var(--color-chart-categorical-3) 62%, ${page})`,
  lamp,
} as const;
const ACCENTS: Record<NonNullable<LocationsNeighbourhoodModelProps["accent"]>, string> = {
  brand: "var(--color-brand)",
  1: "var(--color-chart-categorical-1)",
  2: "var(--color-chart-categorical-2)",
  3: "var(--color-chart-categorical-3)",
  4: "var(--color-chart-categorical-4)",
  5: "var(--color-chart-categorical-5)",
};
/** Where the light comes from (towards it): the south-west, fairly high. */
const SUN: [number, number, number] = [-0.62, -0.42, 0.66];
/** How much of the colour the chosen place takes: clearly coloured, and still second to the business. */
const CHOSEN = 0.62;
const softened = (accent: string) => `color-mix(in srgb, ${accent} ${CHOSEN * 100}%, ${PAINT.card})`;
/** How wide the drawn walk is, in metres. */
const WALK_WIDTH = 5.5;
/** How much of the walk shows through a building that stands in front of it. */
const BEHIND = 0.5;

/* ------------------------------------------------------------------------------------------------------------------ */
/* The still: the same model as an SVG.                                                                                */
/* ------------------------------------------------------------------------------------------------------------------ */

/** A wall in one of eight steps of shade; the card ones are named once, as there are hundreds. */
const shaded = (paint: string, step: number) => `color-mix(in srgb, black ${step * 6}%, ${paint})`;
const WALLS = { fill: PAINT.card, ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((n) => [`--w${n}`, shaded(PAINT.card, n)])) } as React.CSSProperties;

function Still({ plan, area, view, chosen, accent }: { plan: Plan; area: NeighbourhoodArea; view: View; chosen: number; accent: string }) {
  const id = useId();
  const drawing = useMemo(() => {
    const at = (p: P, up = 0) => {
      const q = project(view, p[0], p[1], up);
      return `${Math.round(q.x)} ${Math.round(q.y)}`;
    };
    const ring = (points: P[], up = 0) => `M${points.map((p) => at(p, up)).join("L")}Z`;
    const seen = (p: P) => {
      const q = project(view, p[0], p[1]);
      return Math.abs(q.x) < 760 && Math.abs(q.y) < 660 && gap(p, plan.centre) < plan.fade[1];
    };
    const band = (line: P[], width: number) => {
      const { left, right } = edges(line, width);
      return ring([...left, ...right.reverse()]);
    };
    const all = [
      ...plan.others.map((b) => ({ b, paint: PAINT.card as string })),
      ...plan.places.flatMap(({ building: b }, i) => (b ? [{ b, paint: i === chosen ? softened(accent) : (PAINT.card as string) }] : [])),
      { b: plan.home.building, paint: accent },
    ].filter(({ b }) => seen(middle(b.footprint)));
    // Shadows on the ground: each outline, its shifted copy, and the sides between them, all in one shape.
    const throwBy = (h: number): P => [(-SUN[0] / SUN[2]) * h, (-SUN[1] / SUN[2]) * h];
    const shadow = all
      .map(({ b }) => {
        const [dx, dy] = throwBy(b.height);
        const f = b.footprint;
        return (
          ring(f.map((p) => [p[0] + dx, p[1] + dy])) +
          f
            .map((p, i): [P, P] => [p, f[(i + 1) % f.length]])
            .filter(([p, q]) => (q[1] - p[1]) * dx - (q[0] - p[0]) * dy > 0)
            .map(([p, q]) => ring([p, q, [q[0] + dx, q[1] + dy], [p[0] + dx, p[1] + dy]]))
            .join("")
        );
      })
      .join("");
    const a = (view.turn * Math.PI) / 180;
    const solids = all
      .sort((m, n) => project(view, ...middle(n.b.footprint)).depth - project(view, ...middle(m.b.footprint)).depth)
      .map(({ b, paint }) => {
        const f = b.footprint;
        const walls = f.flatMap((p, i) => {
          const q = f[(i + 1) % f.length];
          const l = gap(p, q) || 1;
          const [nx, ny] = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
          // Only the sides that face the camera.
          if (nx * Math.sin(a) - ny * Math.cos(a) <= 0.02) return [];
          const lit = Math.max(0, nx * SUN[0] + ny * SUN[1]);
          return [{ d: `M${at(p)}L${at(q)}L${at(q, b.height)}L${at(p, b.height)}Z`, shade: Math.round((1 - lit) * 7) }];
        });
        return { paint, walls, roof: ring(f, b.height) };
      });
    const middleOf = project(view, ...plan.centre);
    const across = Math.hypot(project(view, plan.centre[0] + plan.fade[1] * Math.cos(a), plan.centre[1] + plan.fade[1] * Math.sin(a)).x - middleOf.x);
    return {
      ground: `${Math.round(middleOf.x)} ${Math.round(middleOf.y)}`,
      across: Math.round(across),
      streets: area.streets.map((s) => band(s.line, s.width ?? 10)).join(""),
      water: (area.water ?? []).map((r) => ring(r)).join(""),
      greens: (area.greens ?? []).map((r) => ring(r)).join(""),
      squares: (area.squares ?? []).map((r) => ring(r)).join(""),
      shadow,
      solids,
      walk: plan.places[chosen] ? band(plan.places[chosen].path, WALK_WIDTH) : "",
      trees: (area.trees ?? []).filter(seen).map((p) => {
        const q = project(view, p[0], p[1], 4);
        return { x: Math.round(q.x), y: Math.round(q.y), r: Math.round((3.6 * HALF_H * 10) / LENS / q.depth) / 10 };
      }),
    };
  }, [plan, area, view, chosen, accent]);

  return (
    <svg viewBox="-600 -450 1200 900" className={cn(LAYER, "overflow-visible")} aria-hidden="true" data-slot="still">
      <defs>
        <radialGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform={`translate(${drawing.ground}) scale(${drawing.across} ${Math.round(drawing.across * Math.sin(PITCH))})`}>
          <stop offset={(plan.fade[0] / plan.fade[1]).toFixed(2)} stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id={`${id}-m`} maskUnits="userSpaceOnUse" x="-1200" y="-900" width="2400" height="1800">
          <rect x="-1200" y="-900" width="2400" height="1800" fill={`url(#${id}-g)`} />
        </mask>
      </defs>
      <g mask={`url(#${id}-m)`}>
        <rect x="-1200" y="-900" width="2400" height="1800" style={{ fill: PAINT.ground }} />
        <path d={drawing.squares} style={{ fill: PAINT.square }} />
        <path d={drawing.greens} style={{ fill: PAINT.green }} />
        <path d={drawing.water} style={{ fill: PAINT.water }} />
        <path d={drawing.streets} style={{ fill: PAINT.street }} />
        <path d={drawing.shadow} fill="black" className="opacity-20" />
        <path d={drawing.walk} style={{ fill: accent }} />
        <g stroke="black" strokeOpacity="0.12" strokeWidth="0.8" strokeLinejoin="round" style={WALLS}>
          {drawing.solids.map((s, i) => (
            <g key={i} style={s.paint === PAINT.card ? undefined : { fill: s.paint }}>
              {s.walls.map((w, j) => (
                <path key={j} d={w.d} style={{ fill: s.paint === PAINT.card ? `var(--w${w.shade})` : shaded(s.paint, w.shade) }} />
              ))}
              <path d={s.roof} />
            </g>
          ))}
        </g>
        <g style={{ fill: PAINT.tree }}>
          {drawing.trees.map((t, i) => (
            <circle key={i} cx={t.x} cy={t.y} r={t.r} />
          ))}
        </g>
        <path d={drawing.walk} style={{ fill: accent }} opacity={BEHIND} />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* The model in 3D: three draws on demand, reading everything that moves from Motion values.                           */
/* ------------------------------------------------------------------------------------------------------------------ */

interface Moving {
  x: MotionValue<number>;
  y: MotionValue<number>;
  distance: MotionValue<number>;
  turn: MotionValue<number>;
  /** Per place: how much colour its building has, how much of its walk is drawn, and how solid the walk is. */
  tint: MotionValue<number>[];
  drawn: MotionValue<number>[];
  ink: MotionValue<number>[];
}
const viewNow = (m: Moving): View => ({ x: m.x.get(), y: m.y.get(), distance: m.distance.get(), turn: m.turn.get() });

interface Stage {
  setVisible: (visible: boolean) => void;
  repaint: () => void;
  dispose: () => void;
}

/** A CSS colour (a token, a color-mix) as sRGB 0–1, read where the section sits, so its theme and tone apply. */
function readColour(probe: HTMLElement, css: string): [number, number, number] {
  probe.style.color = css;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext("2d", { willReadFrequently: true })!;
  pen.fillStyle = getComputedStyle(probe).color;
  pen.fillRect(0, 0, 1, 1);
  const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

/** In the evening theme some windows are lit: a grid on each wall (metres along it, and up), a few cells of it warm. */
const WINDOWS = `
  if (uEvening > 0.0 && vWall.z >= 0.0) {
    vec2 grid = vec2(vWall.x / 4.0, (vWall.y - 1.0) / 3.2);
    vec2 cell = floor(grid);
    vec2 soft = fwidth(grid) * 0.75;
    vec2 pane = smoothstep(vec2(0.26) - soft, vec2(0.26) + soft, fract(grid)) * (1.0 - smoothstep(vec2(0.74) - soft, vec2(0.74) + soft, fract(grid)));
    float lit = step(0.7, fract(sin(dot(vec3(cell, vWall.z), vec3(12.9898, 78.233, 37.719))) * 43758.5453)) * step(0.0, cell.y);
    outgoingLight += uLamp * pane.x * pane.y * lit * uEvening;
  }
`;

async function createStage(
  host: HTMLElement,
  probe: HTMLElement,
  plan: Plan,
  area: NeighbourhoodArea,
  accent: string,
  moving: Moving,
  events: { onFrame: (view: View) => void; onFirstFrame: () => void; onLost: () => void },
): Promise<Stage> {
  // Named parts only, so the bundler keeps just what the model uses.
  const {
    WebGLRenderer,
    Scene,
    PerspectiveCamera,
    Mesh,
    InstancedMesh,
    LineSegments,
    BufferGeometry,
    Float32BufferAttribute,
    IcosahedronGeometry,
    MeshLambertMaterial,
    MeshBasicMaterial,
    LineBasicMaterial,
    DirectionalLight,
    HemisphereLight,
    PointLight,
    ShapeUtils,
    Vector2,
    Matrix4,
    Color,
    DoubleSide,
    NoBlending,
    NoToneMapping,
    PCFShadowMap,
    SRGBColorSpace,
  } = await import("three");

  // A fresh canvas each time (StrictMode mounts twice; a canvas whose context was released can't be reused).
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 size-full opacity-0 transition-opacity duration-200 motion-reduce:transition-none";
  canvas.setAttribute("aria-hidden", "true");
  // Throws without WebGL: the caller keeps the still.
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NoToneMapping;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  // The light and the buildings never move against each other, so the shadows are drawn once.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 10, 4000);
  const materials: ThreeMaterial[] = [];
  const geometries: ThreeGeometry[] = [];
  const keep = <T extends ThreeGeometry>(g: T) => (geometries.push(g), g);

  /**
   * Every surface thins out into the page between the plan's two fade distances. Solid ones write a premultiplied
   * colour without blending, so what's nearest wins and nothing shows through; see-through ones scale their alpha.
   */
  const lights = { uEvening: { value: 0 }, uLamp: { value: new Color() } };
  const fading = <T extends ThreeMaterial>(material: T, solid = true, drawn?: { value: number }, windows = false): T => {
    if (solid) material.blending = NoBlending;
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, lights, { uDrawn: drawn ?? { value: 0 } });
      shader.vertexShader = shader.vertexShader
        .replace("void main() {", `varying vec2 vGround;\n${drawn ? "attribute float along;\nvarying float vAlong;\n" : ""}${windows ? "attribute vec3 wall;\nvarying vec3 vWall;\n" : ""}void main() {`)
        .replace(
          "#include <project_vertex>",
          `#include <project_vertex>
          vec4 onGround = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            onGround = instanceMatrix * onGround;
          #endif
          vGround = (modelMatrix * onGround).xz;
          ${drawn ? "vAlong = along;" : ""}
          ${windows ? "vWall = wall;" : ""}`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace("void main() {", `varying vec2 vGround;\n${drawn ? "uniform float uDrawn;\nvarying float vAlong;\n" : ""}${windows ? "uniform float uEvening;\nuniform vec3 uLamp;\nvarying vec3 vWall;\n" : ""}void main() {${drawn ? "\nif (vAlong > uDrawn) discard;" : ""}`)
        .replace("#include <opaque_fragment>", `${windows ? WINDOWS : ""}#include <opaque_fragment>`)
        .replace(
          "#include <dithering_fragment>",
          `#include <dithering_fragment>
          float held = 1.0 - smoothstep(${plan.fade[0].toFixed(1)}, ${plan.fade[1].toFixed(1)}, distance(vGround, vec2(${plan.centre[0].toFixed(2)}, ${(-plan.centre[1]).toFixed(2)})));
          ${solid ? "gl_FragColor = vec4(gl_FragColor.rgb * held, held);" : "gl_FragColor.a *= held;"}`,
        );
    };
    material.customProgramCacheKey = () => `${solid}-${!!drawn}-${windows}`;
    materials.push(material);
    return material;
  };

  /* Shapes. three's axes: x east, y up, z south. */
  const triangles = (ring: P[]) => ShapeUtils.triangulateShape(ring.map((p) => new Vector2(p[0], p[1])), []);
  const flat = (rings: P[][]) => {
    const position: number[] = [];
    const normal: number[] = [];
    for (const r of rings) {
      const points = turned({ footprint: r, height: 0 }).footprint;
      for (const t of triangles(points)) for (const i of t) position.push(points[i][0], 0, -points[i][1]), normal.push(0, 1, 0);
    }
    return keep(new BufferGeometry().setAttribute("position", new Float32BufferAttribute(position, 3)).setAttribute("normal", new Float32BufferAttribute(normal, 3)));
  };
  const strip = (line: P[], width: number, up: number) => {
    const { left, right } = edges(line, width);
    const position: number[] = [];
    const normal: number[] = [];
    const along: number[] = [];
    let far = 0;
    for (let i = 1; i < line.length; i += 1) {
      const next = far + gap(line[i - 1], line[i]);
      const corners: [P, number][] = [[right[i - 1], far], [right[i], next], [left[i], next], [right[i - 1], far], [left[i], next], [left[i - 1], far]];
      for (const [p, d] of corners) position.push(p[0], up, -p[1]), normal.push(0, 1, 0), along.push(d);
      far = next;
    }
    return { position, normal, along };
  };
  const solids = (buildings: NeighbourhoodBuilding[]) => {
    const position: number[] = [];
    const normal: number[] = [];
    const colour: number[] = [];
    const wall: number[] = [];
    const line: number[] = [];
    buildings.forEach(({ footprint: f, height: h }, n) => {
      // Pieces of card are never quite the same white; the foot of a wall is a little darker, where light can't reach.
      const tone = 1 - ((n * 7) % 5) * 0.012;
      f.forEach((p, i) => {
        const q = f[(i + 1) % f.length];
        const l = gap(p, q) || 1;
        const n3 = [(q[1] - p[1]) / l, 0, (q[0] - p[0]) / l];
        const corners: [P, number][] = [[p, 0], [q, 0], [q, h], [p, 0], [q, h], [p, h]];
        for (const [c, up] of corners) {
          position.push(c[0], up, -c[1]);
          normal.push(...n3);
          wall.push(c === p ? 0 : l, up, n * 8 + i);
          const shade = up ? tone : tone * 0.8;
          colour.push(shade, shade, shade);
        }
        line.push(p[0], h, -p[1], q[0], h, -q[1], p[0], 0, -p[1], p[0], h, -p[1]);
      });
      for (const t of triangles(f)) for (const i of t) position.push(f[i][0], h, -f[i][1]), normal.push(0, 1, 0), colour.push(tone, tone, tone), wall.push(0, 0, -1);
    });
    return {
      faces: keep(
        new BufferGeometry()
          .setAttribute("position", new Float32BufferAttribute(position, 3))
          .setAttribute("normal", new Float32BufferAttribute(normal, 3))
          .setAttribute("color", new Float32BufferAttribute(colour, 3))
          .setAttribute("wall", new Float32BufferAttribute(wall, 3)),
      ),
      line,
    };
  };

  /* The ground, layer on layer: painted in order, without depth, so nothing flickers. */
  const layer = (geometry: ThreeGeometry, order: number) => {
    const material = fading(new MeshLambertMaterial({ depthTest: false, depthWrite: false, side: DoubleSide }));
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = true;
    mesh.renderOrder = order;
    scene.add(mesh);
    return material;
  };
  const wide = plan.fade[1] * 1.05;
  const [cx, cy] = plan.centre;
  const ground = layer(flat([[[cx - wide, cy - wide], [cx + wide, cy - wide], [cx + wide, cy + wide], [cx - wide, cy + wide]]]), -10);
  const square = layer(flat(area.squares ?? []), -9);
  const green = layer(flat(area.greens ?? []), -9);
  const water = layer(flat(area.water ?? []), -8);
  const roads = { position: [] as number[], normal: [] as number[] };
  for (const s of area.streets) {
    const made = strip(s.line, s.width ?? 10, 0);
    for (const n of made.position) roads.position.push(n);
    for (const n of made.normal) roads.normal.push(n);
  }
  const street = layer(
    keep(new BufferGeometry().setAttribute("position", new Float32BufferAttribute(roads.position, 3)).setAttribute("normal", new Float32BufferAttribute(roads.normal, 3))),
    -7,
  );

  /* The buildings: every ordinary one in one mesh, then one each for the places and the business. */
  const outline: number[] = [];
  const stand = (buildings: NeighbourhoodBuilding[]) => {
    const made = solids(buildings);
    for (const n of made.line) outline.push(n);
    const material = fading(new MeshLambertMaterial({ vertexColors: true }), true, undefined, true);
    const mesh = new Mesh(made.faces, material);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return material;
  };
  const card = stand(plan.others);
  const own = plan.places.map(({ building }) => (building ? stand([building]) : null));
  const home = stand([plan.home.building]);
  const cut = fading(new LineBasicMaterial({ transparent: true, opacity: 0.2 }), false);
  scene.add(new LineSegments(keep(new BufferGeometry().setAttribute("position", new Float32BufferAttribute(outline, 3))), cut));

  /* Trees: one ball, many times. */
  const leaves = fading(new MeshLambertMaterial());
  const spots = area.trees ?? [];
  const wood = new InstancedMesh(keep(new IcosahedronGeometry(1, 2)), leaves, spots.length);
  const place = new Matrix4();
  spots.forEach((p, i) => {
    const size = 3.4 + ((i * 7) % 5) * 0.32;
    wood.setMatrixAt(i, place.makeScale(size, size, size).setPosition(p[0], size * 0.95, -p[1]));
  });
  wood.castShadow = wood.receiveShadow = true;
  scene.add(wood);

  /* The walks: one band each, drawn as far as its Motion value says, and faintly again where a building stands in front. */
  const walks = plan.places.map(({ path }) => {
    const made = strip(path, WALK_WIDTH, 0.6);
    const geometry = keep(
      new BufferGeometry().setAttribute("position", new Float32BufferAttribute(made.position, 3)).setAttribute("along", new Float32BufferAttribute(made.along, 1)),
    );
    const drawn = { value: 0 };
    const front = fading(new MeshBasicMaterial({ transparent: true, side: DoubleSide }), false, drawn);
    const behind = fading(new MeshBasicMaterial({ transparent: true, opacity: BEHIND, side: DoubleSide, depthTest: false, depthWrite: false }), false, drawn);
    const meshes = [new Mesh(geometry, front), new Mesh(geometry, behind)];
    meshes[1].renderOrder = 5;
    scene.add(...meshes);
    return { drawn, front, behind, meshes, length: walkLength(path) };
  });

  /* Light: one sun with real shadows and a soft sky. In the evening theme the sun is low and warm, and the coloured
     building lights the ground round it. */
  const sun = new DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 2.5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.4;
  const reach = plan.fade[1];
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 4 });
  sun.target.position.set(cx, 0, -cy);
  scene.add(sun, sun.target);
  const sky = new HemisphereLight(0xffffff, 0xffffff, 1);
  scene.add(sky);
  const lamp = new PointLight(0xffffff, 0, 170, 1.5);
  lamp.position.set(plan.home.anchor[0], plan.home.anchor[2] + 34, -plan.home.anchor[1]);
  scene.add(lamp);

  /* Paint: read the tokens where the section sits, and again whenever the theme changes. */
  const cardColour = new Color();
  const accentColour = new Color();
  const chosenColour = new Color();
  const repaint = () => {
    const read = (css: string, into: InstanceType<typeof Color>) => into.setRGB(...readColour(probe, css), SRGBColorSpace);
    read(PAINT.ground, ground.color);
    read(PAINT.square, square.color);
    read(PAINT.green, green.color);
    read(PAINT.water, water.color);
    read(PAINT.street, street.color);
    read(PAINT.tree, leaves.color);
    read(PAINT.card, cardColour);
    read(accent, accentColour);
    read(softened(accent), chosenColour);
    read(PAINT.ink, cut.color);
    card.color.copy(cardColour);
    home.color.copy(accentColour);
    for (const w of walks) {
      w.front.color.copy(accentColour);
      w.behind.color.copy(accentColour);
    }
    const [r, g, b] = readColour(probe, PAINT.page);
    const evening = r * 0.3 + g * 0.59 + b * 0.11 < 0.4;
    const warm = new Color();
    read(PAINT.lamp, warm);
    // Strengths are set so a roof in full light comes out at its own paint colour (light × angle ÷ π = 1).
    const at: [number, number, number] = evening ? [-0.8, -0.32, 0.5] : SUN;
    const size = Math.hypot(...at);
    const up = at[2] / size;
    const skyPart = evening ? 0.4 : 0.55;
    sun.position.set(cx + (at[0] / size) * reach * 2, up * reach * 2, -cy - (at[1] / size) * reach * 2);
    sun.color.setRGB(1, 1, 1).lerp(warm, evening ? 0.38 : 0.06);
    sun.intensity = ((1 - skyPart) * Math.PI) / up;
    sky.intensity = skyPart * Math.PI;
    sky.groundColor.setScalar(evening ? 0.3 : 0.72);
    lights.uEvening.value = evening ? 0.9 : 0;
    lights.uLamp.value.copy(warm);
    home.emissive.copy(accentColour).multiplyScalar(evening ? 0.45 : 0);
    lamp.color.copy(accentColour);
    lamp.intensity = evening ? 1500 : 0;
    cut.opacity = evening ? 0.16 : 0.2;
    renderer.shadowMap.needsUpdate = true;
    requestRender();
  };

  /* Drawing on demand. */
  let visible = true;
  let pending = 0;
  let dirty = true;
  let lost = false;
  let first = true;
  const draw = () => {
    pending = 0;
    if (!visible || lost) {
      dirty = true;
      return;
    }
    dirty = false;
    const view = viewNow(moving);
    const a = (view.turn * Math.PI) / 180;
    camera.position.set(
      view.x + Math.sin(a) * Math.cos(PITCH) * view.distance,
      Math.sin(PITCH) * view.distance,
      -view.y + Math.cos(a) * Math.cos(PITCH) * view.distance,
    );
    camera.lookAt(view.x, 0, -view.y);
    own.forEach((material, i) => material?.color.lerpColors(cardColour, chosenColour, moving.tint[i].get()));
    walks.forEach((w, i) => {
      const solid = moving.ink[i].get();
      w.drawn.value = moving.drawn[i].get() * (w.length + 1);
      w.front.opacity = solid;
      w.behind.opacity = solid * BEHIND;
      for (const mesh of w.meshes) mesh.visible = solid > 0.01 && w.drawn.value > 0;
    });
    renderer.render(scene, camera);
    events.onFrame(view);
    if (first) {
      first = false;
      canvas.classList.remove("opacity-0");
      events.onFirstFrame();
    }
  };
  function requestRender() {
    if (!pending) pending = requestAnimationFrame(draw);
  }
  const resize = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const aspect = width / height;
    // Fit the 4:3 frame inside the stage, as the SVG does, and show more round it where there's room.
    camera.fov = (2 * Math.atan(LENS * Math.max(1, HALF_W / HALF_H / aspect)) * 180) / Math.PI;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    requestRender();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  repaint();
  const unsubscribe = [moving.x, moving.y, moving.distance, moving.turn, ...moving.tint, ...moving.drawn, ...moving.ink].map((value) => value.on("change", requestRender));

  /* A lost context: back to the still. three rebuilds what lived on the GPU at the next frame after it returns. */
  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    canvas.classList.add("opacity-0");
    events.onLost();
  };
  const onRestored = () => {
    lost = false;
    first = true;
    renderer.shadowMap.needsUpdate = true;
    requestRender();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  return {
    setVisible: (next) => {
      visible = next;
      if (visible && dirty) requestRender();
    },
    repaint,
    dispose: () => {
      if (pending) cancelAnimationFrame(pending);
      unsubscribe.forEach((off) => off());
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      wood.dispose();
      sun.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Markers: HTML over the model, placed with the same camera.                                                          */
/* ------------------------------------------------------------------------------------------------------------------ */

/** A frame point as a CSS translate, for any size of stage: the frame is fitted inside it, as the SVG and three do. */
const SPOT = "calc(50cqw + var(--x) * min(100cqw / 1200, 100cqh / 900)) calc(50cqh + var(--y) * min(100cqw / 1200, 100cqh / 900))";
const PILL_H = 32;
/** How high a name stands over its roof before anything pushes it further up. */
const LIFT = 30;

interface Spot {
  marker: HTMLElement;
  pill: HTMLElement;
  anchor: [number, number, number];
  /** Shows its name (the business, the chosen place, the one pointed at). */
  open: boolean;
}

/** Put every marker on its roof, and keep the open names inside the frame and off each other. */
function placeMarkers(spots: Spot[], view: View, box: { width: number; height: number; start: number }) {
  const scale = Math.min(box.width / (HALF_W * 2), box.height / (HALF_H * 2));
  const at = spots.map((s) => {
    const q = project(view, ...s.anchor);
    return { ...s, q, x: box.width / 2 + q.x * scale, y: box.height / 2 + q.y * scale };
  });
  const taken: { left: number; right: number; top: number; bottom: number }[] = [];
  // Nearest the front first: a name that has to give way goes up, behind the ones in front of it.
  for (const s of at.filter((m) => m.open).sort((m, n) => n.y - m.y)) {
    const half = s.pill.offsetWidth / 2;
    const inside = (at: number) => Math.min(box.width - half - 8, Math.max(box.start + half + 8, at));
    let x = inside(s.x);
    let top = s.y - LIFT - PILL_H;
    const hit = () => taken.find((t) => x + half + 6 > t.left && x - half - 6 < t.right && top + PILL_H + 6 > t.top && top - 6 < t.bottom);
    for (let t = hit(); t; t = hit()) top = t.top - PILL_H - 6.5;
    if (top < 8) {
      // No room above (a phone on its side): along the top edge, beside whichever name is there.
      top = 8;
      const t = hit();
      if (t) {
        const sides = [inside(t.left - half - 6.5), inside(t.right + half + 6.5)].sort((m, n) => Math.abs(m - s.x) - Math.abs(n - s.x));
        x = sides.find((side) => ((x = side), !hit())) ?? sides[0];
      }
    }
    taken.push({ left: x - half, right: x + half, top, bottom: top + PILL_H });
    s.marker.style.setProperty("--lift", `${Math.round(Math.max(0, s.y - top - PILL_H))}px`);
    s.marker.style.setProperty("--shift", `${Math.round(x - s.x)}px`);
  }
  for (const s of at) {
    s.marker.style.setProperty("--x", s.q.x.toFixed(2));
    s.marker.style.setProperty("--y", s.q.y.toFixed(2));
    // A pin steps aside when a name covers it, or when it's under the list or out of the frame.
    const hidden =
      !s.open &&
      (s.x < box.start + 64 || s.x > box.width - 20 || s.y < 28 || s.y > box.height - 20 || taken.some((t) => s.x > t.left - 10 && s.x < t.right + 10 && s.y - 14 > t.top - 10 && s.y - 14 < t.bottom + 10));
    s.marker.toggleAttribute("data-aside", hidden);
  }
}

/** A turn arrow for the turn buttons (WMDS has no rotate glyph; patterns can't import lucide). */
function TurnGlyph({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true" className={flip ? "-scale-x-100" : undefined}>
      <path d="M12.5 9.5A4.75 4.75 0 1 1 11 4.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M11.6 1.9 11.3 4.7 8.6 4.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const minutesText = (n: number) => `${n} ${n === 1 ? "minute" : "minutes"}`;
/** "2 minutes on foot, 1 minute by car", for the live region. */
const waysText = ({ walk, drive, transit }: NeighbourhoodPlace["minutes"]) =>
  [`${minutesText(walk)} on foot`, drive != null && `${minutesText(drive)} by car`, transit != null && `${minutesText(transit)} by public transport`].filter(Boolean).join(", ");

/* ------------------------------------------------------------------------------------------------------------------ */
/* The section                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------ */

const EASE = [0.45, 0, 0.15, 1] as const;

export function LocationsNeighbourhoodModel({
  eyebrow,
  heading,
  business,
  places,
  area,
  description,
  accent = "brand",
  turn = 20,
  credit,
  tone = "default",
  className,
}: LocationsNeighbourhoodModelProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const plan = useMemo(() => planOf(area, business, places), [area, business, places]);
  const views = useMemo(() => plan.places.map((p) => viewOf(p.walk, turn)), [plan, turn]);
  const accentCss = ACCENTS[accent];

  const [chosen, setChosen] = useState(0);
  const [pointed, setPointed] = useState<number | null>(null);
  /** `still`: the SVG stands in (before 3D, without WebGL, after a lost context). `ready`: the model is live. */
  const [status, setStatus] = useState<"still" | "ready">("still");
  const [said, setSaid] = useState("");
  const [dragging, setDragging] = useState(false);
  const ready = status === "ready";

  // Everything that moves. Made once: the first place is already chosen, so its walk starts drawn.
  const [moving] = useState<Moving>(() => ({
    x: motionValue(views[0].x),
    y: motionValue(views[0].y),
    distance: motionValue(views[0].distance),
    turn: motionValue(views[0].turn),
    tint: places.map((_, i) => motionValue(i === 0 ? 1 : 0)),
    drawn: places.map((_, i) => motionValue(i === 0 ? 1 : 0)),
    ink: places.map((_, i) => motionValue(i === 0 ? 1 : 0)),
  }));

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const markerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const engine = useRef<Stage | null>(null);
  const turning = useRef<AnimationPlaybackControls | null>(null);
  const box = useRef({ width: 0, height: 0, start: 0 });
  // Read by handlers and by the stage, which outlive a render.
  const now = useRef({ chosen, pointed, reduce, ready });
  now.current = { chosen, pointed, reduce, ready };

  /* Markers follow the camera: on every frame three draws, and after any render while the still stands in. */
  const mark = useCallback(
    (view: View) => {
      const { chosen: on, pointed: over } = now.current;
      const anchors = [plan.home.anchor, ...plan.places.map((p) => p.anchor)];
      const spots = anchors.flatMap((anchor, i): Spot[] => {
        const marker = markerRefs.current[i];
        const pill = marker?.querySelector<HTMLElement>("[data-pill]");
        return marker && pill ? [{ marker, pill, anchor, open: i === 0 || i - 1 === on || i - 1 === over }] : [];
      });
      if (box.current.width) placeMarkers(spots, view, box.current);
    },
    [plan],
  );
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const list = listRef.current;
    if (!stage || !list) return;
    const measure = () => {
      const frame = stage.getBoundingClientRect();
      const names = list.getBoundingClientRect();
      // From lg the stage starts behind the list: names on the model keep clear of it.
      const beside = names.top < frame.bottom && getComputedStyle(stage).position === "absolute";
      box.current = { width: frame.width, height: frame.height, start: beside ? Math.max(0, names.right - frame.left) : 0 };
      mark(viewNow(moving));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(list);
    measure();
    return () => observer.disconnect();
  }, [mark, moving]);
  useLayoutEffect(() => mark(viewNow(moving)), [mark, moving, chosen, pointed, status]);

  /* Load three when the section comes near the screen; draw only while the stage is on it. */
  useEffect(() => {
    const stage = stageRef.current;
    const host = hostRef.current;
    const probe = probeRef.current;
    if (!stage || !host || !probe) return;
    let cancelled = false;
    let started = false;
    let onScreen = false;
    const start = async () => {
      started = true;
      try {
        const made = await createStage(host, probe, plan, area, accentCss, moving, {
          onFrame: mark,
          onFirstFrame: () => !cancelled && setStatus("ready"),
          onLost: () => !cancelled && setStatus("still"),
        });
        if (cancelled) return made.dispose();
        engine.current = made;
        made.setVisible(onScreen);
      } catch {
        // No WebGL: the still stays, and goes on showing the chosen place and its walk.
      }
    };
    const near = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && !started && void start(), { rootMargin: "50% 0px" });
    const seen = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      engine.current?.setVisible(onScreen);
    });
    near.observe(stage);
    seen.observe(stage);
    // The theme: an attribute or class on the section or anything around it, or the system's setting.
    const repaint = () => engine.current?.repaint();
    const themes = new MutationObserver(repaint);
    for (let el: HTMLElement | null = rootRef.current; el; el = el.parentElement) themes.observe(el, { attributes: true, attributeFilter: ["class", "data-theme", "data-tone", "style"] });
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    system.addEventListener("change", repaint);
    return () => {
      cancelled = true;
      near.disconnect();
      seen.disconnect();
      themes.disconnect();
      system.removeEventListener("change", repaint);
      engine.current?.dispose();
      engine.current = null;
      setStatus("still");
    };
  }, [plan, area, accentCss, moving, mark]);

  /* Below lg the open detail above a chosen name closes and pulls the name up: hold it below the model, not under it.
     Any scroll of the visitor's own ends the hold. */
  const holding = useRef<(() => void) | null>(null);
  const hold = (index: number) => {
    holding.current?.();
    const stage = stageRef.current;
    const name = listRef.current?.querySelectorAll("[data-nm-name]")[index];
    if (!stage || !name || getComputedStyle(stage).position !== "sticky") return;
    const until = performance.now() + 400;
    let frame = 0;
    const stop = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      holding.current = null;
    };
    const step = () => {
      const under = stage.getBoundingClientRect().bottom - name.getBoundingClientRect().top;
      if (under > 0.5) window.scrollBy({ top: -under, behavior: "instant" });
      if (performance.now() < until) frame = requestAnimationFrame(step);
      else stop();
    };
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchmove", stop, { passive: true });
    holding.current = stop;
    frame = requestAnimationFrame(step);
  };

  /* Choosing a place. */
  const running = useRef<AnimationPlaybackControls[]>([]);
  const move = (value: MotionValue<number>, to: number, duration: number, ease: readonly [number, number, number, number] = EASE) => {
    // At once with reduced motion, and while the still stands in (it draws the end state).
    if (now.current.reduce || !now.current.ready) value.set(to);
    else running.current.push(animate(value, to, { duration, ease }));
  };
  const choose = (next: number) => {
    if (next === now.current.chosen) return;
    running.current.forEach((r) => r.stop());
    running.current = [];
    setChosen(next);
    hold(next);
    const place = places[next];
    setSaid(`${place.name}: ${waysText(place.minutes)}.${typeof place.text === "string" ? ` ${place.text}` : ""}`);
    places.forEach((_, i) => {
      if (i === next) return;
      move(moving.tint[i], 0, 0.3);
      move(moving.ink[i], 0, 0.25);
    });
    // The walk starts at the business's door every time, and takes a little longer when it's further.
    moving.drawn[next].set(0);
    moving.ink[next].set(1);
    move(moving.drawn[next], 1, Math.min(1.5, 0.6 + walkLength(plan.places[next].walk) / 600));
    move(moving.tint[next], 1, 0.3);
    move(moving.x, views[next].x, 0.9);
    move(moving.y, views[next].y, 0.9);
    move(moving.distance, views[next].distance, 0.9);
  };
  /* Pointing at a name (mouse only) shows which building it is; nothing else changes until it's chosen. */
  const point = (next: number | null) => {
    const before = now.current.pointed;
    if (before === next) return;
    setPointed(next);
    if (before !== null && before !== now.current.chosen) move(moving.tint[before], 0, 0.2);
    if (next !== null && next !== now.current.chosen) move(moving.tint[next], 0.45, 0.15);
  };

  /* Turning: by hand within the arc, or a step at a time with the buttons. */
  const clamp = (deg: number) => Math.max(turn - ARC, Math.min(turn + ARC, deg));
  const turnBy = (step: number) => {
    turning.current?.stop();
    const from = moving.turn.get();
    const to = clamp(Math.round((from + step - turn) / STEP) * STEP + turn);
    const atEnd = Math.abs(to - from) < 1;
    setSaid(atEnd ? "The model doesn't turn further this way." : `Model turned to the ${step > 0 ? "left" : "right"}.`);
    if (now.current.reduce) return moving.turn.set(to);
    // At the end of the arc it gives a little and comes back, so the press is still answered.
    turning.current = atEnd
      ? animate(moving.turn, [from, to + Math.sign(step) * 2.5, to], { duration: 0.35, ease: "easeOut" })
      : animate(moving.turn, to, { type: "spring", stiffness: 120, damping: 24, restDelta: 0.05, restSpeed: 0.5 });
  };
  const drag = useRef<{ id: number; x: number; turn: number; far: boolean; last: [number, number][] } | null>(null);
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!ready || event.button !== 0 || (event.target as Element).closest("button, a")) return;
    turning.current?.stop();
    drag.current = { id: event.pointerId, x: event.clientX, turn: moving.turn.get(), far: false, last: [] };
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const by = event.clientX - d.x;
    if (!d.far) {
      // A press that doesn't travel is a press (on a pin, say), not a turn.
      if (Math.abs(by) < 5) return;
      d.far = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
    }
    // Dragging right brings the model's left side round.
    const next = clamp(d.turn - by * 0.16);
    moving.turn.set(next);
    d.last = [...d.last.slice(-4), [performance.now(), next]];
  };
  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (!d.far || now.current.reduce || d.last.length < 2) return;
    const [t0, a0] = d.last[0];
    const [t1, a1] = d.last[d.last.length - 1];
    if (performance.now() - t1 > 80) return;
    const velocity = ((a1 - a0) / Math.max(t1 - t0, 16)) * 1000;
    turning.current = animate(moving.turn, clamp(a1 + velocity * 0.2), { type: "spring", velocity, stiffness: 90, damping: 24, restDelta: 0.05, restSpeed: 0.5 });
  };
  useEffect(
    () => () => {
      running.current.forEach((r) => r.stop());
      turning.current?.stop();
      holding.current?.();
    },
    [],
  );

  const still = ready ? null : <Still plan={plan} area={area} view={{ ...views[chosen], turn: moving.turn.get() }} chosen={chosen} accent={accentCss} />;
  const firstSpot = (anchor: [number, number, number]) => {
    const q = project(views[0], ...anchor);
    return { translate: SPOT, "--x": q.x.toFixed(2), "--y": q.y.toFixed(2), "--lift": `${LIFT}px`, "--shift": "0px" } as React.CSSProperties;
  };
  const marker = (index: number, name: string, anchor: [number, number, number]) => {
    const isHome = index === 0;
    const open = isHome || index - 1 === chosen || index - 1 === pointed;
    return (
      <div
        key={index}
        ref={(el) => {
          markerRefs.current[index] = el;
        }}
        className="group/marker absolute top-0 left-0 size-0"
        data-marker={isHome ? "business" : "place"}
        data-open={open ? "" : undefined}
        style={firstSpot(anchor)}
      >
        <span className={cn(STEM, open ? "h-[var(--lift)]" : "h-3.5 group-data-[aside]/marker:opacity-0")} />
        {isHome ? null : (
          /* A press on a pin chooses its place. A mouse and touch shortcut: the list is the control, so pins aren't tab stops. */
          <span
            className={cn(
              "absolute bottom-0 left-0 flex size-8 -translate-x-1/2 cursor-pointer items-start justify-center pt-2.5 transition-opacity duration-150 motion-reduce:transition-none",
              // Pointed at, its name takes over but the press still lands here.
              index - 1 === chosen ? "pointer-events-none opacity-0" : open ? "pointer-events-auto opacity-0" : "pointer-events-auto group-data-[aside]/marker:pointer-events-none group-data-[aside]/marker:opacity-0",
            )}
            onClick={() => choose(index - 1)}
            onPointerEnter={(event) => event.pointerType === "mouse" && point(index - 1)}
            onPointerLeave={(event) => event.pointerType === "mouse" && point(null)}
          >
            <span className="size-3 rounded-full border-2 border-fg bg-[var(--color-background-surface)]" />
          </span>
        )}
        <span
          data-pill=""
          className={cn(PILL, isHome ? "bg-fg text-bg" : "bg-[var(--color-background-surface)] text-fg", open ? "scale-100 opacity-100" : "scale-95 opacity-0")}
          style={{ bottom: "var(--lift)", marginLeft: "var(--shift)" }}
        >
          <span className={cn("size-2 rounded-full", isHome && "ring-1 ring-bg")} style={{ background: accentCss }} />
          {name}
        </span>
      </div>
    );
  };

  return (
    <div ref={rootRef} className={cn("relative w-full overflow-x-clip", className)} data-pattern="locations-neighbourhood-model">
      {/* Without JavaScript every place's detail is open, as a plain list with nothing to choose. */}
      <noscript>
        <style>{`[data-nm-name]{color:var(--color-text-primary)!important}[data-nm-name]>input,[data-nm-name]>input+span{display:none}[data-nm-detail]{visibility:visible!important;grid-template-rows:1fr!important;opacity:1!important;grid-row:auto!important}[data-nm-detail] [data-slot=detail]{margin-top:0;border-top:0;padding-top:0;padding-bottom:2rem}@media(min-width:1024px){[data-slot=model]{bottom:auto!important;height:50rem!important}}`}</style>
      </noscript>
      {/* WMDS Band: full width, the page grid inside, Band `md` spacing (48 top and bottom; Spacing S8). */}
      <Band tone={tone} aria-labelledby={`${id}-heading`}>
        <div className={HEADER}>
          {eyebrow != null ? (
            // Tight to the heading (12px, Eyebrow E5).
            <p className="mb-3 type-eyebrow text-muted" data-slot="eyebrow" data-slot-optional="">
              {eyebrow}
            </p>
          ) : null}
          <h2 id={`${id}-heading`} className={HEADING} data-slot="heading">
            {heading}
          </h2>
        </div>

        <div
          ref={stageRef}
          className={STAGE}
          data-slot="model"
          data-ready={ready ? "" : undefined}
          data-dragging={dragging ? "" : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          <span ref={probeRef} className="forced-color-adjust-none" hidden />
          <div role="img" aria-label={description} className={FADE}>
            {still}
            <div ref={hostRef} className={LAYER} />
          </div>
          <div className={MARKERS} aria-hidden="true">
            {marker(0, business.name, plan.home.anchor)}
            {places.map((place, i) => marker(i + 1, place.name, plan.places[i].anchor))}
          </div>
          {ready ? (
            <div className={TURN} data-slot="turn">
                <p className="hidden pr-1.5 pl-4 type-label text-muted lg:block" aria-hidden="true">
                  Drag to turn
                </p>
                {/* The same turn with a single press (WCAG 2.5.7): 44px WMDS IconButtons. */}
                <IconButton size="md" aria-label="Turn the model left" icon={<TurnGlyph flip />} onClick={() => turnBy(STEP)} />
                <IconButton size="md" aria-label="Turn the model right" icon={<TurnGlyph />} onClick={() => turnBy(-STEP)} />
            </div>
          ) : null}
        </div>

        <div ref={listRef} className={CHOICES}>
          <div role="radiogroup" aria-labelledby={`${id}-heading`}>
            <ul className={LIST} data-slot="places">
              {places.map((place, i) => {
                const on = i === chosen;
                return (
                  <li key={place.id} className={ITEM}>
                    <h3
                      className={cn(NAME, on ? NAME_ON : NAME_OFF)}
                      data-nm-name=""
                      onPointerEnter={(event) => event.pointerType === "mouse" && point(i)}
                      onPointerLeave={(event) => event.pointerType === "mouse" && point(null)}
                    >
                      <input type="radio" name={`${id}-place`} value={place.id} checked={on} onChange={() => choose(i)} aria-labelledby={`${id}-name-${i}`} className={RADIO} />
                      <span className={MARK} style={{ borderColor: accentCss }} aria-hidden="true" />
                      <span id={`${id}-name-${i}`} className="pointer-events-none relative">
                        {place.name}
                      </span>
                    </h3>
                    <div className={cn(DETAIL, on && DETAIL_ON)} style={{ gridRow: places.length + 1 }} data-nm-detail="">
                      <div className={DETAIL_BODY}>
                        <div className={DETAIL_INNER} data-slot="detail">
                          <p className="type-eyebrow text-muted">{place.kind}</p>
                          <dl className="flex flex-wrap gap-x-8 gap-y-2">
                            {(
                              [
                                ["On foot", place.minutes.walk],
                                ["By car", place.minutes.drive],
                                ["By public transport", place.minutes.transit],
                              ] as const
                            ).map(([way, n]) =>
                              n == null ? null : (
                                <div key={way} className="flex flex-col-reverse">
                                  <dt className="type-label text-muted">{way}</dt>
                                  <dd className="type-heading-2 text-fg tabular-nums">{n} min</dd>
                                </div>
                              ),
                            )}
                          </dl>
                          <p className="max-w-[34em] type-large text-fg">{place.text}</p>
                          {place.picture ? <div className={PICTURE}>{place.picture}</div> : null}
                          {place.directions ? (
                            <p className="type-body">
                              <TextLink href={place.directions}>
                                Directions<span className="sr-only"> to {place.name}</span>
                              </TextLink>
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          {credit != null ? (
            <p className="mt-6 type-supporting text-muted lg:pointer-events-auto" data-slot="credit" data-slot-optional="">
              {credit}
            </p>
          ) : null}
          <p className="sr-only" aria-live="polite">
            {said}
          </p>
        </div>
      </Band>
    </div>
  );
}
