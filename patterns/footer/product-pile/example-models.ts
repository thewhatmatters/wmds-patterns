/**
 * Example models for Footer — Product Pile: the cheeses of a made-up shop, built in code with three.js, so the example
 * has no download and no licence question. Loaded only through `example.tsx`'s `model` loaders, which import this file
 * dynamically, so neither it nor three is in the page's first bundle.
 *
 * Drawn in centimetres, each about its own middle, its front facing +z. A real cheese is never quite true, so every
 * surface wanders by a millimetre or two; the paper labels follow the same surface, a hair above it.
 *
 * Swap them for your own glTF in your copy (see the README).
 */
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type MeshPhysicalMaterialParameters,
  type Object3D,
  type Texture,
} from "three";

const TAU = Math.PI * 2;
const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A small fixed random, so every cheese is the same on every load and in the posters. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Smooth noise in space, about -1 to 1. */
const lattice = (() => {
  const rand = seeded(91);
  return Float32Array.from({ length: 4096 }, () => rand() * 2 - 1);
})();
function noise(x: number, y: number, z: number) {
  const [xi, yi, zi] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const ease = (t: number) => t * t * (3 - 2 * t);
  const [u, v, w] = [ease(x - xi), ease(y - yi), ease(z - zi)];
  const at = (i: number, j: number, k: number) => lattice[(Math.imul(xi + i, 73) + Math.imul(yi + j, 1259) + Math.imul(zi + k, 3407)) & 4095];
  return mix(
    mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v),
    mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v),
    w,
  );
}

/* ---- Turning: a profile spun round an upright axis. ---- */

/** A corner of a profile: radius, height, and how much its edge is rounded over. */
type Corner = [r: number, y: number, round?: number];
interface Sample {
  r: number;
  y: number;
  nr: number;
  ny: number;
  /** 0 on the flats, 1 in the middle of a rounded edge, where wax wears thin. */
  edge: number;
}

/** Walks a profile from the bottom's middle up the outside to the top's, rounding its corners, in steps of `every`. */
function profile(corners: Corner[], every: number): Sample[] {
  const out: Sample[] = [];
  let [pr, py] = corners[0];
  const straight = (r: number, y: number) => {
    const long = Math.hypot(r - pr, y - py);
    if (long < 1e-4) return;
    const [tr, ty] = [(r - pr) / long, (y - py) / long];
    const steps = Math.max(1, Math.round(long / every));
    for (let i = out.length ? 1 : 0; i <= steps; i++) out.push({ r: mix(pr, r, i / steps), y: mix(py, y, i / steps), nr: ty, ny: -tr, edge: 0 });
    [pr, py] = [r, y];
  };
  for (let i = 1; i < corners.length; i++) {
    const [r, y, round = 0] = corners[i];
    const next = corners[i + 1];
    if (!next || !round) {
      straight(r, y);
      continue;
    }
    const [inLen, outLen] = [Math.hypot(r - corners[i - 1][0], y - corners[i - 1][1]), Math.hypot(next[0] - r, next[1] - y)];
    const [ir, iy] = [(r - corners[i - 1][0]) / inLen, (y - corners[i - 1][1]) / inLen];
    const [or, oy] = [(next[0] - r) / outLen, (next[1] - y) / outLen];
    const turn = Math.atan2(ir * oy - iy * or, ir * or + iy * oy);
    const reach = Math.min(round * Math.abs(Math.tan(turn / 2)), inLen * 0.49, outLen * 0.49);
    const radius = reach / Math.abs(Math.tan(turn / 2));
    const side = Math.sign(turn);
    straight(r - ir * reach, y - iy * reach);
    const [cr, cy] = [pr - iy * radius * side, py + ir * radius * side];
    const steps = Math.max(4, Math.ceil(Math.abs(turn) / 0.2));
    for (let k = 1; k <= steps; k++) {
      const a = (turn * k) / steps;
      const nr = iy * Math.cos(a) + ir * Math.sin(a);
      const ny = -ir * Math.cos(a) + iy * Math.sin(a);
      out.push({ r: cr + nr * radius * side, y: cy + ny * radius * side, nr, ny, edge: Math.sin((k / steps) * Math.PI) });
    }
    const last = out[out.length - 1];
    [pr, py] = [last.r, last.y];
  }
  return out;
}

/** How far a surface wanders off true, along its own normal. */
interface Wander {
  by: number;
  over: number;
  seed: number;
}
const wander = (w: Wander, x: number, y: number, z: number) =>
  w.by * (noise(x / w.over + w.seed, y / w.over, z / w.over) + 0.4 * noise(x / w.over * 2.6 + w.seed, y / w.over * 2.6 + 7, z / w.over * 2.6));

function build(pos: number[], uv: number[], index: number[], shade?: number[]) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  if (shade) g.setAttribute("color", new BufferAttribute(new Float32Array(shade), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A grid of points: `at(i, j)` gives position, uv and an optional shade (1 is the material's own colour). */
function sheet(across: number, down: number, at: (u: number, v: number) => { p: [number, number, number]; uv: [number, number]; shade?: number }) {
  const [pos, uv, index, shade]: number[][] = [[], [], [], []];
  for (let j = 0; j <= down; j++) {
    for (let i = 0; i <= across; i++) {
      const q = at(i / across, j / down);
      pos.push(...q.p);
      uv.push(...q.uv);
      const s = q.shade ?? 1;
      shade.push(s, s, s);
      if (i < across && j < down) {
        const a = j * (across + 1) + i;
        const b = a + across + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  return build(pos, uv, index, shade);
}

/** One point of a turned surface at `angle` (0 is the front, +z; anticlockwise from above), lifted by `lift`. */
function turnedPoint(s: Sample, angle: number, w: Wander, lift = 0): [number, number, number] {
  const [x, z] = [Math.sin(angle), Math.cos(angle)];
  const d = wander(w, x * s.r, s.y, z * s.r) * clamp(s.r / 2) + lift;
  return [x * (s.r + s.nr * d), s.y + s.ny * d, z * (s.r + s.nr * d)];
}

/** Spins a profile from one angle to another (all the way round by default, its seam at the back). `worn` lightens edges. */
function turned(profileLine: Sample[], w: Wander, { from = -Math.PI, to = Math.PI, around = 112, worn = 0 } = {}) {
  // Flat faces take the texture from above, so it doesn't pinch to a point in the middle. Where a flat meets a side the
  // ring is doubled: one copy for each way of laying the texture.
  const isFlat = (s: Sample) => Math.abs(s.ny) > 0.9;
  const line: (Sample & { flat: boolean; along: number })[] = [];
  const joins: number[] = [];
  let along = 0;
  profileLine.forEach((s, i) => {
    const last = profileLine[i - 1];
    if (last) along += Math.hypot(s.r - last.r, s.y - last.y);
    if (last && isFlat(last) !== isFlat(s)) {
      joins.push(line.length - 1);
      line.push({ ...last, flat: isFlat(s), along: line[line.length - 1].along });
    }
    line.push({ ...s, flat: isFlat(s), along });
  });
  const n = line.length - 1;
  const whole = to - from > TAU - 0.01;
  const wraps = Math.max(1, Math.round((Math.max(...profileLine.map((s) => s.r)) * TAU) / 20));
  const g = sheet(around, n, (u, v) => {
    const s = line[Math.round(v * n)];
    const a = mix(from, to, u);
    // A slice's surface settles to true at its cuts, where it meets the cut faces.
    const p = turnedPoint(s, a, whole ? w : { ...w, by: w.by * clamp((Math.min(a - from, to - a) * s.r) / 2.5) });
    const wear = worn * s.edge * (0.6 + 0.6 * noise(p[0] / 3 + w.seed, p[1] / 3, p[2] / 3));
    return { p, uv: s.flat ? [p[0] / 20, p[2] / 20] : [(a / TAU) * wraps, s.along / 20], shade: 1 + wear + 0.05 * noise(p[0] / 6, p[1] / 6, p[2] / 6 + w.seed) };
  });
  // One normal where two points share a place, so neither the doubled rings nor the seam at the back shows.
  const normal = g.getAttribute("normal") as BufferAttribute;
  const join = (i: number, j: number) => {
    const sum = [normal.getX(i) + normal.getX(j), normal.getY(i) + normal.getY(j), normal.getZ(i) + normal.getZ(j)];
    const long = Math.hypot(...sum) || 1;
    for (const k of [i, j]) normal.setXYZ(k, sum[0] / long, sum[1] / long, sum[2] / long);
  };
  if (whole) for (let j = 0; j <= n; j++) join(j * (around + 1), j * (around + 1) + around);
  for (const j of joins) for (let i = 0; i <= around; i++) join(j * (around + 1) + i, (j + 1) * (around + 1) + i);
  return g;
}

/** The outline of a plain wheel of this radius and height, its sides swelling a little, as a pressed cheese's do. */
function wheelProfile(r: number, h: number, round: number, swell = 0.25, every = 1.1) {
  return profile([[0.01, -h / 2], [r - swell, -h / 2, round], [r, 0], [r - swell, h / 2, round], [0.01, h / 2]], every);
}

/** The profile's sample at height y on its side. */
function sideAt(line: Sample[], y: number): Sample {
  const half = line.findIndex((s) => s.r > line[Math.floor(line.length / 2)].r * 0.75);
  for (let i = Math.max(1, half); i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    if (b.y >= y && b.y > a.y) {
      const t = clamp((y - a.y) / (b.y - a.y));
      return { r: mix(a.r, b.r, t), y, nr: mix(a.nr, b.nr, t), ny: mix(a.ny, b.ny, t), edge: 0 };
    }
  }
  return line[Math.floor(line.length / 2)];
}

/** A paper label wrapped round a wheel's side: `width` along the curve, centred on the front. */
function sideLabel(line: Sample[], w: Wander, width: number, height: number, y = 0) {
  const half = width / 2 / line[Math.floor(line.length / 2)].r;
  return sheet(48, 10, (u, v) => ({ p: turnedPoint(sideAt(line, y + (v - 0.5) * height), mix(-half, half, u), w, 0.07), uv: [u, v] }));
}

/** A round paper label lying on a wheel's top. */
function topLabel(radius: number, y: number, w: Wander) {
  return sheet(72, 8, (u, v) => {
    const s: Sample = { r: Math.max(0.001, radius * (1 - v)), y, nr: 0, ny: 1, edge: 0 };
    const p = turnedPoint(s, mix(-Math.PI, Math.PI, u), w, 0.07);
    return { p, uv: [0.5 + (p[0] / radius) * 0.5, 0.5 - (p[2] / radius) * 0.5] };
  });
}

/** A block with rounded edges. */
function block(w: number, h: number, d: number, round: number, off: Wander, worn = 0) {
  const g = new Group();
  const inner = [w / 2 - round, h / 2 - round, d / 2 - round];
  const face = (a: number, b: number, c: number, sign: number) => {
    const size = [w, h, d];
    const count = (s: number) => Math.max(10, Math.round(s / 1.1));
    const spread = (t: number, half: number, k: number) => {
      // More points where the edge turns.
      const flat = inner[k] / half;
      const e = t * 2 - 1;
      const m = Math.abs(e);
      return Math.sign(e) * half * (m < 0.7 ? (m / 0.7) * flat : flat + (1 - flat) * ((m - 0.7) / 0.3));
    };
    return sheet(count(size[a]) + 6, count(size[b]) + 6, (u, v) => {
      const p = [0, 0, 0];
      p[a] = spread(sign > 0 ? u : 1 - u, size[a] / 2, a);
      p[b] = spread(v, size[b] / 2, b);
      p[c] = (sign * size[c]) / 2;
      const core = p.map((q, i) => clamp(q, -inner[i], inner[i]));
      const n = p.map((q, i) => q - core[i]);
      const long = Math.hypot(...n) || 1;
      const s = core.map((q, i) => q + (n[i] / long) * round) as [number, number, number];
      const o = wander(off, s[0], s[1], s[2]);
      const edge = clamp((1 - Math.max(...n.map((q) => Math.abs(q / long)))) * 3.4);
      return { p: s.map((q, i) => q + (n[i] / long) * o) as [number, number, number], uv: [p[a] / 20, p[b] / 20], shade: 1 + worn * edge + 0.05 * noise(s[0] / 5, s[1] / 5, s[2] / 5) };
    });
  };
  const faces = [face(0, 1, 2, 1), face(0, 1, 2, -1), face(1, 2, 0, 1), face(1, 2, 0, -1), face(2, 0, 1, 1), face(2, 0, 1, -1)];
  return { group: g, faces };
}

/* ---- Pictures drawn on canvas ---- */

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

function picture(w: number, h: number, draw: Draw, { colour = true, repeat = false } = {}): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!, w, h);
  const texture = new CanvasTexture(canvas);
  if (colour) texture.colorSpace = SRGBColorSpace;
  if (repeat) {
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
  }
  texture.anisotropy = 8;
  return texture;
}

/** Soft spots, wrapped at the edges so the picture tiles. */
function spots(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number, count: number, size: [number, number], ink: () => string) {
  for (let i = 0; i < count; i++) {
    const [x, y, r] = [rand() * w, rand() * h, mix(size[0], size[1], rand() ** 2)];
    const colour = ink();
    const clear = colour.replace(/[\d.]+\)$/, "0)");
    for (const dx of [-w, 0, w]) {
      for (const dy of [-h, 0, h]) {
        if (x + dx < -r || x + dx > w + r || y + dy < -r || y + dy > h + r) continue;
        const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        g.addColorStop(0, colour);
        g.addColorStop(1, clear);
        ctx.fillStyle = g;
        ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
  }
}


/** Hand-dipped wax: shallow dents, a few pinholes and the odd run. */
const waxBump = () =>
  picture(
    512,
    512,
    (ctx, w, h) => {
      const rand = seeded(5);
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, w, h);
      spots(ctx, w, h, rand, 260, [14, 80], () => (rand() < 0.5 ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.16)"));
      spots(ctx, w, h, rand, 420, [3, 10], () => (rand() < 0.4 ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.2)"));
      spots(ctx, w, h, rand, 160, [1.5, 3.5], () => "rgba(0,0,0,0.5)");
    },
    { colour: false, repeat: true },
  );

const wax = (colour: string, more: MeshPhysicalMaterialParameters = {}) =>
  new MeshPhysicalMaterial({ color: colour, vertexColors: true, roughness: 0.5, clearcoat: 0.32, clearcoatRoughness: 0.34, bumpMap: waxBump(), bumpScale: 5, ...more });

const serif = 'Georgia, "Iowan Old Style", "Noto Serif", "Times New Roman", serif';

/** Paper: a warm sheet with a little tooth and age, for a label to be printed on. */
function paper(ctx: CanvasRenderingContext2D, w: number, h: number, colour: string, seed: number) {
  const rand = seeded(seed);
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, w, h);
  spots(ctx, w, h, rand, 60, [30, 150], () => (rand() < 0.5 ? "rgba(120,80,30,0.035)" : "rgba(255,255,255,0.09)"));
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rand() < 0.5 ? "rgba(90,60,30,0.06)" : "rgba(255,255,255,0.16)";
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 5, 1);
  }
}

/** Sets a line of type to a width, never taller than `size`. */
function set(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fit: number, font = `700 1px ${serif}`, spacing = 0) {
  let at = size;
  const use = () => {
    ctx.font = font.replace("1px", `${at}px`);
    ctx.letterSpacing = `${at * spacing}px`;
  };
  use();
  const wide = ctx.measureText(text).width;
  if (wide > fit) {
    at *= fit / wide;
    use();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, x + (at * spacing) / 2, y);
}

/** Small capitals run round a circle, reading clockwise along the top or left to right along the bottom. */
function ring(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, r: number, size: number, bottom = false) {
  ctx.font = `700 ${size}px ${serif}`;
  ctx.letterSpacing = "0px";
  ctx.textAlign = "center";
  ctx.textBaseline = bottom ? "top" : "alphabetic";
  const gap = size * 0.2;
  const widths = [...text].map((c) => ctx.measureText(c).width + gap);
  let a = -widths.reduce((sum, v) => sum + v, 0) / 2 / r;
  [...text].forEach((c, i) => {
    a += widths[i] / 2 / r;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(bottom ? -a : a);
    ctx.fillText(c, 0, bottom ? r - size * 0.8 : -r);
    ctx.restore();
    a += widths[i] / 2 / r;
  });
}

const shop = "ROWAN & PIKE";

/** A long label for a wheel's side: the name large between two rules. */
const longLabel = (name: string, foot: string, ink: string, stock = "#f4ead2") => (w: number, h: number) =>
  picture(w, h, (ctx) => {
    paper(ctx, w, h, stock, name.length * 7);
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = h * 0.022;
    ctx.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h - h * 0.14);
    ctx.lineWidth = h * 0.008;
    ctx.strokeRect(h * 0.11, h * 0.11, w - h * 0.22, h - h * 0.22);
    set(ctx, shop, w / 2, h * 0.29, h * 0.105, w * 0.6, `700 1px ${serif}`, 0.18);
    set(ctx, name, w / 2, h * 0.655, h * 0.4, w * 0.84);
    set(ctx, foot, w / 2, h * 0.84, h * 0.115, w * 0.8, `italic 400 1px ${serif}`, 0.02);
  });

/** A round label: the shop round the top, the name across the middle on a band of the label's colour. */
const roundLabel = (name: [string, string?], foot: string, ink: string, stock = "#f4ead2", size = 768) =>
  picture(size, size, (ctx, w) => {
    const c = w / 2;
    paper(ctx, w, w, stock, name[0].length * 5);
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    for (const [r, line] of [[0.462, 0.016], [0.437, 0.005], [0.318, 0.005]]) {
      ctx.lineWidth = w * line;
      ctx.beginPath();
      ctx.arc(c, c, w * r, 0, TAU);
      ctx.stroke();
    }
    ring(ctx, shop, c, c, w * 0.355, w * 0.056);
    ring(ctx, foot, c, c, w * 0.408, w * 0.046, true);
    for (const x of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(c + x * w * 0.377, c, w * 0.012, 0, TAU);
      ctx.fill();
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, w * 0.31, 0, TAU);
    ctx.clip();
    ctx.fillRect(0, c - w * (name[1] ? 0.16 : 0.11), w, w * (name[1] ? 0.32 : 0.22));
    ctx.fillStyle = stock;
    if (name[1]) {
      set(ctx, name[0], c, c - w * 0.022, w * 0.135, w * 0.5);
      set(ctx, name[1], c, c + w * 0.112, w * 0.135, w * 0.5);
    } else set(ctx, name[0], c, c + w * 0.045, w * 0.14, w * 0.53);
    ctx.restore();
  });

const labelled = (map: Texture) => new MeshPhysicalMaterial({ map, roughness: 0.82, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

function named(name: string, ...meshes: Mesh[]): Object3D {
  const group = new Group();
  group.name = name;
  group.add(...meshes);
  return group;
}

/* ---- The cheeses ---- */

/** A waxed wheel lying flat, its label round the side and another on top. */
function drum(name: string, r: number, h: number, colour: string, label: Texture, labelSize: [number, number], top: Texture | null, seed: number) {
  const w = { by: 0.16, over: 8, seed };
  const line = wheelProfile(r, h, Math.min(h * 0.2, 2.6));
  const meshes = [new Mesh(turned(line, w, { worn: 0.16 }), wax(colour)), new Mesh(sideLabel(line, w, ...labelSize), labelled(label))];
  if (top) meshes.push(new Mesh(topLabel(r * 0.6, h / 2, w), labelled(top)));
  return named(name, ...meshes);
}

/** A waxed wheel standing on its edge, its label on the face. */
function wheel(name: string, r: number, h: number, colour: string, label: Texture, seed: number, more?: MeshPhysicalMaterialParameters) {
  const w = { by: 0.16, over: 8, seed };
  const line = wheelProfile(r, h, Math.min(h * 0.24, 2.8));
  const group = named(name, new Mesh(turned(line, w, { worn: 0.16 }), wax(colour, more)), new Mesh(topLabel(r * 0.64, h / 2, w), labelled(label)));
  group.children.forEach((mesh) => (mesh as Mesh).geometry.rotateX(Math.PI / 2));
  return group;
}

export const oldHarrow = () =>
  drum("old-harrow", 22, 17.5, "#b3161b", longLabel("Old Harrow", "Aged two years", "#7c1014")(1536, 512), [31, 10.4], roundLabel(["Old", "Harrow"], "TWO YEARS", "#7c1014"), 3);

export const fernside = () =>
  drum("fernside", 15.5, 11.5, "#1f6b3a", longLabel("Fernside", "Chives & wild garlic", "#17482a")(1280, 420), [20.4, 6.7], roundLabel(["Fernside"], "WILD GARLIC", "#17482a"), 11);

export const blackLatch = () => wheel("black-latch", 15.5, 12, "#17161a", roundLabel(["Black", "Latch"], "CELLAR AGED", "#1b191c"), 17, { roughness: 0.42, clearcoat: 0.5 });

export const butterlow = () => wheel("butterlow", 12.5, 10, "#f0a60d", roundLabel(["Butterlow"], "YOUNG & MILD", "#8a3d0a", "#fbf3df"), 23);

/** A small ball dipped in red wax, with a paper seal. */
export function pip() {
  const r = 5.6;
  const w = { by: 0.14, over: 4, seed: 31 };
  const line: Sample[] = Array.from({ length: 33 }, (_, i) => {
    const a = -Math.PI / 2 + (i / 32) * Math.PI;
    return { r: Math.max(0.001, r * Math.cos(a)), y: r * Math.sin(a), nr: Math.cos(a), ny: Math.sin(a), edge: 0 };
  });
  const seal = sheet(48, 8, (u, v) => {
    const a = (1 - v) * 0.62;
    const [t, d] = [u * TAU, r + 0.06];
    const p: [number, number, number] = [Math.sin(a) * Math.cos(t) * d, Math.sin(a) * Math.sin(t) * d, Math.cos(a) * d];
    const o = wander(w, p[0], p[1], p[2]) / d;
    return { p: p.map((q) => q * (1 + o)) as [number, number, number], uv: [0.5 + (Math.cos(t) * (1 - v)) / 2, 0.5 + (Math.sin(t) * (1 - v)) / 2] };
  });
  const face = picture(384, 384, (ctx, s) => {
    paper(ctx, s, s, "#fbf3df", 4);
    ctx.fillStyle = "#a31a14";
    ctx.strokeStyle = "#a31a14";
    ctx.lineWidth = s * 0.02;
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.44, 0, TAU);
    ctx.stroke();
    set(ctx, "Pip", s / 2, s * 0.62, s * 0.4, s * 0.68);
  });
  return named("pip", new Mesh(turned(line, w, { around: 64 }), wax("#d8301c")), new Mesh(seal, labelled(face)));
}

/** Paste, painted: a warm ground, clouds, a darker line under the rind. `outline` is the cut face's shape in the picture. */
function paste(ctx: CanvasRenderingContext2D, w: number, h: number, ground: string, cloud: [string, string], seed: number) {
  const rand = seeded(seed);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, w, h);
  spots(ctx, w, h, rand, 120, [w * 0.03, w * 0.16], () => (rand() < 0.5 ? cloud[0] : cloud[1]));
  spots(ctx, w, h, rand, 500, [1, 5], () => (rand() < 0.5 ? cloud[0] : "rgba(255,255,255,0.22)"));
}

/** The rind seen on a cut face, along the outside of its outline (in the picture's pixels). */
function rindLine(ctx: CanvasRenderingContext2D, outline: [number, number][], bands: [string, number][]) {
  ctx.lineJoin = "round";
  for (const [colour, width] of bands) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width * 2;
    ctx.beginPath();
    outline.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
}

interface Eye {
  x: number;
  y: number;
  r: number;
}

/** A slice of a wheel: the rind turned between two angles, and two cut faces with real hollows where the holes are. */
function slice(line: Sample[], w: Wander, from: number, to: number, eyes: Eye[]) {
  const rind = turned(line, w, { from, to, around: 40, worn: 0.1 });
  const [low, high] = [line[0].y, line[line.length - 1].y];
  const reach = Math.max(...line.map((s) => s.r));
  const outer = (y: number) => {
    let r = 0;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      if ((a.y - y) * (b.y - y) <= 0 && Math.abs(b.y - a.y) > 1e-5) r = Math.max(r, mix(a.r, b.r, clamp((y - a.y) / (b.y - a.y))));
    }
    return r || line[0].r;
  };
  const cut = (angle: number, side: number, holes: Eye[]) =>
    sheet(132, 60, (u, v) => {
      let y = mix(low, high, v);
      let x = (side > 0 ? u : 1 - u) * outer(y);
      // Points beside a hole move onto its rim, so the rim is round.
      for (const eye of holes) {
        const d = Math.hypot(x - eye.x, y - eye.y);
        if (Math.abs(d - eye.r) > 0.15) continue;
        [x, y] = [eye.x + ((x - eye.x) / d) * eye.r, eye.y + ((y - eye.y) / d) * eye.r];
        break;
      }
      const s = { r: Math.max(0.001, x), y, nr: 1, ny: 0, edge: 0 };
      const p = turnedPoint(s, angle, { ...w, by: 0 });
      let deep = 0;
      let shade = 1;
      for (const eye of holes) {
        const d = Math.hypot(s.r - eye.x, y - eye.y) / eye.r;
        if (d < 0.999) {
          const k = Math.sqrt(1 - d * d);
          deep = Math.max(deep, k * eye.r * 0.72);
          shade = Math.min(shade, 0.9 - 0.36 * k);
        }
      }
      // Into the cheese, square to the cut; a knife leaves a slight wave.
      const into = deep + 0.05 * noise(s.r / 2, y / 5, w.seed);
      const [nx, nz] = [Math.cos(angle) * side, -Math.sin(angle) * side];
      return { p: [p[0] + nx * into, p[1], p[2] + nz * into], uv: [s.r / reach, (y - low) / (high - low)], shade };
    });
  return { rind, first: cut(from, 1, eyes), second: cut(to, -1, eyes.map((e) => ({ ...e, x: reach - e.x * 0.8 }))) };
}

const outlineOf = (line: Sample[], w: number, h: number): [number, number][] => {
  const [low, high] = [line[0].y, line[line.length - 1].y];
  const reach = Math.max(...line.map((s) => s.r));
  return line.map((s) => [(s.r / reach) * w, h - ((s.y - low) / (high - low)) * h]);
};

/** A wedge of a big hard cheese with holes, its cut face to the front and its point to the left. */
export function tollgate() {
  const [r, h] = [31, 13];
  const w = { by: 0.16, over: 8, seed: 41 };
  const line = wheelProfile(r, h, 2.4, 0.7);
  const eyes: Eye[] = [
    { x: 8.4, y: 0.6, r: 1.25 }, { x: 13.4, y: -2.6, r: 1.9 }, { x: 14.8, y: 3.1, r: 1.05 }, { x: 20, y: 1.2, r: 2.25 }, { x: 24.6, y: -3, r: 1.35 },
    { x: 26.1, y: 2.9, r: 1.1 }, { x: 18.6, y: -4.1, r: 0.8 }, { x: 10.2, y: 4.1, r: 0.7 }, { x: 5.2, y: -3.4, r: 0.8 }, { x: 28.1, y: -0.4, r: 0.6 },
  ];
  const { rind, first, second } = slice(line, w, Math.PI / 2, Math.PI / 2 + 0.72, eyes);
  const face = picture(1400, 588, (ctx, pw, ph) => {
    paste(ctx, pw, ph, "#f6cf6a", ["rgba(238,176,58,0.20)", "rgba(255,236,170,0.22)"], 8);
    rindLine(ctx, outlineOf(line, pw, ph), [["rgba(214,140,38,0.22)", 46], ["rgba(206,128,32,0.4)", 26], ["#b9752a", 13], ["#8f5520", 5]]);
  });
  const cheese = new MeshPhysicalMaterial({ map: face, vertexColors: true, roughness: 0.5, sheen: 0.25, sheenColor: new Color("#ffd98a"), clearcoat: 0.16, clearcoatRoughness: 0.55 });
  const crust = new MeshPhysicalMaterial({ color: "#c98a38", vertexColors: true, roughness: 0.66, bumpMap: waxBump(), bumpScale: 6, clearcoat: 0.15, clearcoatRoughness: 0.5 });
  const group = named("tollgate", new Mesh(rind, crust), new Mesh(first, cheese), new Mesh(second, cheese));
  group.children.forEach((mesh) => (mesh as Mesh).geometry.translate(-r / 2, 0, 6));
  return group;
}

/** Half a tall blue cheese, cut through the middle to show its veins. */
export function blueQuarry() {
  const [r, h] = [10, 16.5];
  const w = { by: 0.42, over: 2.6, seed: 53 };
  const line = wheelProfile(r, h, 1.4, 0.1, 0.8);
  const back = turned(line, w, { from: Math.PI / 2, to: Math.PI * 1.5, around: 64, worn: 0.1 });
  const [pw, ph] = [1024, Math.round((1024 * h) / (r * 2))];
  const cutFace = sheet(130, 108, (u, v) => {
    const y = mix(-h / 2, h / 2, v);
    let edge = 0;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      if ((a.y - y) * (b.y - y) <= 0 && Math.abs(b.y - a.y) > 1e-5) edge = Math.max(edge, mix(a.r, b.r, clamp((y - a.y) / (b.y - a.y))));
    }
    const x = (u * 2 - 1) * edge;
    // A blue breaks as it is cut: a crumbly face, with small cracks.
    const crumb = 0.14 * noise(x / 1.3, y / 1.3, 3) + 0.07 * noise(x / 0.5, y / 0.5, 9);
    return { p: [x, y, crumb * (Math.abs(x) < edge * 0.97 ? 1 : 0)], uv: [(x / r + 1) / 2, (y + h / 2) / h] };
  });
  const face = picture(pw, ph, (ctx) => {
    paste(ctx, pw, ph, "#f3e6c0", ["rgba(226,196,130,0.20)", "rgba(255,250,228,0.28)"], 14);
    const rand = seeded(77);
    // Veins follow the needle holes, then wander off into pockets.
    for (let i = 0; i < 46; i++) {
      let [x, y] = [pw * (0.12 + rand() * 0.76), ph * (0.1 + rand() * 0.8)];
      let a = rand() * TAU;
      const steps = 14 + rand() * 34;
      for (let k = 0; k < steps; k++) {
        const thick = (0.6 + 0.4 * Math.sin((k / steps) * Math.PI)) * (3 + rand() * 9);
        const g = ctx.createRadialGradient(x, y, 0, x, y, thick * 1.9);
        const tone = rand() < 0.35 ? "58,92,84" : rand() < 0.5 ? "50,76,98" : "84,112,104";
        g.addColorStop(0, `rgba(${tone},0.55)`);
        g.addColorStop(0.45, `rgba(${tone},0.3)`);
        g.addColorStop(1, `rgba(${tone},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x - thick * 2, y - thick * 2, thick * 4, thick * 4);
        a += (rand() - 0.5) * 1.1;
        x += Math.cos(a) * 6.5;
        y += Math.sin(a) * 6.5;
      }
    }
    const half = outlineOf(line, pw / 2, ph);
    const outline: [number, number][] = [...half.map(([x, y]): [number, number] => [pw / 2 + x, y]), ...half.reverse().map(([x, y]): [number, number] => [pw / 2 - x, y])];
    rindLine(ctx, outline, [["rgba(190,140,70,0.25)", 40], ["rgba(150,104,56,0.5)", 20], ["#8a6a4c", 11], ["#6d5440", 5]]);
  });
  const crust = new MeshPhysicalMaterial({ color: "#957455", vertexColors: true, roughness: 0.95, bumpMap: waxBump(), bumpScale: 5 });
  const inside = new MeshPhysicalMaterial({ map: face, roughness: 0.58, clearcoat: 0.12, clearcoatRoughness: 0.6 });
  const group = named("blue-quarry", new Mesh(back, crust), new Mesh(cutFace, inside));
  group.children.forEach((mesh) => (mesh as Mesh).geometry.translate(0, 0, 4));
  return group;
}

/** A small soft cheese with a white bloom, in its thin wooden box. */
export function littleMoon() {
  const [r, h] = [11, 6.4];
  const w = { by: 0.22, over: 3.4, seed: 61 };
  const cheese = profile([[0.01, -h / 2 + 0.4], [r - 0.45, -h / 2 + 0.4], [r - 0.4, h / 2, 1.7], [0.01, h / 2]], 0.8);
  const box = profile([[0.01, -h / 2], [r, -h / 2, 0.2], [r, h / 2 - 2.3, 0.12], [r - 0.36, h / 2 - 2.3, 0.12], [r - 0.36, -h / 2 + 0.6]], 0.6);
  const bloom = picture(
    512,
    512,
    (ctx, pw, ph) => {
      const rand = seeded(8);
      ctx.fillStyle = "#f6f1e4";
      ctx.fillRect(0, 0, pw, ph);
      spots(ctx, pw, ph, rand, 90, [14, 60], () => (rand() < 0.6 ? "rgba(255,255,255,0.4)" : "rgba(214,190,146,0.17)"));
      spots(ctx, pw, ph, rand, 260, [2, 8], () => (rand() < 0.7 ? "rgba(255,255,255,0.4)" : "rgba(196,164,112,0.2)"));
    },
    { repeat: true },
  );
  const wood = picture(2048, 128, (ctx, pw, ph) => {
    const rand = seeded(12);
    ctx.fillStyle = "#e2bd86";
    ctx.fillRect(0, 0, pw, ph);
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = rand() < 0.6 ? `rgba(150,98,48,${0.04 + rand() * 0.12})` : `rgba(255,232,190,${0.05 + rand() * 0.15})`;
      ctx.fillRect(rand() * pw - 200, rand() * ph, 200 + rand() * 700, 0.6 + rand() * 1.8);
    }
  });
  const stamp = sheet(48, 4, (u, v) => ({ p: turnedPoint({ r: r, y: mix(-h / 2 + 0.55, h / 2 - 2.75, v), nr: 1, ny: 0, edge: 0 }, mix(-0.8, 0.8, u), { by: 0, over: 1, seed: 0 }, 0.04), uv: [u, v] }));
  const ink = picture(1400, 246, (ctx, pw, ph) => {
    ctx.fillStyle = "#33507e";
    set(ctx, "LITTLE MOON", pw / 2, ph * 0.82, ph * 0.86, pw * 0.94, `700 1px ${serif}`, 0.08);
  });
  return named(
    "little-moon",
    new Mesh(turned(cheese, w, { around: 96 }), new MeshPhysicalMaterial({ map: bloom, vertexColors: true, bumpMap: bloom, bumpScale: 3, roughness: 0.96, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new Color("#ffffff") })),
    new Mesh(turned(box, { by: 0, over: 1, seed: 0 }, { around: 96 }), new MeshPhysicalMaterial({ map: wood, roughness: 0.72 })),
    new Mesh(stamp, new MeshPhysicalMaterial({ map: ink, transparent: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
  );
}

/** A smoked block with a paper band round its middle. */
export function alderSmoke() {
  const [bw, bh, bd] = [25, 11, 13];
  const w = { by: 0.2, over: 6, seed: 71 };
  const skin = picture(
    512,
    512,
    (ctx, pw, ph) => {
      const rand = seeded(19);
      ctx.fillStyle = "#b0632a";
      ctx.fillRect(0, 0, pw, ph);
      spots(ctx, pw, ph, rand, 120, [20, 110], () => (rand() < 0.5 ? "rgba(92,40,14,0.22)" : "rgba(226,146,70,0.2)"));
      spots(ctx, pw, ph, rand, 500, [2, 7], () => (rand() < 0.6 ? "rgba(70,30,12,0.25)" : "rgba(240,176,104,0.2)"));
    },
    { repeat: true },
  );
  const { faces } = block(bw, bh, bd, 1.5, w, 0.2);
  const smoke = new MeshPhysicalMaterial({ map: skin, vertexColors: true, roughness: 0.46, clearcoat: 0.3, clearcoatRoughness: 0.4, bumpMap: waxBump(), bumpScale: 5 });
  // The band: once round the block, front to top to back, a hair off the cheese.
  const [half, rr] = [6.9, 1.5];
  const [ih, id] = [bh / 2 - rr, bd / 2 - rr];
  const legs = [ih * 2, rr * (Math.PI / 2), id * 2, rr * (Math.PI / 2), ih * 2, rr * (Math.PI / 2), id * 2, rr * (Math.PI / 2)];
  const round = legs.reduce((a, b) => a + b, 0);
  const track = (t: number): [y: number, z: number, ny: number, nz: number] => {
    let d = t * round;
    const flats: [number, number, number, number, number, number][] = [
      [-ih, bd / 2, 1, 0, 0, 1],
      [bh / 2, id, 0, -1, 1, 0],
      [ih, -bd / 2, -1, 0, 0, -1],
      [-bh / 2, -id, 0, 1, -1, 0],
    ];
    const centres = [[ih, id], [ih, -id], [-ih, -id], [-ih, id]];
    for (let i = 0; i < 4; i++) {
      const [y, z, dy, dz, ny, nz] = flats[i];
      if (d <= legs[i * 2]) return [y + dy * d, z + dz * d, ny, nz];
      d -= legs[i * 2];
      if (d <= legs[i * 2 + 1] || i === 3) {
        const a = d / rr;
        const [cy, cz] = centres[i];
        const [sy, sz] = [ny * Math.cos(a) + dy * Math.sin(a), nz * Math.cos(a) + dz * Math.sin(a)];
        return [cy + sy * rr, cz + sz * rr, sy, sz];
      }
      d -= legs[i * 2 + 1];
    }
    return [0, 0, 0, 1];
  };
  const band = sheet(16, 128, (u, v) => {
    const [y, z, ny, nz] = track(v);
    const x = mix(-half, half, u);
    const o = wander(w, x, y, z) + 0.09;
    return { p: [x, y + ny * o, z + nz * o], uv: [u, v] };
  });
  const front = (ih * 2) / round;
  const print = picture(1024, 2400, (ctx, pw, ph) => {
    paper(ctx, pw, ph, "#efe2c4", 21);
    ctx.fillStyle = "#5a2a12";
    for (const x of [0.035, 0.94]) ctx.fillRect(pw * x, 0, pw * 0.025, ph);
    const tall = ph * front;
    set(ctx, shop, pw / 2, ph - tall * 0.78, tall * 0.115, pw * 0.6, `700 1px ${serif}`, 0.16);
    set(ctx, "Alder", pw / 2, ph - tall * 0.42, tall * 0.36, pw * 0.74);
    set(ctx, "Smoke", pw / 2, ph - tall * 0.09, tall * 0.36, pw * 0.74);
  });
  return named("alder-smoke", ...faces.map((face) => new Mesh(face, smoke)), new Mesh(band, labelled(print)));
}

/** A tall cheese bound in cloth and left on a shelf: linen, a little mould, a tied string. */
export function longBarn() {
  const [r, h] = [9.6, 22];
  const w = { by: 0.24, over: 5, seed: 83 };
  const line = wheelProfile(r, h, 1.7, 0.3);
  const cloth = (map: boolean) =>
    picture(
      1024,
      1024,
      (ctx, pw, ph) => {
        const rand = seeded(29);
        ctx.fillStyle = map ? "#c9b48c" : "#777";
        ctx.fillRect(0, 0, pw, ph);
        if (map) spots(ctx, pw, ph, rand, 150, [30, 170], () => (rand() < 0.55 ? "rgba(122,98,62,0.22)" : "rgba(236,222,186,0.26)"));
        for (let i = 0; i < 256; i++) {
          const v = rand();
          ctx.fillStyle = map ? `rgba(${v < 0.5 ? "92,72,42" : "255,244,214"},${0.05 + rand() * 0.09})` : `rgba(${v < 0.5 ? "0,0,0" : "255,255,255"},${0.18 + rand() * 0.2})`;
          ctx.fillRect(i * 4, 0, 2, ph);
          ctx.fillRect(0, i * 4, pw, 2);
        }
        if (map) spots(ctx, pw, ph, rand, 90, [5, 26], () => (rand() < 0.6 ? "rgba(92,92,74,0.24)" : "rgba(247,240,220,0.4)"));
      },
      { colour: map, repeat: true },
    );
  const label = sideLabel(line, w, 14.4, 11.4, 0.4);
  const print = picture(1024, 810, (ctx, pw, ph) => {
    paper(ctx, pw, ph, "#f6edd8", 33);
    ctx.fillStyle = "#243a5c";
    ctx.strokeStyle = "#243a5c";
    ctx.lineWidth = ph * 0.02;
    ctx.strokeRect(ph * 0.05, ph * 0.05, pw - ph * 0.1, ph * 0.9);
    set(ctx, shop, pw / 2, ph * 0.21, ph * 0.075, pw * 0.7, `700 1px ${serif}`, 0.16);
    set(ctx, "Long", pw / 2, ph * 0.49, ph * 0.29, pw * 0.76);
    set(ctx, "Barn", pw / 2, ph * 0.75, ph * 0.29, pw * 0.76);
    set(ctx, "Bound in cloth", pw / 2, ph * 0.88, ph * 0.075, pw * 0.7, `italic 400 1px ${serif}`);
  });
  const string = (y: number) => sheet(96, 8, (u, v) => {
    const a = u * TAU;
    const s = turnedPoint(sideAt(line, y), a, w, 0.16);
    const t = v * TAU;
    const out = 0.24 * Math.cos(t) * (1 + 0.18 * Math.sin(a * 60 + t * 2));
    return { p: [s[0] + Math.sin(a) * out, s[1] - 0.24 * Math.sin(t), s[2] + Math.cos(a) * out], uv: [u * 40, v] };
  });
  const cord = new MeshPhysicalMaterial({ color: "#8d6f45", roughness: 0.9 });
  return named(
    "long-barn",
    new Mesh(turned(line, w), new MeshPhysicalMaterial({ map: cloth(true), vertexColors: true, bumpMap: cloth(false), bumpScale: 1.8, roughness: 0.95 })),
    new Mesh(label, labelled(print)),
    new Mesh(string(7.6), cord),
    new Mesh(string(-7.2), cord),
  );
}

/** A log of fresh goat's cheese rolled in ash, seen from its cut end. */
export function whiteEmber() {
  const [r, long] = [6.4, 17];
  const w = { by: 0.18, over: 3.4, seed: 97 };
  const line = wheelProfile(r, long, 0.5, 0.05, 0.8);
  const ash = picture(
    512,
    512,
    (ctx, pw, ph) => {
      const rand = seeded(37);
      ctx.fillStyle = "#6d6e72";
      ctx.fillRect(0, 0, pw, ph);
      spots(ctx, pw, ph, rand, 160, [10, 60], () => (rand() < 0.5 ? "rgba(32,33,38,0.35)" : "rgba(214,214,212,0.3)"));
      spots(ctx, pw, ph, rand, 900, [1, 5], () => (rand() < 0.5 ? "rgba(20,20,24,0.5)" : "rgba(236,234,228,0.45)"));
    },
    { repeat: true },
  );
  const end = sheet(72, 16, (u, v) => {
    const s = { r: Math.max(0.001, (r - 0.42) * (1 - v)), y: long / 2, nr: 0, ny: 1, edge: 0 };
    const p = turnedPoint(s, mix(-Math.PI, Math.PI, u), w, 0.16);
    const crumb = 0.1 * noise(p[0] / 0.9, p[2] / 0.9, 2);
    return { p: [p[0], p[1] + crumb, p[2]], uv: [0.5 + p[0] / r / 2, 0.5 - p[2] / r / 2] };
  });
  const chalk = picture(512, 512, (ctx, pw, ph) => {
    paste(ctx, pw, ph, "#fbf7ec", ["rgba(226,212,178,0.26)", "rgba(255,255,255,0.4)"], 44);
    const g = ctx.createRadialGradient(pw / 2, ph / 2, pw * 0.36, pw / 2, ph / 2, pw * 0.5);
    g.addColorStop(0, "rgba(214,190,140,0)");
    g.addColorStop(0.75, "rgba(214,190,140,0.55)");
    g.addColorStop(1, "rgba(120,112,100,0.9)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, pw, ph);
  });
  const group = named(
    "white-ember",
    new Mesh(turned(line, w, { around: 72 }), new MeshPhysicalMaterial({ map: ash, vertexColors: true, bumpMap: ash, bumpScale: 3, roughness: 0.98 })),
    new Mesh(end, new MeshPhysicalMaterial({ map: chalk, bumpMap: chalk, bumpScale: 1.5, roughness: 0.8 })),
  );
  group.children.forEach((mesh) => (mesh as Mesh).geometry.rotateX(Math.PI / 2));
  return group;
}
