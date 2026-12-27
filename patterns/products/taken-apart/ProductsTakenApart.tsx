/**
 * Products — Taken Apart: what a product is made of. It stands whole at one side of the section; a handle on a dotted
 * track takes it apart into its real pieces, along its own axis and outer ones first, and puts it back together. From lg
 * the product lies down as it opens, so its pieces run across the page, each over its own name; below lg it stays upright
 * with the names beside it. (After the "How the pieces come together" section on Latente's site, where a handle beside a
 * product changes the light.)
 *
 * One Motion value (motion.dev, `motion/react`, the WMDS peer) runs everything: how far it is open, 0 to 1. Every piece,
 * the camera's framing, the lines to the names and the handle work out their own place from it, so all of it is tied to
 * the hand and runs exactly the same backwards. Dragging doesn't render React. three.js draws, and only when that value,
 * the chosen piece or the size changes: nothing runs at rest, off screen or in a hidden tab. three (`three`, MIT) is
 * imported dynamically when the section comes near the screen, so it is never in the page's first bundle.
 *
 * The names are a real list of buttons in the page's own type; the canvas is a picture. Before the 3D has loaded, a poster
 * of the whole product stands in the same place at the same size. Without WebGL or JavaScript, a poster of it taken apart
 * does, over the same list. Reduced motion: the handle still works, with no springs and no hint.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { Band, Button, cn, type BandTone } from "@thewhatmatters/wmds";
import type { Group, Material, Mesh, Object3D } from "three";

export interface ProductsTakenApartPart {
  /** A short, stable id: "burr". */
  id: string;
  /** The piece's name, a word or two. */
  name: string;
  /** What it does for the buyer, in one line: about 45 characters. */
  text: string;
  /** The model's meshes or groups that make up this piece, by name. */
  meshes: string[];
  /** How far it travels along the product's axis when fully apart, in metres. Up is positive; 0 stays where it is. */
  offset: number;
  /** When it leaves: 0 first (the outermost), then 1, 2 … Two pieces may share a number. */
  order: number;
  /** Optional: how far it turns about the axis as it leaves, in degrees, for a piece that unscrews. */
  twist?: number;
}

/** The product seen whole and taken apart, as two pictures with transparent grounds (see the README). */
export interface ProductsTakenApartPosters {
  together: string;
  apart: string;
}

export interface ProductsTakenApartProps {
  /** Optional: a short label above the heading. */
  eyebrow?: ReactNode;
  /** The section's heading, an `h2` of one to three short lines. */
  heading: ReactNode;
  /** Optional: a sentence or two under the heading. */
  lead?: ReactNode;
  /** Slot, optional: one or two WMDS `Button`s (`size="lg"`). */
  actions?: ReactNode;
  /** Four to eight pieces, in the order they lie along the axis, from the top of the product down. */
  parts: ProductsTakenApartPart[];
  /**
   * Loads the 3D model: an async function returning a three `Object3D` in metres, standing on y = 0 with its axis up y,
   * its pieces named. Build it in code or load a glTF (see the README). Called once the section is near the screen.
   */
  model: () => Promise<Object3D>;
  /** `wide` is shown from lg (the pieces across the page), `tall` below it (the pieces down the page). */
  posters: { wide: ProductsTakenApartPosters; tall: ProductsTakenApartPosters };
  /** The product in a sentence, read out in place of the picture: "A hand coffee grinder in walnut and steel". */
  alt: string;
  /** What the track's two ends are called. Default "Together" and "Apart". */
  ends?: { together: string; apart: string };
  /** Names the handle for screen readers. Default "Take it apart". */
  handleLabel?: string;
  /**
   * The handle's place in words, for screen readers, given how far apart it is (0 to 100), how many pieces are clear and
   * how many there are. Default "Together", "45% apart, 3 of 7 pieces clear", "Apart, 7 pieces". Replace it to translate.
   */
  valueText?: (percent: number, clear: number, total: number) => string;
  /** The WMDS Band tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* ---- The look. Every class is written out in full (never interpolated) so Tailwind sees it. ---- */

/**
 * Below lg: heading, then the product with its names beside it, then the track. From lg the product has the whole width
 * and the heading stands over its right side; the names run under it, the track under them, and it all fits one screen.
 */
const stageClasses =
  "relative col-span-full grid grid-cols-subgrid lg:h-[calc(100svh_-_6rem)] lg:max-h-[51rem] lg:min-h-[41rem] lg:grid-rows-[auto_minmax(0,1fr)_auto_auto]";
const introClasses = "z-10 col-span-full row-start-1 flex flex-col items-start md:col-span-6 lg:col-span-5 lg:col-start-8 lg:self-start";
const headingClasses = "text-balance type-heading-1 text-fg";
/** From lg it lies behind the heading as well: whole, the product has the full height; apart, the room under the heading. */
const areaClasses =
  "relative col-span-full row-start-2 mt-6 h-[37rem] md:h-[48rem] lg:row-span-2 lg:row-start-1 lg:mt-0 lg:grid lg:h-auto lg:grid-rows-subgrid";
/** The canvas reaches past the page's margins and a little into the names, so nothing is cut at its edge. */
const hostClasses = "pointer-events-none absolute -inset-y-6 left-1/2 w-screen -translate-x-1/2 data-[ready]:pointer-events-auto";
/** Where the product sits: whole, and taken apart. The 3D and the posters both fit themselves inside these boxes. */
const togetherClasses = "pointer-events-none absolute inset-y-0 left-0 w-[48%] md:w-[47%] lg:left-[7%] lg:w-[48%]";
const apartClasses = "pointer-events-none absolute -top-1 bottom-1 left-0 w-[48%] md:-top-2.5 md:bottom-2.5 md:w-[54%] lg:relative lg:inset-auto lg:row-start-2 lg:mt-2 lg:mb-6 lg:w-[96%]";
/** A poster has 8% more round the product than the box it stands in, for its shadow. */
const posterClasses = "absolute -inset-[8%] size-[116%] max-w-none object-contain";
const linesClasses = "pointer-events-none absolute inset-0 size-full overflow-visible text-fg";

/** A line runs out from its piece to its name once the piece is clear, and back when it is put away. */
const lineClasses = "transition-[stroke-dashoffset] duration-200 ease-out [stroke-dashoffset:1] data-[clear]:[stroke-dashoffset:0] motion-reduce:transition-none";

/** The names: a column of rows beside the product, or from lg a row of columns under it. One hairline each. */
const listClasses =
  "group/list relative col-start-3 col-end-[-1] row-start-2 mt-10 grid auto-rows-fr md:col-start-5 lg:col-span-full lg:col-start-1 lg:row-start-3 lg:mt-0 lg:auto-cols-fr lg:auto-rows-auto lg:grid-flow-col lg:pl-[3.4%]";
const itemClasses =
  "group/item relative border-t border-[color-mix(in_srgb,var(--color-text-primary)_20%,transparent)] pt-2 transition-colors duration-200 ease-out data-[clear]:border-[color-mix(in_srgb,var(--color-text-primary)_60%,transparent)] data-[on]:border-fg data-[on]:shadow-[inset_0_2px_0_0_var(--color-text-primary)] motion-reduce:transition-none lg:border-t-0 lg:border-l lg:pt-0 lg:pr-3 lg:pb-1 lg:pl-3 lg:data-[on]:shadow-[inset_2px_0_0_0_var(--color-text-primary)]";
const nameClasses =
  "block cursor-pointer rounded-xs text-left type-label text-muted outline-none transition-colors duration-200 ease-out underline-offset-4 enabled:group-hover/item:text-fg enabled:group-hover/item:underline group-data-[clear]/item:text-fg group-data-[on]/item:text-fg motion-reduce:transition-none after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-xs focus-visible:after:ring-2 focus-visible:after:ring-focus-ring disabled:cursor-auto";
const textClasses = "mt-0.5 block text-pretty type-supporting text-muted group-data-[on]/item:text-fg";

const trackClasses = "col-span-full row-start-3 lg:row-start-4 mt-6 flex flex-wrap items-center justify-between md:flex-nowrap md:gap-4 lg:mt-8";
/** The whole strip takes a press or a drag, 48px tall. */
const stripClasses = "group/strip relative order-first h-12 min-w-0 basis-full cursor-pointer touch-pan-y touch-pinch-zoom select-none px-5.5 md:order-none md:flex-1 md:basis-0";
const dotsClasses =
  "absolute inset-0 bg-[radial-gradient(circle,currentColor_1.25px,transparent_1.75px)] bg-[length:12px_12px] bg-[position:0_center] bg-repeat-x forced-color-adjust-none";
const markerClasses =
  "absolute top-1/2 left-0 flex size-11 -translate-1/2 items-center justify-center rounded-full border border-transparent bg-fg text-[var(--color-background-body)] shadow-md transition-transform duration-150 ease-out group-active/strip:scale-96 group-has-[input:focus-visible:not([data-pressed])]/strip:ring-2 group-has-[input:focus-visible:not([data-pressed])]/strip:ring-focus-ring group-has-[input:focus-visible:not([data-pressed])]/strip:ring-offset-4 group-has-[input:focus-visible:not([data-pressed])]/strip:ring-offset-[var(--color-background-body)] motion-reduce:transition-none";

/** Without JavaScript nothing can be dragged: the poster of the pieces apart, over the same list. */
const plainStyles = `
[data-pattern="products-taken-apart"] :is([data-slot="track"],[data-poster="together"]){display:none!important}
[data-pattern="products-taken-apart"] [data-poster="apart"]{display:block!important}
[data-pattern="products-taken-apart"] [data-slot="parts"] button{pointer-events:none}
`;

/* ---- How it comes apart. Everything is worked out from `open`, 0 (together) to 1 (apart). ---- */

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** The share of the handle's way each piece takes. The rest is the stagger, so neighbours overlap. */
const share = 0.5;
/** When a piece starts to leave. Pieces go in `order`; those with the same number go together. */
function starts(parts: ProductsTakenApartPart[]) {
  const turns = [...new Set(parts.map((part) => part.order))].sort((a, b) => a - b);
  return parts.map((part) => (turns.indexOf(part.order) / Math.max(1, turns.length - 1)) * (1 - share));
}
/** How far along its own way a piece is: quick to answer the hand, slow to arrive. */
const travel = (start: number, open: number) => Math.sin((clamp((open - start) / share) * Math.PI) / 2) ** 1.7;
/** A piece is clear, and its name lights, once it is most of the way there. */
const clearFrom = (start: number) => start + share * 0.8;
/** Lying down is one movement over the first part of the handle's way, while the outer pieces are leaving. */
const lay = (open: number) => smooth(clamp(open / 0.46));

/** Reads a list at `at` (0 to 1) of its length, smoothly between its entries. */
function between(list: number[], at: number) {
  const place = clamp(at) * (list.length - 1);
  const i = Math.min(Math.floor(place), list.length - 2);
  return i < 0 ? list[0] : mix(list[i], list[i + 1], place - i);
}
/** Smooths a list and keeps its two ends exactly: past an end it carries on as its own mirror image. */
function glide(list: number[], width = 9) {
  const last = list.length - 1;
  const read = (i: number) => (i < 0 ? 2 * list[0] - list[-i] : i > last ? 2 * list[last] - list[2 * last - i] : list[i]);
  return list.map((_, i) => {
    let [sum, weight] = [0, 0];
    for (let k = -width; k <= width; k += 1) {
      const w = Math.cos((k / (width + 1)) * (Math.PI / 2)) ** 2;
      sum += read(i + k) * w;
      weight += w;
    }
    return sum / weight;
  });
}

/** A view of the product, in degrees: laid over (0 stands, 90 lies with its top to the left), turned, tipped, spun. */
interface Pose {
  roll: number;
  yaw: number;
  pitch: number;
  spin: number;
}
const poses: Record<"wide" | "tall", { together: Pose; apart: Pose }> = {
  wide: { together: { roll: 0, yaw: 0, pitch: 13, spin: -28 }, apart: { roll: 90, yaw: 24, pitch: 13, spin: -40 } },
  tall: { together: { roll: 0, yaw: 0, pitch: 13, spin: -140 }, apart: { roll: 0, yaw: 0, pitch: 20, spin: -130 } },
};

/* ---- The 3D stage ---- */

/** How far away the camera stands, in lengths of the product taken apart: far enough for calm, true proportions. */
const distance = 4.2;
/** Clear space kept round the product inside its box, as shares of its own size (the floor's shadow needs the most). */
const margin = { x: 0.02, top: 0.02, bottom: 0.05 };

interface Spot {
  /** Where the line to the name starts, in the canvas's pixels. */
  x: number;
  y: number;
  /** How far to either side the line may start and still plainly belong to the piece. */
  slack: number;
  clear: boolean;
}

interface Stage {
  choose: (index: number, still: boolean) => void;
  pick: (x: number, y: number) => number;
  setVisible: (visible: boolean) => void;
  refit: () => void;
  dispose: () => void;
}

async function createStage(
  host: HTMLElement,
  boxes: { together: HTMLElement; apart: HTMLElement },
  model: Object3D,
  parts: ProductsTakenApartPart[],
  open: MotionValue<number>,
  isWide: () => boolean,
  events: { onFrame: (spots: Spot[], wide: boolean) => void; onFirstFrame: () => void; onLost: () => void },
): Promise<Stage> {
  // Named parts only, so the bundler keeps just what the stage uses.
  const {
    WebGLRenderer,
    Scene,
    PerspectiveCamera,
    OrthographicCamera,
    Group: Group3,
    Mesh: Mesh3,
    PlaneGeometry,
    SphereGeometry,
    MeshBasicMaterial,
    ShaderMaterial,
    WebGLRenderTarget,
    PMREMGenerator,
    DirectionalLight,
    Color,
    Vector2,
    Vector3,
    Quaternion,
    Raycaster,
    BackSide,
    DoubleSide,
    NoBlending,
    PCFShadowMap,
    NeutralToneMapping,
    SRGBColorSpace,
  } = await import("three");

  // A fresh canvas each time (StrictMode mounts twice; a canvas whose context was released can't be reused).
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 size-full opacity-0";
  canvas.setAttribute("aria-hidden", "true");
  // Throws without WebGL: the caller shows the poster of the pieces apart.
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(20, 1, 0.1, 10);
  /** Tipped towards us (the floor lies in it), then laid over and turned, then slid along its axis. */
  const world = new Group3();
  const laid = new Group3();
  const slide = new Group3();
  scene.add(world);
  world.add(laid);
  laid.add(slide);

  /* Sort the model into pieces, each in a group about its own middle, and take each one's outline as a cloud of points. */
  model.updateMatrixWorld(true);
  const v = new Vector3();
  const directions = Array.from({ length: 180 }, (_, i) => {
    const y = 1 - ((i + 0.5) / 180) * 2;
    const a = i * Math.PI * (3 - Math.sqrt(5));
    const r = Math.sqrt(1 - y * y);
    return new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  });
  const named = (names: string[]) => {
    const found: Object3D[] = [];
    model.traverse((node) => {
      const own = names.some((name) => node.name === name || (node.name.startsWith(`${name}_`) && /^\d+$/.test(node.name.slice(name.length + 1))));
      if (own && !found.some((parent) => isUnder(node, parent))) found.push(node);
    });
    return found;
  };
  const claimed = parts.map((part) => named(part.meshes));
  const pieces = parts.map((part, i) => {
    const group: Group = new Group3();
    const points: InstanceType<typeof Vector3>[] = [];
    const best = directions.map(() => ({ reach: -Infinity, at: new Vector3() }));
    let low = Infinity;
    let high = -Infinity;
    for (const node of claimed[i]) {
      node.traverse((child) => {
        const mesh = child as Mesh;
        if (!mesh.isMesh) return;
        const position = mesh.geometry.getAttribute("position");
        for (let k = 0; k < position.count; k += 1) {
          v.fromBufferAttribute(position, k).applyMatrix4(mesh.matrixWorld);
          low = Math.min(low, v.y);
          high = Math.max(high, v.y);
          for (let d = 0; d < directions.length; d += 1) {
            const reach = v.dot(directions[d]);
            if (reach > best[d].reach) {
              best[d].reach = reach;
              best[d].at.copy(v);
            }
          }
        }
      });
    }
    const middle = low > high ? 0 : (low + high) / 2;
    for (const { reach, at } of best) if (reach > -Infinity) points.push(at.clone().setY(at.y - middle));
    return { part, group, points, middle, forward: 0, tone: 1, toneUniform: { value: 1 } };
  });
  slide.add(model);
  pieces.forEach((piece, i) => {
    piece.group.position.y = piece.middle;
    slide.add(piece.group);
    slide.updateMatrixWorld(true);
    claimed[i].forEach((node) => piece.group.attach(node));
  });

  /*
   * Stepping a piece back in tone: it is drawn solid, then the finished picture lets the page through a little, so it is
   * paler on a light page and darker on a dark one. Materials are copied per piece, as pieces may share one.
   */
  const materials: Material[] = [];
  pieces.forEach((piece) => {
    const copies = new Map<Material, Material>();
    piece.group.traverse((node) => {
      const mesh = node as Mesh;
      if (!mesh.isMesh) return;
      const own = (material: Material) => {
        const known = copies.get(material);
        if (known) return known;
        const copy = material.clone();
        const before = material.onBeforeCompile;
        const key = material.customProgramCacheKey();
        copy.onBeforeCompile = (shader, gl) => {
          before.call(copy, shader, gl);
          shader.uniforms.pieceTone = piece.toneUniform;
          shader.fragmentShader = `uniform float pieceTone;\n${shader.fragmentShader}`.replace(
            "#include <dithering_fragment>",
            `#include <dithering_fragment>\n${material.transparent ? "gl_FragColor.a *= pieceTone;" : "gl_FragColor *= pieceTone;"}`,
          );
        };
        copy.customProgramCacheKey = () => `${key}-tone`;
        material.dispose();
        copies.set(material, copy);
        materials.push(copy);
        return copy;
      };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material);
      const clear = Array.isArray(mesh.material) ? mesh.material[0].transparent : mesh.material.transparent;
      mesh.castShadow = !clear;
      mesh.receiveShadow = !clear;
    });
  });

  const start = starts(parts);
  /** The axis' middle and length, whole and apart. */
  const extent = (amount: number) => {
    let [low, high] = [Infinity, -Infinity];
    for (const { points, middle, part } of pieces) {
      for (const p of points) {
        low = Math.min(low, p.y + middle + part.offset * amount);
        high = Math.max(high, p.y + middle + part.offset * amount);
      }
    }
    return { centre: (low + high) / 2, length: high - low };
  };
  const whole = extent(0);
  const spread = extent(1);
  const away = spread.length * distance;
  camera.position.z = away;
  camera.near = away - spread.length * 1.2;
  camera.far = away + spread.length * 1.5;

  /* Studio light: a dim room with a big soft card overhead, a tall strip each side and a dark gap between them, so metal
   * has something to show and every round edge has a bright side and a dark one. Plus one key light that casts shadows. */
  let environment: { texture: unknown; dispose: () => void } | null = null;
  const buildEnvironment = () => {
    const pmrem = new PMREMGenerator(renderer);
    const room = new Scene();
    const shell = new Mesh3(
      new SphereGeometry(10, 48, 24),
      new ShaderMaterial({
        side: BackSide,
        vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "varying vec3 vP; void main() { float h = normalize(vP).y; float s = h > 0.0 ? mix(0.13, 0.5, pow(h, 0.8)) : mix(0.13, 0.36, pow(-h, 0.7)); gl_FragColor = vec4(vec3(s) * vec3(1.0, 0.985, 0.96), 1.0); }",
      }),
    );
    room.add(shell);
    const plane = new PlaneGeometry(1, 1);
    const card = (x: number, y: number, z: number, w: number, h: number, power: number) => {
      const mesh = new Mesh3(plane, new MeshBasicMaterial({ color: new Color().setScalar(power), side: DoubleSide }));
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, 1);
      mesh.lookAt(0, 0, 0);
      room.add(mesh);
    };
    card(-1, 7, 3, 9, 3.6, 8);
    card(-7, 1.5, 3.4, 3, 9, 6.5);
    card(7, 1.4, 1.4, 1.8, 9, 6);
    card(-3.2, 2.6, 7.6, 3, 3, 2.2);
    card(0, 3, -8, 12, 2, 3);
    card(1, -7, 4, 9, 3, 1.4);
    const target = pmrem.fromScene(room, 0.012);
    environment = target;
    scene.environment = target.texture;
    room.traverse((node) => {
      const mesh = node as Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      (mesh.material as Material).dispose();
    });
    pmrem.dispose();
  };
  buildEnvironment();
  scene.environmentIntensity = 0.92;
  const key = new DirectionalLight(0xfffaf2, 1.5);
  key.position.set(-0.55, 1, 0.75).normalize().multiplyScalar(spread.length * 2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.0016;
  key.shadow.intensity = 0.75;
  const reach = spread.length * 0.62;
  Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: spread.length * 0.8, far: spread.length * 3.2 });
  scene.add(key);
  const rim = new DirectionalLight(0xffffff, 0.9);
  rim.position.set(0.7, 0.8, -1);
  scene.add(rim);

  /* The one shadow on the floor: the product seen from below, darker where it is nearer, blurred. Drawn with every frame,
   * so it is right at every point of the way. */
  const shadowSize = spread.length * 1.5;
  const shadowDepth = spread.length * 0.5;
  const shadowTargets = [0, 1].map(() => new WebGLRenderTarget(512, 256));
  const below = new OrthographicCamera(-shadowSize / 2, shadowSize / 2, shadowDepth / 2, -shadowDepth / 2, 0, whole.length);
  below.up.set(0, 0, -1);
  world.add(below);
  const nearness = new ShaderMaterial({
    side: DoubleSide,
    blending: NoBlending,
    uniforms: { tight: { value: whole.length * 0.05 }, wide: { value: whole.length * 0.36 } },
    vertexShader: "varying float vH; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vH = -p.z; gl_Position = projectionMatrix * p; }",
    fragmentShader:
      "uniform float tight; uniform float wide; varying float vH; void main() { float a = 0.5 * pow(clamp(1.0 - vH / tight, 0.0, 1.0), 1.6) + 0.34 * pow(clamp(1.0 - vH / wide, 0.0, 1.0), 1.5); gl_FragColor = vec4(a, a, a, 1.0); }",
  });
  const blur = new ShaderMaterial({
    blending: NoBlending,
    depthTest: false,
    uniforms: { map: { value: null }, step: { value: new Vector2() } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `uniform sampler2D map; uniform vec2 step; varying vec2 vUv;
      void main() {
        float s = texture2D(map, vUv).r * 0.2270270270;
        s += (texture2D(map, vUv + step * 1.3846153846).r + texture2D(map, vUv - step * 1.3846153846).r) * 0.3162162162;
        s += (texture2D(map, vUv + step * 3.2307692308).r + texture2D(map, vUv - step * 3.2307692308).r) * 0.0702702703;
        gl_FragColor = vec4(s, s, s, 1.0);
      }`,
  });
  const sheet = new Scene();
  const sheetMesh = new Mesh3(new PlaneGeometry(2, 2), blur);
  sheetMesh.frustumCulled = false;
  sheet.add(sheetMesh);
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const floor = new Mesh3(
    new PlaneGeometry(shadowSize, shadowDepth).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { map: { value: shadowTargets[0].texture } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      // Fades out before the plane's own edge.
      fragmentShader:
        "uniform sampler2D map; varying vec2 vUv; void main() { vec2 e = smoothstep(vec2(0.0), vec2(0.12), vUv) * smoothstep(vec2(0.0), vec2(0.12), 1.0 - vUv); gl_FragColor = vec4(0.0, 0.0, 0.0, texture2D(map, vec2(vUv.x, 1.0 - vUv.y)).r * e.x * e.y); }",
    }),
  );
  floor.renderOrder = -1;
  world.add(floor);
  const drawShadow = () => {
    const env = scene.environment;
    scene.environment = null;
    scene.overrideMaterial = nearness;
    floor.visible = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0x000000, 1);
    renderer.setRenderTarget(shadowTargets[0]);
    renderer.render(scene, below);
    scene.overrideMaterial = null;
    scene.environment = env;
    for (const spreadBy of [1, 1.8, 2.8]) {
      for (const [from, to, x, y] of [[0, 1, 1 / 512, 0], [1, 0, 0, 1 / 256]] as const) {
        blur.uniforms.map.value = shadowTargets[from].texture;
        blur.uniforms.step.value.set(x * spreadBy, y * spreadBy * 0.75);
        renderer.setRenderTarget(shadowTargets[to]);
        renderer.render(sheet, flat);
      }
    }
    renderer.setRenderTarget(null);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.autoUpdate = true;
    floor.visible = true;
  };

  /* ---- Framing. The camera never moves: the product turns in front of it, and the lens is shifted and zoomed so it sits
   * in its box. So it looks the same wherever the box is, and a poster fits exactly. ---- */

  const rad = Math.PI / 180;
  const [qa, qb, qc] = [new Quaternion(), new Quaternion(), new Quaternion()];
  const [axisX, axisY, axisZ] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
  /** Puts every piece in its place for `at` open and `t` of the way between the two views. */
  const place = (at: number, t: number, wide: boolean) => {
    const { together, apart } = poses[wide ? "wide" : "tall"];
    const of = (name: keyof Pose) => mix(together[name], apart[name], t) * rad;
    world.quaternion.setFromAxisAngle(axisX, of("pitch"));
    laid.quaternion
      .copy(qa.setFromAxisAngle(axisY, of("yaw")))
      .multiply(qb.setFromAxisAngle(axisZ, of("roll")))
      .multiply(qc.setFromAxisAngle(axisY, of("spin")));
    slide.position.y = -mix(whole.centre, spread.centre, t);
    // Towards us, whichever way it lies.
    qa.copy(world.quaternion).multiply(laid.quaternion).invert();
    v.set(0, 0.12, 1).applyQuaternion(qa).multiplyScalar(whole.length * 0.16);
    pieces.forEach((piece, i) => {
      const moved = travel(start[i], at);
      piece.group.position.set(0, piece.middle + piece.part.offset * moved, 0).addScaledVector(v, piece.forward);
      piece.group.rotation.y = (piece.part.twist ?? 0) * moved * rad;
      piece.group.scale.setScalar(1 + 0.1 * piece.forward);
    });
    world.updateMatrixWorld(true);
  };
  const seen = new Vector3();
  /** A piece's outline on a lens of size 1, centred. */
  const outline = (index: number) => {
    const { group, points } = pieces[index];
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const p of points) {
      seen.copy(p).applyMatrix4(group.matrixWorld);
      const [x, y] = [seen.x / (away - seen.z), -seen.y / (away - seen.z)];
      box.left = Math.min(box.left, x);
      box.right = Math.max(box.right, x);
      box.top = Math.min(box.top, y);
      box.bottom = Math.max(box.bottom, y);
    }
    return box;
  };
  /**
   * The lens for every point of the way, worked out once per size: the product fits the box between its two boxes, and
   * the way there is smoothed, so the lens glides however the pieces move. The two ends stay exact, for the posters.
   */
  const stops = 72;
  const lenses = { zoom: [1], x: [0], y: [0] };
  const fit = (wide: boolean) => {
    const held = pieces.map((piece) => piece.forward);
    pieces.forEach((piece) => (piece.forward = 0));
    const frame = host.getBoundingClientRect();
    const [a, b] = [boxes.together.getBoundingClientRect(), boxes.apart.getBoundingClientRect()];
    const spans: { x: number; y: number }[] = [];
    const sizes: number[] = [];
    for (let i = 0; i <= stops; i += 1) {
      const at = i / stops;
      const t = lay(at);
      place(at, t, wide);
      const all = pieces.map((_, k) => outline(k));
      const [left, right] = [Math.min(...all.map((o) => o.left)), Math.max(...all.map((o) => o.right))];
      const [top, bottom] = [Math.min(...all.map((o) => o.top)), Math.max(...all.map((o) => o.bottom))];
      const [w, h] = [right - left, bottom - top];
      sizes.push(Math.log(Math.min(mix(a.width, b.width, t) / (w * (1 + margin.x * 2)), mix(a.height, b.height, t) / (h * (1 + margin.top + margin.bottom)))));
      // The proportions a poster of either end needs (see the README).
      if (i === 0 || i === stops) boxes[i ? "apart" : "together"].dataset.aspect = ((w * (1 + margin.x * 2)) / (h * (1 + margin.top + margin.bottom))).toFixed(4);
      spans.push({ x: (left + right) / 2, y: (top + bottom) / 2 + (h * (margin.bottom - margin.top)) / 2 });
    }
    pieces.forEach((piece, i) => (piece.forward = held[i]));
    lenses.zoom = glide(sizes).map(Math.exp);
    lenses.x = glide(spans.map((span, i) => mix(a.left + a.width / 2, b.left + b.width / 2, lay(i / stops)) - frame.left - lenses.zoom[i] * span.x));
    lenses.y = glide(spans.map((span, i) => mix(a.top + a.height / 2, b.top + b.height / 2, lay(i / stops)) - frame.top - lenses.zoom[i] * span.y));
  };

  /* ---- Drawing on demand ---- */

  let visible = false;
  let pending = 0;
  let lost = false;
  let first = true;
  let compiled = false;
  let wide = isWide();
  let [width, height] = [0, 0];
  const lens = { x: 0, y: 0, zoom: 1 };

  const lowest = () => {
    let low = Infinity;
    // In the floor's own frame: undo the tip.
    qa.copy(world.quaternion).invert();
    for (const { group, points } of pieces) for (const p of points) low = Math.min(low, seen.copy(p).applyMatrix4(group.matrixWorld).applyQuaternion(qa).y);
    return low;
  };
  const draw = () => {
    pending = 0;
    if (!visible || lost || !compiled || !width) return;
    const at = clamp(open.get());
    const t = lay(at);
    place(at, t, wide);
    lens.zoom = between(lenses.zoom, at);
    lens.x = between(lenses.x, at);
    lens.y = between(lenses.y, at);
    const n = camera.near / lens.zoom;
    camera.projectionMatrix.makePerspective(-lens.x * n, (width - lens.x) * n, lens.y * n, -(height - lens.y) * n, camera.near, camera.far, camera.coordinateSystem);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    floor.position.y = lowest() - whole.length * 0.03 * t;
    below.position.set(0, floor.position.y, 0);
    below.quaternion.setFromAxisAngle(axisX, Math.PI / 2);
    pieces.forEach((piece) => (piece.toneUniform.value = piece.tone));
    drawShadow();
    renderer.render(scene, camera);
    events.onFrame(
      pieces.map((piece, i) => {
        const box = outline(i);
        // The line leaves from the axis: under the piece when it lies, beside it when it stands.
        seen.set(0, 0, 0).applyMatrix4(piece.group.matrixWorld);
        const [x, y] = [seen.x / (away - seen.z), -seen.y / (away - seen.z)];
        return {
          x: lens.x + lens.zoom * (wide ? x : box.right),
          y: lens.y + lens.zoom * (wide ? box.bottom : y),
          slack: Math.max(2, 0.2 * lens.zoom * (wide ? box.right - box.left : box.bottom - box.top)),
          clear: at >= clearFrom(start[i]) - 0.001,
        };
      }),
      wide,
    );
    if (first) {
      first = false;
      canvas.classList.remove("opacity-0");
      events.onFirstFrame();
    }
  };
  const requestDraw = () => {
    if (!pending) pending = requestAnimationFrame(draw);
  };
  const refit = () => {
    if (!host.clientWidth || !host.clientHeight) return;
    wide = isWide();
    [width, height] = [host.clientWidth, host.clientHeight];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    fit(wide);
    requestDraw();
  };
  const observer = new ResizeObserver(refit);
  observer.observe(host);
  refit();
  const unsubscribe = open.on("change", requestDraw);
  // Shaders are readied in the background, so the first frame doesn't hold the page up.
  void renderer.compileAsync(scene, camera).then(() => {
    compiled = true;
    requestDraw();
  });

  /* Choosing: one piece comes forward, the others step back in tone. */
  let choosing: AnimationPlaybackControls | null = null;
  const choose = (index: number, still: boolean) => {
    choosing?.stop();
    const from = pieces.map(({ forward, tone }) => ({ forward, tone }));
    const step = (t: number) => {
      pieces.forEach((piece, i) => {
        piece.forward = mix(from[i].forward, i === index ? 1 : 0, t);
        piece.tone = mix(from[i].tone, index < 0 || i === index ? 1 : 0.55, t);
      });
      requestDraw();
    };
    if (still) step(1);
    else choosing = animate(0, 1, { type: "spring", visualDuration: 0.32, bounce: 0, onUpdate: step });
  };

  const ray = new Raycaster();
  const pointer = new Vector2();
  const pick = (x: number, y: number) => {
    if (first || lost) return -1;
    pointer.set((x / width) * 2 - 1, 1 - (y / height) * 2);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(pieces.map((piece) => piece.group), true)[0]?.object;
    if (hit) return pieces.findIndex((piece) => isUnder(hit, piece.group));
    // Through the hole of a ring, or just beside a thin arm, still counts as the piece.
    const [lx, ly] = [(x - lens.x) / lens.zoom, (y - lens.y) / lens.zoom];
    return pieces.findIndex((_, i) => {
      const box = outline(i);
      return lx >= box.left && lx <= box.right && ly >= box.top && ly <= box.bottom;
    });
  };

  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    first = true;
    canvas.classList.add("opacity-0");
    events.onLost();
  };
  const onRestored = () => {
    lost = false;
    buildEnvironment();
    requestDraw();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  return {
    choose,
    pick,
    refit,
    setVisible: (next) => {
      visible = next;
      if (visible) requestDraw();
    },
    dispose: () => {
      choosing?.stop();
      if (pending) cancelAnimationFrame(pending);
      unsubscribe();
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      const textures = new Set<{ dispose: () => void }>();
      scene.traverse((node) => {
        const mesh = node as Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        for (const material of [mesh.material].flat()) {
          for (const value of Object.values(material)) if (value && typeof value === "object" && "isTexture" in value) textures.add(value as { dispose: () => void });
          material.dispose();
        }
      });
      textures.forEach((texture) => texture.dispose());
      shadowTargets.forEach((target) => target.dispose());
      sheetMesh.geometry.dispose();
      nearness.dispose();
      blur.dispose();
      environment?.dispose();
      key.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

function isUnder(node: Object3D, parent: Object3D) {
  for (let up: Object3D | null = node; up; up = up.parent) if (up === parent) return true;
  return false;
}

/* ---- The section ---- */

/** Pixels a finger or mouse travels before a press counts as a drag. */
const slop = 6;
/** Letting go this near an end settles on it. */
const near = 0.09;
/** What an arrow key moves, and Page Up / Page Down. */
const step = 0.1;
const page = 0.25;

const inWords = (percent: number, clear: number, total: number) =>
  percent === 0 ? "Together" : percent === 100 ? `Apart, ${total} pieces` : `${percent}% apart, ${clear} of ${total} pieces clear`;

type Status = "poster" | "ready" | "flat";

interface Hold {
  id: number;
  startX: number;
  startY: number;
  /** Where the handle was when it was pressed. */
  from: number;
  /** From the pointer to the handle's middle, when the handle itself was taken. */
  grip: number;
  live: boolean;
  moved: boolean;
}

export function ProductsTakenApart({
  eyebrow,
  heading,
  lead,
  actions,
  parts,
  model,
  posters,
  alt,
  ends = { together: "Together", apart: "Apart" },
  handleLabel = "Take it apart",
  valueText = inWords,
  tone = "default",
  className,
}: ProductsTakenApartProps) {
  const headingId = useId();
  const reduce = useReducedMotion();
  const [status, setStatus] = useState<Status>("poster");
  const [chosen, setChosen] = useState(-1);
  const [spoken, setSpoken] = useState("");

  const stageRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const togetherRef = useRef<HTMLDivElement>(null);
  const apartRef = useRef<HTMLDivElement>(null);
  const linesRef = useRef<SVGSVGElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const scaleRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const engine = useRef<Stage | null>(null);

  /** How far open it is: 0 together, 1 apart. */
  const open = useMotionValue(0);
  const going = useRef<AnimationPlaybackControls | null>(null);
  const catching = useRef<AnimationPlaybackControls | null>(null);
  /** Where a spring is heading, while one is. */
  const target = useRef<number | null>(null);
  const hold = useRef<Hold | null>(null);
  const touched = useRef(false);
  const chosenRef = useRef(-1);
  const reduceRef = useRef(reduce);
  reduceRef.current = reduce;

  const start = starts(parts);
  const markerX = useTransform(() => `translateX(${(clamp(open.get()) * 100).toFixed(3)}%)`);
  const passed = useTransform(() => `inset(0 ${(100 - clamp(open.get()) * 100).toFixed(3)}% 0 0)`);

  const wordsAt = (at: number) => {
    // Within half a percent of an end it is at that end.
    const percent = at >= 0.995 ? 100 : at <= 0.005 ? 0 : clamp(Math.round(at * 100), 1, 99);
    return valueText(percent, start.filter((from) => at >= clearFrom(from) - 0.001).length, parts.length);
  };

  /* The range input's value is written straight to it as the product opens (no React render per frame). */
  useEffect(() => {
    const write = () => {
      const input = inputRef.current;
      if (!input) return;
      input.value = String(Math.round(clamp(open.get()) * 100));
      input.setAttribute("aria-valuetext", wordsAt(open.get()));
      // Put back together over a chosen piece: it goes back in, so it is let go.
      const held = chosenRef.current;
      if (held >= 0 && target.current === null && open.get() < clearFrom(start[held]) - 0.08) choose(-1);
    };
    write();
    return open.on("change", write);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, parts, status]);

  /** Draws the lines to the names, and lights each name as its piece comes clear. */
  function onFrame(spots: Spot[], wide: boolean) {
    const [host, lines, list] = [hostRef.current, linesRef.current, listRef.current];
    if (!host || !lines || !list) return;
    // Everything is measured before anything is changed.
    const [from, to] = [host.getBoundingClientRect(), lines.getBoundingClientRect()];
    const boxes = Array.from(list.children, (item) => item.getBoundingClientRect());
    // Browsers paint a hairline on whole device pixels, so the lines that run on into them do too: no step at the join.
    const dots = window.devicePixelRatio || 1;
    const snap = (value: number) => Math.round(value * dots) / dots;
    const hairline = Math.max(1, Math.floor(dots)) / dots;
    spots.forEach((spot, i) => {
      const item = list.children[i];
      const line = lines.children[i] as SVGPathElement | undefined;
      if (!item || !line) return;
      item.toggleAttribute("data-clear", spot.clear);
      line.toggleAttribute("data-clear", spot.clear);
      // From just off the piece to the end of the name's own hairline: down the page (wide), or across it.
      const [px, py] = [spot.x + from.left - to.left + (wide ? 0 : 8), spot.y + from.top - to.top + (wide ? 10 : 0)];
      const [nx, ny] = [snap(boxes[i].left) - snap(to.left) + (wide ? hairline / 2 : 0), snap(boxes[i].top) - snap(to.top) + (wide ? 0 : hairline / 2)];
      const [run, off] = wide ? [ny - py, nx - px] : [nx - px, ny - py];
      const bend = Math.abs(off) <= spot.slack ? 0 : Math.abs(off);
      const drawn = run > bend + 4;
      line.style.visibility = drawn ? "visible" : "hidden";
      line.style.strokeWidth = `${hairline}px`;
      if (!drawn) return;
      // Straight when the name lies under (or beside) the piece's middle; otherwise one 45° bend, near the name.
      const straight = Math.max(2, run - bend - 12);
      line.setAttribute(
        "d",
        bend === 0
          ? `M${nx - (wide ? 0 : run)} ${ny - (wide ? run : 0)}L${nx} ${ny}`
          : wide
            ? `M${px} ${py}v${straight}l${off} ${bend}L${nx} ${ny}`
            : `M${px} ${py}h${straight}l${bend} ${off}L${nx} ${ny}`,
      );
    });
  }
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;

  /* Load three and the model when the section is near the screen; draw only while it's on screen. */
  useEffect(() => {
    const [stage, host, together, apart] = [stageRef.current, hostRef.current, togetherRef.current, apartRef.current];
    if (!stage || !host || !together || !apart) return;
    let cancelled = false;
    let started = false;
    let onScreen = false;
    const load = async () => {
      started = true;
      try {
        const object = await model();
        if (cancelled) return;
        const created = await createStage(host, { together, apart }, object, parts, open, () => window.matchMedia("(min-width: 1024px)").matches, {
          onFrame: (spots, wide) => onFrameRef.current(spots, wide),
          onFirstFrame: () => !cancelled && setStatus("ready"),
          onLost: () => !cancelled && setStatus("poster"),
        });
        if (cancelled) return created.dispose();
        engine.current = created;
        created.choose(chosenRef.current, true);
        created.setVisible(onScreen);
      } catch {
        // No WebGL, or the model failed: the poster of the pieces apart, over the list.
        if (!cancelled) setStatus("flat");
      }
    };
    const nearby = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && !started && void load(), { rootMargin: "60% 0px" });
    const seen = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      engine.current?.setVisible(onScreen);
    });
    nearby.observe(stage);
    seen.observe(host);
    return () => {
      cancelled = true;
      nearby.disconnect();
      seen.disconnect();
      engine.current?.dispose();
      engine.current = null;
    };
    // The model loader is read once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---- Moving it ---- */

  function go(to: number, { velocity = 0, quick = false } = {}) {
    const at = clamp(to);
    touched.current = true;
    going.current?.stop();
    catching.current?.stop();
    if (reduceRef.current || Math.abs(open.get() - at) < 0.0005) {
      target.current = null;
      open.jump(at);
      return;
    }
    target.current = at;
    going.current = animate(open, at, {
      type: "spring",
      visualDuration: quick ? 0.22 : 0.3 + 0.6 * Math.abs(at - open.get()),
      bounce: 0,
      velocity,
      restDelta: 0.001,
      onComplete: () => {
        target.current = null;
      },
    });
  }

  function choose(index: number) {
    const next = index === chosenRef.current ? -1 : index;
    chosenRef.current = next;
    setChosen(next);
    setSpoken(next < 0 ? "" : `${parts[next].name}. ${parts[next].text}`);
    engine.current?.choose(next, !!reduceRef.current);
    // Still shut: open it just enough to show the piece.
    if (next >= 0 && (target.current ?? open.get()) < clearFrom(start[next])) go(clearFrom(start[next]) + share * 0.12);
  }

  /** From a press away from the handle, it catches the hand up instead of jumping. */
  const behind = useRef(0);
  const wanted = useRef(0);
  function follow(at: number) {
    wanted.current = at;
    open.set(clamp(at + behind.current));
  }
  const under = (clientX: number) => {
    const box = scaleRef.current!.getBoundingClientRect();
    return clamp((clientX - box.left) / box.width);
  };
  /** The handle takes the focus when pressed, so the arrow keys carry on from there; the ring waits for a key. */
  function focusHandle() {
    inputRef.current?.setAttribute("data-pressed", "");
    inputRef.current?.focus({ preventScroll: true });
  }
  function take(held: Hold, clientX: number) {
    held.live = true;
    touched.current = true;
    going.current?.stop();
    catching.current?.stop();
    target.current = null;
    focusHandle();
    const at = under(clientX + held.grip);
    behind.current = open.get() - at;
    if (reduceRef.current || Math.abs(behind.current) < 0.01) behind.current = 0;
    else {
      catching.current = animate(behind.current, 0, {
        type: "spring",
        visualDuration: 0.25,
        bounce: 0,
        onUpdate: (value) => {
          behind.current = value;
          follow(wanted.current);
        },
      });
    }
    follow(at);
  }
  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const box = scaleRef.current!.getBoundingClientRect();
    const toHandle = box.left + clamp(open.get()) * box.width - event.clientX;
    const held: Hold = { id: event.pointerId, startX: event.clientX, startY: event.clientY, from: open.get(), grip: Math.abs(toHandle) <= 26 ? toHandle : 0, live: false, moved: false };
    hold.current = held;
    // With a mouse the press itself takes hold. A finger may be about to scroll, so wait to see which way it goes.
    if (event.pointerType === "touch") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
    take(held, event.clientX);
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const held = hold.current;
    if (!held || held.id !== event.pointerId) return;
    const [dx, dy] = [event.clientX - held.startX, event.clientY - held.startY];
    if (!held.live) {
      if (Math.abs(dx) < slop || Math.abs(dx) <= Math.abs(dy)) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      // Start from here, so the first few pixels don't arrive all at once.
      held.grip = held.grip ? held.grip - dx : 0;
      held.moved = true;
      take(held, event.clientX);
      return;
    }
    if (Math.abs(dx) >= 2) held.moved = true;
    if (held.moved) follow(under(event.clientX + held.grip));
  }
  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const held = hold.current;
    if (!held || held.id !== event.pointerId) return;
    hold.current = null;
    touched.current = true;
    if (!held.live) {
      // A tap: go where it was pressed.
      focusHandle();
      if (!held.grip) go(settle(under(event.clientX)));
      return;
    }
    if (!held.moved && held.grip) return;
    // Letting go near an end, or on the way to it, settles there. Anywhere else it stays where it was left.
    const velocity = held.moved ? open.getVelocity() : 0;
    const heading = clamp(wanted.current + clamp(velocity * 0.1, -0.25, 0.25));
    const end = settle(heading);
    if (end === 0 || end === 1) go(end, { velocity });
  }
  const settle = (at: number) => (at <= near ? 0 : at >= 1 - near ? 1 : at);
  function onPointerCancel(event: PointerEvent<HTMLDivElement>) {
    if (hold.current?.id === event.pointerId) hold.current = null;
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    event.currentTarget.removeAttribute("data-pressed");
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const now = target.current ?? open.get();
    const by = (amount: number) => Math.round((now + amount) / 0.05) * 0.05;
    const to: Record<string, number> = {
      ArrowRight: by(step),
      ArrowUp: by(step),
      ArrowLeft: by(-step),
      ArrowDown: by(-step),
      PageUp: by(page),
      PageDown: by(-page),
      Home: 0,
      End: 1,
    };
    if (!(event.key in to)) return;
    event.preventDefault();
    go(to[event.key], { quick: event.key !== "Home" && event.key !== "End" });
  }

  /* ---- Pressing the pieces themselves. Swipes still scroll the page: only a press that stays put counts. ---- */

  const press = useRef<{ x: number; y: number } | null>(null);
  const looking = useRef(0);
  const pieceUnder = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return engine.current?.pick(event.clientX - box.left, event.clientY - box.top) ?? -1;
  };
  function onPicturePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || event.buttons || event.timeStamp - looking.current < 40) return;
    looking.current = event.timeStamp;
    event.currentTarget.style.cursor = pieceUnder(event) >= 0 ? "pointer" : "";
  }
  function onPicturePointerUp(event: PointerEvent<HTMLDivElement>) {
    const from = press.current;
    press.current = null;
    if (!from || Math.hypot(event.clientX - from.x, event.clientY - from.y) > slop) return;
    const index = pieceUnder(event);
    if (index >= 0) choose(index);
    else if (chosenRef.current >= 0) choose(-1);
  }

  // One small opening the first time it is seen, with the handle: it shows what the handle does.
  useEffect(() => {
    const strip = scaleRef.current;
    if (status !== "ready" || !strip) return;
    let hint: AnimationPlaybackControls | null = null;
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seen.disconnect();
        if (reduceRef.current || touched.current || open.get() > 0) return;
        hint = animate(open, [0, 0.07, 0], { duration: 1.1, delay: 0.35, times: [0, 0.42, 1], ease: ["easeOut", "easeInOut"] });
        going.current = hint;
      },
      { threshold: 1 },
    );
    seen.observe(strip);
    return () => {
      seen.disconnect();
      hint?.stop();
      if (!touched.current) open.jump(0);
    };
  }, [status, open]);
  useEffect(
    () => () => {
      going.current?.stop();
      catching.current?.stop();
    },
    [],
  );

  const flat = status === "flat";

  return (
    <div className={cn("relative w-full overflow-x-clip", className)} data-pattern="products-taken-apart" data-status={status}>
      <noscript>
        <style>{plainStyles}</style>
      </noscript>
      {/* WMDS Band: full width, the page grid inside, Band `md` spacing (48 top and bottom; Spacing S8). */}
      <Band tone={tone} aria-labelledby={headingId}>
        <div ref={stageRef} className={stageClasses} data-slot="stage">
          <div className={introClasses}>
            {eyebrow != null ? (
              // Tight to the heading (12px, Eyebrow E5).
              <p className="mb-3 type-eyebrow text-muted" data-slot="eyebrow" data-slot-optional="">
                {eyebrow}
              </p>
            ) : null}
            <h2 id={headingId} className={headingClasses} data-slot="heading">
              {heading}
            </h2>
            {lead != null ? (
              <p className="mt-3 max-w-[30em] text-pretty type-large text-fg" data-slot="lead" data-slot-optional="">
                {lead}
              </p>
            ) : null}
            {actions != null ? (
              <div className="mt-6 flex flex-wrap gap-3" data-slot="actions" data-slot-optional="">
                {actions}
              </div>
            ) : null}
          </div>

          <div className={areaClasses} data-slot="picture">
            <div role="img" aria-label={alt} className="contents">
              <div ref={togetherRef} className={togetherClasses}>
                <Poster which="together" posters={posters} className={status === "poster" ? "block" : "hidden"} />
              </div>
              <div ref={apartRef} className={apartClasses}>
                <Poster which="apart" posters={posters} className={flat ? "block" : "hidden"} />
              </div>
              {/* The canvas is put in here. Pressing a piece is a shortcut: the list has a button for each. */}
              <div
                ref={hostRef}
                className={hostClasses}
                data-ready={status === "ready" ? "" : undefined}
                onPointerDown={(event) => {
                  press.current = event.isPrimary && event.button === 0 ? { x: event.clientX, y: event.clientY } : null;
                }}
                onPointerMove={onPicturePointerMove}
                onPointerUp={onPicturePointerUp}
                onPointerCancel={() => {
                  press.current = null;
                }}
              />
            </div>
            <svg ref={linesRef} aria-hidden="true" className={linesClasses}>
              {parts.map((part) => (
                <path key={part.id} className={lineClasses} fill="none" stroke="currentColor" strokeOpacity={0.6} pathLength={1} strokeDasharray="1 1" />
              ))}
            </svg>
          </div>

          {/* role: Safari drops a list with no bullets from the accessibility tree otherwise. */}
          <ol
            ref={listRef}
            role="list"
            className={listClasses}
            data-slot="parts"
            data-chosen={chosen >= 0 ? "" : undefined}
            onKeyDown={(event) => {
              if (event.key === "Escape" && chosenRef.current >= 0) choose(-1);
            }}
          >
            {parts.map((part, i) => (
              <li key={part.id} className={itemClasses} data-on={chosen === i ? "" : undefined} data-clear={flat ? "" : undefined}>
                {/* WMDS-GAP: no button in the look of plain text. The whole item takes the press. */}
                <button type="button" className={nameClasses} aria-pressed={flat ? undefined : chosen === i} disabled={flat} onClick={() => choose(i)}>
                  {part.name}
                </button>
                <span className={textClasses}>{part.text}</span>
              </li>
            ))}
          </ol>

          <div className={cn(trackClasses, flat && "hidden")} data-slot="track">
            <Button role="ghost" size="lg" className="-ml-7 shrink-0" onClick={() => go(0)}>
              {ends.together}
            </Button>
            <div className={stripClasses} data-slot="handle" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel}>
              <div ref={scaleRef} className="relative h-full">
                <span aria-hidden="true" className={cn(dotsClasses, "text-[color-mix(in_srgb,var(--color-text-primary)_50%,transparent)]")} />
                <motion.span aria-hidden="true" className={cn(dotsClasses, "text-fg")} style={{ clipPath: passed }} />
                <motion.span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ transform: markerX }}>
                  <span className={markerClasses}>
                    <svg viewBox="0 0 24 12" fill="none" className="h-auto w-[1.375rem]">
                      <path d="M6 1 1 6l5 5M18 1l5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </motion.span>
                {/* WMDS-GAP: no Slider. A native range input, drawn over by the track. */}
                <input
                  ref={inputRef}
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  defaultValue={0}
                  aria-label={handleLabel}
                  aria-valuetext={wordsAt(0)}
                  className="pointer-events-none absolute inset-0 size-full opacity-0"
                  onKeyDown={onKeyDown}
                  onBlur={(event) => event.currentTarget.removeAttribute("data-pressed")}
                  onChange={(event) => go(Number(event.currentTarget.value) / 100, { quick: true })}
                />
              </div>
            </div>
            <Button role="ghost" size="lg" className="-mr-7 shrink-0" onClick={() => go(1)}>
              {ends.apart}
            </Button>
          </div>
          <p className="sr-only" aria-live="polite">
            {spoken}
          </p>
        </div>
      </Band>
    </div>
  );
}

/** One of the two pictures. It fills the box the 3D fits itself in, so the change to 3D moves nothing. */
function Poster({ which, posters, className }: { which: keyof ProductsTakenApartPosters; posters: ProductsTakenApartProps["posters"]; className: string }) {
  return (
    <picture data-poster={which} className={className}>
      <source media="(min-width: 1024px)" srcSet={posters.wide[which]} />
      <img src={posters.tall[which]} alt="" loading="lazy" decoding="async" draggable={false} className={posterClasses} />
    </picture>
  );
}
