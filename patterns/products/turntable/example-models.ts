/**
 * Example models for Products — Turntable: a made-up workshop's two pieces, built in code with three.js so the
 * example has no download and no licence question. Loaded only through `example.tsx`'s `model` loaders, which import
 * this file dynamically, so neither it nor three is in the page's first bundle.
 *
 * Each model is an Object3D in metres, standing on y = 0, whose meshes are named by part. The finishes in
 * `example.tsx` colour those parts by name (`shell`, `frame`, `seat`, `ring`, …); anything not named in a finish keeps
 * the material it was built with.
 *
 *   - Ridge Chair: a bent-ply seat (dished, with a rolled front edge) and a curved bent-ply back, each 12 mm thick with
 *     a fully rounded edge that shows the plies, on a solid frame: round legs that taper to the floor, rear legs that
 *     rise and rake back to carry the back, rounded-rectangle rails under the seat, side and back stretchers, and two
 *     domed screw heads each side.
 *   - Perch Stool: a turned, dished solid seat with a rounded top edge and a bevel underneath, three splayed tapered
 *     legs through-tenoned into it (end grain and a pale ash wedge show on top), and a metal footring.
 *
 * Swap a model for your own glTF in your copy (see the README); keep the part names your finishes use.
 */
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  RepeatWrapping,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  type Object3D,
} from "three";

/* ------------------------------------------------------------------------------------------------------------------ */
/* Wood grain: one greyscale texture drawn once, multiplied by each finish's colour.                                   */
/* ------------------------------------------------------------------------------------------------------------------ */

let grainCache: CanvasTexture | null = null;

/** A small deterministic random, so the grain is the same on every load (and in the posters). */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Long, gently wavy streaks along u (the grain direction), with a few darker growth rings and pores. */
function grainTexture(): CanvasTexture {
  if (grainCache) return grainCache;
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const rand = seeded(7);
  ctx.fillStyle = "rgb(240,240,240)";
  ctx.fillRect(0, 0, w, h);
  // Growth rings: many fine, nearly straight lines along the board, drifting slowly up and down, some in soft bands.
  for (let i = 0; i < 150; i++) {
    const y0 = rand() * h;
    const amp = 0.6 + rand() * 2.2;
    const freq = (Math.PI * 2) / w;
    const phase = rand() * Math.PI * 2;
    const band = rand() < 0.25;
    const tone = band ? 205 + Math.floor(rand() * 20) : 150 + Math.floor(rand() * 60);
    ctx.strokeStyle = `rgba(${tone},${tone},${tone},${band ? 0.35 : 0.1 + rand() * 0.22})`;
    ctx.lineWidth = band ? 4 + rand() * 8 : 0.6 + rand() * 1.4;
    for (const dy of [-h, 0, h]) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = y0 + dy + Math.sin(x * freq + phase) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  // Pores and short fibres.
  for (let i = 0; i < 2600; i++) {
    const y = rand() * h;
    const x = rand() * w;
    const len = 6 + rand() * 40;
    const tone = 140 + Math.floor(rand() * 70);
    ctx.strokeStyle = `rgba(${tone},${tone},${tone},${0.08 + rand() * 0.14})`;
    ctx.lineWidth = 0.5 + rand() * 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rand() - 0.5) * 1.2);
    ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  grainCache = texture;
  return texture;
}

/** Oiled wood: the grain multiplied by the finish colour, with a soft, low sheen (less specular than paint). */
function wood(name: string): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({ name, color: 0xc9a27a, map: grainTexture(), roughness: 0.55, metalness: 0, specularIntensity: 0.45, vertexColors: true });
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Swept tube: a round or rounded-rectangle section along a curve, tapering, with filleted (rounded-over) ends.        */
/* ------------------------------------------------------------------------------------------------------------------ */

interface SweepOptions {
  /** The section's half-size along the curve, t from 0 (start) to 1 (end). */
  radius: (t: number) => number;
  /** Rounded-rectangle sections: half-height over half-width (1 is round) and the squareness (2 is round, 4–6 boxy). */
  aspect?: number;
  squareness?: number;
  /** Which way the section's "height" points (for rails): a fixed world direction. Round sections ignore it. */
  up?: Vector3;
  /** The radius of the rounded edge on each end. */
  fillet?: number;
  radial?: number;
  segments?: number;
  /** Grain runs along the tube: metres per texture repeat. */
  grainScale?: number;
  /** Cut the tube flat where it meets the floor (feet). */
  floorCut?: boolean;
}

function sweep(points: Vector3[], options: SweepOptions): BufferGeometry {
  const { radius, aspect = 1, squareness = 2, up = new Vector3(0, 1, 0), fillet = 0.003, radial = 32, segments = 48, grainScale = 0.6, floorCut = false } = options;
  const curve = new CatmullRomCurve3(points, false, "centripetal");
  const length = curve.getLength();
  const p = squareness;

  // Rings along the tube: [t, scale of the section, axial offset sign (0 body, -1 start cap, +1 end cap), cap angle].
  type Ring = { t: number; shrink: number; normalTilt: number; pole?: boolean };
  const rings: Ring[] = [];
  const capSteps = 6;
  const f = fillet / length;
  rings.push({ t: 0, shrink: 0, normalTilt: -1, pole: true });
  for (let i = 0; i <= capSteps; i++) {
    const a = (i / capSteps) * (Math.PI / 2);
    rings.push({ t: f * (1 - Math.cos(a)), shrink: Math.sin(a), normalTilt: -Math.cos(a) });
  }
  for (let i = 1; i < segments; i++) {
    const t = f + (i / segments) * (1 - 2 * f);
    rings.push({ t, shrink: 1, normalTilt: 0 });
  }
  for (let i = capSteps; i >= 0; i--) {
    const a = (i / capSteps) * (Math.PI / 2);
    rings.push({ t: 1 - f * (1 - Math.cos(a)), shrink: Math.sin(a), normalTilt: Math.cos(a) });
  }
  rings.push({ t: 1, shrink: 0, normalTilt: 1, pole: true });

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const stride = radial + 1;

  const tangent = new Vector3();
  const side = new Vector3();
  const lift = new Vector3();
  const centre = new Vector3();
  const pos = new Vector3();
  const nrm = new Vector3();

  rings.forEach((ring, r) => {
    curve.getPointAt(ring.t, centre);
    curve.getTangentAt(ring.t, tangent).normalize();
    // A frame that keeps the section's height pointing `up` as far as the curve allows.
    side.crossVectors(up, tangent);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0).cross(tangent);
    side.normalize();
    lift.crossVectors(tangent, side).normalize();
    const R = radius(ring.t);
    const inner = Math.max(R - fillet, R * 0.4);
    // Below the floor a foot keeps its full section (no rounded end), so the floor cut is a clean ellipse.
    const buried = floorCut && centre.y < 0;
    const sectionR = buried ? R : ring.pole ? 0 : inner + (R - inner) * ring.shrink;
    for (let i = 0; i <= radial; i++) {
      const a = (i / radial) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      // Superellipse section: |x|^p + |y/aspect|^p = 1.
      const x = Math.sign(c) * Math.pow(Math.abs(c), 2 / p);
      const y = Math.sign(s) * Math.pow(Math.abs(s), 2 / p) * aspect;
      pos.copy(centre).addScaledVector(side, x * sectionR).addScaledVector(lift, y * sectionR);
      // Section normal from the gradient of the superellipse.
      const gx = Math.sign(x) * Math.pow(Math.abs(x), p - 1);
      const gy = (Math.sign(y) * Math.pow(Math.abs(y / aspect), p - 1)) / aspect;
      nrm.set(0, 0, 0).addScaledVector(side, gx).addScaledVector(lift, gy);
      if (nrm.lengthSq() < 1e-9) nrm.copy(side);
      nrm.normalize();
      const tilt = buried ? 0 : ring.normalTilt;
      nrm.multiplyScalar(Math.sqrt(Math.max(0, 1 - tilt * tilt))).addScaledVector(tangent, tilt).normalize();
      // Cut flat at the floor: a point below it slides along the tube to y = 0, so it stays on the tube's wall.
      if (floorCut && pos.y < 0 && Math.abs(tangent.y) > 0.2) pos.addScaledVector(tangent, -pos.y / tangent.y);
      positions.push(pos.x, pos.y, pos.z);
      normals.push(nrm.x, nrm.y, nrm.z);
      uvs.push((ring.t * length) / grainScale, (i / radial) * 0.12 + 0.37 * (points.length % 3));
      colors.push(1, 1, 1);
    }
    if (r > 0) {
      for (let i = 0; i < radial; i++) {
        const a = (r - 1) * stride + i;
        const b = r * stride + i;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  geometry.setIndex(indices);
  return geometry;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Bent-ply slab: a rounded outline with thickness and a fully rounded edge, bent by a height function.                */
/* ------------------------------------------------------------------------------------------------------------------ */

interface SlabOptions {
  /** Half-width at a given depth position (z, metres): lets the seat narrow toward the back. */
  halfWidth: (z: number) => number;
  halfDepth: number;
  thickness: number;
  /** Corner squareness of the outline (2 is an ellipse, 4–6 a rounded rectangle). */
  squareness: number;
  /** The bend: how far each point of the mid-surface rises (y) at (x, z). */
  bend: (x: number, z: number) => number;
  /** Plies across the thickness, drawn as faint stripes on the rounded edge. */
  plies?: number;
  /** Grain direction in the texture: along x or along z. */
  grainAlong?: "x" | "z";
  around?: number;
}

function slab(options: SlabOptions): BufferGeometry {
  const { halfWidth, halfDepth, thickness, squareness: p, bend, plies = 5, grainAlong = "z", around = 128 } = options;
  const r = thickness / 2;
  // The outline of the flat top (inset by the edge radius), sampled round the shape.
  const outline: Vector2[] = [];
  const outward: Vector2[] = [];
  for (let i = 0; i < around; i++) {
    const a = (i / around) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const z = Math.sign(s) * Math.pow(Math.abs(s), 2 / p) * (halfDepth - r);
    const x = Math.sign(c) * Math.pow(Math.abs(c), 2 / p) * (halfWidth(z) - r);
    outline.push(new Vector2(x, z));
  }
  for (let i = 0; i < around; i++) {
    const prev = outline[(i - 1 + around) % around];
    const next = outline[(i + 1) % around];
    const t = new Vector2().subVectors(next, prev).normalize();
    outward.push(new Vector2(t.y, -t.x));
  }
  // Fix the orientation: outward must point away from the centre.
  if (outward[0].dot(outline[0]) < 0) outward.forEach((v) => v.negate());

  // The profile from the top centre to the bottom centre: [s (fraction of the inset outline), φ on the edge].
  const steps: { s: number; phi: number }[] = [];
  const topSteps = 10;
  for (let k = 1; k <= topSteps; k++) steps.push({ s: Math.pow(k / topSteps, 0.7), phi: 0 });
  const edgeSteps = 22;
  for (let k = 1; k < edgeSteps; k++) steps.push({ s: 1, phi: (k / edgeSteps) * Math.PI });
  for (let k = topSteps; k >= 1; k--) steps.push({ s: Math.pow(k / topSteps, 0.7), phi: Math.PI });

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  // Grain runs along the bend at real scale: u is the distance over the bent surface (so the rolled front edge
  // doesn't stretch it), v the distance across.
  const along = (x: number, z: number) => {
    const steps = 24;
    let d = 0;
    for (let k = 0; k < steps; k++) {
      const a = (k / steps) * (grainAlong === "z" ? z : x);
      const b = ((k + 1) / steps) * (grainAlong === "z" ? z : x);
      const ya = grainAlong === "z" ? bend(x, a) : bend(a, z);
      const yb = grainAlong === "z" ? bend(x, b) : bend(b, z);
      d += Math.sign(b - a) * Math.hypot(b - a, yb - ya);
    }
    return d;
  };
  const push = (x: number, z: number, h: number, shade: number) => {
    const y = h + bend(x, z);
    positions.push(x, y, z);
    const u = along(x, z);
    const v = grainAlong === "z" ? x : z;
    uvs.push(u / 0.6 + 0.21, v / 0.6 + 0.33);
    colors.push(shade, shade, shade);
  };
  // Top pole.
  push(0, 0, r, 1);
  steps.forEach((step) => {
    for (let i = 0; i < around; i++) {
      const o = outline[i];
      const n = outward[i];
      const offset = r * Math.sin(step.phi);
      const h = r * Math.cos(step.phi);
      // Plies: light veneers with thin darker glue lines, only on the rounded edge.
      const onEdge = step.phi > 0 && step.phi < Math.PI;
      const layer = 0.5 + 0.5 * Math.cos((step.phi / Math.PI) * plies * Math.PI * 2);
      const shade = onEdge ? 1 - 0.16 * Math.pow(layer, 6) : 1;
      push(o.x * step.s + n.x * offset, o.y * step.s + n.y * offset, h, shade);
    }
  });
  // Bottom pole.
  const bottom = positions.length / 3;
  push(0, 0, -r, 1);
  const ring = (k: number, i: number) => 1 + k * around + (i % around);
  for (let i = 0; i < around; i++) indices.push(0, ring(0, i + 1), ring(0, i));
  for (let k = 0; k < steps.length - 1; k++) {
    for (let i = 0; i < around; i++) {
      const a = ring(k, i);
      const b = ring(k + 1, i);
      const c = ring(k + 1, i + 1);
      const d = ring(k, i + 1);
      indices.push(a, d, b, d, c, b);
    }
  }
  const last = steps.length - 1;
  for (let i = 0; i < around; i++) indices.push(bottom, ring(last, i), ring(last, i + 1));

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Lathe a profile (r, y) and give it planar UVs (x, z), so a turned seat shows straight grain across its top. */
function turned(profile: [number, number][], segments = 128): BufferGeometry {
  const geometry = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segments);
  const pos = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  const colors = new Float32Array(pos.count * 3).fill(1);
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 0.55 + 0.4, pos.getZ(i) / 0.55 + 0.12);
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  return geometry;
}

/**
 * Feet are cut flat to the floor: legs run a little below y = 0 and are cut there by the sweep (`floorCut`); the
 * triangles left lying on the floor are dropped (they face the floor, which the camera never goes under).
 */
function flatFoot(geometry: BufferGeometry): BufferGeometry {
  const pos = geometry.getAttribute("position");
  const index = geometry.getIndex()!;
  const kept: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    if (pos.getY(a) <= 0 && pos.getY(b) <= 0 && pos.getY(c) <= 0) continue;
    kept.push(a, b, c);
  }
  geometry.setIndex(kept);
  return geometry;
}

function part(name: string, geometry: BufferGeometry, material: MeshStandardMaterial | MeshPhysicalMaterial): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.name = name;
  return mesh;
}

/** A point on a polyline-ish curve at a given height (for joining stretchers to raked legs). */
function atHeight(points: Vector3[], y: number): Vector3 {
  const curve = new CatmullRomCurve3(points, false, "centripetal");
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (curve.getPointAt(mid).y < y) lo = mid;
    else hi = mid;
  }
  return curve.getPointAt((lo + hi) / 2);
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ------------------------------------------------------------------------------------------------------------------ */
/* Ridge Chair                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------ */

export function buildChair(): Object3D {
  const chair = new Group();
  chair.name = "Ridge Chair";
  const shell = wood("shell");
  const frame = wood("frame");
  const hardware = new MeshStandardMaterial({ name: "hardware", color: 0x8a8a86, roughness: 0.35, metalness: 1 });

  const seatTop = 0.455;
  const t = 0.012;

  // Seat: narrower at the back, dished in the middle, the front edge rolling down, the back edge lifting a touch.
  const seatGeometry = slab({
    // Full width at the front, narrowing between the back legs so it clears them (legs' inner faces at x = ±0.17).
    halfWidth: (z) => 0.232 - 0.075 * smooth(-0.02, -0.2, z),
    halfDepth: 0.215,
    thickness: t,
    squareness: 4.2,
    grainAlong: "z",
    bend: (x, z) => {
      const dish = -0.011 * Math.max(0, 1 - (x / 0.24) ** 2) * Math.max(0, 1 - ((z + 0.01) / 0.2) ** 2);
      const roll = -0.03 * smooth(0.1, 0.215, z) ** 1.6;
      const lift = 0.01 * smooth(-0.12, -0.215, z) ** 2;
      return dish + roll + lift;
    },
  });
  const seat = part("shell", seatGeometry, shell);
  seat.position.set(0, seatTop - t / 2, 0.005);
  chair.add(seat);

  // Legs. Front: straight, splayed a little forward and out, tapering to the floor.
  const legs: Vector3[][] = [];
  for (const sx of [-1, 1]) {
    const front = [new Vector3(sx * 0.192, seatTop - t - 0.007, 0.15), new Vector3(sx * 0.2, 0.22, 0.163), new Vector3(sx * 0.209, -0.012, 0.177)];
    legs.push(front);
    chair.add(part("frame", flatFoot(sweep(front, { radius: (u) => 0.0155 - 0.005 * u, fillet: 0.004, floorCut: true })), frame));
    // Rear: from the floor up past the seat, then raking back to carry the back.
    const rear = [
      new Vector3(sx * 0.2005, -0.012, -0.206),
      new Vector3(sx * 0.192, 0.22, -0.185),
      new Vector3(sx * 0.186, seatTop - 0.02, -0.168),
      new Vector3(sx * 0.181, 0.62, -0.19),
      new Vector3(sx * 0.177, 0.79, -0.235),
    ];
    legs.push(rear);
    chair.add(
      part(
        "frame",
        flatFoot(sweep(rear, {
          radius: (u) => {
            // Thin at the foot, fullest at the seat joint, slimmer again at the top.
            const atSeat = 0.38;
            return u < atSeat ? 0.0105 + 0.0055 * smooth(0, atSeat, u) : 0.016 - 0.0045 * smooth(atSeat, 1, u);
          },
          fillet: 0.004,
          segments: 96,
          floorCut: true,
        })),
        frame,
      ),
    );
  }
  const [frontL, rearL, frontR, rearR] = legs;

  // Rails under the seat: rounded-rectangle sections, their ends sunk into the legs.
  // Ends stop square inside the legs (no rounded end), and the rail's top stays under the leg tops.
  const railY = seatTop - t - 0.025;
  const rail = (a: Vector3, b: Vector3) =>
    chair.add(part("frame", sweep([a, b], { radius: () => 0.0095, aspect: 1.5, squareness: 4.5, fillet: 0, up: new Vector3(0, 1, 0), radial: 40, segments: 8 }), frame));
  const at = (leg: Vector3[], y: number) => atHeight(leg[0].y > leg[leg.length - 1].y ? [...leg].reverse() : leg, y);
  rail(at(frontL, railY), at(frontR, railY));
  rail(at(rearL, railY), at(rearR, railY));
  rail(at(frontL, railY), at(rearL, railY));
  rail(at(frontR, railY), at(rearR, railY));

  // Stretchers: round, slimmer, low on the sides and a little higher at the back.
  // Each end stops 4 mm short of the leg's axis with a flat end, so nothing shows on the far side of the leg.
  const stretcher = (a: Vector3, b: Vector3) => {
    const dir = new Vector3().subVectors(b, a).normalize();
    const from = a.clone().addScaledVector(dir, 0.004);
    const to = b.clone().addScaledVector(dir, -0.004);
    chair.add(part("frame", sweep([from, to], { radius: () => 0.0085, fillet: 0, segments: 8 }), frame));
  };
  stretcher(at(frontL, 0.165), at(rearL, 0.165));
  stretcher(at(frontR, 0.165), at(rearR, 0.165));
  stretcher(at(rearL, 0.21), at(rearR, 0.21));

  // Back: a bent-ply band curved round the sitter, reclined, resting on the front of the rear legs.
  const backR = 0.38;
  const backHalf = 0.068;
  const recline = 0.2;
  // Built flat (x across, z up the back); the bend pushes the middle back, with a slight lumbar swell.
  const backBend = (x: number, z: number) => -(x * x) / (2 * backR) + 0.004 * (1 - (z / backHalf) ** 2);
  const back = part(
    "shell",
    slab({ halfWidth: () => 0.218, halfDepth: backHalf, thickness: t, squareness: 4.5, grainAlong: "x", bend: backBend }),
    shell,
  );
  // Stand it up and recline it: local z becomes world up (leaning back by `recline`), local y faces backward.
  back.rotation.x = -(Math.PI / 2 + recline);
  const backY = 0.71;
  const legX = 0.179;
  const legAtBack = at(rearL, backY);
  // The back's rear face, where it crosses the legs, rests on the legs' front surface.
  back.position.set(0, backY, legAtBack.z + 0.0135 + (t / 2 + backBend(legX, 0)) * Math.cos(recline));
  chair.add(back);
  back.updateMatrix();

  // Two domed screw heads each side, through the back into the legs.
  const flip = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI);
  for (const sx of [-1, 1]) {
    for (const dz of [-0.03, 0.03]) {
      const head = part("hardware", turned([[0, 0.0021], [0.0026, 0.0019], [0.0042, 0.0008], [0.0046, 0]], 24), hardware);
      head.position.copy(new Vector3(sx * legX, backBend(sx * legX, dz) - t / 2 + 0.0001, dz).applyMatrix4(back.matrix));
      head.quaternion.copy(back.quaternion).multiply(flip);
      chair.add(head);
    }
  }

  return chair;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Perch Stool                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------ */

export function buildStool(): Object3D {
  const stool = new Group();
  stool.name = "Perch Stool";
  const seatMat = wood("seat");
  const legMat = wood("frame");
  const endGrain = new MeshStandardMaterial({ name: "endgrain", color: 0x6b4a33, map: grainTexture(), roughness: 0.7 });
  const wedge = new MeshStandardMaterial({ name: "wedge", color: 0xd8bf94, roughness: 0.6 });
  const ringMat = new MeshStandardMaterial({ name: "ring", color: 0xb08d57, roughness: 0.32, metalness: 1 });

  const top = 0.66;
  const R = 0.172;
  const dish = 0.009;
  const topAt = (r: number) => top - dish * Math.max(0, 1 - (r / 0.14) ** 2) ** 1.3;
  // Turned seat profile, from the top centre outwards, round the edge, and back under.
  const profile: [number, number][] = [];
  for (let i = 0; i <= 24; i++) {
    const r = (i / 24) * (R - 0.012);
    profile.push([r, topAt(r)]);
  }
  // Rounded top edge (radius 12 mm) down into the side.
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * (Math.PI / 2);
    profile.push([R - 0.012 + Math.sin(a) * 0.012, top - 0.012 + Math.cos(a) * 0.012]);
  }
  // Straight side, a small round into the underside bevel, the bevel, then flat underneath to the centre.
  profile.push([R, top - 0.022]);
  for (let i = 1; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    profile.push([R - 0.003 + Math.cos(a) * 0.003, top - 0.022 - Math.sin(a) * 0.003]);
  }
  profile.push([R - 0.045, top - 0.036]);
  profile.push([R - 0.05, top - 0.038]);
  profile.push([0.0001, top - 0.038]);
  // Lathe goes round the y axis; reverse so the faces point outward.
  const seat = part("seat", turned(profile.reverse()), seatMat);
  stool.add(seat);

  // Three legs: splayed, tapered, their tops through the seat.
  const angles = [Math.PI / 2, Math.PI / 2 + (Math.PI * 2) / 3, Math.PI / 2 + (Math.PI * 4) / 3];
  const topR = 0.098;
  const footR = 0.215;
  const legTops: Vector3[] = [];
  const ringY = 0.235;
  angles.forEach((a) => {
    const dir = new Vector3(Math.cos(a), 0, Math.sin(a));
    const tip = dir.clone().multiplyScalar(topR).setY(top - 0.01);
    const foot = dir.clone().multiplyScalar(footR + 0.002).setY(-0.012);
    const mid = tip.clone().lerp(foot, 0.5);
    legTops.push(tip);
    stool.add(part("frame", flatFoot(sweep([foot, mid, tip], { radius: (u) => 0.0125 + 0.0045 * u, fillet: 0.004, segments: 40, floorCut: true })), legMat));
    // End grain on top, flush with the dished surface, with a thin pale ash wedge across it.
    const surface = topAt(topR) + 0.0004;
    const disc = part("endgrain", new CircleGeometry(0.0168, 40), endGrain);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(tip.x, surface, tip.z);
    disc.scale.set(1, 1.07, 1);
    disc.rotation.z = -a;
    stool.add(disc);
    const w = part("wedge", new CircleGeometry(1, 4), wedge);
    // A diamond squashed to a thin sliver, its long axis across the leg (along the seat's grain).
    w.rotation.x = -Math.PI / 2;
    w.position.set(tip.x, surface + 0.0003, tip.z);
    w.scale.set(0.0165, 0.0013, 1);
    stool.add(w);
  });
  // The ring sits against the outside of the legs (touching, not through them).
  const legAxis = topR + (footR - topR) * (1 - ringY / (top - 0.01));
  const legRadiusAtRing = 0.0125 + 0.0045 * (ringY / (top - 0.01));
  const ringRadius = legAxis + legRadiusAtRing + 0.0075 - 0.0015;
  const ring = part("ring", new TorusGeometry(ringRadius, 0.0075, 24, 160), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = ringY;
  stool.add(ring);

  // Polygon offset on the decals, so the end grain never flickers against the seat.
  endGrain.polygonOffset = true;
  endGrain.polygonOffsetFactor = -2;
  wedge.polygonOffset = true;
  wedge.polygonOffsetFactor = -4;
  return stool;
}
