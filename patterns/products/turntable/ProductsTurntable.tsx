/**
 * Products — Turntable: one to three products side by side, each standing in its own tall panel; drag one and it
 * turns in real 3D (and tilts a little), let go and it glides to rest; small swatches change its finish. Name, price,
 * finish and actions sit along the panel's foot (after Noho's products section; the finish swatches after Everyday).
 *
 * three.js draws, Motion moves. The turn and tilt are Motion values: a drag sets them, a release hands the speed to
 * a spring that carries it on and settles, the arrow keys and the two turn buttons spring them by steps. three only
 * renders a frame when one of them changes, when a finish fades or when the panel resizes; nothing runs while the
 * product sits still or is off screen. three (`three`, MIT) is imported dynamically when the section comes near the
 * screen, so it is never in the page's first bundle.
 *
 * Before the model has loaded, without WebGL and without JavaScript, the panel shows the chosen finish's `poster` (a
 * square render of the same model from the same angle), so the swap to 3D doesn't move anything. Without WebGL the
 * turn controls are left out and the swatches change the poster.
 *
 * Reduced motion: dragging and the keys still turn the product (the visitor asked for it) but without the glide or
 * springs, and a finish changes at once. The markup is the same either way.
 */
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { animate, motion, useMotionValue, useReducedMotion, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { Band, IconButton, cn, type BandTone } from "@thewhatmatters/wmds";
import type { Object3D } from "three";

/** How one named part of the model looks in a finish. Colours are the product's own (wood, paint, metal). */
export interface ProductsTurntablePart {
  /** A CSS hex colour, e.g. `"#c9a27a"`: multiplied with the part's texture when it has one (wood grain). */
  color: string;
  /** 0 (glossy) to 1 (matte). Left out, the model's own value stays. */
  roughness?: number;
  /** 0 (wood, paint) or 1 (metal). Left out, the model's own value stays. */
  metalness?: number;
}

export interface ProductsTurntableFinish {
  /** Stable id, e.g. `"smoked-oak"`. */
  id: string;
  /** The finish in words, shown beside the swatches and read out: "Smoked oak". */
  name: string;
  /** The swatch's fill: any CSS colour or background (a gradient for a two-tone finish). */
  swatch: string;
  /** A square picture of the product in this finish, from the panel's resting angle (WebP, about 1000px). */
  poster: string;
  /** Optional: the price in this finish, when it differs from the product's. */
  price?: ReactNode;
  /** The model's parts in this finish, by mesh (or material) name: `{ shell: { color: "#d8a03a" }, frame: { … } }`. */
  parts: Record<string, ProductsTurntablePart>;
}

export interface ProductsTurntableItem {
  /** The product's name, an `h3`. */
  name: string;
  /** The price line, e.g. "$340". A finish can override it. */
  price: ReactNode;
  /** One line describing the product, read with the 3D view's name: "Bent-ply dining chair on a solid ash frame". */
  description: string;
  /** Two to five finishes; the first is shown first. */
  finishes: ProductsTurntableFinish[];
  /**
   * Loads the 3D model: an async function returning a three `Object3D` in metres, standing on y = 0, with meshes
   * named by the parts the finishes colour. Build it in code or load a glTF (see the README). Called once the
   * section is near the screen. Leave it out for a poster-only panel.
   */
  model?: () => Promise<Object3D>;
  /** Slot: one or two WMDS `Button`s (`size="lg"`), e.g. Details and Buy. */
  actions: ReactNode;
  /** The panel's ground: `neutral` (default) or a WMDS chart colour (1–5) mixed into the page colour. */
  ground?: "neutral" | 1 | 2 | 3 | 4 | 5;
  /** The resting view: how far the product is turned (degrees, default -35: front and left side) and its size in the panel (default 1). */
  view?: { turn?: number; zoom?: number };
}

export interface ProductsTurntableProps {
  /** Optional: a short label above the heading. */
  eyebrow?: ReactNode;
  /** The section's heading, an `h2`. */
  heading: ReactNode;
  /** Optional: a sentence or two beside the heading. */
  intro?: ReactNode;
  /** One to three products: side by side from lg, stacked below. */
  products: ProductsTurntableItem[];
  /** The swatches' label. Default "Finish". */
  finishLabel?: string;
  /** The WMDS Band tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

const HEADER = "col-span-full lg:col-span-6";
const HEADING = "text-balance type-heading-1 text-fg";
const INTRO = "col-span-full mt-4 max-w-[40em] text-pretty type-lead text-fg lg:col-span-5 lg:col-start-8 lg:mt-0 lg:self-end";
const LIST = "col-span-full mt-10 grid grid-cols-1 gap-[var(--grid-gutter)] md:mt-16";
const LIST_COLS: Record<number, string> = { 1: "", 2: "lg:grid-cols-2", 3: "lg:grid-cols-3" };
/** A panel: from lg as tall as the screen allows (never past 56rem), the stage over its foot. */
const PANEL = "relative isolate flex flex-col overflow-clip rounded-[var(--radius-surface)] lg:h-[min(calc(100svh_-_8rem),50rem)] lg:min-h-[32rem]";
const GROUNDS: Record<NonNullable<ProductsTurntableItem["ground"]>, string> = {
  neutral: "bg-[color-mix(in_srgb,var(--color-text-primary)_9%,var(--color-background-body))]",
  1: "bg-[color-mix(in_srgb,var(--color-chart-categorical-1)_30%,var(--color-background-body))]",
  2: "bg-[color-mix(in_srgb,var(--color-chart-categorical-2)_26%,var(--color-background-body))]",
  3: "bg-[color-mix(in_srgb,var(--color-chart-categorical-3)_26%,var(--color-background-body))]",
  4: "bg-[color-mix(in_srgb,var(--color-chart-categorical-4)_34%,var(--color-background-body))]",
  5: "bg-[color-mix(in_srgb,var(--color-chart-categorical-5)_26%,var(--color-background-body))]",
};
/** The stage: the product's frame (square on phones, 4:3 on tablets, the panel's height above the foot from lg), then a
 * row of its own for the turn buttons, so they never sit on the product. */
const STAGE = "flex w-full flex-col lg:min-h-0 lg:flex-1";
const FRAME = "relative aspect-square w-full md:aspect-[4/3] lg:aspect-auto lg:min-h-0 lg:flex-1";
const CONTROLS = "flex h-14 items-center justify-end gap-3 px-4 md:px-6";
const LAYER = "absolute inset-0 size-full";
/** The drag surface: page scroll stays vertical on touch (pan-y), so a finger on the product never traps the page. */
const SURFACE =
  "absolute inset-0 z-10 touch-pan-y select-none rounded-[var(--radius-surface)] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-focus-ring)] data-[ready]:cursor-grab data-[dragging]:cursor-grabbing";
const TURN_BUTTONS = "flex gap-2";
/** The foot: name and price, the finish choice and the actions on one line where they fit (from lg), wrapping below. */
const FOOT = "flex flex-wrap items-end justify-between gap-x-6 gap-y-4 px-6 pt-1 pb-6 md:px-8 md:pb-8 lg:px-6 lg:pb-6 xl:px-8";
const NAME = "type-label text-muted";
const PRICE = "mt-1 type-heading-3 text-fg tabular-nums";
const FINISH_LABEL = "type-label text-muted";
const ACTIONS = "flex flex-wrap gap-3";

/* ------------------------------------------------------------------------------------------------------------------ */
/* Words for the turn: what the slider reads out.                                                                     */
/* ------------------------------------------------------------------------------------------------------------------ */

const SIDES = ["Front", "Front right", "Right side", "Back right", "Back", "Back left", "Left side", "Front left"];
const normalise = (deg: number) => ((Math.round(deg) % 360) + 360) % 360;
/** "Back, turned 180 degrees". The turn is clockwise seen from above, from the front. */
function turnText(deg: number) {
  const d = normalise(deg);
  return `${SIDES[Math.round(d / 45) % 8]}, turned ${d} degrees`;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* The 3D stage: three draws on demand, reading the turn and tilt from Motion values.                                  */
/* ------------------------------------------------------------------------------------------------------------------ */

/** Camera: vertical field of view (degrees), and the tilt range: never below the floor, never upside down. */
const FOV = 26;
const TILT_REST = 20;
const TILT_MIN = 4;
const TILT_MAX = 55;

interface Stage {
  setFinish: (parts: Record<string, ProductsTurntablePart>, duration: number) => void;
  setVisible: (visible: boolean) => void;
  dispose: () => void;
}

async function createStage(
  host: HTMLElement,
  model: Object3D,
  turn: MotionValue<number>,
  tilt: MotionValue<number>,
  zoom: number,
  events: { onLost: () => void; onRestored: () => void; onFirstFrame: () => void },
): Promise<Stage> {
  // Named parts only, so the bundler keeps just what the stage uses.
  const {
    WebGLRenderer,
    Scene,
    PerspectiveCamera,
    OrthographicCamera,
    Group,
    Mesh,
    PlaneGeometry,
    SphereGeometry,
    MeshBasicMaterial,
    ShaderMaterial,
    ShadowMaterial,
    VSMShadowMap,
    WebGLRenderTarget,
    DataTexture,
    PMREMGenerator,
    DirectionalLight,
    HemisphereLight,
    Color,
    Vector3,
    BackSide,
    DoubleSide,
    NoBlending,
    NeutralToneMapping,
    SRGBColorSpace,
    LinearFilter,
    BufferAttribute,
  } = await import("three");

  // A fresh canvas each time (StrictMode mounts twice; a canvas whose context was released can't be reused).
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 size-full opacity-0 transition-opacity duration-200";
  canvas.setAttribute("aria-hidden", "true");
  // Throws without WebGL: the caller keeps the poster.
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  // A transparent canvas, so the panel's own ground shows through (a clear colour would be sRGB-converted and miss).
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.01, 30);
  const turntable = new Group();
  scene.add(turntable);

  /* Stand the model on the floor, centred, and measure it so it fits a square frame at every turn. */
  const holder = new Group();
  holder.add(model);
  turntable.add(holder);
  holder.updateMatrixWorld(true);
  let minY = Infinity;
  let maxY = -Infinity;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  const v = new Vector3();
  model.traverse((node) => {
    const mesh = node as InstanceType<typeof Mesh>;
    if (!mesh.isMesh) return;
    const position = mesh.geometry.getAttribute("position");
    for (let i = 0; i < position.count; i += 1) {
      v.fromBufferAttribute(position as InstanceType<typeof BufferAttribute>, i).applyMatrix4(mesh.matrixWorld);
      minY = Math.min(minY, v.y);
      maxY = Math.max(maxY, v.y);
      minX = Math.min(minX, v.x);
      maxX = Math.max(maxX, v.x);
      minZ = Math.min(minZ, v.z);
      maxZ = Math.max(maxZ, v.z);
    }
  });
  holder.position.set(-(minX + maxX) / 2, -minY, -(minZ + maxZ) / 2);
  holder.updateMatrixWorld(true);
  let reach = 0;
  model.traverse((node) => {
    const mesh = node as InstanceType<typeof Mesh>;
    if (!mesh.isMesh) return;
    const position = mesh.geometry.getAttribute("position");
    for (let i = 0; i < position.count; i += 1) {
      v.fromBufferAttribute(position as InstanceType<typeof BufferAttribute>, i).applyMatrix4(mesh.matrixWorld);
      reach = Math.max(reach, Math.hypot(v.x, v.z));
    }
  });
  const height = maxY - minY;
  const half = (Math.max(reach, height / 2) * 1.2) / zoom;
  const target = new Vector3(0, height * 0.5, 0);
  const distance = half / Math.tan((FOV * Math.PI) / 360) + reach * 0.6;

  /* Soft studio light: an environment of a grey room with round softboxes, blurred, plus one gentle key light. */
  let pmrem = new PMREMGenerator(renderer);
  // After a lost context the old GPU objects are gone: drop them rather than delete them (WebKit warns on delete).
  let restoring = false;
  let environment: ReturnType<typeof pmrem.fromScene> | null = null;
  const buildEnvironment = () => {
    const room = new Scene();
    const sphere = new SphereGeometry(10, 48, 24);
    const colours = new Float32Array(sphere.getAttribute("position").count * 3);
    const p = sphere.getAttribute("position");
    for (let i = 0; i < p.count; i += 1) {
      const h = p.getY(i) / 10;
      const shade = h > 0 ? 0.62 + 0.38 * h : 0.62 + 0.45 * h;
      colours.set([shade, shade, shade], i * 3);
    }
    sphere.setAttribute("color", new BufferAttribute(colours, 3));
    const walls = new MeshBasicMaterial({ vertexColors: true, side: BackSide });
    room.add(new Mesh(sphere, walls));
    const box = new SphereGeometry(1, 32, 16);
    const softbox = (x: number, y: number, z: number, size: number, power: number) => {
      const light = new Mesh(box, new MeshBasicMaterial({ color: new Color().setScalar(power) }));
      light.position.set(x, y, z);
      light.scale.setScalar(size);
      room.add(light);
    };
    softbox(-5, 6, 5, 2.6, 4.5);
    softbox(6.5, 3, 3.5, 2.2, 2.2);
    softbox(0, 5, -7, 2.4, 2.6);
    if (!restoring) environment?.dispose();
    environment = pmrem.fromScene(room, 0.045);
    scene.environment = environment.texture;
    room.traverse((node) => {
      const mesh = node as InstanceType<typeof Mesh>;
      if (!mesh.isMesh) return;
      (mesh.material as InstanceType<typeof MeshBasicMaterial>).dispose();
    });
    sphere.dispose();
    box.dispose();
  };
  buildEnvironment();
  scene.environmentIntensity = 0.55;
  // The key light, up and to the front left, casts a soft shadow on the product itself and back-right across the floor.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;
  const key = new DirectionalLight(0xffffff, 1.7);
  key.position.set(-2, 3.2, 2.2).normalize().multiplyScalar(height * 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 10;
  key.shadow.blurSamples = 16;
  key.shadow.bias = -0.0006;
  const box = Math.max(reach, height) * 1.4;
  Object.assign(key.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: 0.01, far: height * 8 });
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key);
  // A low fill from the front right keeps each finish's own hue in shade, a rim from behind gives every round leg a
  // lit edge against the ground, and a faint sky-and-floor light lifts the undersides. None casts a shadow.
  const fill = new DirectionalLight(0xffffff, 0.55);
  fill.position.set(2.6, 1.1, 1.6);
  scene.add(fill);
  const rim = new DirectionalLight(0xffffff, 1.0);
  rim.position.set(1.2, 2.2, -3);
  scene.add(rim);
  const bounce = new HemisphereLight(0xffffff, 0xd8d2c8, 0.45);
  scene.add(bounce);
  model.traverse((node) => {
    node.castShadow = true;
    node.receiveShadow = true;
  });
  const floor = new Mesh(new PlaneGeometry(reach * 8, reach * 8).rotateX(-Math.PI / 2), new ShadowMaterial({ opacity: 0.13, depthWrite: false }));
  floor.receiveShadow = true;
  floor.renderOrder = -2;
  scene.add(floor);

  /*
   * Contact shadow: look up at the model from the floor, keep how close each point is to the floor (closer is
   * darker), blur it, and lay it under the model. Baked once into an ordinary texture; it turns with the product.
   */
  const shadowSize = reach * 2.6;
  const bakeShadow = (falloff: number, passes: number) => {
    const res = 256;
    const targets = [new WebGLRenderTarget(res, res), new WebGLRenderTarget(res, res)];
    const look = new OrthographicCamera(-shadowSize / 2, shadowSize / 2, shadowSize / 2, -shadowSize / 2, 0, falloff);
    look.position.set(0, 0, 0);
    look.up.set(0, 0, 1);
    look.lookAt(0, 1, 0);
    const depth = new ShaderMaterial({
      side: DoubleSide,
      blending: NoBlending,
      uniforms: { falloff: { value: falloff } },
      vertexShader: "varying float vY; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: "uniform float falloff; varying float vY; void main() { float a = pow(clamp(1.0 - vY / falloff, 0.0, 1.0), 2.2); gl_FragColor = vec4(a, a, a, 1.0); }",
    });
    const blur = new ShaderMaterial({
      blending: NoBlending,
      depthTest: false,
      uniforms: { map: { value: null }, step: { value: [0, 0] } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `uniform sampler2D map; uniform vec2 step; varying vec2 vUv;
        void main() {
          float s = texture2D(map, vUv).r * 0.2270270270;
          s += texture2D(map, vUv + step * 1.3846153846).r * 0.3162162162;
          s += texture2D(map, vUv - step * 1.3846153846).r * 0.3162162162;
          s += texture2D(map, vUv + step * 3.2307692308).r * 0.0702702703;
          s += texture2D(map, vUv - step * 3.2307692308).r * 0.0702702703;
          gl_FragColor = vec4(s, s, s, 1.0);
        }`,
    });
    const quadScene = new Scene();
    const quadGeometry = new PlaneGeometry(2, 2);
    const quad = new Mesh(quadGeometry, blur);
    quad.frustumCulled = false;
    quadScene.add(quad);
    const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const previousClear = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 1);
    scene.overrideMaterial = depth;
    // Only the model: the floor and any laid shadow stay out of the picture.
    const hidden = scene.children.filter((child) => child !== turntable && child.visible);
    hidden.forEach((child) => (child.visible = false));
    const env = scene.environment;
    scene.environment = null;
    renderer.setRenderTarget(targets[0]);
    renderer.clear();
    renderer.render(scene, look);
    scene.overrideMaterial = null;
    scene.environment = env;
    hidden.forEach((child) => (child.visible = true));
    for (let i = 0; i < passes; i += 1) {
      const spread = (1 + i * 0.6) / res;
      blur.uniforms.map.value = targets[0].texture;
      blur.uniforms.step.value = [spread, 0];
      renderer.setRenderTarget(targets[1]);
      renderer.render(quadScene, flat);
      blur.uniforms.map.value = targets[1].texture;
      blur.uniforms.step.value = [0, spread];
      renderer.setRenderTarget(targets[0]);
      renderer.render(quadScene, flat);
    }
    const pixels = new Uint8Array(res * res * 4);
    renderer.readRenderTargetPixels(targets[0], 0, 0, res, res, pixels);
    renderer.setRenderTarget(null);
    renderer.setClearColor(0x000000, previousClear);
    targets.forEach((t) => t.dispose());
    depth.dispose();
    blur.dispose();
    quadGeometry.dispose();
    // Shade lives in green, which is what an alpha map reads.
    for (let i = 0; i < pixels.length; i += 4) pixels[i + 3] = 255;
    const texture = new DataTexture(pixels, res, res);
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearFilter;
    texture.needsUpdate = true;
    return texture;
  };
  const shadowGeometry = new PlaneGeometry(shadowSize, shadowSize);
  shadowGeometry.rotateX(-Math.PI / 2);
  // The bake looked up from below, so its picture is mirrored front to back: flip the plane's v.
  const shadowUv = shadowGeometry.getAttribute("uv");
  for (let i = 0; i < shadowUv.count; i += 1) shadowUv.setY(i, 1 - shadowUv.getY(i));
  const shadows: InstanceType<typeof Mesh>[] = [];
  const layShadows = () => {
    for (const s of shadows) {
      turntable.remove(s);
      const material = s.material as InstanceType<typeof MeshBasicMaterial>;
      if (!restoring) {
        material.alphaMap?.dispose();
        material.dispose();
      }
    }
    shadows.length = 0;
    const layers: [number, number, number][] = [
      // falloff (m), blur passes, strength
      [height * 0.07, 2, 0.62],
      [height * 0.6, 7, 0.34],
    ];
    // Bake every layer before laying any, so no layer sees another.
    const maps = layers.map(([falloff, passes]) => bakeShadow(falloff, passes));
    layers.forEach(([, , strength], i) => {
      const material = new MeshBasicMaterial({ color: 0x000000, alphaMap: maps[i], transparent: true, opacity: strength, depthWrite: false });
      const plane = new Mesh(shadowGeometry, material);
      plane.position.y = 0.0004 * (i + 1);
      plane.renderOrder = -1;
      turntable.add(plane);
      shadows.push(plane);
    });
  };
  layShadows();

  /*
   * Finishes: tween each named part's materials toward the finish. A part is every mesh with that name, or that name
   * plus three's "_1", "_2" (GLTFLoader makes repeated names unique that way), or whose material has that name.
   */
  type Standard = { color: InstanceType<typeof Color>; roughness?: number; metalness?: number; name: string };
  const surfaces: { mesh: string; material: Standard }[] = [];
  model.traverse((node) => {
    const mesh = node as InstanceType<typeof Mesh>;
    if (!mesh.isMesh) return;
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of list) if ("color" in material) surfaces.push({ mesh: mesh.name, material: material as unknown as Standard });
  });
  const partOf = (name: string) => {
    const found = new Set<Standard>();
    for (const { mesh, material } of surfaces) {
      if (mesh === name || (mesh.startsWith(`${name}_`) && /^\d+$/.test(mesh.slice(name.length + 1))) || material.name === name) found.add(material);
    }
    return found;
  };
  let fade: AnimationPlaybackControls | null = null;
  const setFinish = (parts: Record<string, ProductsTurntablePart>, duration: number) => {
    fade?.stop();
    const tweens: { m: Standard; from: [InstanceType<typeof Color>, number | undefined, number | undefined]; to: [InstanceType<typeof Color>, number | undefined, number | undefined] }[] = [];
    for (const [name, look] of Object.entries(parts)) {
      for (const m of partOf(name)) {
        tweens.push({
          m,
          from: [m.color.clone(), m.roughness, m.metalness],
          to: [new Color(look.color), look.roughness ?? m.roughness, look.metalness ?? m.metalness],
        });
      }
    }
    const step = (t: number) => {
      for (const { m, from, to } of tweens) {
        m.color.lerpColors(from[0], to[0], t);
        if (from[1] !== undefined && to[1] !== undefined) m.roughness = from[1] + (to[1] - from[1]) * t;
        if (from[2] !== undefined && to[2] !== undefined) m.metalness = from[2] + (to[2] - from[2]) * t;
      }
      requestRender();
    };
    if (duration <= 0) step(1);
    else fade = animate(0, 1, { duration, ease: [0.23, 1, 0.32, 1], onUpdate: step });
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
    turntable.rotation.y = (turn.get() * Math.PI) / 180;
    const pitch = (tilt.get() * Math.PI) / 180;
    camera.position.set(0, Math.sin(pitch) * distance, Math.cos(pitch) * distance).add(target);
    camera.lookAt(target);
    renderer.render(scene, camera);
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
    const heightPx = host.clientHeight;
    if (!width || !heightPx) return;
    renderer.setSize(width, heightPx, false);
    const aspect = width / heightPx;
    // Fit the square frame inside the stage (contain), like the poster's object-fit.
    camera.fov = aspect >= 1 ? FOV : (2 * Math.atan(Math.tan((FOV * Math.PI) / 360) / aspect) * 180) / Math.PI;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    requestRender();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  const unsubscribe = [turn.on("change", requestRender), tilt.on("change", requestRender)];

  /* A lost context (the GPU reset, too many canvases): show the poster, and rebuild what lived on the GPU on return. */
  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    events.onLost();
  };
  const onRestored = () => {
    lost = false;
    restoring = true;
    pmrem = new PMREMGenerator(renderer);
    buildEnvironment();
    layShadows();
    restoring = false;
    first = true;
    canvas.classList.add("opacity-0");
    requestRender();
    events.onRestored();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  return {
    setFinish,
    setVisible: (next) => {
      visible = next;
      if (visible && dirty) requestRender();
    },
    dispose: () => {
      fade?.stop();
      if (pending) cancelAnimationFrame(pending);
      unsubscribe.forEach((off) => off());
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      const textures = new Set<{ dispose: () => void }>();
      scene.traverse((node) => {
        const mesh = node as InstanceType<typeof Mesh>;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const material of list) {
          for (const value of Object.values(material)) {
            if (value && typeof value === "object" && "isTexture" in value) textures.add(value as { dispose: () => void });
          }
          material.dispose();
        }
      });
      textures.forEach((t) => t.dispose());
      environment?.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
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

/** The "‹ ›" badge that follows a mouse pointer over the stage. Decoration: the words and buttons carry the hint. */
function DragBadge({ x, y, shown }: { x: MotionValue<number>; y: MotionValue<number>; shown: boolean }) {
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 z-10 flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-1.5 rounded-full bg-[var(--color-background-surface)] text-fg shadow-[var(--shadow-raised)]"
      style={{ x, y }}
      initial={false}
      animate={{ opacity: shown ? 1 : 0, scale: shown ? 1 : 0.6 }}
      transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
    >
      <svg viewBox="0 0 24 12" width="24" height="12" fill="none">
        <path d="M6 1 1 6l5 5M18 1l5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </motion.div>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* One product panel                                                                                                    */
/* ------------------------------------------------------------------------------------------------------------------ */

type Status = "poster" | "ready" | "flat";

function Panel({ product, finishLabel }: { product: ProductsTurntableItem; finishLabel: string }) {
  const id = useId();
  const reduce = useReducedMotion();
  const [finishId, setFinishId] = useState(product.finishes[0].id);
  const finish = product.finishes.find((f) => f.id === finishId) ?? product.finishes[0];
  const [status, setStatus] = useState<Status>("poster");
  const [announcement, setAnnouncement] = useState("");
  const [dragging, setDragging] = useState(false);
  const [badge, setBadge] = useState(false);

  const rest = product.view?.turn ?? -35;
  const turn = useMotionValue(rest);
  const tilt = useMotionValue(TILT_REST);
  const badgeX = useMotionValue(0);
  const badgeY = useMotionValue(0);
  const restTilt = useRef(TILT_REST);
  const motionRef = useRef<AnimationPlaybackControls[]>([]);

  const stageRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const buttonsRef = useRef<HTMLDivElement>(null);
  const engine = useRef<Stage | null>(null);
  const finishRef = useRef(finish);
  finishRef.current = finish;
  const reduceRef = useRef(reduce);
  reduceRef.current = reduce;

  /* Load three and the model when the panel is near the screen; draw only while it's on screen. */
  useEffect(() => {
    const stage = stageRef.current;
    const host = hostRef.current;
    if (!stage || !host || !product.model) {
      setStatus("flat");
      return;
    }
    let cancelled = false;
    let started = false;
    const start = async () => {
      started = true;
      try {
        const object = await product.model!();
        if (cancelled) return;
        const created = await createStage(host, object, turn, tilt, product.view?.zoom ?? 1, {
          onLost: () => setStatus("poster"),
          onRestored: () => undefined,
          onFirstFrame: () => !cancelled && setStatus("ready"),
        });
        if (cancelled) {
          created.dispose();
          return;
        }
        engine.current = created;
        created.setFinish(finishRef.current.parts, 0);
        created.setVisible(onScreen);
      } catch {
        // No WebGL (or the model failed): the poster stays, the turn controls stay out, the swatches swap posters.
        if (!cancelled) setStatus("flat");
      }
    };
    let onScreen = false;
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
      engine.current?.dispose();
      engine.current = null;
    };
    // The model loader is read once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* The slider's value is written straight to the element as the product turns (no React render per frame). */
  useEffect(() => {
    const el = surfaceRef.current;
    if (!el) return;
    const write = () => {
      el.setAttribute("aria-valuenow", String(normalise(turn.get())));
      el.setAttribute("aria-valuetext", turnText(turn.get()));
    };
    write();
    return turn.on("change", write);
  }, [turn, status]);

  const stopMotion = () => {
    motionRef.current.forEach((c) => c.stop());
    motionRef.current = [];
  };
  const springTo = useCallback(
    (value: MotionValue<number>, to: number) => {
      if (reduceRef.current) {
        value.set(to);
        return;
      }
      motionRef.current.push(animate(value, to, { type: "spring", stiffness: 140, damping: 22, restDelta: 0.01 }));
    },
    [],
  );
  const turnBy = (delta: number) => {
    stopMotion();
    springTo(turn, Math.round((turn.get() + delta) / 15) * 15);
  };
  const tiltBy = (delta: number) => {
    stopMotion();
    restTilt.current = Math.min(TILT_MAX, Math.max(TILT_MIN, restTilt.current + delta));
    springTo(tilt, restTilt.current);
  };
  const reset = () => {
    stopMotion();
    restTilt.current = TILT_REST;
    // Back to the resting view by the shorter way round.
    const now = turn.get();
    const to = now + ((((rest - now) % 360) + 540) % 360) - 180;
    springTo(turn, to);
    springTo(tilt, TILT_REST);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, () => void> = {
      ArrowLeft: () => turnBy(-30),
      ArrowRight: () => turnBy(30),
      PageUp: () => turnBy(-90),
      PageDown: () => turnBy(90),
      ArrowUp: () => tiltBy(8),
      ArrowDown: () => tiltBy(-8),
      Home: reset,
    };
    const run = keys[event.key];
    if (!run) return;
    event.preventDefault();
    run();
  };

  /* Dragging: sideways turns freely, up and down tilts within the range; release glides to rest. */
  const drag = useRef<{ id: number; x: number; y: number; turn: number; tilt: number; width: number; mouse: boolean } | null>(null);
  /** Recent (time, turn) samples, for the release speed: measured from the pointer, not from frame timing. */
  const samples = useRef<[number, number][]>([]);
  const placeBadge = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    badgeX.set(x);
    badgeY.set(y);
    // Never over the turn buttons: hide the badge while it would touch them.
    const buttons = buttonsRef.current?.getBoundingClientRect();
    const near = buttons && event.clientX > buttons.left - 40 && event.clientX < buttons.right + 40 && event.clientY > buttons.top - 40 && event.clientY < buttons.bottom + 40;
    setBadge(!near);
  };
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (status !== "ready" || event.button !== 0) return;
    stopMotion();
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      turn: turn.get(),
      tilt: tilt.get(),
      width: event.currentTarget.clientWidth,
      mouse: event.pointerType !== "touch",
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    samples.current = [[performance.now(), turn.get()]];
    setDragging(true);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    placeBadge(event);
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    // A drag across the whole stage turns the product a little over half way round.
    const next = d.turn + ((event.clientX - d.x) / Math.max(d.width, 1)) * 200;
    turn.set(next);
    const now = performance.now();
    samples.current = [...samples.current.slice(-4), [now, next]];
    // Touch keeps vertical movement for scrolling the page; a mouse or pen tilts.
    if (d.mouse) tilt.set(Math.min(TILT_MAX, Math.max(TILT_MIN, d.tilt - (event.clientY - d.y) * 0.12)));
  };
  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (reduceRef.current) return;
    // Hand the release speed to a spring, so it glides to rest; the tilt eases back.
    // Speed over the last few moves; none if the pointer had already stopped before letting go.
    const now = performance.now();
    const recent = samples.current;
    samples.current = [];
    const [t0, a0] = recent[0] ?? [now, turn.get()];
    const [t1] = recent[recent.length - 1] ?? [now];
    const velocity = recent.length > 1 && now - t1 < 80 ? ((turn.get() - a0) / Math.max(now - t0, 16)) * 1000 : 0;
    // Carry on as far as that speed would take it (about a third of a second's worth), then settle on a spring.
    motionRef.current.push(animate(turn, turn.get() + velocity * 0.35, { type: "spring", velocity, stiffness: 70, damping: 20, restDelta: 0.01 }));
    motionRef.current.push(animate(tilt, restTilt.current, { type: "spring", stiffness: 90, damping: 18 }));
  };

  /* Finishes: tween the model (about 300ms; at once with reduced motion), and say what changed. */
  const choose = (next: ProductsTurntableFinish) => {
    setFinishId(next.id);
    engine.current?.setFinish(next.parts, reduceRef.current ? 0 : 0.3);
    const price = typeof (next.price ?? product.price) === "string" ? `, ${next.price ?? product.price}` : "";
    setAnnouncement(`${product.name} in ${next.name}${price}`);
  };

  const ready = status === "ready";
  const nameId = `${id}-name`;
  const hintId = `${id}-hint`;
  const finishId_ = `${id}-finish`;

  return (
    <li className={cn(PANEL, GROUNDS[product.ground ?? "neutral"])} data-slot="product">
      <div ref={stageRef} className={STAGE} data-slot="stage">
        <div className={FRAME} data-slot="frame">
          {/* The poster: the same view, same size and place as the 3D frame, so the swap doesn't move anything. */}
          <img
            src={finish.poster}
            alt={ready ? "" : `${product.name} in ${finish.name}. ${product.description}`}
            aria-hidden={ready ? true : undefined}
            className={cn(LAYER, "object-contain transition-opacity duration-200", ready ? "opacity-0" : "opacity-100")}
            decoding="async"
            draggable={false}
          />
          <div ref={hostRef} className={LAYER} />
          {/* WMDS-GAP: no 3D viewer or rotary slider. The drag surface is the slider (role, value text, keys). */}
          <div
            ref={surfaceRef}
            className={SURFACE}
            data-ready={ready ? "" : undefined}
            data-dragging={dragging ? "" : undefined}
            // Only a working 3D view is a control; the poster is a picture.
            role={ready ? "slider" : undefined}
            tabIndex={ready ? 0 : undefined}
            aria-label={ready ? `${product.name}, ${finish.name}: turn to see every side` : undefined}
            aria-describedby={ready ? hintId : undefined}
            aria-valuemin={ready ? 0 : undefined}
            aria-valuemax={ready ? 359 : undefined}
            aria-orientation={ready ? "horizontal" : undefined}
            onKeyDown={ready ? onKeyDown : undefined}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerEnter={placeBadge}
            onPointerLeave={() => setBadge(false)}
          />
          <p id={hintId} className="sr-only">
            {`${product.description}. Drag, or use the left and right arrow keys to turn it, up and down to tilt, Home to reset.`}
          </p>
          {ready ? <DragBadge x={badgeX} y={badgeY} shown={badge} /> : null}
        </div>
        <div className={CONTROLS} data-slot="controls">
          {ready ? (
            <>
              <p className="type-label text-muted" aria-hidden="true">
                Drag to turn
              </p>
              {/* The same turn with a single press (WCAG 2.5.7): 44px WMDS IconButtons, in their own row. */}
              <div ref={buttonsRef} className={TURN_BUTTONS} data-slot="turn">
                <IconButton size="md" role="outline" aria-label={`Turn the ${product.name} left`} icon={<TurnGlyph flip />} onClick={() => turnBy(-45)} />
                <IconButton size="md" role="outline" aria-label={`Turn the ${product.name} right`} icon={<TurnGlyph />} onClick={() => turnBy(45)} />
              </div>
            </>
          ) : null}
        </div>
      </div>

      <div className={FOOT} data-slot="foot">
        <div className="min-w-0">
          <h3 id={nameId} className={NAME} data-slot="name">
            {product.name}
          </h3>
          <p className={PRICE} data-slot="price">
            {finish.price ?? product.price}
          </p>
        </div>
        <div data-slot="finishes">
          <p id={finishId_} className={FINISH_LABEL}>
            {finishLabel}: <span className="text-fg">{finish.name}</span>
          </p>
          {/* WMDS-GAP: no swatch radio (RadioGroup draws circles with text labels). Native radios here: arrow keys move
              the choice; the chosen swatch widens and is ringed, and its name is written above. */}
          <div role="radiogroup" aria-labelledby={finishId_} className="-ml-2.5 mt-1 flex items-center">
            {product.finishes.map((f) => {
              const on = f.id === finish.id;
              return (
                <label key={f.id} className="group/swatch relative flex h-11 min-w-11 cursor-pointer items-center justify-center px-2.5">
                  <input
                    type="radio"
                    name={`${id}-finish`}
                    value={f.id}
                    checked={on}
                    onChange={() => choose(f)}
                    aria-label={f.price ? `${f.name}, ${typeof f.price === "string" ? f.price : ""}`.replace(/, $/, "") : f.name}
                    className="peer absolute inset-0 size-full cursor-pointer opacity-0"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "block h-6 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-text-primary)_22%,transparent)] transition-[width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                      "ring-offset-2 ring-offset-[var(--color-background-body)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--color-focus-ring)]",
                      on ? "w-11 outline-2 outline-offset-2 outline-[var(--color-text-primary)]" : "w-6 group-hover/swatch:outline-1 group-hover/swatch:outline-offset-2 group-hover/swatch:outline-[var(--color-border-emphasized)]",
                    )}
                    style={{ background: f.swatch }}
                  />
                </label>
              );
            })}
          </div>
        </div>

        <div className={ACTIONS} data-slot="actions">
          {product.actions}
        </div>
        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */

export function ProductsTurntable({ eyebrow, heading, intro, products, finishLabel = "Finish", tone = "default", className }: ProductsTurntableProps) {
  const headingId = useId();
  return (
    <div className={cn("relative w-full", className)} data-pattern="products-turntable">
      {/* WMDS Band: full width, the page grid inside, Band `md` spacing (48px top and bottom). */}
      <Band tone={tone} aria-labelledby={headingId}>
        <div className={HEADER}>
          {eyebrow != null ? (
            <p className="mb-3 type-eyebrow text-muted" data-slot="eyebrow" data-slot-optional="">
              {eyebrow}
            </p>
          ) : null}
          <h2 id={headingId} className={HEADING} data-slot="heading">
            {heading}
          </h2>
        </div>
        {intro != null ? (
          <p className={INTRO} data-slot="intro" data-slot-optional="">
            {intro}
          </p>
        ) : null}
        <ul className={cn(LIST, LIST_COLS[Math.min(products.length, 3)])} data-slot="products">
          {products.slice(0, 3).map((product) => (
            <Panel key={product.name} product={product} finishLabel={finishLabel} />
          ))}
        </ul>
      </Band>
    </div>
  );
}
