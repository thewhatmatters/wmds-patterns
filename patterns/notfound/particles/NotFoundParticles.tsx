/**
 * Not Found — Particles: a 404 page whose big "404" is drawn in a few thousand dots (after Infracorp's 404, where
 * the numerals are a cloud the pointer disturbs). The dots gather into the numerals when the page opens; moving
 * the pointer over them pushes them aside and they spring back; a tap scatters them. Under the numerals sit the
 * words that matter: what happened, one way home and a few useful pages.
 *
 * It's a plain 2D canvas (no 3D library): the numerals are the display type's own glyphs, sampled into dots, so
 * they always match the page's heading face. The same "404" is in the page as text under the canvas, and it is what
 * shows without JavaScript or canvas. The canvas is decoration and hidden from screen readers; the h1 says what
 * happened. Nothing moves on its own after the dots have gathered: the loop stops once they settle and wakes only
 * for the pointer. With reduced motion the dots are simply drawn in place.
 */
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Band, cn, type BandTone } from "@thewhatmatters/wmds";

export interface NotFoundParticlesProps {
  /** The h1: what happened, in a line. */
  heading: ReactNode;
  /** One or two sentences: why it happened and what to do. */
  message: ReactNode;
  /** The whole action row: usually one WMDS `<Button>` home. */
  actions: ReactNode;
  /** Optional: a few useful pages as plain links (WMDS `TextLink`s), shown under the actions. */
  links?: ReactNode;
  /** The numerals. Default "404". */
  code?: string;
  /** The WMDS Band tone. Default `default`. */
  tone?: BandTone;
  className?: string;
}

/* Every class is written out in full (never interpolated) so Tailwind sees it. */

const stackClasses = "col-span-full flex flex-col items-center py-8 text-center md:py-16";
/** The numerals' box: the text sets its size, the canvas lies over it. */
const numeralsBoxClasses = "relative isolate w-full select-none";
const numeralsClasses =
  "block text-center font-[family-name:var(--font-family-heading)] text-[length:clamp(7rem,32vw,24rem)] leading-[0.9] font-semibold tracking-tight text-fg transition-opacity duration-300 motion-reduce:transition-none data-[ready=true]:opacity-0";
const canvasClasses = "absolute inset-0 size-full touch-pan-y";
const headingClasses = "mt-8 max-w-[24ch] text-balance type-heading-1 text-fg md:mt-12";
const messageClasses = "mt-4 max-w-[34rem] text-pretty type-large text-muted";
const actionsClasses = "mt-8 flex flex-wrap items-center justify-center gap-3";
const linksClasses = "mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 type-body";

/** Dots: about this many rows of dots in the numerals, and a cap so a huge screen stays cheap. */
const ROWS = 52;
const MAX_DOTS = 16000;

interface Dots {
  hx: Float32Array;
  hy: Float32Array;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  count: number;
}

/** Sample the box's text into dot home positions (in CSS pixels). */
/** Spacing between dots for a numerals box this tall. */
function stepOf(height: number) {
  return Math.max(3, Math.round(height / ROWS));
}

function sample(label: HTMLElement, width: number, height: number, step: number): Dots | null {
  const probe = document.createElement("canvas");
  probe.width = width;
  probe.height = height;
  const ctx = probe.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const style = getComputedStyle(label);
  ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#000";
  ctx.fillText(label.textContent ?? "", width / 2, height / 2);
  const { data } = ctx.getImageData(0, 0, width, height);
  const homes: number[] = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (data[(y * width + x) * 4 + 3] > 128) homes.push(x, y);
    }
  }
  // Too many dots on a huge screen: widen the spacing instead of dropping some at random.
  if (homes.length / 2 > MAX_DOTS) return sample(label, width, height, step + 1);
  const count = homes.length / 2;
  if (count === 0) return null;
  const hx = new Float32Array(count);
  const hy = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    hx[i] = homes[i * 2] + (Math.random() - 0.5) * step * 0.5;
    hy[i] = homes[i * 2 + 1] + (Math.random() - 0.5) * step * 0.5;
  }
  return { hx, hy, x: new Float32Array(hx), y: new Float32Array(hy), vx: new Float32Array(count), vy: new Float32Array(count), count };
}

export function NotFoundParticles({ heading, message, actions, links, code = "404", tone = "default", className }: NotFoundParticlesProps) {
  const headingId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLParagraphElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const label = labelRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!box || !label || !canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dots: Dots | null = null;
    let width = 0;
    let height = 0;
    let ratio = 1;
    let ink = "#000";
    let frame = 0;
    let last = 0;
    let pointer: { x: number; y: number } | null = null;
    let impulse = 0;

    function draw() {
      if (!dots) return;
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx!.clearRect(0, 0, width, height);
      ctx!.fillStyle = ink;
      const size = Math.max(1.4, stepOf(height) * 0.42);
      ctx!.beginPath();
      for (let i = 0; i < dots.count; i++) ctx!.rect(dots.x[i], dots.y[i], size, size);
      ctx!.fill();
    }

    function tick(now: number) {
      frame = 0;
      if (!dots) return;
      const dt = Math.min(2, (now - last) / 16.67 || 1);
      last = now;
      const radius = Math.max(70, height * 0.32);
      const push = impulse > 0 ? 7 : 1.6;
      let moving = false;
      for (let i = 0; i < dots.count; i++) {
        let fx = (dots.hx[i] - dots.x[i]) * 0.045;
        let fy = (dots.hy[i] - dots.y[i]) * 0.045;
        if (pointer) {
          const dx = dots.x[i] - pointer.x;
          const dy = dots.y[i] - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < radius * radius && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const falloff = 1 - d / radius;
            fx += (dx / d) * falloff * falloff * push;
            fy += (dy / d) * falloff * falloff * push;
          }
        }
        dots.vx[i] = (dots.vx[i] + fx * dt) * 0.86;
        dots.vy[i] = (dots.vy[i] + fy * dt) * 0.86;
        dots.x[i] += dots.vx[i] * dt;
        dots.y[i] += dots.vy[i] * dt;
        if (!moving && (Math.abs(dots.vx[i]) > 0.02 || Math.abs(dots.vy[i]) > 0.02 || Math.abs(dots.hx[i] - dots.x[i]) > 0.3 || Math.abs(dots.hy[i] - dots.y[i]) > 0.3)) moving = true;
      }
      if (impulse > 0) impulse -= dt;
      draw();
      // Keep going while the dots are moving or the pointer is over them; then sleep until the next move.
      if (moving || pointer) frame = requestAnimationFrame(tick);
    }

    function wake() {
      if (still || frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function build(gather: boolean) {
      const rect = box!.getBoundingClientRect();
      width = Math.round(rect.width);
      height = Math.round(rect.height);
      if (width < 40 || height < 40) return;
      ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas!.width = Math.round(width * ratio);
      canvas!.height = Math.round(height * ratio);
      ink = getComputedStyle(label!).color;
      dots = sample(label!, width, height, stepOf(height));
      if (!dots) return;
      if (!still && gather) {
        // Start scattered, so the numerals gather when the page opens.
        for (let i = 0; i < dots.count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const reach = 40 + Math.random() * Math.max(width, height) * 0.25;
          dots.x[i] = dots.hx[i] + Math.cos(angle) * reach;
          dots.y[i] = dots.hy[i] + Math.sin(angle) * reach;
        }
      }
      label!.dataset.ready = "true";
      draw();
      wake();
    }

    function move(event: PointerEvent) {
      const rect = box!.getBoundingClientRect();
      pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      if (event.pointerType !== "mouse") impulse = 14; // a tap or touch scatters them harder, for a moment
      wake();
    }
    function leave() {
      pointer = null;
      wake();
    }

    // Fonts can arrive after mount: sample once they're in, and again when the box resizes.
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (!cancelled) build(true);
    });
    const resize = new ResizeObserver(() => {
      if (dots) build(false);
    });
    resize.observe(box);
    if (!still) {
      box.addEventListener("pointermove", move);
      box.addEventListener("pointerdown", move);
      box.addEventListener("pointerleave", leave);
      box.addEventListener("pointercancel", leave);
    }
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerdown", move);
      box.removeEventListener("pointerleave", leave);
      box.removeEventListener("pointercancel", leave);
      delete label.dataset.ready;
    };
  }, [code]);

  return (
    <div className={cn("relative w-full", className)} data-pattern="notfound-particles">
      {/* WMDS Band: full width, the page grid inside, Band `md` spacing (48 top and bottom; Spacing S8). */}
      <Band tone={tone} aria-labelledby={headingId}>
        <div className={stackClasses}>
          <div ref={boxRef} className={numeralsBoxClasses} data-slot="numerals">
            <p ref={labelRef} className={numeralsClasses} aria-hidden="true">
              {code}
            </p>
            <canvas ref={canvasRef} className={canvasClasses} aria-hidden="true" />
          </div>
          <h1 id={headingId} className={headingClasses} data-slot="heading">
            {heading}
          </h1>
          <p className={messageClasses} data-slot="message">
            {message}
          </p>
          <div className={actionsClasses} data-slot="actions">
            {actions}
          </div>
          {links != null ? (
            <div className={linksClasses} data-slot="links" data-slot-optional="">
              {links}
            </div>
          ) : null}
        </div>
      </Band>
    </div>
  );
}
