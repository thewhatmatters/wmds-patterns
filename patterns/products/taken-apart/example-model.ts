/**
 * Example model for Products — Taken Apart: a hand coffee grinder by a made-up workshop, built in code with three.js, so
 * the example has no download and no licence question. Loaded only through `example.tsx`'s `model` loader, which imports
 * this file dynamically, so neither it nor three is in the page's first bundle.
 *
 * Drawn in millimetres, handed over in metres, standing on y = 0 with its axis on y. Every piece is a named Group, in
 * its place in the whole grinder: `jar`, `dial`, `burr`, `body`, `axle`, `lid`, `crank`. Nearly everything is turned on a
 * lathe, as the real thing would be: a profile with a rounded-over edge at every corner, so each one catches the light.
 *
 * Swap it for your own glTF in your copy (see the README); keep one name per piece.
 */
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  DoubleSide,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
  type Material,
  type Object3D,
} from "three";

const MM = 0.001;
const TAU = Math.PI * 2;

/** A small fixed random, so the grain is the same on every load and in the posters. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* ---- Turning: a profile spun round the axis. ---- */

/** A corner of a profile: radius, height, and how much its edge is rounded over (all mm). */
type Corner = [r: number, y: number, round?: number];
interface Sample {
  r: number;
  y: number;
  nr: number;
  ny: number;
}

/**
 * Walks a profile (up the outside, down the inside, so the surface faces out) and rounds its corners. Normals come from
 * the drawing, not from the triangles, so flats stay flat and every edge has one clean highlight.
 */
function profile(corners: Corner[], closed: boolean): Sample[] {
  const n = corners.length;
  const out: Sample[] = [];
  const at = (i: number) => corners[(i + n) % n];
  for (let i = 0; i < n; i++) {
    const [r, y, round = 0] = at(i);
    const first = !closed && i === 0;
    const last = !closed && i === n - 1;
    const [ar, ay] = first ? [r, y] : at(i - 1);
    const [br, by] = last ? [r, y] : at(i + 1);
    const inLen = Math.hypot(r - ar, y - ay) || 1;
    const outLen = Math.hypot(br - r, by - y) || 1;
    const [ir, iy] = [(r - ar) / inLen, (y - ay) / inLen];
    const [or, oy] = [(br - r) / outLen, (by - y) / outLen];
    if (first) {
      out.push({ r, y, nr: oy, ny: -or });
      continue;
    }
    if (last) {
      out.push({ r, y, nr: iy, ny: -ir });
      continue;
    }
    const turn = Math.atan2(ir * oy - iy * or, ir * or + iy * oy);
    const reach = Math.min(round * Math.abs(Math.tan(turn / 2)), inLen * 0.49, outLen * 0.49);
    if (reach < 1e-4) {
      out.push({ r, y, nr: iy, ny: -ir }, { r, y, nr: oy, ny: -or });
      continue;
    }
    const radius = reach / Math.abs(Math.tan(turn / 2));
    const side = Math.sign(turn);
    // The centre of the edge's arc lies square to the way in, on the side the profile turns to.
    const sr = r - ir * reach;
    const sy = y - iy * reach;
    const cr = sr - iy * radius * side;
    const cy = sy + ir * radius * side;
    const steps = Math.max(3, Math.ceil(Math.abs(turn) / 0.2));
    for (let k = 0; k <= steps; k++) {
      const a = (turn * k) / steps;
      const nr = iy * Math.cos(a) + ir * Math.sin(a);
      const ny = -ir * Math.cos(a) + iy * Math.sin(a);
      out.push({ r: cr + nr * radius * side, y: cy + ny * radius * side, nr, ny });
    }
  }
  if (closed) out.push(out[0]);
  return out;
}

/** Spins a profile. `uv` runs once round and along the profile in units of `grain` mm. */
function turned(corners: Corner[], { closed = true, around = 128, grain = 90 }: { closed?: boolean; around?: number; grain?: number } = {}) {
  const line = profile(corners, closed);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  let along = 0;
  line.forEach((s, j) => {
    if (j > 0) along += Math.hypot(s.r - line[j - 1].r, s.y - line[j - 1].y);
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * TAU;
      pos.push(s.r * Math.cos(a) * MM, s.y * MM, -s.r * Math.sin(a) * MM);
      nor.push(s.nr * Math.cos(a), s.ny, -s.nr * Math.sin(a));
      uv.push(i / around, along / grain);
    }
    if (j > 0) {
      for (let i = 0; i < around; i++) {
        const a = (j - 1) * (around + 1) + i;
        const b = j * (around + 1) + i;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  });
  return geometry(pos, index, nor, uv);
}

function geometry(pos: number[], index: number[], nor?: number[], uv?: number[]) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  if (nor) g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  if (uv) g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  if (!nor) g.computeVertexNormals();
  return g;
}

/**
 * A surface with cut teeth or grips: `shape(angle, t)` gives the radius and height at each point. Each triangle keeps its
 * own normal, so the cuts look cut.
 */
function cut(shape: (angle: number, t: number) => [r: number, y: number], around: number, rows: number) {
  const pos: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * TAU;
      const [r, y] = shape(a, j / rows);
      pos.push(r * Math.cos(a) * MM, y * MM, -r * Math.sin(a) * MM);
      if (j > 0 && i < around) {
        const p = (j - 1) * (around + 1) + i;
        const q = j * (around + 1) + i;
        index.push(p, p + 1, q, q, p + 1, q + 1);
      }
    }
  }
  const smoothed = geometry(pos, index);
  const flat = smoothed.toNonIndexed();
  flat.computeVertexNormals();
  smoothed.dispose();
  return flat;
}

/* ---- Materials ---- */

/** Walnut: long wandering streaks along the axis (v), wrapping cleanly round the turning (u). */
function walnutTexture() {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const rand = seeded(23);
  ctx.fillStyle = "#83583a";
  ctx.fillRect(0, 0, w, h);
  const streak = (colour: string, x0: number, width: number, sway: number, from: number, to: number) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    const [p1, p2] = [rand() * TAU, rand() * TAU];
    for (const dx of [-w, 0, w]) {
      ctx.beginPath();
      for (let y = from; y <= to; y += 12) {
        const x = x0 + dx + Math.sin((y / h) * TAU + p1) * sway + Math.sin((y / h) * TAU * 2 + p2) * sway * 0.35;
        if (y === from) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  };
  // Broad bands of heartwood, then growth rings gathered into clusters, then pores.
  for (let i = 0; i < 26; i++) streak(rand() < 0.55 ? `rgba(58,32,18,${0.06 + rand() * 0.12})` : `rgba(176,124,82,${0.05 + rand() * 0.12})`, rand() * w, 26 + rand() * 90, 10 + rand() * 16, -12, h + 12);
  for (let c = 0; c < 30; c++) {
    const x = rand() * w;
    const spread = 16 + rand() * 46;
    const sway = 3 + rand() * 7;
    for (let i = 0; i < 9; i++) streak(`rgba(48,25,13,${0.06 + rand() * 0.17})`, x + (rand() - 0.5) * spread * 2, 1.4 + rand() * 4, sway, -12, h + 12);
  }
  for (let i = 0; i < 5200; i++) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.strokeStyle = `rgba(36,18,9,${0.12 + rand() * 0.28})`;
    ctx.lineWidth = 0.6 + rand() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 1.6, y + 6 + rand() * 24);
    ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** The dial's scale: a tick for every click, longer at the numbers. */
function scaleTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 2048, 64);
  ctx.fillStyle = "#2a1c0c";
  ctx.font = "600 36px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const marks = 60;
  for (let i = 0; i < marks; i++) {
    const x = ((i + 0.5) / marks) * 2048;
    if (i % 5 === 0) ctx.fillText(String((i / 5) % 12), x, 34);
    else ctx.fillRect(x - 2, 40, 4, 24);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Faced steel: brushed round the axis by the tool, so its highlights run in towards the middle. */
const faced = () => new MeshPhysicalMaterial({ name: "faced", color: 0xe2e2df, metalness: 1, roughness: 0.3, anisotropy: 0.6 });
const steel = () => new MeshPhysicalMaterial({ name: "steel", color: 0xe2e2df, metalness: 1, roughness: 0.24 });
const satin = () => new MeshPhysicalMaterial({ name: "satin", color: 0xc4c5c3, metalness: 1, roughness: 0.4 });
/** Polished, for the parts that aren't turned: no brushing. */
const polished = () => new MeshPhysicalMaterial({ name: "polished", color: 0xe2e2df, metalness: 1, roughness: 0.2 });
const brass = () => new MeshPhysicalMaterial({ name: "brass", color: 0xe6c485, metalness: 1, roughness: 0.26 });
const cutSteel = () => new MeshStandardMaterial({ name: "cut-steel", color: 0xa9acaf, metalness: 1, roughness: 0.32, side: DoubleSide });
const walnut = (map: CanvasTexture) => new MeshPhysicalMaterial({ name: "walnut", color: 0xffffff, map, roughness: 0.5, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.32 });

/**
 * Glass that works over any page: nearly clear face on, denser at the edges as real glass is, with its reflections kept at
 * full strength. (three's own transmission needs an opaque scene behind it; this canvas is transparent.)
 */
function glass() {
  const m = new MeshPhysicalMaterial({ name: "glass", color: 0x93a39c, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.1, depthWrite: false, side: DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float edge = pow(1.0 - saturate(abs(dot(normalize(vViewPosition), normal))), 2.4);
      float shine = clamp(max(totalSpecular.r, max(totalSpecular.g, totalSpecular.b)), 0.0, 1.0);
      float body = clamp(opacity + edge * 0.62, 0.0, 1.0);
      float cover = clamp(body + shine * 0.85, 0.0, 1.0);
      outgoingLight = (diffuseColor.rgb * mix(0.85, 0.42, edge) * body + totalSpecular) / max(cover, 0.001);
      diffuseColor.a = cover;
      #include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => "taken-apart-glass";
  return m;
}

/* ---- The grinder ---- */

function piece(name: string, ...meshes: [BufferGeometry, Material][]) {
  const group = new Group();
  group.name = name;
  for (const [g, m] of meshes) group.add(new Mesh(g, m));
  return group;
}

/** A disc or ring with rounded edges: inner radius, outer radius, bottom, top. */
const ring = (ri: number, ro: number, y0: number, y1: number, round = 0.8, around = 128) =>
  turned([[ro, y0, round], [ro, y1, round], [ri, y1, Math.min(round, 0.6)], [ri, y0, Math.min(round, 0.6)]], { around });
/** A solid disc or rod on the axis. */
const rod = (r: number, y0: number, y1: number, round = 0.8, around = 64) =>
  turned([[0, y0], [r, y0, round], [r, y1, round], [0, y1]], { closed: false, around });

/** A flat bar along x with rounded edges: half-width and height change along it, for the crank's arm. */
function arm(x0: number, x1: number, half: (t: number) => number, mid: (t: number) => number, thick: number) {
  const steps = 48;
  const section = 28;
  const pos: number[] = [];
  const index: number[] = [];
  const row = section;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    for (let k = 0; k < section; k++) {
      const a = (k / section) * TAU;
      const power = 2 / 5;
      const z = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** power * half(t);
      const y = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** power * (thick / 2);
      pos.push((x0 + (x1 - x0) * t) * MM, (mid(t) + y) * MM, z * MM);
      if (i > 0) {
        const p = (i - 1) * row + k;
        const q = (i - 1) * row + ((k + 1) % section);
        index.push(p, p + row, q, q, p + row, q + row);
      }
    }
  }
  return geometry(pos, index);
}

const ease = (t: number) => t * t * (3 - 2 * t);

export function buildGrinder(): Object3D {
  const grinder = new Group();
  grinder.name = "Hand grinder";
  const wood = walnutTexture();

  // Jar: thick-based glass with a steel neck that screws up into the dial.
  const thread = Array.from({ length: 3 }, (_, i) => [turned([[28.2, 65.6 + i * 2.3, 0.2], [29.3, 66.3 + i * 2.3, 0.4], [28.2, 67 + i * 2.3, 0.2]], { closed: false }), steel()] as [BufferGeometry, Material]);
  const jar = piece(
    "jar",
    [turned([[0, 0.6], [22, 0.6, 1.5], [23.5, 0, 1], [31.6, 0, 6.5], [31.6, 57, 1.2], [28.8, 57, 1.2], [28.8, 7, 6], [0, 6]], { closed: false }), glass()],
    [turned([[33, 54, 1], [33, 64, 1.1], [28.2, 64, 0.4], [28.2, 73.4, 0.8], [26, 73.4, 0.6], [26, 57.4, 0.4], [31.7, 57.4, 0.3], [31.7, 54, 0.3]]), steel()],
    ...thread,
  );

  // Dial: scalloped for the fingers, its scale on a plain band above.
  const grips = 36;
  const band = turned([[34, 72.1], [34, 77.5]], { closed: false, grain: 5.4 });
  const dial = piece(
    "dial",
    [
      cut((a, t) => {
        const grip = 0.5 + 0.5 * Math.cos(a * grips);
        const edge = Math.min(1, Math.min(t, 1 - t) * 7);
        return [33.2 + (0.55 + 2.0 * Math.sqrt(grip)) * Math.sqrt(1 - (1 - edge) ** 2), 64.3 + 7.6 * t];
      }, grips * 14, 16),
      brass(),
    ],
    [turned([[33.6, 71.9], [34, 72.1], [34, 77.5, 0], [33.2, 78.3, 0.5], [29.6, 78.3, 0.5], [29.6, 64.3, 0.5], [33.2, 64.3]], { closed: false }), brass()],
    [band, new MeshPhysicalMaterial({ name: "scale", color: 0xe6c485, map: scaleTexture(), metalness: 0.9, roughness: 0.32, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })],
  );

  // Burrs: a steel cone with spiral teeth, standing up out of a toothed ring.
  const saw = (x: number) => x - Math.floor(x);
  const cone = cut((a, t) => {
    const base = 21 - 12.5 * t ** 1.15;
    // A cutting edge on one side of each tooth, a long slope on the other.
    const tooth = (x: number) => (saw(x) < 0.22 ? saw(x) / 0.22 : (1 - saw(x)) / 0.78);
    const coarse = tooth((a / TAU) * 11 + t * 0.55);
    const fine = tooth((a / TAU) * 44 + t * 0.55);
    const mix = ease(Math.min(1, Math.max(0, (t - 0.18) / 0.3)));
    return [base - (1 - mix) * 1.9 * fine - mix * 3.4 * coarse, 84 + 33 * t];
  }, 528, 40);
  const teeth = cut((a, t) => {
    const s = saw((a / TAU) * 40 - t * 0.6);
    return [24.6 - 3 * (1 - t) - 1.7 * (1 - s), 100 - 16 * (1 - t)];
  }, 400, 8);
  const burr = piece(
    "burr",
    [cone, cutSteel()],
    [rod(8.6, 116.4, 118.4, 0.6), steel()],
    [rod(17.5, 82.4, 84.4, 0.6), steel()],
    [teeth, cutSteel()],
    [turned([[27.2, 84, 0.9], [27.2, 100, 0.9], [23, 100, 0.2], [22.6, 99.4], [26, 98], [26, 86], [21, 84.4], [21, 84, 0.2]], {}), satin()],
  );

  // Body: a waisted walnut sleeve between two steel rims, over a steel tube.
  const waist = (y: number) => 33.4 - 2.9 * Math.sin(((y - 87) / 57) * Math.PI) ** 1.3;
  const sleeve: Corner[] = Array.from({ length: 25 }, (_, i) => {
    const y = 87 + (57 * i) / 24;
    return [waist(y), y, i === 0 || i === 24 ? 0 : 40];
  });
  const body = piece(
    "body",
    [turned(sleeve, { closed: false, around: 160, grain: 74 }), walnut(wood)],
    [turned([[33.9, 78.9, 1.1], [33.9, 85.8, 0.7], [28, 85.8], [28, 78.9, 0.6]]), steel()],
    [ring(30, 33.7, 85.8, 87, 0.3), brass()],
    [ring(30, 33.7, 144, 145.2, 0.3), brass()],
    [turned([[33.9, 145.2, 0.7], [33.9, 152.4, 1.2], [28, 152.4, 1], [28, 145.2]]), steel()],
    [turned([[28, 145.2], [28, 85.8]], { closed: false }), satin()],
  );

  // Axle: the shaft with its spring, held in the middle by a three-armed bearing.
  const coil = new CatmullRomCurve3(Array.from({ length: 121 }, (_, i) => {
    const t = i / 120;
    const a = t * TAU * 5;
    return new Vector3(8.2 * Math.cos(a) * MM, (110 + 16.6 * t) * MM, 8.2 * Math.sin(a) * MM);
  }));
  const spokes = [0, 1, 2].map((i) => {
    const g = arm(8, 25, () => 3.4, () => 131.5, 4.4);
    g.rotateY((i / 3) * TAU + 0.5);
    return [g, satin()] as [BufferGeometry, Material];
  });
  const axle = piece(
    "axle",
    [rod(3.8, 102, 166, 0.8), steel()],
    [rod(6.4, 102.6, 107.4, 0.8), steel()],
    [new TubeGeometry(coil, 420, 1.15 * MM, 12), polished()],
    [rod(11, 107.4, 109, 0.5), brass()],
    [rod(9.6, 127.4, 135.6, 0.9), brass()],
    [ring(23.2, 27.4, 128.4, 134.6, 0.8), satin()],
    ...spokes,
  );

  // Lid: a low turned dome with a collar that drops into the body, and a brass bearing for the shaft.
  const lid = piece(
    "lid",
    [
      turned([[7.4, 158, 0.4], [25.4, 154.8, 1], [25.4, 145.4, 0.6], [27.7, 145.4, 0.8], [27.7, 152.7, 0.2], [33.9, 152.7, 1], [33.9, 155.4]], { closed: false }),
      steel(),
    ],
    [turned([[33.9, 155.4], [33.9, 156.4, 1.6], [24, 160.2, 24], [13, 161.4, 3], [11.6, 164.4, 1], [7.4, 164.4, 0.4], [7.4, 158]], { closed: false }), faced()],
    [ring(4.1, 7.4, 156.4, 165.4, 0.6), brass()],
  );

  // Crank: a hub on the shaft, a slim arm that rises a little, and a walnut knob on a brass pin.
  const rise = (t: number) => 172.6 + 7 * ease(Math.min(1, Math.max(0, (t - 0.12) / 0.6)));
  const knob: Corner[] = [[0, 184.6], [6.4, 184.6, 1.4], [7.6, 187.5, 6], [11.6, 197, 14], [11.9, 204.5, 10], [8.4, 211.6, 9], [0, 212.6]];
  const reach = 84;
  const pin = (g: BufferGeometry) => g.translate(reach * MM, 0, 0);
  const crank = piece(
    "crank",
    [turned([[4, 165.7, 0.3], [9.6, 165.7, 1], [9.6, 177.6, 1.6], [0, 177.6]], { closed: false }), steel()],
    [turned([[0, 177.5], [6.6, 177.5], [6.6, 179.6, 0.6], [5.6, 181.6, 1.6], [3, 182.9, 3], [0, 183.1]], { closed: false, around: 64 }), brass()],
    [arm(4, reach, (t) => 7 - 1.4 * t, rise, 4.4), polished()],
    [pin(rod(6.9, 177.3, 181.9, 1.2)), steel()],
    [pin(ring(2, 5.4, 181.8, 184.7, 0.4, 64)), brass()],
    [pin(turned(knob, { closed: false, around: 96, grain: 60 })), walnut(wood)],
    [pin(rod(3.4, 212.1, 213.4, 0.6, 48)), brass()],
  );

  grinder.add(jar, dial, burr, body, axle, lid, crank);
  return grinder;
}

