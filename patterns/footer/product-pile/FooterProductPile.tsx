/**
 * Footer — Product Pile: a full-width footer that ends on the shop's own products. They drop in as solid 3D objects,
 * stack and settle along the bottom; the visitor can pick any of them up, carry it, throw it and knock the others about.
 * Pressing one names it, with a link to it (after Sweet Tape's closing section).
 *
 * Planck (Box2D) works out the movement in the plane facing the visitor, three.js draws the objects, Motion moves the
 * name cards. three and planck are imported dynamically when the section comes near the screen, so neither is ever in
 * the page's first bundle. The movement runs in fixed steps, so it is the same at 60 and 120 Hz, and the same every time:
 * the pile always comes to rest in the arrangement on the poster. Once everything lies still, no frame is drawn.
 *
 * The canvas never takes a press. The section listens instead, and a link or button in front of or behind an object
 * always wins.
 *
 * Before 3D, without WebGL and without JavaScript the pile is a poster in the same framing over the complete footer, with
 * the products as a plain row of links. Reduced motion: the pile is at rest on arrival, nothing hops, and an object that
 * is let go is set down instead of thrown. The markup is the same either way.
 */
import { useEffect, useId, useRef, useState, type CSSProperties, type FocusEvent, type ReactNode } from "react";
import { animate, motion, useReducedMotion, type AnimationPlaybackControls } from "motion/react";
import { Band, Card, TextLink, cn, type BandTone } from "@thewhatmatters/wmds";
import type { Body, MouseJoint } from "planck";
import type { BufferGeometry, Group, Material, Mesh, Object3D, Vector3 } from "three";

export interface FooterProductPileLink {
  label: string;
  href: string;
  /** Marks another site with WMDS TextLink's external icon. */
  external?: boolean;
}

export interface FooterProductPileColumn {
  label: string;
  links: FooterProductPileLink[];
}

/** What an object is to the others: its outline from the front, in centimetres. Round things roll. */
export type FooterProductPileShape =
  | { kind: "round"; radius: number }
  | { kind: "box"; width: number; height: number; corner?: number }
  /** A convex outline of 3 to 12 points about its own middle, anticlockwise, y up. */
  | { kind: "outline"; points: [x: number, y: number][] };

export interface FooterProductPileProduct {
  id: string;
  name: string;
  /** One short line, shown under the name. */
  text: string;
  href: string;
  shape: FooterProductPileShape;
  /** In kilograms. Heavy things lag the hand and shove light ones. */
  mass: number;
  /** Loads the 3D model: any size, its front facing +z. It is fitted to `shape`. */
  model: () => Promise<Object3D>;
  /** Degrees it is turned about its upright axis at rest, to show some of its side. */
  facing?: number;
}

export interface FooterProductPileDrop {
  /** A product's id. */
  id: string;
  /** Where it is let go: centimetres right of the middle. */
  x: number;
  /** Seconds after the first. */
  at: number;
  /** Degrees it is turned (anticlockwise) when it is let go. */
  turn?: number;
  /** Sideways speed as it is let go, in centimetres a second: right is positive. Round things arrive rolling. */
  toss?: number;
}

/** One composed pile: which products, dropped where and in what order. */
export interface FooterProductPileArrangement {
  /** Centimetres the section's width holds: smaller makes everything bigger. */
  across: number;
  /** Centimetres kept clear for the pile above the floor. */
  rise: number;
  /** Centimetres above the floor everything is dropped from: just over the top of the section. */
  from: number;
  drops: FooterProductPileDrop[];
  /** A picture of this pile at rest, on a clear ground, cut to the pile's box (see the README). */
  poster: string;
}

export interface FooterProductPileProps {
  /** Slot: the closing line, an h2 in display type. A few words. */
  headline: ReactNode;
  /** Slot, optional: one or two short lines under the headline. */
  subhead?: ReactNode;
  /** Slot, optional: the main action, usually one WMDS `<Button size="lg">`. */
  actions?: ReactNode;
  /** One to three link columns. */
  columns: FooterProductPileColumn[];
  /** Slot, optional: address, phone and email. */
  contact?: ReactNode;
  contactLabel?: string;
  /** Optional: opening hours, a row each. */
  hours?: { days: string; time: string }[];
  hoursLabel?: string;
  products: FooterProductPileProduct[];
  /** The pile on phones (under 768), tablets (under 1024) and desktops. */
  arrangements: { narrow: FooterProductPileArrangement; medium: FooterProductPileArrangement; wide: FooterProductPileArrangement };
  /** Names the list of products for screen readers, and labels it when it is shown as plain links. */
  pileLabel?: string;
  /** The link on a product's card. */
  linkLabel?: (name: string) => string;
  /** Slot: the copyright line. */
  copyright: ReactNode;
  legal?: FooterProductPileLink[];
  /** The band's tone (WMDS `Band`). Default `inverse`, the brand's dark surface. */
  tone?: BandTone;
  className?: string;
}

/* ---- Layout. Every class is written out in full, so Tailwind sees it. ---- */

type Tier = "narrow" | "medium" | "wide";

/** Centimetres of floor in front of the pile, for the near edges and the shadows. */
const apron = 12;

/** Up-and-down swipes and pinches stay the browser's everywhere in the section; only a sideways drag picks a thing up. */
const rootClasses = "group/pile @container relative isolate w-full touch-pan-y touch-pinch-zoom overflow-x-clip";
/** The closing section: WMDS Band `lg` spacing on top, 64 on phones and 96 from md (Spacing S8); the legal row closes 24 / 40. */
const introClasses = "col-span-full pt-16 md:pt-24 lg:col-span-7";
const headlineClasses = "min-w-0 max-w-[8em] text-balance text-fg [overflow-wrap:anywhere] type-display-xl";
const subheadClasses = "mt-6 max-w-[30rem] text-pretty font-normal text-muted type-large";
const actionsClasses = "mt-8 flex flex-wrap items-center gap-3";
const detailsClasses = "col-span-full mt-6 grid grid-cols-2 content-start gap-x-6 gap-y-10 md:grid-cols-4 lg:col-span-5 lg:col-start-8 lg:mt-0 lg:grid-cols-2 lg:pt-24";
const labelClasses = "mb-3 text-muted type-eyebrow";
const linkItemClasses = "type-body text-fg text-pretty [overflow-wrap:anywhere]";
/** A 44px tap row on phones and tablets; tighter where there's room for a pointer. */
const linkClasses = "inline-block max-w-full py-3 lg:py-1";
const contactClasses = "not-italic text-fg type-body [&_a]:inline-block [&_a]:max-w-full [&_a]:py-3 lg:[&_a]:py-1";
/** The pile's own box: the section's full width (not the grid's), as tall as its arrangement asks for that width. */
const pileClasses =
  "relative col-span-full mt-2 w-[100cqw] ml-[calc(50%-50cqw)] aspect-(--pile-narrow) md:aspect-(--pile-medium) lg:mt-0 lg:aspect-(--pile-wide)";
const posterClasses = "pointer-events-none absolute inset-0 size-full select-none group-data-[status=ready]/pile:invisible";
const legalRowClasses = "relative col-span-full flex flex-col gap-2 pb-6 text-muted type-supporting md:flex-row md:items-center md:justify-between md:pb-10";
const plainClasses = "col-span-full flex flex-col gap-1 pb-6 md:flex-row md:flex-wrap md:items-baseline md:gap-x-6";
/** The canvas lies over the words and never takes a press. */
const stageClasses = "pointer-events-none absolute inset-0 z-10 overflow-hidden";
const cardItemClasses = "group/card absolute top-0 left-0 z-20 w-52 max-w-[calc(100cqw-2rem)] md:w-64";
/** Shown around the object itself while its link has keyboard focus and its card is put away. */
const ringClasses = "pointer-events-none absolute inset-0 invisible scroll-m-4 rounded-sm ring-2 ring-focus-ring";

/** Everything above the pile that has to stay readable. The columns' `nav` has no box of its own. */
const wordParts = "[data-words] > *, [data-words] nav > *";

/* ---- The pile ---- */

const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---- Where a card goes ---- */

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Which side of its object a card is on, and how far up and down it may be, from the section's top. */
export interface CardPlace {
  side: number;
  low: number;
  high: number;
}

/** Between a card and its object, and between a card and the edge. */
const [cardGap, cardEdge] = [12, 16];
/** The ring is 2px wide, outside its box. */
const ringEdge = 4;

/** A card's place on each side of its object: above, right, left, lower right, lower left, over it. */
export const cardSpots = (box: Box, card: { width: number; height: number }, across: number, { low, high }: Omit<CardPlace, "side">): [x: number, y: number][] => {
  const [middle, centre] = [(box.left + box.right) / 2, (box.top + box.bottom) / 2];
  const [above, right, left, below] = [box.top - cardGap - card.height, box.right + cardGap, box.left - cardGap - card.width, box.top + cardGap];
  const inside = (x: number, y: number): [number, number] => [clamp(x, cardEdge, across - card.width - cardEdge), clamp(y, low, high)];
  return [
    inside(middle - card.width / 2, above),
    inside(right, centre - card.height / 2),
    inside(left, centre - card.height / 2),
    inside(right, below),
    inside(left, below),
    inside(middle - card.width / 2, below),
  ];
};

/**
 * Picks a card's place: above its object if there's room, clear of the words, inside the section. If that would be cut by
 * the screen, it looks again within the part of the section that is on screen. `seen` is that part, from the section's top.
 */
export const placeCardBeside = (box: Box, card: { width: number; height: number }, section: { width: number; height: number }, seen: { top: number; bottom: number }, words: Box[]): CardPlace => {
  const best = (range: { low: number; high: number }): CardPlace => {
    const over = (x: number, y: number, r: Box) => Math.max(0, Math.min(x + card.width, r.right) - Math.max(x, r.left)) * Math.max(0, Math.min(y + card.height, r.bottom) - Math.max(y, r.top));
    const cost = cardSpots(box, card, section.width, range).map(([x, y], i) => i * 40 + words.reduce((sum, r) => sum + 4 * over(x, y, r), 0) + over(x, y, box));
    return { side: cost.indexOf(Math.min(...cost)), ...range };
  };
  const [top, bottom] = [Math.max(0, seen.top), Math.min(section.height, seen.bottom)];
  const usual = best({ low: cardEdge, high: section.height - card.height - cardEdge });
  const y = cardSpots(box, card, section.width, usual)[usual.side][1];
  if (y >= top && y + card.height <= bottom) return { side: usual.side, low: Math.max(usual.low, top), high: Math.min(usual.high, bottom - card.height) };
  const spare = bottom - top - card.height;
  // Too little room for the whole card: its padding goes first, at both ends, then its top, so the link stays.
  if (spare < 0) {
    const at = bottom - card.height + Math.min(-spare / 2, cardEdge);
    return best({ low: at, high: at });
  }
  const edge = Math.min(cardEdge, spare / 2);
  return best({ low: top + edge, high: bottom - card.height - edge });
};

/** The focus ring around an object, kept inside the section so all four of its sides show. */
export const ringAround = (box: Box, section: { width: number; height: number }): Box => ({
  left: Math.max(ringEdge, box.left),
  top: Math.max(ringEdge, box.top),
  right: Math.min(section.width - ringEdge, box.right),
  bottom: Math.min(section.height - ringEdge, box.bottom),
});
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Planck is happiest with things between 0.1 and 10 across, so it works in units of 10cm. */
const unit = 10;
/** Seconds per step of the movement, whatever the screen's own rate. */
const beat = 1 / 120;
/** A little under true weight (98): these fall like things, not like stones. */
const gravity = 72;
/** The visitor's eye, in centimetres from the plane the pile lives in, and above its floor. */
const eye = { away: 320, up: 118 };
/** Pixels a finger or mouse travels before a press counts as a drag. */
const slop = 6;

interface Thing {
  product: FooterProductPileProduct;
  /** The product's place in `products`. */
  index: number;
  body: Body;
  /** Placed by the movement; `lean` inside it turns and brings the model forward. */
  holder: Group;
  lean: Group;
  mass: number;
  /** Half its size, in units. */
  half: [number, number];
  born: number;
  start: { x: number; y: number; turn: number; toss: number };
  last: { x: number; y: number; a: number };
  now: { x: number; y: number; a: number };
  /** Turned by its own movement, as a thing in the air is: about the upright axis, then the level one. */
  sway: { yaw: number; pitch: number; yawSpeed: number; pitchSpeed: number; lastYaw: number; lastPitch: number };
  /** 0 in the pile, 1 brought towards the visitor (named). */
  forward: number;
}

/** A place in the section, in pixels from its top left corner. */
interface Pile {
  /** Starts the fall, once. */
  drop: () => void;
  /** Puts everything at rest at once, also in the middle of the fall. */
  settle: () => void;
  pick: (x: number, y: number) => number;
  grab: (index: number, x: number, y: number) => void;
  carry: (x: number, y: number) => void;
  release: () => void;
  hop: (index: number) => void;
  /** Brings one product forward, and any other back. -1 for none. */
  show: (index: number) => void;
  /** Where a product is on screen, from the section's top left: brought forward (1), at rest in the pile (0), or as it is now. */
  boxOf: (index: number, forward?: number) => Box | null;
  setVisible: (visible: boolean) => void;
  dispose: () => void;
}

interface PileEvents {
  still: () => boolean;
  tier: () => Tier;
  onReady: () => void;
  onLost: () => void;
  /** After each frame, so a card can stay beside its object. */
  onFrame: () => void;
}

async function createPile(
  root: HTMLElement,
  host: HTMLElement,
  zone: HTMLElement,
  products: FooterProductPileProduct[],
  arrangements: FooterProductPileProps["arrangements"],
  events: PileEvents,
): Promise<Pile> {
  // Named parts only, taken like this, so the bundler keeps just what the stage uses. Both are fetched at once.
  const moving = import("planck").then(({ World, Vec2, Settings, CircleShape, PolygonShape, BoxShape, MouseJoint }) => ({ World, Vec2, Settings, CircleShape, PolygonShape, BoxShape, Joint: MouseJoint }));
  const {
    WebGLRenderer,
    Scene,
    PerspectiveCamera,
    OrthographicCamera,
    Group: Group3,
    Mesh: Mesh3,
    Box3,
    PlaneGeometry,
    SphereGeometry,
    MeshBasicMaterial,
    ShaderMaterial,
    ShadowMaterial,
    WebGLRenderTarget,
    PMREMGenerator,
    DirectionalLight,
    Color,
    Matrix4,
    Vector2,
    Vector3: Vec3,
    Ray,
    Raycaster,
    BackSide,
    DoubleSide,
    NoBlending,
    PCFShadowMap,
    NeutralToneMapping,
    SRGBColorSpace,
  } = await import("three");
  const { World, Vec2, Settings, CircleShape, PolygonShape, BoxShape, Joint } = await moving;

  // A fresh canvas each time (StrictMode mounts twice; a canvas whose context was released can't be reused).
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 size-full opacity-0";
  canvas.setAttribute("aria-hidden", "true");
  // Throws without WebGL: the caller keeps the poster.
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera();
  camera.matrixAutoUpdate = true;

  /* ---- Light: a dim room with a wide soft card over the left shoulder, a strip each side, and one key light. ---- */
  let environment: { texture: unknown; dispose: () => void } | null = null;
  const buildEnvironment = () => {
    const pmrem = new PMREMGenerator(renderer);
    const room = new Scene();
    room.add(
      new Mesh3(
        new SphereGeometry(10, 48, 24),
        new ShaderMaterial({
          side: BackSide,
          vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
          fragmentShader: "varying vec3 vP; void main() { float h = normalize(vP).y; float s = h > 0.0 ? mix(0.2, 0.5, pow(h, 0.8)) : mix(0.2, 0.34, pow(-h, 0.7)); gl_FragColor = vec4(vec3(s) * vec3(1.0, 0.985, 0.96), 1.0); }",
        }),
      ),
    );
    const plane = new PlaneGeometry(1, 1);
    const card = (x: number, y: number, z: number, w: number, h: number, power: number) => {
      const mesh = new Mesh3(plane, new MeshBasicMaterial({ color: new Color().setScalar(power), side: DoubleSide }));
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, 1);
      mesh.lookAt(0, 0, 0);
      room.add(mesh);
    };
    card(-3.5, 6, 5, 6, 3, 5.5);
    card(-7, 2, 3.6, 3, 7, 4.5);
    card(7.2, 2.5, 1.5, 1.6, 7, 5);
    card(0, 3, -8, 12, 2, 3);
    const target = pmrem.fromScene(room, 0.02);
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
  scene.environmentIntensity = 0.9;
  const key = new DirectionalLight(0xfff6e8, 2);
  key.castShadow = true;
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.06;
  scene.add(key, key.target);
  const rim = new DirectionalLight(0xffffff, 0.8);
  rim.position.set(40, 40, -60);
  scene.add(rim);

  /* ---- The floor: the key light's shadow, and a soft one where things touch down, seen from below and blurred. ---- */
  const contact = { across: 260, deep: 90, high: 26 };
  const contactTargets = [0, 1].map(() => new WebGLRenderTarget(1024, 354));
  const below = new OrthographicCamera(-contact.across / 2, contact.across / 2, contact.deep / 2, -contact.deep / 2, -3, contact.high);
  below.up.set(0, 0, -1);
  below.lookAt(0, 1, 0);
  const nearness = new ShaderMaterial({
    side: DoubleSide,
    blending: NoBlending,
    vertexShader: "varying float vH; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vH = -p.z; gl_Position = projectionMatrix * p; }",
    fragmentShader:
      "varying float vH; void main() { float h = max(vH, 0.0); float a = 0.5 * pow(clamp(1.0 - h / 4.0, 0.0, 1.0), 1.6) + 0.26 * pow(clamp(1.0 - h / 24.0, 0.0, 1.0), 1.5); gl_FragColor = vec4(a, a, a, 1.0); }",
  });
  const blur = new ShaderMaterial({
    blending: NoBlending,
    depthTest: false,
    uniforms: { map: { value: null as unknown }, step: { value: new Vector2() } },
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
  const floor = new Mesh3(new PlaneGeometry(1200, 400).rotateX(-Math.PI / 2).translate(0, 0, -128), new ShadowMaterial({ opacity: 0.2, depthWrite: false }));
  floor.receiveShadow = true;
  // The shadow of something still high up lands far back; it fades there, so none shows up among the words.
  floor.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("void main() {", "varying float vDeep; void main() { vDeep = position.z;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "varying float vDeep; void main() {")
      .replace("opacity * ( 1.0 - getShadowMask() )", "opacity * smoothstep(-95.0, -20.0, vDeep) * ( 1.0 - getShadowMask() )");
  };
  const ground = new Mesh3(
    new PlaneGeometry(contact.across, contact.deep).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { map: { value: contactTargets[0].texture } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform sampler2D map; varying vec2 vUv; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, texture2D(map, vec2(1.0 - vUv.x, vUv.y)).r); }",
    }),
  );
  floor.renderOrder = -2;
  ground.renderOrder = -1;
  scene.add(floor, ground);
  const pileGroup = new Group3();
  scene.add(pileGroup);

  const drawContact = () => {
    floor.visible = false;
    ground.visible = false;
    const [environmentWas, autoWas] = [scene.environment, renderer.shadowMap.autoUpdate];
    scene.environment = null;
    renderer.shadowMap.autoUpdate = false;
    scene.overrideMaterial = nearness;
    renderer.setRenderTarget(contactTargets[0]);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(scene, below);
    scene.overrideMaterial = null;
    for (const spread of [1, 2.2]) {
      for (const [from, to, x, y] of [[0, 1, 1, 0], [1, 0, 0, 1]]) {
        blur.uniforms.map.value = contactTargets[from].texture;
        blur.uniforms.step.value.set((x * spread) / 1024, (y * spread) / 354);
        renderer.setRenderTarget(contactTargets[to]);
        renderer.render(sheet, flat);
      }
    }
    renderer.setRenderTarget(null);
    renderer.setClearColor(0x000000, 0);
    scene.environment = environmentWas;
    renderer.shadowMap.autoUpdate = autoWas;
    floor.visible = true;
    ground.visible = true;
  };

  /* ---- The movement ---- */

  // Planck's own limits are for things that bounce like crates; these thud. They are shared by every world on the page.
  Settings.velocityThreshold = 4;
  Settings.linearSleepTolerance = 0.12;
  Settings.angularSleepTolerance = 0.06;
  Settings.timeToSleep = 0.3;

  let tier: Tier = events.tier();
  let world = new World({ gravity: new Vec2(0, -gravity), allowSleep: true });
  let anchor = world.createBody();
  let walls: Body[] = [];
  let things: Thing[] = [];
  let tick = 0;
  let phase: "waiting" | "falling" | "loose" = "waiting";
  let calm = 0;
  /** Times in a row the pile has been found built up too high. */
  let nudges = 0;

  /* ---- The view: the pile's plane lies exactly on the page, `scale` pixels to the centimetre. ---- */
  const view = { width: 0, height: 0, scale: 1, left: 0, floor: 0, top: 0 };
  /** The words over the pile, in units: from where to where, and how far above the floor. */
  let words: { left: number; right: number; above: number }[] = [];
  const ray = new Raycaster();
  /** Section pixels to a ray from the eye. */
  const aim = (x: number, y: number) => {
    const at = new Vec3((x - view.left) / view.scale, (view.floor - y) / view.scale, 0);
    ray.ray.origin.set(0, eye.up, eye.away);
    ray.ray.direction.copy(at).sub(ray.ray.origin).normalize();
  };

  const measure = () => {
    const [all, box] = [root.getBoundingClientRect(), zone.getBoundingClientRect()];
    const spec = arrangements[tier];
    view.width = root.clientWidth;
    view.height = root.clientHeight;
    view.scale = box.width / spec.across;
    view.left = box.left - all.left + box.width / 2;
    view.floor = box.bottom - all.top - apron * view.scale;
    view.top = view.floor / view.scale;
    words = Array.from(root.querySelectorAll(wordParts), (part) => {
      const at = part.getBoundingClientRect();
      const across = (x: number) => (x - all.left - view.left) / view.scale / unit;
      // Four centimetres to spare: the far edge of a top shows above the near one.
      return { left: across(at.left), right: across(at.right), above: Math.max(spec.rise - 3, (view.floor - (at.bottom - all.top)) / view.scale - 4) / unit };
    }).filter((word) => word.right > word.left);
  };

  /** How far the pile may reach either way, in units: a little short of the edge, since a near face looks wider than its outline. */
  const reach = () => (view.width / view.scale / unit / 2) * 0.955;

  const placeWalls = () => {
    walls.forEach((wall) => world.destroyBody(wall));
    // Thick, so nothing gets through however hard it is thrown.
    const side = reach();
    const block = (x: number, y: number, w: number, h: number) => {
      const wall = world.createBody({ type: "static", position: new Vec2(x, y) });
      wall.createFixture({ shape: new BoxShape(w, h), friction: 0.6, restitution: 0.05 });
      return wall;
    };
    walls = [block(0, -20, side + 60, 20), block(-side - 20, 60, 20, 100), block(side + 20, 60, 20, 100)];
  };

  const loaded = new Map<number, Promise<Object3D>>();
  const sizes = new Box3();
  const extent = new Vec3();

  /** The outline as Planck takes it: up to 12 points, corners cut in three. */
  const shapeOf = (shape: FooterProductPileShape): { shape: InstanceType<typeof CircleShape> | InstanceType<typeof PolygonShape>; half: [number, number]; area: number } => {
    if (shape.kind === "round") {
      const r = shape.radius / unit;
      return { shape: new CircleShape(new Vec2(0, 0), r), half: [r, r], area: Math.PI * r * r };
    }
    let points: [number, number][];
    if (shape.kind === "box") {
      const [w, h, c] = [shape.width / 2 / unit, shape.height / 2 / unit, Math.min(shape.corner ?? 1, shape.width / 4, shape.height / 4) / unit];
      const turn = Math.SQRT1_2 * c;
      points = [[1, -1], [1, 1], [-1, 1], [-1, -1]].flatMap(([sx, sy], i): [number, number][] => {
        const [a, b, d]: [number, number][] = [[sx * w, sy * (h - c)], [sx * (w - c + turn), sy * (h - c + turn)], [sx * (w - c), sy * h]];
        return i % 2 ? [a, b, d] : [d, b, a];
      });
    } else points = shape.points.map(([x, y]) => [x / unit, y / unit]);
    const area = Math.abs(points.reduce((sum, [x, y], i) => sum + x * points[(i + 1) % points.length][1] - points[(i + 1) % points.length][0] * y, 0) / 2);
    return {
      shape: new PolygonShape(points.map(([x, y]) => new Vec2(x, y))),
      half: [Math.max(...points.map(([x]) => Math.abs(x))), Math.max(...points.map(([, y]) => Math.abs(y)))],
      area,
    };
  };

  /** Puts this tier's products up in the air, in their places, waiting to be let go. */
  const build = async (stopped: () => boolean) => {
    const spec = arrangements[tier];
    const made: Thing[] = [];
    for (const drop of spec.drops) {
      const index = products.findIndex((product) => product.id === drop.id);
      if (index < 0) continue;
      const product = products[index];
      if (!loaded.has(index)) {
        loaded.set(
          index,
          product.model().then((object) => {
            // Fitted to its outline and stood about its own middle, whatever size it was made.
            object.updateMatrixWorld(true);
            sizes.setFromObject(object);
            sizes.getSize(extent);
            const width = product.shape.kind === "round" ? product.shape.radius * 2 : product.shape.kind === "box" ? product.shape.width : Math.max(...product.shape.points.map(([x]) => x)) * 2;
            const fit = width / extent.x;
            const middle = sizes.getCenter(new Vec3());
            const wrap = new Group3();
            wrap.add(object);
            object.position.sub(middle);
            wrap.scale.setScalar(fit);
            wrap.traverse((node) => {
              const mesh = node as Mesh;
              if (!mesh.isMesh) return;
              const clear = [mesh.material].flat().some((material) => material.transparent);
              mesh.castShadow = !clear;
              mesh.receiveShadow = true;
            });
            return wrap;
          }),
        );
        // One model at a time, with a breath between, so the page never stalls while they are made.
        await loaded.get(index);
        await new Promise((next) => setTimeout(next));
      }
      const model = await loaded.get(index)!;
      if (stopped()) return;
      const { shape, half, area } = shapeOf(product.shape);
      const start = { x: drop.x / unit, y: spec.from / unit, turn: radians(drop.turn ?? 0), toss: (drop.toss ?? 0) / unit };
      const body = world.createBody({ type: "dynamic", position: new Vec2(start.x, start.y), angle: start.turn, active: false, linearDamping: 0.02, angularDamping: 0.12 });
      body.createFixture({ shape, density: product.mass / area, friction: product.shape.kind === "round" ? 0.55 : 0.62, restitution: 0.08 });
      const holder = new Group3();
      const lean = new Group3();
      holder.add(lean);
      lean.add(model);
      made.push({
        product,
        index,
        body,
        holder,
        lean,
        mass: product.mass,
        half,
        born: Math.round(drop.at / beat),
        start,
        last: { x: start.x, y: start.y, a: start.turn },
        now: { x: start.x, y: start.y, a: start.turn },
        sway: { yaw: 0, pitch: 0, yawSpeed: 0, pitchSpeed: 0, lastYaw: 0, lastPitch: 0 },
        forward: 0,
      });
    }
    things = made;
    pileGroup.clear();
    pileGroup.add(...made.map((thing) => thing.holder));
  };

  /** The speed everything has when it is let go, so it is already falling as it comes into view. */
  const push = 14;
  let hold: { thing: Thing; joint: MouseJoint; depth: number; target: InstanceType<typeof Vec2> } | null = null;

  const touching = (body: Body) => {
    for (let edge = body.getContactList(); edge; edge = edge.next ?? null) if (edge.contact.isTouching()) return true;
    return false;
  };

  /** One beat of the movement. */
  const advance = () => {
    for (const thing of things) {
      const { body, now, last, sway } = thing;
      [last.x, last.y, last.a, sway.lastYaw, sway.lastPitch] = [now.x, now.y, now.a, sway.yaw, sway.pitch];
      if (phase === "falling" && tick === thing.born) {
        body.setActive(true);
        body.setAwake(true);
        body.setLinearVelocity(new Vec2(thing.start.toss, -push));
        if (thing.product.shape.kind === "round") body.setAngularVelocity(-thing.start.toss / thing.half[0]);
      }
      if (!body.isActive() || !body.isAwake()) continue;
      // A round of cheese isn't a ball bearing: it gives a little as it rolls, and stops.
      if (touching(body) && hold?.thing !== thing) {
        const spin = body.getAngularVelocity();
        const drag = (thing.product.shape.kind === "round" ? 4.4 : 1.5) * beat;
        body.setAngularVelocity(Math.abs(spin) <= drag ? 0 : spin - Math.sign(spin) * drag);
      }
      const speed = body.getLinearVelocity();
      let [vx, vy] = [speed.x, speed.y];
      const fast = Math.hypot(vx, vy);
      if (fast > 60) [vx, vy] = [(vx * 60) / fast, (vy * 60) / fast];
      if (phase === "loose" && hold?.thing !== thing) {
        // Never thrown out over the top: it slows as it nears it.
        const room = view.top / unit - thing.half[1] - body.getPosition().y;
        vy = Math.min(vy, Math.sqrt(Math.max(0, 2 * gravity * room)));
        // Set down, not dropped, for a visitor who asked for less movement.
        if (events.still()) vy = Math.max(vy, -9);
      }
      if (vx !== speed.x || vy !== speed.y) body.setLinearVelocity(new Vec2(vx, vy));
    }
    if (hold) {
      const { joint, target } = hold;
      joint.setTarget(target);
    }
    world.step(beat, 10, 6);
    tick += 1;

    let slowest = true;
    for (const thing of things) {
      const { body, now, sway } = thing;
      if (!body.isActive()) {
        // Before it is let go: on its way down, at the speed it will have, so a tall section never sees it appear.
        const wait = Math.max(0, thing.born - tick) * beat;
        now.y = thing.start.y + push * wait;
        slowest = false;
        continue;
      }
      const p = body.getPosition();
      [now.x, now.y, now.a] = [p.x, p.y, body.getAngle()];
      const v = body.getLinearVelocity();
      const free = hold?.thing === thing || !touching(body);
      const [yaw, pitch] = [free ? clamp(v.x * 0.017, -0.5, 0.5) : clamp(v.x * 0.004, -0.1, 0.1), free ? clamp(-v.y * 0.009, -0.22, 0.26) : 0];
      // A spring with no bounce to speak of.
      sway.yawSpeed += ((yaw - sway.yaw) * 210 - sway.yawSpeed * 25) * beat;
      sway.pitchSpeed += ((pitch - sway.pitch) * 210 - sway.pitchSpeed * 25) * beat;
      sway.yaw += sway.yawSpeed * beat;
      sway.pitch += sway.pitchSpeed * beat;
      if (!body.isAwake() && Math.abs(sway.yaw) + Math.abs(sway.pitch) + Math.abs(sway.yawSpeed) + Math.abs(sway.pitchSpeed) < 0.004) sway.yaw = sway.pitch = sway.yawSpeed = sway.pitchSpeed = 0;
      if (body.isAwake() || sway.yaw || sway.pitch) slowest = false;
    }
    if (phase === "falling" && slowest) phase = "loose";
    if (phase === "loose" && !hold && keepClear()) return false;
    return slowest;
  };

  /** Half as wide and half as tall as it is just now, turned as it is. */
  const spread = ({ product, half: [w, h], now }: Thing) => {
    if (product.shape.kind === "round") return [w, h];
    const [c, q] = [Math.abs(Math.cos(now.a)), Math.abs(Math.sin(now.a))];
    return [c * w + q * h, c * h + q * w];
  };
  /** How high things may lie between two places and still be clear of the words above. */
  const ceiling = (from: number, to: number) => words.reduce((low, word) => (word.right > from && word.left < to ? Math.min(low, word.above) : low), view.top / unit);

  /** Built up into the words and lying still there? It slides off, and if it is wedged it hops to the emptiest place. True if it had to. */
  const keepClear = () => {
    if (things.some(({ body }) => body.isAwake() && Math.hypot(body.getLinearVelocity().x, body.getLinearVelocity().y) > 0.6)) calm = 0;
    if (++calm < 24) return false;
    let worst: Thing | null = null;
    let most = 0;
    for (const thing of things) {
      const [w, h] = spread(thing);
      const over = thing.now.y + h - ceiling(thing.now.x - w, thing.now.x + w);
      if (over > most) [worst, most] = [thing, over];
    }
    if (!worst) nudges = 0;
    // Eight tries is enough: past that it stays as it is, rather than hopping about for ever.
    if (!worst || nudges >= 8) return false;
    calm = 0;
    nudges += 1;
    const { body, now, half } = worst;
    // The lowest place it would lie flat in, near before far.
    const flat = Math.round(now.a / Math.PI) * Math.PI;
    const [side, w] = [reach(), half[0]];
    let [best, low] = [now.x, Infinity];
    for (let x = w - side; x <= side - w; x += 0.25) {
      let under = 0;
      for (const other of things) {
        const [ow, oh] = spread(other);
        if (other !== worst && Math.abs(other.now.x - x) < ow + w) under = Math.max(under, other.now.y + oh);
      }
      const cost = under + Math.max(0, under + 2 * half[1] - ceiling(x - w, x + w)) * 4 + Math.abs(x - now.x) * 0.04;
      if (cost < low) [best, low] = [x, cost];
    }
    body.setAwake(true);
    if (nudges < 3) {
      const way = Math.sign(best - now.x) || 1;
      body.setLinearVelocity(new Vec2(way * 9, 5));
      body.setAngularVelocity(-way * 2);
    } else {
      const up = 24 + Math.min(nudges, 8);
      const time = (2 * up) / gravity;
      body.setLinearVelocity(new Vec2((best - now.x) / time, up));
      body.setAngularVelocity((flat - now.a) / time);
    }
    return true;
  };

  /* ---- Drawing ---- */

  let visible = false;
  let shown = false;
  let lost = false;
  let gone = false;
  let pending = 0;
  let before = 0;
  let owed = 0;
  let resting = true;

  const place = (t: number) => {
    for (const { holder, lean, last, now, sway, forward, product } of things) {
      const turn = radians(product.facing ?? 0);
      // Named, it comes up and straight towards the eye, so it grows where it stands and stays inside the section.
      const near = 1 - (forward * 20) / eye.away;
      holder.position.set(mix(last.x, now.x, t) * unit * near, eye.up + (mix(last.y, now.y, t) * unit - eye.up) * near + forward * 3.5, forward * 20);
      holder.rotation.set(mix(sway.lastPitch, sway.pitch, t), turn + mix(sway.lastYaw, sway.yaw, t), 0, "YXZ");
      lean.rotation.z = mix(last.a, now.a, t);
    }
  };

  const draw = () => {
    drawContact();
    renderer.render(scene, camera);
    if (!shown && !lost) {
      shown = true;
      canvas.classList.remove("opacity-0");
      events.onReady();
    }
    events.onFrame();
  };

  const frame = (time: number) => {
    pending = 0;
    if (gone || lost || !visible) return;
    // After a pause (a hidden tab, a slow frame) it carries on from where it was, rather than catching up.
    owed += before ? Math.min((time - before) / 1000, 0.05) : beat;
    before = time;
    if (phase !== "waiting") {
      while (owed >= beat) {
        owed -= beat;
        resting = advance() && !hold;
        if (resting) break;
      }
    }
    place(resting ? 1 : owed / beat);
    draw();
    if (!resting && phase !== "waiting") pending = requestAnimationFrame(frame);
    else before = owed = 0;
  };
  const wake = () => {
    if (!pending && visible && !lost && !gone) pending = requestAnimationFrame(frame);
  };
  const stir = () => {
    resting = false;
    wake();
  };

  const refit = () => {
    measure();
    if (!view.width || !view.height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(view.width, view.height, false);
    // An eye straight in front, looking level, with the picture shifted: the pile's plane stays true, and depth runs up.
    const near = 60;
    const k = near / eye.away / view.scale;
    camera.position.set(0, eye.up, eye.away);
    camera.near = near;
    camera.far = 700;
    camera.projectionMatrix = new Matrix4().makePerspective(
      -view.left * k,
      (view.width - view.left) * k,
      (view.floor - eye.up * view.scale) * k,
      (view.floor - eye.up * view.scale - view.height) * k,
      near,
      camera.far,
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const [wide, tall] = [view.width / view.scale, view.top];
    key.position.set(-60, tall / 2 + 130, 110);
    key.target.position.set(0, tall / 2 - 10, 0);
    const size = tier === "wide" ? 2048 : 1536;
    if (key.shadow.mapSize.x !== size) {
      key.shadow.mapSize.set(size, size);
      key.shadow.map?.dispose();
      key.shadow.map = null;
    }
    Object.assign(key.shadow.camera, { left: -wide / 2 - 20, right: wide / 2 + 20, top: tall / 2 + 60, bottom: -tall / 2 - 40, near: 10, far: 520 });
    key.shadow.camera.updateProjectionMatrix();
    placeWalls();
    // The walls have moved: anything left outside comes back in.
    const side = reach();
    for (const thing of things) {
      const p = thing.body.getPosition();
      const room = Math.max(0, side - Math.max(...thing.half));
      if (Math.abs(p.x) <= room || !thing.body.isActive()) continue;
      thing.body.setTransform(new Vec2(clamp(p.x, -room, room), p.y), thing.body.getAngle());
      thing.body.setAwake(true);
      resting = false;
    }
    wake();
  };

  /** Runs the whole fall at once, unseen: the same steps, so the same pile. */
  const settle = () => {
    if (phase === "waiting") phase = "falling";
    for (let i = 0; i < 1200 && !advance(); i++);
    place(1);
    resting = true;
    wake();
  };

  let builds = 0;
  /** Another tier's pile (a phone turned on its side): built afresh, already at rest. */
  const rebuild = async () => {
    const mine = ++builds;
    hold = null;
    things = [];
    walls = [];
    pileGroup.clear();
    world = new World({ gravity: new Vec2(0, -gravity), allowSleep: true });
    anchor = world.createBody();
    const was = phase;
    phase = "waiting";
    tick = 0;
    await build(() => gone || mine !== builds);
    if (gone || mine !== builds) return;
    refit();
    if (was !== "waiting") settle();
  };

  await build(() => gone);
  if (!root.isConnected) throw new Error("gone");
  measure();
  refit();

  const observer = new ResizeObserver(() => {
    const next = events.tier();
    if (next !== tier) {
      tier = next;
      void rebuild();
    } else refit();
  });
  observer.observe(root);

  // Shaders and pictures are readied before the first real frame, so the fall starts smoothly.
  place(1);
  await renderer.compileAsync(scene, camera);
  const uploads = new Set<object>();
  pileGroup.traverse((node) => {
    const mesh = node as Mesh;
    if (mesh.isMesh) for (const material of [mesh.material].flat()) for (const value of Object.values(material)) if (value && typeof value === "object" && "isTexture" in value) uploads.add(value);
  });
  for (const texture of uploads) {
    renderer.initTexture(texture as Parameters<typeof renderer.initTexture>[0]);
    await new Promise((next) => setTimeout(next));
  }

  /* ---- Hands ---- */

  const inverse = new Matrix4();
  const localRay = new Ray();
  const bounds = new Map<BufferGeometry, true>();
  const hitOf = (thing: Thing): { at: Vector3; away: number } | null => {
    // A quick look at each piece's box first, and only then at its surface.
    let near = false;
    thing.lean.updateWorldMatrix(true, true);
    thing.lean.traverse((node) => {
      const mesh = node as Mesh;
      if (near || !mesh.isMesh) return;
      if (!bounds.has(mesh.geometry)) {
        mesh.geometry.computeBoundingBox();
        bounds.set(mesh.geometry, true);
      }
      localRay.copy(ray.ray).applyMatrix4(inverse.copy(mesh.matrixWorld).invert());
      near = localRay.intersectsBox(mesh.geometry.boundingBox!);
    });
    if (!near) return null;
    const hit = ray.intersectObject(thing.lean, true)[0];
    return hit ? { at: hit.point, away: hit.distance } : null;
  };
  const pick = (x: number, y: number) => {
    if (lost || !shown || phase === "waiting") return -1;
    aim(x, y);
    let [best, away] = [-1, Infinity];
    for (const thing of things) {
      const hit = hitOf(thing);
      if (hit && hit.away < away) [best, away] = [thing.index, hit.away];
    }
    return best;
  };
  const find = (index: number) => things.find((thing) => thing.index === index);

  /** Where the hand is, in the plane it took hold in, kept inside the section. */
  const handAt = (x: number, y: number, depth: number) => {
    aim(x, y);
    const { origin, direction } = ray.ray;
    const t = (depth - origin.z) / direction.z;
    const side = view.width / view.scale / 2 - 2;
    return new Vec2(clamp(origin.x + direction.x * t, -side, side) / unit, clamp(origin.y + direction.y * t, 1, view.top - 2) / unit);
  };

  const release = () => {
    if (!hold) return;
    const { thing, joint } = hold;
    world.destroyJoint(joint);
    thing.body.setAngularDamping(0.12);
    thing.body.setBullet(false);
    if (events.still()) {
      thing.body.setLinearVelocity(new Vec2(0, 0));
      thing.body.setAngularVelocity(0);
    } else {
      const v = thing.body.getLinearVelocity();
      const fast = Math.hypot(v.x, v.y);
      if (fast > 34) thing.body.setLinearVelocity(new Vec2((v.x * 34) / fast, (v.y * 34) / fast));
    }
    hold = null;
    calm = nudges = 0;
    stir();
  };

  let showing: AnimationPlaybackControls | null = null;
  const show = (index: number) => {
    showing?.stop();
    const from = things.map((thing) => thing.forward);
    const move = (t: number) => {
      things.forEach((thing, i) => (thing.forward = mix(from[i], thing.index === index ? 1 : 0, t)));
      if (resting) place(1);
      wake();
    };
    if (events.still()) move(1);
    else showing = animate(0, 1, { type: "spring", visualDuration: 0.28, bounce: 0, onUpdate: move });
  };

  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    shown = false;
    release();
    canvas.classList.add("opacity-0");
    events.onLost();
  };
  const onRestored = () => {
    lost = false;
    // The old one went with the old context; there is nothing left to free.
    buildEnvironment();
    wake();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  const corner = new Vec3();
  return {
    drop: () => {
      if (phase !== "waiting") return;
      phase = "falling";
      stir();
    },
    settle: () => {
      if (phase !== "loose") settle();
    },
    pick,
    grab: (index, x, y) => {
      const thing = find(index);
      if (!thing || hold || !thing.body.isActive()) return;
      aim(x, y);
      const depth = hitOf(thing)?.at.z ?? 0;
      const target = handAt(x, y, depth);
      thing.body.setAwake(true);
      thing.body.setBullet(true);
      // Hanging from a hand it swings, and the swing dies away.
      thing.body.setAngularDamping(3.2);
      // The hand is strong but not endlessly: a big wheel comes along later than a small ball.
      const heavy = clamp(Math.log2(thing.mass / 0.3) / 5);
      const joint = new Joint({ maxForce: thing.mass * mix(1500, 560, heavy), frequencyHz: mix(7, 3.6, heavy), dampingRatio: mix(0.8, 0.95, heavy) }, anchor, thing.body, target);
      world.createJoint(joint);
      hold = { thing, joint, depth, target };
      if (phase === "falling") phase = things.every((each) => each.body.isActive()) ? "loose" : phase;
      stir();
    },
    carry: (x, y) => {
      if (!hold) return;
      hold.target = handAt(x, y, hold.depth);
      stir();
    },
    release,
    hop: (index) => {
      const thing = find(index);
      if (!thing || events.still() || !thing.body.isActive()) return;
      thing.body.setAwake(true);
      thing.body.setLinearVelocity(new Vec2(0, 7.4));
      thing.body.setAngularVelocity(thing.product.shape.kind === "round" ? -0.5 : 0.25);
      stir();
    },
    show,
    boxOf: (index, forward) => {
      const thing = find(index);
      if (!thing) return null;
      // Where it is going, not where the spring has got to, so a card is placed once.
      const was = thing.forward;
      thing.forward = forward ?? was;
      place(resting ? 1 : owed / beat);
      thing.holder.updateWorldMatrix(true, true);
      sizes.setFromObject(thing.lean);
      thing.forward = was;
      place(resting ? 1 : owed / beat);
      const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
      for (let i = 0; i < 8; i++) {
        corner.set(i & 1 ? sizes.min.x : sizes.max.x, i & 2 ? sizes.min.y : sizes.max.y, i & 4 ? sizes.min.z : sizes.max.z).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
        const [px, py] = [((corner.x + 1) / 2) * view.width, ((1 - corner.y) / 2) * view.height];
        box.left = Math.min(box.left, px);
        box.right = Math.max(box.right, px);
        box.top = Math.min(box.top, py);
        box.bottom = Math.max(box.bottom, py);
      }
      return box;
    },
    setVisible: (next) => {
      visible = next;
      before = 0;
      if (visible) wake();
    },
    dispose: () => {
      gone = true;
      builds += 1;
      showing?.stop();
      if (pending) cancelAnimationFrame(pending);
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      const textures = new Set<{ dispose: () => void }>();
      const drop = (object: Object3D) =>
        object.traverse((node) => {
          const mesh = node as Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry.dispose();
          for (const material of [mesh.material].flat()) {
            for (const value of Object.values(material)) if (value && typeof value === "object" && "isTexture" in value) textures.add(value as { dispose: () => void });
            material.dispose();
          }
        });
      drop(scene);
      loaded.forEach((model) => void model.then(drop, () => {}));
      textures.forEach((texture) => texture.dispose());
      contactTargets.forEach((target) => target.dispose());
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

/* ---- The section ---- */

/** `poster` until the pile is ready to draw; `flat` when it can't be (no WebGL, or a model that failed). */
type Status = "poster" | "ready" | "flat";

/** What a press on the page is for, before it is for the pile. */
const pressable = "a, button, input, select, textarea, label, summary, [role=button], [data-slot=cards] [data-open]";

const inTiers = (arrangements: FooterProductPileProps["arrangements"], id: string) => {
  const has = (tier: Tier) => arrangements[tier].drops.some((drop) => drop.id === id);
  return cn(has("narrow") ? "block" : "hidden", has("medium") ? "md:block" : "md:hidden", has("wide") ? "lg:block" : "lg:hidden");
};

/** Puts a line-break opportunity before the "@" of an email label; other labels pass through. */
function linkText(label: string) {
  const at = label.indexOf("@");
  if (at <= 0) return label;
  return (
    <>
      {label.slice(0, at)}
      <wbr />
      {label.slice(at)}
    </>
  );
}

export function FooterProductPile({
  headline,
  subhead,
  actions,
  columns,
  contact,
  contactLabel = "Visit",
  hours,
  hoursLabel = "Hours",
  products,
  arrangements,
  pileLabel = "In the pile",
  linkLabel = (name) => `See ${name}`,
  copyright,
  legal = [],
  tone = "inverse",
  className,
}: FooterProductPileProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [status, setStatus] = useState<Status>("poster");
  const [open, setOpen] = useState(-1);
  /** Without JavaScript the cards can't be placed, so they stay away and a plain row of links stands in for them. */
  const [scripted, setScripted] = useState(false);
  useEffect(() => setScripted(true), []);

  const rootRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLUListElement>(null);
  const pile = useRef<Pile | null>(null);
  const openRef = useRef(-1);
  /** The product whose link has focus. */
  const focusRef = useRef(-1);
  /** Set when the window itself loses focus: coming back is not a new visit to the link. */
  const awayRef = useRef<{ card: Element; open: boolean } | null>(null);
  /** The open card's place, kept while it is open so it doesn't jump about, and scrolls with its object. */
  const spot = useRef<(CardPlace & { width: number; height: number }) | null>(null);

  /** Sets the open card beside its object, or the focus ring around the object if its card is put away. */
  const placeCard = (resting?: number) => {
    const [root, item] = [rootRef.current, cardsRef.current?.children[openRef.current < 0 ? focusRef.current : openRef.current] as HTMLElement | undefined];
    if (!root || !item) return;
    const box = pile.current?.boxOf(openRef.current < 0 ? focusRef.current : openRef.current, openRef.current < 0 ? resting : 1);
    const [all, zone] = [root.getBoundingClientRect(), zoneRef.current!.getBoundingClientRect()];
    if (openRef.current < 0) {
      const [ring, from] = [item.querySelector<HTMLElement>("[data-slot=ring]"), item.getBoundingClientRect()];
      if (!ring || !box) return;
      const around = ringAround(box, all);
      ring.style.inset = "0 auto auto 0";
      ring.style.width = `${Math.round(around.right - around.left)}px`;
      ring.style.height = `${Math.round(around.bottom - around.top)}px`;
      ring.style.transform = `translate(${Math.round(around.left + all.left - from.left)}px, ${Math.round(around.top + all.top - from.top)}px)`;
      return;
    }
    if (!box) {
      // Reached by keyboard before the pile is there: at the pile's own top corner.
      item.style.transform = "translate(16px, 16px)";
      return;
    }
    const card = { width: item.offsetWidth, height: item.offsetHeight };
    if (spot.current?.width !== all.width || spot.current.height !== all.height) {
      const words = Array.from(root.querySelectorAll(wordParts), (element) => {
        const r = element.getBoundingClientRect();
        return { left: r.left - all.left - cardGap, top: r.top - all.top - cardGap, right: r.right - all.left + cardGap, bottom: r.bottom - all.top + cardGap };
      });
      // With the keyboard the page scrolls to the card; a press never scrolls, so the card keeps to what is on screen.
      const seen = focusRef.current === openRef.current ? { top: 0, bottom: all.height } : { top: -all.top, bottom: window.innerHeight - all.top };
      spot.current = { ...placeCardBeside(box, card, all, seen, words), width: all.width, height: all.height };
    }
    const [x, y] = cardSpots(box, card, all.width, spot.current)[spot.current.side];
    const top = zone.top - all.top;
    item.style.transform = `translate(${Math.round(x)}px, ${Math.round(y - top)}px)`;
    // It grows out of its object.
    item.style.setProperty("--card-from", `${Math.round(clamp((box.left + box.right) / 2 - x, 0, card.width))}px ${Math.round(clamp((box.top + box.bottom) / 2 - y, 0, card.height))}px`);
    // Scrolled to, it brings its object along if the screen is tall enough for both.
    const [up, down] = [Math.max(0, y - box.top), Math.max(0, box.bottom - y - card.height)];
    const both = up + card.height + down + 2 * cardEdge <= window.innerHeight;
    item.style.scrollMarginBlock = `${Math.round(cardEdge + (both ? up : 0))}px ${Math.round(cardEdge + (both ? down : 0))}px`;
  };
  const placeCardRef = useRef(placeCard);
  placeCardRef.current = placeCard;

  const choose = (index: number) => {
    if (openRef.current === index) return;
    openRef.current = index;
    spot.current = null;
    if (index >= 0) placeCardRef.current();
    pile.current?.show(index);
    setOpen(index);
  };
  const chooseRef = useRef(choose);
  chooseRef.current = choose;
  /** The browser scrolls to a focused link where it was, before its card has moved beside its object. */
  const reveal = () => cardsRef.current?.children[openRef.current]?.scrollIntoView({ block: "nearest", inline: "nearest" });

  /* Load three, planck and the models when the section is near the screen; move and draw only while it's on screen. */
  useEffect(() => {
    const [root, host, zone] = [rootRef.current, hostRef.current, zoneRef.current];
    if (!root || !host || !zone) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const [medium, wide] = ["(min-width: 768px)", "(min-width: 1024px)"].map((query) => window.matchMedia(query));
    let cancelled = false;
    let started = false;
    let onScreen = false;
    /** Has the visitor already seen the poster's pile? Then it doesn't fall again. */
    let seenPoster = false;
    let zoneSeen = false;

    const load = async () => {
      started = true;
      try {
        const created = await createPile(root, host, zone, products, arrangements, {
          still: () => calm.matches,
          tier: () => (wide.matches ? "wide" : medium.matches ? "medium" : "narrow"),
          onReady: () => !cancelled && setStatus("ready"),
          onLost: () => {
            if (cancelled) return;
            chooseRef.current(-1);
            setStatus("poster");
          },
          onFrame: () => (openRef.current >= 0 || focusRef.current >= 0) && placeCardRef.current(),
        });
        if (cancelled) return created.dispose();
        pile.current = created;
        if (seenPoster || calm.matches) created.settle();
        else if (zoneSeen) created.drop();
        created.setVisible(onScreen);
        if (openRef.current >= 0) {
          created.show(openRef.current);
          placeCardRef.current();
          reveal();
        }
      } catch {
        // No WebGL, or a model failed: the poster, with the products as plain links.
        if (!cancelled) setStatus("flat");
      }
    };
    const nearby = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && !started && void load(), { rootMargin: "100% 0px" });
    const seen = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      pile.current?.setVisible(onScreen);
    });
    const arrived = new IntersectionObserver(
      (entries) => {
        zoneSeen = entries[entries.length - 1].isIntersecting;
        if (!zoneSeen) return;
        if (pile.current) pile.current.drop();
        else seenPoster = true;
      },
      { threshold: 0.35 },
    );
    nearby.observe(root);
    seen.observe(root);
    arrived.observe(zone);

    /* ---- Hands: the section listens, so the canvas never stands in the way of a link. ---- */
    let press: { id: number; index: number; x: number; y: number; touch: boolean; held: boolean; moved: boolean } | null = null;
    let handled = false;
    let hover = 0;
    const local = (event: PointerEvent): [number, number] => {
      const box = root.getBoundingClientRect();
      return [event.clientX - box.left, event.clientY - box.top];
    };
    const isPage = (target: EventTarget | null) => target instanceof Element && target.closest(pressable) !== null;
    const point = (event: PointerEvent) => {
      if (press || event.pointerType === "touch" || hover) return;
      hover = requestAnimationFrame(() => {
        hover = 0;
        if (!press) root.style.cursor = !isPage(event.target) && (pile.current?.pick(...local(event)) ?? -1) >= 0 ? "grab" : "";
      });
    };
    const down = (event: PointerEvent) => {
      handled = false;
      if (press || !pile.current || !event.isPrimary || event.button !== 0 || isPage(event.target)) return;
      const [x, y] = local(event);
      const index = pile.current.pick(x, y);
      if (index < 0) return;
      const touch = event.pointerType === "touch";
      press = { id: event.pointerId, index, x, y, touch, held: false, moved: false };
      handled = true;
      if (!touch) root.style.cursor = "grabbing";
    };
    const move = (event: PointerEvent) => {
      if (!press || event.pointerId !== press.id) return point(event);
      const [x, y] = local(event);
      if (!press.held) {
        const [dx, dy] = [Math.abs(x - press.x), Math.abs(y - press.y)];
        if (Math.max(dx, dy) < slop) return;
        press.moved = true;
        // A finger moving up or down is scrolling the page; only sideways picks a thing up.
        if (press.touch && dx < dy) return;
        press.held = true;
        root.setPointerCapture(press.id);
        chooseRef.current(-1);
        pile.current?.grab(press.index, press.x, press.y);
      }
      pile.current?.carry(x, y);
    };
    const up = (event: PointerEvent) => {
      if (!press || event.pointerId !== press.id) return;
      const { held, moved, index } = press;
      press = null;
      root.style.cursor = "";
      if (held) pile.current?.release();
      else if (event.type === "pointerup" && !moved) {
        pile.current?.hop(index);
        chooseRef.current(index);
      }
      if (event.type === "pointerup" && event.pointerType !== "touch") point(event);
    };
    /** Taking hold of an object in front of the words doesn't select them. */
    const noSelect = (event: Event) => press && event.preventDefault();
    const elsewhere = (event: MouseEvent) => {
      if (handled) handled = false;
      else if (!(event.target instanceof Element && event.target.closest("[data-slot=cards] [data-open]"))) chooseRef.current(-1);
    };
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || openRef.current < 0) return;
      chooseRef.current(-1);
      // Focus stays on the link, so the next Tab goes on from here; the ring moves to the object.
      if (focusRef.current < 0) return;
      // Around where the object is going back to, so the scroll ends on it.
      placeCardRef.current(0);
      cardsRef.current?.children[focusRef.current]?.querySelector("[data-slot=ring]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    root.addEventListener("pointerdown", down);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerup", up);
    root.addEventListener("pointercancel", up);
    root.addEventListener("mousedown", noSelect);
    root.addEventListener("dragstart", noSelect);
    document.addEventListener("click", elsewhere);
    document.addEventListener("keydown", escape);

    return () => {
      cancelled = true;
      nearby.disconnect();
      seen.disconnect();
      arrived.disconnect();
      if (hover) cancelAnimationFrame(hover);
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", up);
      root.removeEventListener("mousedown", noSelect);
      root.removeEventListener("dragstart", noSelect);
      document.removeEventListener("click", elsewhere);
      document.removeEventListener("keydown", escape);
      root.style.cursor = "";
      pile.current?.dispose();
      pile.current = null;
    };
    // Products and arrangements are read once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onCardFocus = (event: FocusEvent, index: number) => {
    const away = awayRef.current;
    awayRef.current = null;
    focusRef.current = index;
    const back = away?.card === event.currentTarget;
    if (openRef.current === index || (back && !away?.open)) return;
    // Someone tabbing through doesn't wait for the fall.
    pile.current?.settle();
    choose(index);
    if (!back) reveal();
  };
  const onCardBlur = (event: FocusEvent) => {
    awayRef.current = document.activeElement === event.target ? { card: event.currentTarget, open: openRef.current === focusRef.current } : null;
    focusRef.current = -1;
    if (!cardsRef.current?.contains(event.relatedTarget)) choose(-1);
  };

  const ratio = ({ across, rise }: FooterProductPileArrangement) => `${across} / ${rise + apron}`;
  const sizes = { "--pile-narrow": ratio(arrangements.narrow), "--pile-medium": ratio(arrangements.medium), "--pile-wide": ratio(arrangements.wide) } as CSSProperties;

  const plainLinks = (
    <div className={plainClasses}>
      <p id={`${id}-plain`} className="text-muted type-eyebrow">
        {pileLabel}
      </p>
      <ul aria-labelledby={`${id}-plain`} className="flex flex-wrap gap-x-6">
        {products.map((product) => (
          <li key={product.id} className={linkItemClasses}>
            <TextLink href={product.href} variant="quiet" className={linkClasses}>
              {product.name}
            </TextLink>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div ref={rootRef} className={cn(rootClasses, className)} data-pattern="footer-product-pile" data-status={status}>
      {/* WMDS Band: full width, the page grid inside. Its own spacing is off: the top is Band `lg`, the legal row closes it. */}
      <Band as="footer" tone={tone} spacing="none">
        <div className={introClasses} data-words="">
          <h2 className={headlineClasses} data-slot="headline">
            {headline}
          </h2>
          {subhead != null ? (
            <p className={subheadClasses} data-slot="subhead" data-slot-optional="">
              {subhead}
            </p>
          ) : null}
          {actions != null ? (
            <div className={actionsClasses} data-slot="actions" data-slot-optional="">
              {actions}
            </div>
          ) : null}
        </div>

        <div className={detailsClasses} data-words="">
          <nav aria-label="Footer" className="contents" data-slot="columns">
            {columns.map((column, i) => (
              <div key={column.label}>
                <p id={`${id}-c${i}`} className={labelClasses}>
                  {column.label}
                </p>
                <ul aria-labelledby={`${id}-c${i}`} className="-my-3 lg:-my-1">
                  {column.links.map((link) => (
                    <li key={link.label} className={linkItemClasses}>
                      <TextLink href={link.href} variant="quiet" external={link.external} className={linkClasses}>
                        {linkText(link.label)}
                      </TextLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          {contact != null ? (
            <div data-slot="contact" data-slot-optional="">
              <p className={labelClasses}>{contactLabel}</p>
              <address className={contactClasses}>{contact}</address>
            </div>
          ) : null}
          {hours && hours.length > 0 ? (
            <div data-slot="hours" data-slot-optional="">
              <p id={`${id}-hours`} className={labelClasses}>
                {hoursLabel}
              </p>
              <dl aria-labelledby={`${id}-hours`} className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-fg type-body">
                {hours.map((row) => (
                  <div key={row.days} className="contents">
                    <dt>{row.days}</dt>
                    <dd className="tabular-nums">{row.time}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </div>

        <div ref={zoneRef} className={pileClasses} style={sizes} data-slot="pile">
          <picture>
            <source media="(min-width: 1024px)" srcSet={arrangements.wide.poster} />
            <source media="(min-width: 768px)" srcSet={arrangements.medium.poster} />
            {/* Decorative: the products are named in the list below. */}
            <img src={arrangements.narrow.poster} alt="" loading="lazy" decoding="async" draggable={false} className={posterClasses} />
          </picture>
          {status === "flat" ? null : (
            <ul ref={cardsRef} aria-label={pileLabel} data-slot="cards" hidden={!scripted}>
              {products.map((product, i) => (
                <li
                  key={product.id}
                  className={cn(cardItemClasses, inTiers(arrangements, product.id), open === i ? undefined : "pointer-events-none")}
                  data-open={open === i ? "" : undefined}
                  onFocus={(event) => onCardFocus(event, i)}
                  onBlur={onCardBlur}
                >
                  <motion.div className="origin-(--card-from)" initial={false} animate={open === i ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }} transition={reduce ? { duration: 0 } : { duration: open === i ? 0.18 : 0.12, ease: [0.23, 1, 0.32, 1] }}>
                    <Card padding="md" tone="light">
                      <p className="text-fg type-heading-4">{product.name}</p>
                      <p className="mt-1 text-pretty text-muted type-body">{product.text}</p>
                      <p className="mt-2 text-fg type-body">
                        <TextLink href={product.href} className="-mb-2 inline-block py-3">
                          {linkLabel(product.name)}
                        </TextLink>
                      </p>
                    </Card>
                  </motion.div>
                  <span aria-hidden="true" className={cn(ringClasses, open === i ? undefined : "group-has-[a:focus-visible]/card:visible")} data-slot="ring" />
                </li>
              ))}
            </ul>
          )}
        </div>

        {status === "flat" ? plainLinks : <noscript className="contents">{plainLinks}</noscript>}

        <div className={legalRowClasses}>
          <p data-slot="copyright">{copyright}</p>
          {legal.length > 0 ? (
            <ul className="flex flex-wrap gap-x-6" data-slot="legal">
              {legal.map((link) => (
                <li key={link.label}>
                  <TextLink href={link.href} variant="quiet" className="inline-block py-3">
                    {link.label}
                  </TextLink>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Band>
      <div ref={hostRef} aria-hidden="true" className={stageClasses} data-slot="stage" />
    </div>
  );
}
