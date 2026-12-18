/**
 * Work — Globe: where a studio has worked, on a globe the visitor turns (after Seasats' "Mission after mission"
 * section). A heading and lead at the top start; below, a large globe cropped by its stage's foot so only its upper
 * cap shows. Projects sit on it as markers, a journey drawn as a dotted great-circle route. Pointing at a marker (or
 * focusing it) shows a small callout; choosing it turns the globe to the place, moves the globe aside and opens the
 * case in a WMDS Sheet from the end side. A filter (All plus categories) hides and shows markers, and a plain list
 * of the same projects under the globe is the keyboard and screen-reader route, and the whole of it without WebGL.
 *
 * three.js draws, Motion moves. The globe's turn (the longitude facing you) and tilt are Motion values: a drag sets
 * them, a release hands the speed to a spring that settles, and opening a project springs them to its place. three
 * renders a frame only when one of them changes, a filter fades a route, the theme changes or the stage resizes;
 * nothing runs while the globe sits still or is off screen. three (`three`, MIT) and the land outline
 * (`world-land.ts`, Natural Earth, public domain) are imported when the section comes near the screen.
 *
 * Before the globe loads, without WebGL and without JavaScript, the stage shows `poster` (a render of the globe from
 * the resting view) in the same place and size, and the list carries everything.
 *
 * Reduced motion: no glide after a drag, no settle on arrival, the turn to a project is instant and the sheet opens
 * without travel (WMDS Sheet fades). The markup is the same either way.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { animate, motion, useMotionValue, useReducedMotion, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { Badge, Band, Button, Card, DescriptionList, IconButton, SegmentedControl, Sheet, Stat, cn } from "@thewhatmatters/wmds";

export interface WorkGlobeFact {
  /** A short name: "Client", "Vessel", "Duration". */
  label: string;
  value: ReactNode;
}

export interface WorkGlobeFigure {
  /** The figure, short: "1,840 km", "12 cm". */
  value: string;
  /** What it measures, one line. */
  label: string;
}

export interface WorkGlobeProject {
  /** Stable id, e.g. `"mombasa-berths"`: the project's address (`#work-mombasa-berths`). */
  id: string;
  /** The project's name, short: the list's h3, the marker's name and the sheet's title. */
  title: string;
  /** One line on what it was: shown in the callout and read with the marker. */
  summary: string;
  /** The id of one of `categories`. */
  category: string;
  /** The year it was done (or ran to). */
  year: string;
  /** Where, in words: "Mombasa, Kenya". */
  place: string;
  /** Where on the globe, in degrees (north and east positive). */
  lat: number;
  lng: number;
  /** Optional: a journey or line, as `[lat, lng]` points; drawn as dotted great-circle arcs from point to point. */
  route?: [number, number][];
  /** Slot: a small picture for the round thumbnail in the callout (cropped to a circle; decoration). */
  thumbnail: ReactNode;
  /** Slot: the sheet's picture, an `<img>` or a composition with its own alt text, cropped to 4:3. */
  picture: ReactNode;
  /** Optional: 2–4 facts (client, vessel, duration). */
  facts?: WorkGlobeFact[];
  /** The case: a paragraph or two. */
  body: ReactNode;
  /** Optional: two figures. */
  figures?: WorkGlobeFigure[];
  /** Optional: a quote and who said it. */
  quote?: { text: ReactNode; by: ReactNode };
  /** Optional: the project's own page or report. `label` says where it goes. */
  link?: { href: string; label: string };
}

export interface WorkGlobeCategory {
  id: string;
  /** The filter's label, short: "Coastal". */
  label: string;
}

export interface WorkGlobeProps {
  /** Optional: a short label above the heading. */
  eyebrow?: ReactNode;
  /** The section's heading, an `h2`. */
  heading: ReactNode;
  /** Optional: a sentence or two under the heading. */
  intro?: ReactNode;
  /** The projects, 6–9 reads best, in the order of the list. */
  projects: WorkGlobeProject[];
  /** The filter's categories, in order (two to four). */
  categories: WorkGlobeCategory[];
  /** The filter's first option. Default "All". */
  allLabel?: string;
  /** The list's heading (visually a label). Default "Every project". */
  listLabel?: string;
  /** A render of the globe from the resting view, square with a transparent ground (WebP, about 1600px). */
  poster: string;
  /** The poster's alt text. Default: "A globe showing where we've worked". */
  posterAlt?: string;
  /** The resting view: the longitude facing you and the latitude at the cap's centre. Default 10° E, 30° N. */
  view?: { lat: number; lng: number };
  /** Starts each project's address on the page, default "work": `#work-mombasa-berths` opens that project. */
  anchorPrefix?: string;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

const HEADER = "relative z-10 col-span-full lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:self-start";
const HEADING = "text-balance type-display-3 text-fg";
const INTRO = "mt-4 max-w-[34em] text-pretty type-lead text-fg";
/**
 * The stage: from lg it sits under the header in the same grid row and reaches the section's sides and foot (the
 * globe is cropped by it). Below lg it follows the header, a cap on a horizon line above the list. Its size is a
 * container, so the sphere box below sizes from both its width and height (cqw / cqh), in CSS, and the poster and
 * the 3D globe land in the same place.
 */
const STAGE =
  "relative col-span-full mt-8 border-b border-[var(--color-border-emphasized)] h-[min(22rem,calc(100svh_-_14rem))] min-h-[16rem] [container-type:size] md:h-[30rem] lg:row-start-1 lg:mt-0 lg:h-[min(calc(100svh_-_4rem),50rem)] lg:min-h-[38rem]";
/** The moving part of the stage: the globe and its markers shift toward the start together while a sheet is open. */
const SHIFT = "absolute inset-0";
/**
 * The sphere's box (a square): its width is the smaller of the stage's width and a multiple of its height, centred,
 * its top a little down the stage, so the foot crops it near the middle. 3D and poster both read this box.
 */
const SPHERE =
  "pointer-events-none absolute top-[8cqh] left-1/2 aspect-square w-[min(150cqw,175cqh)] -translate-x-1/2 md:top-[22cqh] md:w-[min(120cqw,190cqh)] lg:top-[30cqh] lg:left-[58%] lg:w-[min(84cqw,150cqh)]";
const LAYER = "absolute inset-0 size-full";
/** The drag surface: page scroll stays vertical on touch (pan-y), so a finger on the globe never traps the page. */
const SURFACE = "absolute inset-0 touch-pan-y select-none data-[ready]:cursor-grab data-[dragging]:cursor-grabbing";
/** A marker: a 44px button around a 12px dot ringed in the ground's colour, so it reads on land and sea. */
const MARKER =
  "group/marker absolute top-0 left-0 z-20 flex size-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full outline-none transition-opacity duration-200 ease-out will-change-transform focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] motion-reduce:transition-none data-[out]:pointer-events-none data-[out]:opacity-0";
const MARKER_DOT =
  "block size-3 rounded-full bg-[var(--color-text-primary)] shadow-[0_0_0_3px_var(--color-background-body)] transition-transform duration-150 ease-out group-hover/marker:scale-125 group-focus-visible/marker:scale-125 group-data-[current]/marker:scale-125 motion-reduce:transition-none";
/** The callout: a WMDS Card in the light tone beside the marker, never over it. Decoration: the marker is named. */
const CALLOUT = "pointer-events-none absolute top-0 left-0 z-30 w-[17rem] transition-opacity duration-150 ease-out motion-reduce:transition-none";
/** Under the stage's horizon: the filter at the start, the turn buttons at the end. */
const FOOT = "relative z-20 col-span-full mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4";
const TURN = "flex items-center gap-3";
const LIST_WRAP = "col-span-full mt-10 md:mt-12";
const LIST = "mt-4 grid grid-cols-1 gap-x-[var(--grid-gutter)] md:grid-cols-2 lg:grid-cols-3";
const ROW = "group/row relative border-b border-[var(--color-border)]";
const ROW_BUTTON =
  "flex min-h-14 w-full cursor-pointer items-baseline justify-between gap-4 py-3 text-left outline-none after:absolute after:inset-x-[-0.5rem] after:inset-y-0 after:rounded-sm after:content-[''] hover:after:bg-[var(--color-overlay-hover)] focus-visible:after:ring-2 focus-visible:after:ring-[var(--color-focus-ring)]";

/* ------------------------------------------------------------------------------------------------------------------ */
/* Geometry: one convention for the 3D and the HTML markers.                                                           */
/* ------------------------------------------------------------------------------------------------------------------ */

const RAD = Math.PI / 180;
/** The view's tilt range: far enough to bring any coast to the cap, never past a pole. */
const TILT_MIN = -78;
const TILT_MAX = 78;
const clampTilt = (deg: number) => Math.min(TILT_MAX, Math.max(TILT_MIN, deg));
/** Unit vector for a place: x east at 0° lng, y north, z towards you at 0° lng. */
function toVector(lat: number, lng: number): [number, number, number] {
  const a = lat * RAD;
  const b = lng * RAD;
  return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
}
/** Turn a point by the view: first about the pole by -lng, then about the screen's x axis by the tilt. */
function turnVector([x, y, z]: [number, number, number], lng: number, tilt: number): [number, number, number] {
  const a = -lng * RAD;
  const x1 = x * Math.cos(a) + z * Math.sin(a);
  const z1 = -x * Math.sin(a) + z * Math.cos(a);
  const t = tilt * RAD;
  return [x1, y * Math.cos(t) - z1 * Math.sin(t), y * Math.sin(t) + z1 * Math.cos(t)];
}
/** Points along the great circle from a to b, every ~`step` degrees. */
function arc(a: [number, number, number], b: [number, number, number], step: number): [number, number, number][] {
  const dot = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const angle = Math.acos(dot);
  const n = Math.max(2, Math.ceil(angle / RAD / step));
  const out: [number, number, number][] = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const s = Math.sin(angle) || 1;
    const wa = Math.sin((1 - t) * angle) / s;
    const wb = Math.sin(t * angle) / s;
    // Lifted off the surface along the way (higher on longer legs), so it never touches the land texture.
    const lift = 1.006 + Math.sin(Math.PI * t) * Math.min(0.05, angle * 0.035);
    out.push([(a[0] * wa + b[0] * wb) * lift, (a[1] * wa + b[1] * wb) * lift, (a[2] * wa + b[2] * wb) * lift]);
  }
  return out;
}
/** The shorter way round from one longitude to another. */
const nearest = (from: number, to: number) => from + ((((to - from) % 360) + 540) % 360) - 180;

/** Reads `world-land.ts`: a ring count, then steps in 1/50°. */
function readLand(text: string): [number, number][][] {
  const n = text.split(",").map(Number);
  const rings: [number, number][][] = [];
  for (let i = 0; i < n.length; ) {
    const count = n[i++];
    let x = 0;
    let y = 0;
    const ring: [number, number][] = [];
    let shift = 0;
    for (let k = 0; k < count; k += 1) {
      const step = n[i++];
      x += step;
      y += n[i++];
      // A ring that crosses the date line stays continuous (past ±180°); the map draws it wrapped.
      if (k > 0 && Math.abs(step) > 9000 && Math.abs(y) < 4250) shift -= Math.sign(step) * 360;
      ring.push([x / 50 + shift, y / 50]);
    }
    rings.push(ring);
  }
  return rings;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Colours: read from WMDS tokens at runtime, so the globe follows the theme and a client's brand kit.                 */
/* ------------------------------------------------------------------------------------------------------------------ */

type RGB = [number, number, number];
/** Any CSS colour (hex, rgb, color-mix, color()) as sRGB 0–1, by painting it on a 1px canvas. */
function readColour(probe: HTMLElement, token: string, paint: CanvasRenderingContext2D): RGB {
  probe.style.color = `var(${token})`;
  const css = getComputedStyle(probe).color;
  paint.clearRect(0, 0, 1, 1);
  paint.fillStyle = "#000";
  paint.fillStyle = css;
  paint.fillRect(0, 0, 1, 1);
  const [r, g, b] = paint.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = ([r, g, b]: RGB, alpha = 1) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${alpha})`;

interface Palette {
  ground: RGB;
  ink: RGB;
  sea: RGB;
  shelf: RGB;
  land: RGB;
  coast: RGB;
  route: RGB;
}
/** The globe in values of the section's own two colours: the ground (sea, deeper) and its ink (land, lighter). */
function readPalette(host: HTMLElement): Palette {
  const probe = document.createElement("span");
  probe.style.display = "none";
  host.appendChild(probe);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const paint = canvas.getContext("2d", { willReadFrequently: true })!;
  const ground = readColour(probe, "--color-background-body", paint);
  const ink = readColour(probe, "--color-text-primary", paint);
  probe.remove();
  return {
    ground,
    ink,
    sea: mix(ground, ink, 0.1),
    shelf: mix(ground, ink, 0.2),
    land: mix(ground, ink, 0.34),
    coast: mix(ground, ink, 0.62),
    route: ink,
  };
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* The 3D globe: three draws on demand, reading the turn and tilt from Motion values.                                  */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface Projected {
  x: number;
  y: number;
  /** How much the point faces you: 1 at the centre, 0 at the edge, below 0 behind. */
  facing: number;
}

interface Globe {
  /** The projected place of each project, keyed by id, from the last frame. */
  places: Map<string, Projected>;
  setShown: (ids: Set<string>, duration: number) => void;
  setVisible: (visible: boolean) => void;
  /** The sphere in the stage: centre and radius, in CSS px. */
  layout: () => { cx: number; cy: number; r: number; width: number; height: number };
  dispose: () => void;
}

async function createGlobe(
  host: HTMLElement,
  sphereBox: HTMLElement,
  projects: WorkGlobeProject[],
  turn: MotionValue<number>,
  tilt: MotionValue<number>,
  events: { onLost: () => void; onRestored: () => void; onFirstFrame: () => void; onFrame: (globe: Globe) => void },
): Promise<Globe> {
  // Named parts only, so the bundler keeps just what the globe uses; the land comes in the same lazy step.
  const [three, { LAND }] = await Promise.all([import("three"), import("./world-land")]);
  const {
    WebGLRenderer,
    Scene,
    OrthographicCamera,
    Group,
    Mesh,
    Points,
    SphereGeometry,
    PlaneGeometry,
    BufferGeometry,
    Float32BufferAttribute,
    ShaderMaterial,
    CanvasTexture,
    Vector3,
    LinearMipmapLinearFilter,
    LinearFilter,
  } = three;
  const land = readLand(LAND);

  // A fresh canvas each time (StrictMode mounts twice; a canvas whose context was released can't be reused).
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 size-full opacity-0 transition-opacity duration-300";
  canvas.setAttribute("aria-hidden", "true");
  // Throws without WebGL: the caller keeps the poster.
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  // A transparent canvas over the section's own ground (a clear colour would be sRGB-converted and miss).
  renderer.setClearColor(0x000000, 0);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  host.prepend(canvas);

  const scene = new Scene();
  const camera = new OrthographicCamera(0, 1, 0, -1, 0.1, 100);
  const globe = new Group();
  // Euler XYZ applies the Y turn first, then the X tilt: the same order as `turnVector`.
  globe.rotation.order = "XYZ";
  scene.add(globe);

  /*
   * The colours are plain numbers in sRGB, written straight to the screen: the shaders don't include three's colour
   * conversion, so a token's value lands on screen as that value where the light is even.
   */
  let palette = readPalette(host);

  /* The land texture: an equirectangular map drawn on a canvas from the land outline, in the palette's values. */
  const maxTexture = renderer.capabilities.maxTextureSize;
  const texture = new CanvasTexture(document.createElement("canvas"));
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  let textureWidth = 0;
  const paintMap = (width: number) => {
    textureWidth = width;
    const map = document.createElement("canvas");
    map.width = width;
    map.height = width / 2;
    const ctx = map.getContext("2d")!;
    const k = width / 360;
    // three's sphere starts its u at 90° W of the front, so the map is drawn a quarter turn round (and wrapped).
    const path = new Path2D();
    for (const ring of land) {
      ring.forEach(([lng, lat], i) => {
        const x = (lng + 180) * k;
        const y = (90 - lat) * k;
        if (i === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      });
      path.closePath();
    }
    const drawWrapped = (draw: () => void) => {
      for (const dx of [-(5 * width) / 4, -width / 4, (3 * width) / 4]) {
        ctx.save();
        ctx.translate(dx, 0);
        draw();
        ctx.restore();
      }
    };
    ctx.fillStyle = css(palette.sea);
    ctx.fillRect(0, 0, width, width / 2);
    // The shallows: a soft lighter band of sea along every coast.
    drawWrapped(() => {
      ctx.shadowColor = css(palette.shelf);
      ctx.shadowBlur = 10 * (width / 2048);
      ctx.fillStyle = css(palette.shelf);
      ctx.fill(path);
      ctx.shadowBlur = 0;
    });
    // A graticule every 15°, faint: it reads as a globe where there's only sea.
    ctx.strokeStyle = css(palette.ink, 0.07);
    ctx.lineWidth = Math.max(1, width / 2048);
    ctx.beginPath();
    for (let lng = 0; lng < 360; lng += 15) {
      ctx.moveTo(lng * k, 0);
      ctx.lineTo(lng * k, width / 2);
    }
    for (let lat = -75; lat <= 75; lat += 15) {
      ctx.moveTo(0, (90 - lat) * k);
      ctx.lineTo(width, (90 - lat) * k);
    }
    ctx.stroke();
    drawWrapped(() => {
      ctx.fillStyle = css(palette.land);
      ctx.fill(path);
      // A lighter edge inside every coast, soft, so the land has a rim rather than a cut-out edge.
      ctx.save();
      ctx.clip(path);
      // A wide, faint light along the coasts and a crisp one at the edge: interiors stay deeper, so land has depth.
      ctx.shadowColor = css(palette.coast, 0.55);
      ctx.shadowBlur = 40 * (width / 2048);
      ctx.strokeStyle = css(palette.coast, 0.55);
      ctx.lineWidth = 2 * (width / 2048);
      ctx.stroke(path);
      ctx.shadowColor = css(palette.coast);
      ctx.shadowBlur = 6 * (width / 2048);
      ctx.strokeStyle = css(palette.coast);
      ctx.lineWidth = 1.5 * (width / 2048);
      ctx.stroke(path);
      ctx.restore();
    });
    texture.image = map;
    texture.needsUpdate = true;
  };

  /* The sphere: the map, lit softly from the upper start, darker towards its edge, with a thin edge of its ink. */
  const sphereGeometry = new SphereGeometry(1, 160, 80);
  const sphereMaterial = new ShaderMaterial({
    uniforms: {
      map: { value: texture },
      light: { value: new Vector3(-0.45, 0.62, 0.64).normalize() },
      ink: { value: new Vector3(...palette.ink) },
    },
    vertexShader:
      "varying vec3 vN; varying vec2 vUv; void main() { vUv = uv; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D map; uniform vec3 light; uniform vec3 ink; varying vec3 vN; varying vec2 vUv;
      void main() {
        vec3 n = normalize(vN);
        vec3 c = texture2D(map, vUv).rgb;
        float d = dot(n, light);
        // Soft, wrapped light: the dark side never goes black, the lit side never blows out.
        c *= 0.6 + 0.48 * smoothstep(-0.55, 1.0, d);
        float edge = 1.0 - clamp(n.z, 0.0, 1.0);
        c *= 1.0 - 0.28 * pow(edge, 1.6);
        // A thin edge of the ink where the sphere turns away: the atmosphere, kept to a line.
        c = mix(c, ink, 0.32 * pow(edge, 7.0));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sphere = new Mesh(sphereGeometry, sphereMaterial);
  globe.add(sphere);

  /* A hairline halo just outside the sphere, so its edge holds against the ground where the sea is close to it. */
  const haloGeometry = new PlaneGeometry(2.3, 2.3);
  const haloMaterial = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ink: { value: new Vector3(...palette.ink) }, pixel: { value: 0.002 } },
    vertexShader: "varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 ink; uniform float pixel; varying vec2 vP;
      void main() {
        float r = length(vP);
        if (r < 1.0 - pixel) discard;
        float a = 0.1 * exp(-(r - 1.0) / 0.018) * smoothstep(1.0 - pixel, 1.0 + pixel, r);
        gl_FragColor = vec4(ink, a);
      }`,
  });
  const halo = new Mesh(haloGeometry, haloMaterial);
  halo.renderOrder = -1;
  scene.add(halo);

  /* Routes: round dots along great-circle arcs, lifted off the surface, faded as they turn away. */
  const routeMaterials = new Map<string, InstanceType<typeof ShaderMaterial>>();
  for (const project of projects) {
    if (!project.route || project.route.length < 2) continue;
    const vectors = project.route.map(([lat, lng]) => toVector(lat, lng));
    const positions: number[] = [];
    for (let i = 0; i < vectors.length - 1; i += 1) {
      const leg = arc(vectors[i], vectors[i + 1], 0.9);
      (i === 0 ? leg : leg.slice(1)).forEach((p) => positions.push(...p));
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    const material = new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { colour: { value: new Vector3(...palette.route) }, size: { value: 3.2 * dpr }, opacity: { value: 1 } },
      vertexShader: `uniform float size; varying float vFacing;
        void main() {
          vFacing = normalize(mat3(modelMatrix) * position).z;
          gl_PointSize = size;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `uniform vec3 colour; uniform float opacity; varying float vFacing;
        void main() {
          vec2 p = gl_PointCoord - 0.5;
          float r = length(p);
          if (r > 0.5) discard;
          float a = smoothstep(0.5, 0.36, r) * smoothstep(0.02, 0.22, vFacing) * opacity;
          gl_FragColor = vec4(colour, a * 0.92);
        }`,
    });
    globe.add(new Points(geometry, material));
    routeMaterials.set(project.id, material);
  }

  const applyPalette = () => {
    sphereMaterial.uniforms.ink.value.set(...palette.ink);
    haloMaterial.uniforms.ink.value.set(...palette.ink);
    routeMaterials.forEach((m) => m.uniforms.colour.value.set(...palette.route));
  };

  /* Layout: the sphere box (CSS) gives the centre and radius; the camera maps CSS px one to one. */
  let size = { width: 1, height: 1, cx: 0, cy: 0, r: 1 };
  const vectors = new Map(projects.map((p) => [p.id, toVector(p.lat, p.lng)]));
  const places = new Map<string, Projected>();

  let visible = true;
  let pending = 0;
  let dirty = true;
  let lost = false;
  let first = true;
  const api: Globe = {
    places,
    setShown: () => undefined,
    setVisible: () => undefined,
    layout: () => ({ ...size }),
    dispose: () => undefined,
  };
  const draw = () => {
    pending = 0;
    if (!visible || lost) {
      dirty = true;
      return;
    }
    dirty = false;
    const lng = turn.get();
    const lat = tilt.get();
    globe.rotation.set(lat * RAD, -lng * RAD, 0);
    globe.position.set(size.cx, -size.cy, 0);
    globe.scale.setScalar(size.r);
    halo.position.set(size.cx, -size.cy, -size.r * 2);
    halo.scale.setScalar(size.r);
    renderer.render(scene, camera);
    for (const [id, v] of vectors) {
      const [x, y, z] = turnVector(v, lng, lat);
      places.set(id, { x: size.cx + x * size.r, y: size.cy - y * size.r, facing: z });
    }
    events.onFrame(api);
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
    const a = host.getBoundingClientRect();
    const b = sphereBox.getBoundingClientRect();
    size = { width, height, cx: b.left - a.left + b.width / 2, cy: b.top - a.top + b.height / 2, r: b.width / 2 };
    renderer.setSize(width, height, false);
    Object.assign(camera, { left: 0, right: width, top: 0, bottom: -height, near: 0.1, far: size.r * 6 + 10 });
    camera.position.set(0, 0, size.r * 3 + 5);
    camera.updateProjectionMatrix();
    haloMaterial.uniforms.pixel.value = 1.5 / size.r;
    // The map's resolution follows the sphere on screen: sharp at 1440 on a 2× screen, light on a phone.
    const wanted = Math.min(maxTexture, size.r * 2 * dpr > 1300 ? 4096 : 2048);
    if (wanted !== textureWidth) paintMap(wanted);
    requestRender();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  observer.observe(sphereBox);
  resize();
  const unsubscribe = [turn.on("change", requestRender), tilt.on("change", requestRender)];

  /* The theme: redraw the map and colours when the page's theme or the system's scheme changes. */
  const retheme = () => {
    palette = readPalette(host);
    applyPalette();
    paintMap(textureWidth || 2048);
    requestRender();
  };
  const themeWatch = new MutationObserver(retheme);
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
  const scheme = window.matchMedia("(prefers-color-scheme: dark)");
  scheme.addEventListener("change", retheme);

  /* Filtering: a route fades with its project. */
  const fades: AnimationPlaybackControls[] = [];
  api.setShown = (ids, duration) => {
    fades.forEach((f) => f.stop());
    fades.length = 0;
    routeMaterials.forEach((material, id) => {
      const to = ids.has(id) ? 1 : 0;
      if (duration <= 0) {
        material.uniforms.opacity.value = to;
        requestRender();
      } else {
        fades.push(
          animate(material.uniforms.opacity.value as number, to, {
            duration,
            ease: [0.23, 1, 0.32, 1],
            onUpdate: (v) => {
              material.uniforms.opacity.value = v;
              requestRender();
            },
          }),
        );
      }
    });
  };

  /* A lost context (the GPU reset, too many canvases): show the poster, and rebuild the map's texture on return. */
  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    events.onLost();
  };
  const onRestored = () => {
    lost = false;
    paintMap(textureWidth || 2048);
    first = true;
    canvas.classList.add("opacity-0");
    requestRender();
    events.onRestored();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  api.setVisible = (next) => {
    visible = next;
    if (visible && dirty) requestRender();
  };
  api.dispose = () => {
    fades.forEach((f) => f.stop());
    if (pending) cancelAnimationFrame(pending);
    unsubscribe.forEach((off) => off());
    observer.disconnect();
    themeWatch.disconnect();
    scheme.removeEventListener("change", retheme);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);
    scene.traverse((node) => {
      const mesh = node as InstanceType<typeof Mesh>;
      if (!("geometry" in mesh) || !mesh.geometry) return;
      mesh.geometry.dispose();
      (mesh.material as InstanceType<typeof ShaderMaterial>).dispose();
    });
    texture.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
  return api;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Small parts                                                                                                          */
/* ------------------------------------------------------------------------------------------------------------------ */

/** A turn arrow for the turn buttons (WMDS has no rotate glyph; patterns can't import lucide). */
function TurnGlyph({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true" className={flip ? "-scale-x-100" : undefined}>
      <path d="M12.5 9.5A4.75 4.75 0 1 1 11 4.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M11.6 1.9 11.3 4.7 8.6 4.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true" className={flip ? "-scale-x-100" : undefined}>
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */

type Status = "poster" | "ready" | "flat";

export function WorkGlobe({
  eyebrow,
  heading,
  intro,
  projects,
  categories,
  allLabel = "All",
  listLabel = "Every project",
  poster,
  posterAlt = "A globe showing where we've worked",
  view = { lat: 30, lng: 10 },
  anchorPrefix = "work",
  className,
}: WorkGlobeProps) {
  const headingId = useId();
  const listId = useId();
  const reduce = useReducedMotion();
  const [status, setStatus] = useState<Status>("poster");
  const [category, setCategory] = useState("all");
  const [announcement, setAnnouncement] = useState("");
  const [hovered, setHovered] = useState<string | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [dragging, setDragging] = useState(false);

  const shown = useMemo(() => projects.filter((p) => category === "all" || p.category === category), [projects, category]);
  const shownIds = useMemo(() => new Set(shown.map((p) => p.id)), [shown]);
  const project = projects.find((p) => p.id === current) ?? null;

  const turn = useMotionValue(view.lng);
  const tilt = useMotionValue(view.lat);
  const shift = useMotionValue(0);
  const moves = useRef<AnimationPlaybackControls[]>([]);
  const reduceRef = useRef(reduce);
  reduceRef.current = reduce;

  const stageRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const sphereRef = useRef<HTMLDivElement>(null);
  const calloutRef = useRef<HTMLDivElement>(null);
  const markers = useRef(new Map<string, HTMLButtonElement>());
  const rows = useRef(new Map<string, HTMLButtonElement>());
  const engine = useRef<Globe | null>(null);
  /** Which control opened the sheet (a marker or a list row), so closing hands focus back to the same kind. */
  const origin = useRef<"marker" | "row">("row");
  const hoveredRef = useRef(hovered);
  hoveredRef.current = hovered;
  const draggingRef = useRef(false);
  /** The arrival settle runs once, not again after a lost context comes back. */
  const settled = useRef(false);

  /* Each frame: move every marker to its place and hide those behind the globe or below the stage's foot. */
  const place = useCallback((globe: Globe) => {
    const { height, width } = globe.layout();
    for (const [id, el] of markers.current) {
      const p = globe.places.get(id);
      if (!p) continue;
      const away = p.facing < 0.12 || p.y > height - 12 || p.y < 0 || p.x < 0 || p.x > width;
      el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      // Hidden markers leave the tab order (visibility), and fade by how far they've turned away.
      el.style.visibility = away ? "hidden" : "visible";
      el.style.setProperty("--facing", String(Math.min(1, Math.max(0, (p.facing - 0.12) / 0.2))));
    }
    const callout = calloutRef.current;
    const id = hoveredRef.current;
    const p = id ? globe.places.get(id) : undefined;
    if (callout) {
      if (!p || draggingRef.current || p.facing < 0.12 || p.y > height - 12) {
        callout.style.opacity = "0";
      } else {
        const w = callout.offsetWidth;
        const h = callout.offsetHeight;
        // Beside the marker on the end side, or the start side when there's no room; never over the marker.
        const right = p.x + 28 + w < width - 8;
        const left = p.x - 28 - w > 8;
        let x = right ? p.x + 28 : p.x - 28 - w;
        let y = Math.min(Math.max(8, p.y - h / 2), height - h - 8);
        if (!right && !left) {
          // Too narrow for either side (phones): above the marker, or below it near the top, kept inside the stage.
          x = Math.min(Math.max(8, p.x - w / 2), width - w - 8);
          y = p.y - 28 - h > 8 ? p.y - 28 - h : p.y + 28;
        }
        callout.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        callout.style.opacity = "1";
      }
    }
  }, []);

  /* Load three and the land when the stage is near the screen; draw only while it's on screen. */
  useEffect(() => {
    const stage = stageRef.current;
    const host = hostRef.current;
    const sphere = sphereRef.current;
    if (!stage || !host || !sphere) return;
    let cancelled = false;
    let started = false;
    let onScreen = false;
    const start = async () => {
      started = true;
      try {
        const created = await createGlobe(host, sphere, projects, turn, tilt, {
          onLost: () => setStatus("poster"),
          onRestored: () => undefined,
          onFirstFrame: () => {
            if (cancelled) return;
            setStatus("ready");
            // One short settle on arrival: the globe comes to rest from a few degrees east. None with reduced motion.
            if (!reduceRef.current && !settled.current) {
              settled.current = true;
              turn.set(view.lng + 14);
              moves.current.push(animate(turn, view.lng, { type: "spring", duration: 1.1, bounce: 0 }));
            }
          },
          onFrame: place,
        });
        if (cancelled) {
          created.dispose();
          return;
        }
        engine.current = created;
        created.setVisible(onScreen);
      } catch {
        // No WebGL: the poster stays, the list carries everything, the turn controls stay out.
        if (!cancelled) setStatus("flat");
      }
    };
    const near = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !started) void start();
      },
      { rootMargin: "50% 0px" },
    );
    const seen = new IntersectionObserver((entries) => {
      onScreen = entries.some((e) => e.isIntersecting);
      engine.current?.setVisible(onScreen);
    });
    near.observe(stage);
    seen.observe(stage);
    return () => {
      cancelled = true;
      near.disconnect();
      seen.disconnect();
      moves.current.forEach((m) => m.stop());
      engine.current?.dispose();
      engine.current = null;
    };
    // The projects and view are read once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Filter: routes fade with their projects; the count is read out. */
  useEffect(() => {
    engine.current?.setShown(shownIds, reduceRef.current ? 0 : 0.2);
  }, [shownIds, status]);

  /* The callout follows the marker it belongs to: place it now, not only on the next frame. */
  useEffect(() => {
    if (engine.current) place(engine.current);
  }, [hovered, place]);

  const stopMoves = () => {
    moves.current.forEach((m) => m.stop());
    moves.current = [];
  };
  const springTo = (value: MotionValue<number>, to: number, duration = 0.7) => {
    if (reduceRef.current) {
      value.set(to);
      return;
    }
    moves.current.push(animate(value, to, { type: "spring", duration, bounce: 0 }));
  };

  /** Turns the globe so a project sits at the middle of the visible cap. */
  const turnTo = (p: WorkGlobeProject) => {
    stopMoves();
    const layout = engine.current?.layout();
    // How far above the sphere's centre the middle of the visible cap is, as an angle.
    let lift = 28;
    if (layout && layout.r > 0) {
      const capMiddle = (Math.max(0, layout.cy - layout.r) + Math.min(layout.height, layout.cy + layout.r)) / 2;
      lift = Math.asin(Math.min(0.9, Math.max(0, (layout.cy - capMiddle) / layout.r))) / RAD;
    }
    springTo(turn, nearest(turn.get(), p.lng));
    springTo(tilt, clampTilt(p.lat - lift));
  };
  const turnBy = (delta: number) => {
    stopMoves();
    springTo(turn, Math.round((turn.get() + delta) / 15) * 15, 0.5);
  };

  const address = (p: WorkGlobeProject) => `#${anchorPrefix}-${p.id}`;

  /* Opening: the globe turns to the place, the stage shifts toward the start (from lg), the sheet opens. */
  const openProject = (p: WorkGlobeProject, from: "marker" | "row") => {
    origin.current = from;
    setCurrent(p.id);
    setHovered(null);
    setOpen(true);
    turnTo(p);
    history.replaceState(history.state, "", address(p));
    const stage = stageRef.current;
    // Opened from the list below, the globe may be out of view: bring its foot to the bottom of the window first, so
    // the turn happens where it can be seen (at once: the sheet's scroll lock would stop a smooth scroll).
    if (stage && from === "row" && engine.current) {
      const box = stage.getBoundingClientRect();
      if (box.top < 0 || box.bottom > window.innerHeight) stage.scrollIntoView({ block: "end", behavior: "instant" });
    }
    const layout = engine.current?.layout();
    if (stage && layout && window.matchMedia("(min-width: 64rem)").matches) {
      // The sheet is 32rem wide from md: centre the globe in what's left of the window.
      const box = stage.getBoundingClientRect();
      const sheet = Math.min(window.innerWidth, 32 * parseFloat(getComputedStyle(document.documentElement).fontSize || "16"));
      const free = window.innerWidth - sheet;
      const to = free / 2 - (box.left + layout.cx);
      if (reduceRef.current) shift.set(to);
      else moves.current.push(animate(shift, to, { type: "spring", duration: 0.7, bounce: 0 }));
    }
  };

  const close = () => {
    setOpen(false);
    history.replaceState(history.state, "", `${location.pathname}${location.search}`);
    if (reduceRef.current) shift.set(0);
    else animate(shift, 0, { type: "spring", duration: 0.6, bounce: 0 });
    // The Sheet hands focus back to what opened it; after stepping, the project on screen is another one, so focus
    // its marker (or its list row) once the Sheet has finished.
    const id = current;
    const from = origin.current;
    window.setTimeout(() => {
      if (!id) return;
      const marker = markers.current.get(id);
      const target = from === "marker" && marker && marker.style.visibility !== "hidden" ? marker : rows.current.get(id);
      target?.focus();
    }, 0);
  };

  /* Previous / next step through the projects the filter shows; the globe turns behind the sheet. */
  const step = (by: 1 | -1) => {
    if (!project || shown.length < 2) return;
    const i = shown.findIndex((p) => p.id === project.id);
    const next = shown[(i + by + shown.length) % shown.length];
    setCurrent(next.id);
    turnTo(next);
    history.replaceState(history.state, "", address(next));
    document.querySelector("[role='dialog'] [class*='overflow-y']")?.scrollTo({ top: 0 });
  };

  // A shared link opens its project.
  useEffect(() => {
    const p = projects.find((item) => location.hash === `#${anchorPrefix}-${item.id}`);
    if (p) {
      setCurrent(p.id);
      setOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onFilter = (value: string) => {
    setCategory(value);
    setHovered(null);
    const count = projects.filter((p) => value === "all" || p.category === value).length;
    const label = value === "all" ? "" : ` in ${categories.find((c) => c.id === value)?.label ?? value}`;
    setAnnouncement(`${count} ${count === 1 ? "project" : "projects"}${label}`);
  };

  /* Dragging: sideways turns freely, up and down tilts within the range (mouse and pen); release glides to rest. */
  const drag = useRef<{ id: number; x: number; y: number; turn: number; tilt: number; r: number; mouse: boolean } | null>(null);
  const samples = useRef<[number, number, number][]>([]);
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (status !== "ready" || event.button !== 0 || drag.current) return;
    stopMoves();
    const r = engine.current?.layout().r ?? 400;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, turn: turn.get(), tilt: tilt.get(), r, mouse: event.pointerType !== "touch" };
    event.currentTarget.setPointerCapture(event.pointerId);
    samples.current = [[performance.now(), turn.get(), tilt.get()]];
    draggingRef.current = true;
    setDragging(true);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    // The point under the pointer stays under it, roughly: one radius of travel turns the globe one radian.
    const nextTurn = d.turn - ((event.clientX - d.x) / d.r) / RAD;
    turn.set(nextTurn);
    // Touch keeps vertical movement for scrolling the page; a mouse or pen tilts.
    const nextTilt = d.mouse ? clampTilt(d.tilt + ((event.clientY - d.y) / d.r) / RAD) : tilt.get();
    if (d.mouse) tilt.set(nextTilt);
    samples.current = [...samples.current.slice(-4), [performance.now(), nextTurn, nextTilt]];
  };
  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    draggingRef.current = false;
    setDragging(false);
    if (engine.current) place(engine.current);
    if (reduceRef.current) return;
    // Hand the release speed to a spring, so it glides to rest; none if the pointer had stopped before letting go.
    const now = performance.now();
    const recent = samples.current;
    samples.current = [];
    const [t0, a0, b0] = recent[0] ?? [now, turn.get(), tilt.get()];
    const [t1] = recent[recent.length - 1] ?? [now];
    const live = recent.length > 1 && now - t1 < 80;
    const span = Math.max(now - t0, 16) / 1000;
    const vTurn = live ? (turn.get() - a0) / span : 0;
    const vTilt = live ? (tilt.get() - b0) / span : 0;
    moves.current.push(animate(turn, turn.get() + vTurn * 0.3, { type: "spring", velocity: vTurn, stiffness: 60, damping: 20, restDelta: 0.01 }));
    if (d.mouse) moves.current.push(animate(tilt, clampTilt(tilt.get() + vTilt * 0.2), { type: "spring", velocity: vTilt, stiffness: 80, damping: 22, restDelta: 0.01 }));
  };

  const onMarkerKey = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Escape") setHovered(null);
  };

  const ready = status === "ready";
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of projects) map.set(p.category, (map.get(p.category) ?? 0) + 1);
    return map;
  }, [projects]);
  const categoryLabel = (id: string) => categories.find((c) => c.id === id)?.label ?? id;
  const hoveredProject = projects.find((p) => p.id === hovered) ?? null;
  const index = project ? shown.findIndex((p) => p.id === project.id) : -1;
  const prev = index >= 0 ? shown[(index - 1 + shown.length) % shown.length] : null;
  const next = index >= 0 ? shown[(index + 1) % shown.length] : null;

  return (
    <div className={cn("relative w-full", className)} data-pattern="work-globe">
      {/* WMDS Band `inverse`: the brand's deep surface, so the globe has a ground with presence in light and dark. */}
      <Band tone="inverse" aria-labelledby={headingId} className="overflow-clip">
        <div className={HEADER}>
          {eyebrow != null ? (
            <p className="mb-3 type-eyebrow text-muted" data-slot="eyebrow" data-slot-optional="">
              {eyebrow}
            </p>
          ) : null}
          <h2 id={headingId} className={HEADING} data-slot="heading">
            {heading}
          </h2>
          {intro != null ? (
            <p className={INTRO} data-slot="intro" data-slot-optional="">
              {intro}
            </p>
          ) : null}
        </div>

        <div ref={stageRef} className={STAGE} data-slot="stage">
          <motion.div className={SHIFT} style={{ x: shift }}>
            <div ref={hostRef} className={LAYER}>
              {/* The sphere's box: the poster fills it, and the 3D globe reads its place and size. */}
              <div ref={sphereRef} className={SPHERE}>
                <img
                  src={poster}
                  alt={ready ? "" : posterAlt}
                  aria-hidden={ready ? true : undefined}
                  className={cn(LAYER, "object-contain transition-opacity duration-300", ready ? "opacity-0" : "opacity-100")}
                  decoding="async"
                  draggable={false}
                />
              </div>
              {/* The drag surface. The globe is a picture to assistive tech; the markers and the list are the controls. */}
              <div
                className={SURFACE}
                aria-hidden="true"
                data-ready={ready ? "" : undefined}
                data-dragging={dragging ? "" : undefined}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              />
              {/* WMDS-GAP: no map marker. Each is a real button over the canvas, placed by the globe every frame. */}
              {ready
                ? projects.map((p) => {
                    const out = !shownIds.has(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        ref={(node) => {
                          if (node) markers.current.set(p.id, node);
                          else markers.current.delete(p.id);
                        }}
                        className={MARKER}
                        style={{ visibility: "hidden" }}
                        data-out={out ? "" : undefined}
                        data-current={open && current === p.id ? "" : undefined}
                        tabIndex={out ? -1 : undefined}
                        aria-hidden={out ? true : undefined}
                        aria-haspopup="dialog"
                        aria-label={`${p.title}, ${p.place}, ${p.year}`}
                        onClick={() => openProject(p, "marker")}
                        onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(p.id)}
                        onPointerLeave={() => setHovered((h) => (h === p.id ? null : h))}
                        onFocus={() => setHovered(p.id)}
                        onBlur={() => setHovered((h) => (h === p.id ? null : h))}
                        onKeyDown={onMarkerKey}
                      >
                        <span className={MARKER_DOT} style={{ opacity: "var(--facing, 1)" }} />
                      </button>
                    );
                  })
                : null}
              {/* WMDS-GAP: no hovercard anchored to a point. A WMDS Card in the light tone, placed by the globe. */}
              {ready ? (
                <div ref={calloutRef} className={CALLOUT} style={{ opacity: 0 }} aria-hidden="true">
                  {hoveredProject ? (
                    <Card tone="light" padding="md" shape="rounded">
                      <div className="flex gap-4">
                        <div className="size-12 shrink-0 overflow-hidden rounded-full [&>*]:size-full [&>img]:object-cover">{hoveredProject.thumbnail}</div>
                        <div className="min-w-0">
                          <p className="type-eyebrow text-muted">
                            {hoveredProject.place} · {hoveredProject.year}
                          </p>
                          <p className="mt-1 type-heading-4 text-fg">{hoveredProject.title}</p>
                          <p className="mt-1 type-supporting text-muted">{hoveredProject.summary}</p>
                        </div>
                      </div>
                    </Card>
                  ) : null}
                </div>
              ) : null}
            </div>
          </motion.div>
        </div>

        <div className={FOOT} data-slot="foot">
          {/* The filter: All plus the categories, each with its count. */}
          <SegmentedControl aria-label="Show projects" value={category} onValueChange={onFilter} size="md" className="max-w-full overflow-x-auto">
            <SegmentedControl.Item value="all" end={<span className="tabular-nums text-muted">{projects.length}</span>}>
              {allLabel}
            </SegmentedControl.Item>
            {categories.map((c) => (
              <SegmentedControl.Item key={c.id} value={c.id} end={<span className="tabular-nums text-muted">{counts.get(c.id) ?? 0}</span>}>
                {c.label}
              </SegmentedControl.Item>
            ))}
          </SegmentedControl>
          {ready ? (
            <div className={TURN} data-slot="turn">
              <p className="type-label text-muted" aria-hidden="true">
                Drag to turn
              </p>
              {/* The same turn with a single press (WCAG 2.5.7): 44px WMDS IconButtons. */}
              <IconButton size="md" role="outline" aria-label="Turn the globe left" icon={<TurnGlyph flip />} onClick={() => turnBy(30)} />
              <IconButton size="md" role="outline" aria-label="Turn the globe right" icon={<TurnGlyph />} onClick={() => turnBy(-30)} />
            </div>
          ) : null}
          <p className="sr-only" aria-live="polite">
            {announcement}
          </p>
        </div>

        <div className={LIST_WRAP} data-slot="list">
          <p id={listId} className="type-eyebrow text-muted">
            {listLabel}
          </p>
          <ul aria-labelledby={listId} className={LIST}>
            {shown.map((p) => (
              <li key={p.id} className={ROW}>
                <h3 className="contents">
                  <button
                    type="button"
                    ref={(node) => {
                      if (node) rows.current.set(p.id, node);
                      else rows.current.delete(p.id);
                    }}
                    className={ROW_BUTTON}
                    aria-haspopup="dialog"
                    onClick={() => openProject(p, "row")}
                    onPointerEnter={() => setHovered(p.id)}
                    onPointerLeave={() => setHovered((h) => (h === p.id ? null : h))}
                    onFocus={() => setHovered(p.id)}
                    onBlur={() => setHovered((h) => (h === p.id ? null : h))}
                  >
                    <span className="relative min-w-0">
                      <span className="block type-heading-4 text-fg">{p.title}</span>
                      <span className="mt-1 block type-body text-muted">{p.place}</span>
                    </span>
                    <span className="relative shrink-0 type-label text-muted tabular-nums">{p.year}</span>
                  </button>
                </h3>
              </li>
            ))}
          </ul>
        </div>
      </Band>

      <Sheet open={open} onOpenChange={(value) => (value ? setOpen(true) : close())}>
        <Sheet.Content
          side="end"
          size="lg"
          title={project?.title}
          headerActions={
            shown.length > 1 && prev && next ? (
              // 36px buttons; on phones each has an invisible 44px hit area, 8px apart so they don't overlap (Links K6).
              <span className="mr-2 flex gap-2">
                <IconButton size="sm" className="relative before:absolute before:-inset-1 md:before:hidden" aria-label={`Previous project: ${prev.title}`} icon={<Arrow flip />} onClick={() => step(-1)} />
                <IconButton size="sm" className="relative before:absolute before:-inset-1 md:before:hidden" aria-label={`Next project: ${next.title}`} icon={<Arrow />} onClick={() => step(1)} />
              </span>
            ) : null
          }
        >
          {project ? (
            <article key={project.id} aria-label={project.title} className="flex flex-col gap-8 pb-4" data-slot="sheet">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <Badge size="sm">{categoryLabel(project.category)}</Badge>
                <span className="type-label text-muted tabular-nums">{project.year}</span>
                <span className="type-label text-muted">{project.place}</span>
              </p>
              <div className="-mt-4 aspect-[4/3] w-full overflow-hidden rounded-md [&>*]:size-full [&>img]:object-cover">{project.picture}</div>
              {project.facts?.length ? (
                <DescriptionList layout="stacked">
                  {project.facts.map((fact) => (
                    <DescriptionList.Item key={fact.label} name={fact.label}>
                      {fact.value}
                    </DescriptionList.Item>
                  ))}
                </DescriptionList>
              ) : null}
              <div className="flex flex-col gap-4 type-reading text-fg">{project.body}</div>
              {project.figures?.length ? (
                <div className="grid grid-cols-2 gap-[var(--grid-gutter)]">
                  {project.figures.slice(0, 2).map((figure) => (
                    <Stat key={figure.label} variant="ruled" size="lg" label={figure.label} value={figure.value} />
                  ))}
                </div>
              ) : null}
              {project.quote ? (
                <figure className="border-l-2 border-[var(--color-border-emphasized)] pl-6">
                  <blockquote className="text-pretty type-heading-4 text-fg">{project.quote.text}</blockquote>
                  <figcaption className="mt-3 type-body text-muted">{project.quote.by}</figcaption>
                </figure>
              ) : null}
              {project.link ? (
                <div>
                  <Button role="outline" size="lg" render={<a href={project.link.href} />}>
                    {project.link.label}
                    <span className="sr-only">: {project.title}</span>
                  </Button>
                </div>
              ) : null}
            </article>
          ) : null}
        </Sheet.Content>
      </Sheet>
    </div>
  );
}
