/**
 * Fennmoor, a made-up riverside district, as data for the example. Metres, with x to the east and y to the north, and
 * the hotel close to 0, 0.
 *
 * The plan is drawn by hand: a main street with a bend, a market square, a park, a quay that follows the river and one
 * bridge over it. The ordinary buildings are then set along the streets from a fixed seed, so every visitor (and the
 * server) gets the same district. A real area comes from map data instead: see "A client's real area" in the README.
 */
import type { NeighbourhoodArea, NeighbourhoodBuilding, NeighbourhoodPoint } from "./LocationsNeighbourhoodModel";

type P = NeighbourhoodPoint;

/* Junctions. Streets that meet share the same point, which is what lets the walk turn from one into the other. */
const longWest: P = [-215, -78];
const longFold: P = [-110, -22];
const squareSW: P = [-14, 4];
const squareSE: P = [72, 6];
const squareNW: P = [-16, 84];
const squareNE: P = [70, 88];
const quayBridge: P = [238, 8];
const eastBank: P = [330, 34];
const north1: P = [-122, 70];
const north0: P = [-232, 40];
const mill0: P = [-222, 150];
const mill1: P = [-108, 165];
const mill2: P = [0, 184];
const mill3: P = [92, 180];
const quayMill: P = [198, 165];
const quaySquare: P = [230, 90];
const top0: P = [-262, 290];
const top1: P = [-135, 300];
const top2: P = [-20, 304];
const top3: P = [110, 310];
const quayTop: P = [170, 300];
const park0: P = [-190, -180];
const park1: P = [-85, -128];
const park2: P = [62, -108];
const quayPark: P = [205, -110];
const south0: P = [-215, -300];
const south1: P = [-100, -240];
const south2: P = [55, -228];
const quaySouth: P = [222, -235];
const far1: P = [-80, -350];
const far2: P = [85, -340];
const west0: P = [-340, -110];
const west1: P = [-350, 20];
const west2: P = [-345, 140];
const westS: P = [-345, -215];
const eastS: P = [312, -100];
const eastN: P = [318, 170];
const glass1: P = [436, 56];
const glass0: P = [440, 190];
const glass2: P = [442, -112];

const streets: { width: number; line: P[] }[] = [
  // Long Street: the main street, in from the west, past the hotel and the square, over the bridge.
  { width: 15, line: [[-540, -88], west0, longWest, longFold, squareSW, squareSE, [160, -10], quayBridge, eastBank, glass1, [570, 84]] },
  // Quay Road, along the river.
  { width: 12, line: [[50, 530], quayTop, quayMill, quaySquare, quayBridge, quayPark, quaySouth, [290, -350], [350, -500]] },
  // Round the square.
  { width: 10, line: [squareSW, squareNW, squareNE, squareSE] },
  // North of Long Street.
  { width: 10, line: [longWest, north0, mill0, top0, [-310, 500]] },
  { width: 10, line: [longFold, north1, mill1, top1, [-155, 530]] },
  { width: 10, line: [squareNW, mill2, top2, [-6, 530]] },
  { width: 10, line: [squareNE, mill3, top3] },
  { width: 9, line: [west1, north0, north1, squareNW] },
  { width: 11, line: [west2, mill0, mill1, mill2, mill3, quayMill] },
  { width: 9, line: [[-380, 285], top0, top1, top2, top3, quayTop] },
  { width: 9, line: [squareNE, [150, 98], quaySquare] },
  // South of Long Street, round the park.
  { width: 10, line: [longWest, park0, south0, [-200, -520]] },
  { width: 10, line: [longFold, park1, south1, far1, [-94, -530]] },
  { width: 10, line: [squareSE, park2, south2, far2, [76, -530]] },
  { width: 9, line: [westS, park0, park1, park2, quayPark] },
  { width: 9, line: [south0, south1, south2, quaySouth] },
  { width: 9, line: [[-207, -390], far1, far2, [290, -350]] },
  // West side and east bank.
  { width: 10, line: [[-385, 285], west2, west1, west0, westS, [-360, -340]] },
  { width: 10, line: [[212, 520], [290, 300], eastN, eastBank, eastS, [330, -220], [405, -330], [450, -440]] },
  { width: 9, line: [eastN, glass0, [560, 208]] },
  { width: 9, line: [eastS, glass2, [560, -126]] },
  { width: 9, line: [[418, 350], glass0, glass1, glass2, [470, -280]] },
];

/** The river: its west bank going south, then its east bank coming back. */
const river: P[] = [
  [76, 545], [186, 312], [214, 170], [246, 92], [254, 4], [222, -112], [240, -240], [308, -358], [385, -540],
  [450, -500], [382, -330], [312, -226], [294, -100], [312, 34], [300, 168], [272, 294], [178, 545],
];

const square: P[] = [[-9, 11], [66, 12], [64, 81], [-10, 78]];
const park: P[] = [[-78, -135], [55, -115], [48, -220], [-90, -230]];
const churchyard: P[] = [[-212, 62], [-134, 82], [-124, 154], [-208, 140]];

/** A rectangle by its middle, size and turn (degrees). */
function box(x: number, y: number, w: number, d: number, turn = 0): P[] {
  const a = (turn * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return ([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as P[]).map(([u, v]) => [
    Math.round((x + u * c - v * s) * 10) / 10,
    Math.round((y + u * s + v * c) * 10) / 10,
  ]);
}

/** The hotel: an L on the corner of Long Street and the square. */
export const hotel: NeighbourhoodBuilding = { footprint: [[-62, 4], [-22, 13], [-24, 58], [-39, 57], [-38, 26], [-65, 20]], height: 21 };

/** The buildings people come for, placed by hand. */
const landmarks: NeighbourhoodBuilding[] = [
  { footprint: box(-137, -54, 26, 15, 28), height: 11 }, // the bakery
  { footprint: box(28, 108, 62, 28, 3), height: 13 }, // the market hall
  { footprint: box(-18, -134, 24, 13, 8), height: 6 }, // the park café
  { footprint: box(-64, 192, 74, 20, 10), height: 11 }, // the station
  { footprint: box(178, -48, 34, 40, 20), height: 20 }, // the theatre
  { footprint: box(352, 74, 34, 44, 8), height: 16 }, // the museum
  { footprint: box(-172, 108, 38, 15, 14), height: 13 }, // the church
  { footprint: box(-195, 102, 10, 10, 14), height: 36 }, // its tower
];

/* ------------------------------------------------------------------------------------------------------------------ */
/* The ordinary buildings, along the streets.                                                                          */
/* ------------------------------------------------------------------------------------------------------------------ */

function inside([x, y]: P, ring: P[]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

function toSegment([x, y]: P, [ax, ay]: P, [bx, by]: P) {
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
}

/** Points along a ring's edge, a few metres apart, and its middle: enough to test one footprint against another. */
function samples(ring: P[]): P[] {
  const out: P[] = [];
  let mx = 0;
  let my = 0;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    mx += a[0] / ring.length;
    my += a[1] / ring.length;
    for (let s = 0; s < 4; s += 1) out.push([a[0] + ((b[0] - a[0]) * s) / 4, a[1] + ((b[1] - a[1]) * s) / 4]);
  });
  out.push([mx, my]);
  return out;
}

function alongTheStreets(): NeighbourhoodBuilding[] {
  // A small seeded generator (mulberry32): the same numbers every time.
  let seed = 20261223;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const open = [river, square, park, churchyard];
  const taken = [hotel, ...landmarks].map((b) => b.footprint);
  const out: NeighbourhoodBuilding[] = [];
  const free = (ring: P[]) => {
    const points = samples(ring);
    if (points.some((p) => Math.hypot(p[0], p[1]) > 520)) return false;
    if (points.some((p) => open.some((o) => inside(p, o)))) return false;
    if (streets.some(({ line, width }) => line.some((a, i) => i > 0 && points.some((p) => toSegment(p, line[i - 1], a) < width / 2 + 2)))) return false;
    return !taken.some((other) => points.some((p) => inside(p, other)) || samples(other).some((p) => inside(p, ring)));
  };
  for (const { line, width } of streets) {
    const main = width >= 14;
    for (let i = 1; i < line.length; i += 1) {
      const [ax, ay] = line[i - 1];
      const [bx, by] = line[i];
      const length = Math.hypot(bx - ax, by - ay);
      const angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
      const ux = (bx - ax) / length;
      const uy = (by - ay) / length;
      for (const side of [1, -1]) {
        let at = width / 2 + 3;
        while (at < length - 12) {
          const w = 15 + random() * 21;
          const d = 12 + random() * 6;
          const height = (main ? 10 : 8) + Math.floor(random() * 4) * (main ? 2.4 : 3.2);
          const middle = at + w / 2;
          const off = side * (width / 2 + 3.5 + d / 2);
          const ring = box(ax + ux * middle - uy * off, ay + uy * middle + ux * off, w, d, angle);
          if (free(ring)) {
            taken.push(ring);
            out.push({ footprint: ring, height: Math.round(height * 10) / 10 });
            // Most neighbours touch; now and then there's a gap to a yard.
            at += w + (random() < 0.25 ? 7 : 0.6);
          } else at += 6;
        }
      }
    }
  }
  return out;
}

/** Trees: rows round the square and along the quay, and loose groups in the park and the churchyard. */
const trees: P[] = [
  ...([[-2, 20], [-3, 34], [-3, 48], [-4, 62], [58, 21], [58, 35], [57, 49], [56, 63]] as P[]),
  ...([[-70, -148], [-58, -160], [-74, -172], [-62, -190], [-78, -206], [-60, -216], [-40, -210], [-46, -178], [-22, -216], [-4, -204], [-14, -178], [14, -212], [30, -204], [40, -190], [22, -186], [42, -168], [34, -148], [44, -130], [22, -132], [8, -160], [-30, -160]] as P[]),
  ...([[-204, 72], [-190, 78], [-150, 88], [-138, 98], [-132, 116], [-130, 134], [-142, 144], [-200, 130], [-184, 136], [-164, 140]] as P[]),
  ...([[206, 150], [214, 130], [224, 110], [237, 72], [241, 54], [244, 36], [240, -18], [233, -40], [226, -62], [219, -84], [214, -134], [218, -156], [222, -178], [227, -202], [180, 292], [186, 268], [191, 244], [196, 220], [200, 196]] as P[]),
];

export const area: NeighbourhoodArea = {
  streets,
  buildings: [...landmarks, ...alongTheStreets()],
  water: [river],
  greens: [park, churchyard],
  squares: [square],
  trees,
};
