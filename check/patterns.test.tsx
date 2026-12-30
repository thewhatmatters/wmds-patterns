/**
 * Every pattern folder (patterns/<type>/<variant>/) must render with the installed WMDS, ship its files,
 * import only WMDS and React, and have a row in SKILL.md. A WMDS change that breaks a pattern fails here.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ComponentType } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { findWalk, walkLength, type NeighbourhoodPoint } from "../patterns/locations/neighbourhood-model/LocationsNeighbourhoodModel";
import { door as hotelDoor, places } from "../patterns/locations/neighbourhood-model/example";
import { area, hotel } from "../patterns/locations/neighbourhood-model/example-area";

const root = join(import.meta.dirname, "..");
const patternsDir = join(root, "patterns");
const skill = readFileSync(join(root, "SKILL.md"), "utf8");

type ExampleModule = {
  default: ComponentType<{ nav?: undefined; as?: "h1" | "h2"; variant?: string }>;
  meta: { name: string; purpose: string; type: string; variants?: { id: string; label: string }[] };
};
const examples = import.meta.glob<ExampleModule>("../patterns/*/*/example.tsx");

const folders = readdirSync(patternsDir).flatMap((type) =>
  readdirSync(join(patternsDir, type)).map((variant) => `${type}/${variant}`),
);

const voidTags = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

/** The opening tag of each h1 / h2 that is centred on phones: a bare `text-center` on it or on an ancestor. */
function centredHeadings(html: string): string[] {
  const bare = /class="[^"]*(?<![:\w-])text-center\b/;
  const stack: { tag: string; centred: boolean }[] = [];
  const found: string[] = [];
  for (const match of html.matchAll(/<(\/?)([a-z][a-z0-9-]*)\b[^>]*?(\/?)>/g)) {
    const [whole, closing, tag, selfClosing] = match;
    if (closing) {
      const at = stack.map((open) => open.tag).lastIndexOf(tag);
      if (at !== -1) stack.length = at;
      continue;
    }
    const centred = bare.test(whole) || (stack.at(-1)?.centred ?? false);
    if ((tag === "h1" || tag === "h2") && centred) found.push(whole);
    if (!selfClosing && !voidTags.has(tag)) stack.push({ tag, centred });
  }
  return found;
}

describe.each(folders)("patterns/%s", (folder) => {
  const dir = join(patternsDir, folder);
  const files = readdirSync(dir);

  it("ships example.tsx, README.md and light, dark and mobile screenshots", () => {
    for (const file of ["example.tsx", "README.md", "light.png", "dark.png", "mobile.png"]) {
      expect(files, `${folder}/${file}`).toContain(file);
    }
  });

  it("imports only @thewhatmatters/wmds, React, Motion and its own files", () => {
    for (const file of files.filter((name) => /\.tsx?$/.test(name))) {
      const source = readFileSync(join(dir, file), "utf8");
      // three (MIT) only where the 3D is the point (Products — Turntable, 2026-12-16; Work — Globe, 2026-12-17;
      // Locations — Neighbourhood Model, 2026-12-23; Products — Taken Apart, 2026-12-25;
      // Footer — Product Pile, 2026-12-26), and only as types or behind a dynamic import, so it is never in a
      // page's first bundle.
      const threeAllowed = ["products/turntable", "products/taken-apart", "work/globe", "locations/neighbourhood-model", "footer/product-pile"].includes(folder);
      // planck (MIT, Box2D) only where things have weight: the same rule, types or a dynamic import.
      const planckAllowed = folder === "footer/product-pile";
      for (const [statement, from] of source.matchAll(/^import\s[^;]*?from "([^"]+)"/gm)) {
        if (from === "three" && threeAllowed && (/^import type\s/.test(statement) || file.startsWith("example-"))) continue;
        if (from === "planck" && planckAllowed && /^import type\s/.test(statement)) continue;
        // Motion (motion.dev) is a WMDS peer, so patterns may use it for motion (Randy, 2026-10-29).
        expect(from, `${folder}/${file}`).toMatch(/^(@thewhatmatters\/wmds|react|motion\/react$|\.\/)/);
      }
      if (!threeAllowed) expect(source, `${folder}/${file}: three`).not.toMatch(/import\("three"\)/);
      if (!planckAllowed) expect(source, `${folder}/${file}: planck`).not.toMatch(/import\("planck"\)/);
    }
  });

  it("keeps any background video decorative: muted, looping, inline, hidden, no controls (ux-best-practices Media)", async () => {
    const load = examples[`../patterns/${folder}/example.tsx`];
    const mod = await load();
    const Example = mod.default;
    const variants: (string | undefined)[] = mod.meta.variants ? mod.meta.variants.map((option) => option.id) : [undefined];
    for (const variant of variants) {
      const html = renderToString(variant ? <Example variant={variant} /> : <Example />);
      for (const tag of html.match(/<video[^>]*>/g) ?? []) {
        expect(tag, `${folder} ${variant ?? ""}`).toMatch(/\smuted(=|\s|>)/);
        expect(tag).toMatch(/\sloop(=|\s|>)/);
        expect(tag).toMatch(/\splaysInline|\splaysinline/);
        expect(tag).toMatch(/aria-hidden="true"/);
        expect(tag).not.toMatch(/\scontrols(=|\s|>)/);
      }
      // No play / pause control for a background video (Randy, 2026-11-06: "for heroes, it doesn't matter").
      expect(html, `${folder} ${variant ?? ""}`).not.toMatch(/aria-label="(Play|Pause) background video"/);
    }
  });

  it("shows no visible pause / play control (Randy, 2026-11-06: none on any pattern)", () => {
    for (const file of files.filter((name) => name.endsWith(".tsx"))) {
      const source = readFileSync(join(dir, file), "utf8");
      // A drifting WMDS Carousel keeps its Pause out of sight until keyboard focus.
      if (/<Carousel[\s\S]*?autoplay=/.test(source)) expect(source, `${folder}/${file}: Carousel pause`).toMatch(/pause: "on-focus"/);
      expect(source, `${folder}/${file}: play/pause button`).not.toMatch(/aria-label=\{?[^}\n]*"(Pause|Play)\b/);
    }
  });

  it("is listed in SKILL.md", () => {
    expect(skill).toContain(`patterns/${folder}`);
  });

  it("renders its example with the installed WMDS, with the landmarks its type needs", async () => {
    const load = examples[`../patterns/${folder}/example.tsx`];
    expect(load, `${folder}/example.tsx`).toBeDefined();
    const mod = await load();
    expect(mod.meta.name).toBeTruthy();
    expect(mod.meta.purpose).toBeTruthy();
    const Example = mod.default;
    const html = renderToString(<Example />);
    if (mod.meta.type === "Footer") {
      // A footer is the page's contentinfo landmark and never holds the page's h1.
      expect(html).toMatch(/<footer[\s>]/);
      expect(html).not.toMatch(/<h1[\s>]/);
      if (/data-pattern="footer-product-pile"/.test(html)) {
        // The server's page already holds everything: each product's name and link, a decorative poster per width, and a
        // stage hidden from screen readers. The canvas itself only ever comes with the script.
        const names = [...html.matchAll(/type-heading-4">([^<]+)</g)].map((match) => match[1]);
        expect(names.length).toBeGreaterThanOrEqual(8);
        const plain = html.slice(html.lastIndexOf("<noscript"));
        for (const name of names) expect(plain, name).toContain(name);
        expect(html).toMatch(/<img[^>]*alt=""/);
        expect(html.match(/<source /g)).toHaveLength(2);
        expect(html).toMatch(/aria-hidden="true"[^>]*data-slot="stage"/);
        expect(html).not.toMatch(/<canvas/);
      }
    } else if (mod.meta.type === "Statement") {
      // A statement is a section with one heading (h2 by default, h1 when used as the hero) and no nav.
      expect(html).toMatch(/<section[\s>]/);
      expect(html.match(/<h[12][\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<nav[\s>]/);
      expect(renderToString(<Example as="h1" />).match(/<h1[\s>]/g)).toHaveLength(1);
    } else if (mod.meta.type === "Header") {
      // A header is the page's banner landmark with its nav; it never holds the page's h1.
      expect(html).toMatch(/<header[\s>]/);
      expect(html).toMatch(/<nav[\s>]/);
      expect(html).not.toMatch(/<h1[\s>]/);
    } else if (mod.meta.type === "Logos") {
      // A logo strip: one h2 (its label) that names it, no h1 and no nav; every mark has its company name as text.
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      expect(html).toMatch(/class="sr-only">[^<]+</);
    } else if (mod.meta.type === "Steps") {
      // A steps section: one h2 that names it, no h1 and no nav, the steps as an ordered list, each with an h3.
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      expect(html).toMatch(/<ol[\s>][\s\S]*<li[\s>][\s\S]*<h3[\s>]/);
      const list = html.match(/<ol[\s>][\s\S]*<\/ol>/)?.[0] ?? "";
      const count = list.match(/<li[\s>]/g)?.length;
      // Steps on a line (Pegged Line): an h3 per step and, before any script runs, the line drawn and every card in its
      // resting place, tilted less than 4 degrees and visible.
      if (/data-slot="stage"/.test(html)) {
        expect(list.match(/<h3[\s>]/g)?.length, `${folder}: an h3 per step`).toBe(count);
        expect(html, `${folder}: the line without JavaScript`).toMatch(/<path[^>]*\sd="M [^"]+"/);
        expect(list.match(/transform:rotate\(-?[0-3](\.\d+)?deg\)/g)?.length, `${folder}: resting tilts`).toBe(count);
        expect(list, `${folder}: hidden before the script`).not.toMatch(/opacity:0|visibility:hidden/);
      }
    } else if (mod.meta.type === "Stats") {
      // A stats section: one h2 that names it, no h1 and no nav, and every figure readable as text (a dl).
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      expect(html).toMatch(/<dl[\s>][\s\S]*<dt[\s>][\s\S]*<dd[\s>]/);
      if (/data-pattern="stats-wheel"/.test(html)) {
        // A wheel (APG Carousel, not a listbox: the figures set no value): one focusable group, named and described,
        // a polite live region for the figure a turn lands on, and two named turn buttons.
        expect(html).not.toMatch(/role="listbox"|role="option"/);
        const group = html.match(/<div[^>]*role="group"[^>]*>/)?.[0] ?? "";
        expect(group, `${folder}: wheel group`).toMatch(/aria-label="[^"]+"/);
        expect(group).toMatch(/aria-describedby="[^"]+"/);
        expect(group).toMatch(/tabindex="0"/);
        expect(html).toMatch(/aria-live="polite"/);
        expect(html).toMatch(/aria-label="Previous figure"/);
        expect(html).toMatch(/aria-label="Next figure"/);
        // Every figure once in the tree: the real rows; the loop's copies are hidden and inert. Every row is placed
        // from the server (the resting pose), never a pile at 0,0.
        const rows = [...html.matchAll(/<div[^>]*style="[^"]*translateY\(calc[^"]*rotateX[^"]*"[^>]*>/g)].map(([tag]) => tag);
        const real = rows.filter((tag) => /data-row=""/.test(tag));
        expect(real.length, `${folder}: real rows`).toBeGreaterThanOrEqual(3);
        for (const tag of rows.filter((row) => !/data-row=""/.test(row))) {
          expect(tag).toMatch(/aria-hidden="true"/);
          expect(tag).toMatch(/\binert=""/);
        }
        for (const tag of real) expect(tag).not.toMatch(/aria-hidden|\binert\b/);
      }
    } else if (mod.meta.type === "Blog" || mod.meta.type === "Resources") {
      // A blog or resources page: the page's main landmark with its one h1 (the title and count), no nav of its own,
      // and a live status line that reads the count out when a filter changes it.
      expect(html).toMatch(/<main[\s>]/);
      expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<nav[\s>]/);
      if (/data-slot="(posts|items)"/.test(html)) expect(html).toMatch(/role="status"/);
    } else if (mod.meta.type === "Journal") {
      // A journal section: one h2, an h3 per post, no h1 and no nav; every post title is a link.
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).toMatch(/<h3[\s>][\s\S]*?<a [^>]*href="[^"]+"/);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
    } else if (mod.meta.type === "Signup") {
      // A signup section: one h2, no h1 and no nav; a real form with a labelled email field and a submit button.
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      expect(html).toMatch(/<form[\s>]/);
      expect(html).toMatch(/<label[\s>]/);
      expect(html).toMatch(/<input[^>]*type="email"/);
      expect(html).toMatch(/<button[^>]*type="submit"/);
    } else if (mod.meta.type === "Team") {
      // A team section: one h2, an h3 per person (their name), no h1 and no nav; the people are a list.
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).toMatch(/<ul[\s>][\s\S]*<li[\s>][\s\S]*<h3[\s>]/);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
    } else if (mod.meta.type === "Features") {
      // A features section: one h2, an h3 per feature, no h1 and no nav; the features are a list (numbered, an ol, when
      // the order matters, as in Live Stage). A feature's visual is a picture (hidden from assistive tech and out of the
      // tab order; the words carry the meaning) unless the cell says it can be used (data-interactive), in which case it
      // is neither. A live stage is always a picture: hidden and inert.
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).toMatch(/<[uo]l[\s>][\s\S]*<li[\s>][\s\S]*<h3[\s>]/);
      for (const [tag] of html.matchAll(/<div[^>]*data-slot="stage"[^>]*>/g)) {
        expect(tag).toMatch(/aria-hidden="true"/);
        expect(tag).toMatch(/\binert\b/);
      }
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      for (const [tag] of html.matchAll(/<div[^>]*data-slot="visual"[^>]*>/g)) {
        if (/data-interactive/.test(tag)) {
          expect(tag).not.toMatch(/aria-hidden|\binert\b/);
        } else {
          expect(tag).toMatch(/aria-hidden="true"/);
          expect(tag).toMatch(/\binert\b/);
        }
      }
    } else if (mod.meta.type === "About") {
      // An about section: one h2, no h1 and no nav; the year row is a WMDS tab list with a labelled tab panel.
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      expect(html).toMatch(/role="tablist"/);
      expect(html).toMatch(/role="tabpanel"/);
    } else if (mod.meta.type === "FAQ") {
      // An FAQ section: one h2, an h3 per group, no h1 and no nav. Every question is a button that says whether its
      // answer is open, has its own address (an id), and its answer is in the page's HTML even while closed.
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).toMatch(/<h3[\s>]/);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      const questions = html.match(/<button[^>]*aria-expanded="(?:true|false)"[^>]*aria-controls="[^"]+"/g) ?? [];
      expect(questions.length, `${folder}: questions`).toBeGreaterThan(1);
      for (const [, panel] of html.matchAll(/aria-controls="([^"]+)"/g)) expect(html).toContain(`id="${panel}"`);
      const addresses = [...html.matchAll(/<span id="([a-z0-9-]+)"/g)].map((match) => match[1]);
      expect(addresses).toHaveLength(questions.length);
      expect(new Set(addresses).size, `${folder}: duplicate question addresses`).toBe(addresses.length);
    } else if (mod.meta.type === "Pricing") {
      // A pricing section: one h2, an h3 per package, no h1 and no nav; every package has an action that goes
      // somewhere, and the comparison (when present) is a real table with row headers.
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).toMatch(/<h3[\s>]/);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      expect(html).toMatch(/data-slot="action"[\s\S]*?<a [^>]*href="[^"]+"/);
      if (/data-slot="compare"/.test(html)) expect(html).toMatch(/<th[^>]*scope="row"/);
    } else if (mod.meta.type === "Testimonial") {
      // A testimonial section: one h2 that names it, no h1 and no nav; each quote is a figure with its caption.
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      expect(html).toMatch(/<figure[\s>][\s\S]*<blockquote[\s>][\s\S]*<figcaption[\s>]/);
    } else if (mod.meta.type === "Not found") {
      // A not-found page holds the page's one h1 (what happened), no nav, and a link back home.
      expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<nav[\s>]/);
      expect(html).toMatch(/data-slot="actions"[\s\S]*?<a [^>]*href="[^"]+"/);
    } else if (mod.meta.type === "Preloader") {
      // A preloader wraps the page: the page's one h1 stays in the HTML under the screen, no nav of its own, and the
      // screen is a status region that the page behind (inert) never competes with.
      expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<nav[\s>]/);
      expect(html).toMatch(/data-preloader[^>]*role="status"|role="status"[^>]*data-preloader/);
    } else if (mod.meta.type === "Timeline") {
      // A timeline section: one h2 that names it, no h1 and no nav; the entries are an ordered list, each with an h3.
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      expect(html).toMatch(/<ol[\s>][\s\S]*<li[\s>][\s\S]*<h3[\s>]/);
      if (/data-pattern="timeline-print-stack"/.test(html)) {
        // A stack of prints and a ruler: every moment in the list with its name, title and a named picture; one native
        // range input that says the first moment in words; a polite live region; and, before any script runs, the first
        // print on top, every print in its resting place, and a plain list for a page without JavaScript.
        const items = html.match(/<li[\s>][\s\S]*?<\/li>/g) ?? [];
        expect(items.length).toBeGreaterThanOrEqual(3);
        for (const item of items) {
          expect(item).toMatch(/<h3[\s>]/);
          expect(item).toMatch(/<img[^>]*alt="[^"]+"/);
        }
        const ranges = html.match(/<input[^>]*type="range"[^>]*>/g) ?? [];
        expect(ranges).toHaveLength(1);
        expect(ranges[0]).toMatch(/aria-label="[^"]+"/);
        const [first = ""] = items;
        const [name, title] = [first.match(/<p[^>]*>([^<]+)</)?.[1], first.match(/<h3[^>]*>([^<]+)</)?.[1]];
        expect(ranges[0], `${folder}: aria-valuetext`).toContain(`aria-valuetext="${name}: ${title}"`);
        expect(html).toMatch(/aria-live="polite"/);
        expect(html).toMatch(/<noscript><style>/);
        const prints = (html.match(/<div[^>]*\sdata-print=""[^>]*>/g) ?? []).map((tag) => tag.match(/style="([^"]*)"/)?.[1] ?? "");
        expect(prints).toHaveLength(items.length);
        const depth = prints.map((style) => Number(style.match(/z-index:(\d+)/)?.[1]));
        expect(Math.max(...depth), `${folder}: the first moment on top`).toBe(depth[0]);
        for (const style of prints) expect(style).toMatch(/rotate\(-?[0-2]\.\d+deg\)/);
      }
    } else if (mod.meta.type === "Contact") {
      // A contact page holds the page's one h1 and its form (Contact and booking forms T1–T5, T9).
      expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<nav[\s>]/);
      expect(html).toMatch(/<form[\s>]/);
      // T5: the button says what happens.
      expect(html).not.toMatch(/<button[^>]*type="submit"[^>]*>\s*Submit\s*</i);
      // T2: when we'll reply, near the button.
      expect(html).toMatch(/We reply within/);
      // T1: another way to reach the team.
      expect(html).toMatch(/href="(?:tel|mailto):/);
      // An email label can break before its "@" instead of running past a narrow column (at 786 it overflowed).
      const mailto = html.match(/<a[^>]*href="mailto:[^"]*"[^>]*>([\s\S]*?)<\/a>/);
      if (mailto) expect(mailto[1]).toMatch(/<wbr\/?>@/);
      // T4: a honeypot, hidden from screen readers and the Tab order; no CAPTCHA.
      expect(html).toMatch(/aria-hidden="true"[^>]*data-intake-honeypot|data-intake-honeypot[^>]*aria-hidden="true"/);
      expect(html).not.toMatch(/captcha/i);
    } else if (mod.meta.type === "Gallery") {
      // A gallery section: one h2, no h1 and no nav; the pictures are a list inside a figure, and every picture is
      // named (alt text or an aria-label on a drawn one).
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      expect(html).toMatch(/<figure[\s>][\s\S]*<ul[\s>][\s\S]*<li[\s>]/);
      const pictures = html.match(/<li[^>]*>[\s\S]*?<\/li>/g) ?? [];
      for (const picture of pictures) expect(picture).toMatch(/\b(alt|aria-label)="[^"]+"/);
    } else if (mod.meta.type === "Locations") {
      // A locations section: one h2, no h1 and no nav.
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      if (/data-pattern="locations-neighbourhood-model"/.test(html)) {
        // What's around one business: each place a list item with its h3, one labelled group of native radios with the
        // first chosen, a polite live region, and in the server render (no JavaScript, no WebGL) the drawn still, every
        // place's minutes, and neither a canvas nor turn buttons.
        const list = html.match(/<ul[^>]*data-slot="places"[\s\S]*<\/ul>/)?.[0] ?? "";
        const items = list.match(/<li[\s>]/g) ?? [];
        expect(items.length).toBeGreaterThan(1);
        expect(list.match(/<h3[\s>]/g)).toHaveLength(items.length);
        expect(list.match(/<input[^>]*type="radio"/g)).toHaveLength(items.length);
        expect(list.match(/<input[^>]*\schecked=""/g)).toHaveLength(1);
        expect(list.match(/On foot/g)).toHaveLength(items.length);
        expect(html).toMatch(/role="radiogroup"[^>]*aria-labelledby="[^"]+"/);
        expect(html).toMatch(/role="img"[^>]*aria-label="[^"]+"/);
        expect(html).toMatch(/<svg[^>]*data-slot="still"/);
        expect(html).toMatch(/<noscript>/);
        expect(html).toMatch(/aria-live="polite"/);
        expect(html).not.toMatch(/<canvas[\s>]/);
        expect(html).not.toMatch(/data-slot="turn"/);
      } else {
        // Locations to visit: each an h3 in a list with a real <address>, its phone and email tel: and mailto: links.
        expect(html).toMatch(/<ul[\s>][\s\S]*<li[\s>][\s\S]*?<h3[\s>][\s\S]*?<address[\s>]/);
        if (/data-slot="places"[\s\S]*Directions/.test(html)) expect(html).toMatch(/href="tel:/);
      }
    } else if (mod.meta.type === "Products") {
      // A products section: one h2, no h1 and no nav; the products are a list, each an h3 inside one link that goes
      // to the product.
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      if (/data-pattern="products-turntable"/.test(html)) {
        // A turntable: each product a list item with its h3, a labelled group of native radios for its finishes, an
        // action that goes somewhere, and a poster with alt text in the server render (no WebGL control before load).
        expect(html).toMatch(/<ul[\s>][\s\S]*<li[\s>][\s\S]*?<h3[\s>]/);
        expect(html).toMatch(/role="radiogroup"[^>]*aria-labelledby="[^"]+"/);
        expect(html).toMatch(/<input[^>]*type="radio"/);
        expect(html).toMatch(/data-slot="actions"[\s\S]*?<a [^>]*href="[^"]+"/);
        expect(html).toMatch(/<img[^>]*alt="[^"]+"/);
        expect(html).not.toMatch(/role="slider"/);
        expect(html).toMatch(/aria-live="polite"/);
      } else if (/data-pattern="products-taken-apart"/.test(html)) {
        // One product taken apart: its four to eight pieces are a list with a button and a line of text each; the handle
        // is a native range with a name and its value in words, between two end buttons; the picture is named; and the
        // server render holds a poster of each end, the no-script styles, a polite live region and no canvas.
        const list = html.match(/<ol[^>]*role="list"[^>]*data-slot="parts"[\s\S]*?<\/ol>/)?.[0] ?? "";
        const pieces = list.match(/<li[\s>]/g) ?? [];
        expect(pieces.length).toBeGreaterThanOrEqual(4);
        expect(pieces.length).toBeLessThanOrEqual(8);
        expect(list.match(/<button[^>]*type="button"[^>]*aria-pressed="false"[^>]*>[^<]+<\/button><span[^>]*>[^<]+<\/span>/g)).toHaveLength(pieces.length);
        const handle = html.match(/<input[^>]*type="range"[^>]*>/)?.[0] ?? "";
        expect(handle).toMatch(/aria-label="[^"]+"/);
        expect(handle).toMatch(/aria-valuetext="[^"]+"/);
        expect(html.match(/<div[^>]*data-slot="track"[\s\S]*/)?.[0].match(/<button[\s>]/g)).toHaveLength(2);
        expect(html).toMatch(/role="img"[^>]*aria-label="[^"]+"/);
        for (const end of ["together", "apart"]) expect(html).toMatch(new RegExp(`data-poster="${end}"[\\s\\S]*?<img[^>]*src="[^"]+"`));
        expect(html).toMatch(/<noscript>/);
        expect(html).toMatch(/aria-live="polite"/);
        expect(html).not.toMatch(/<canvas[\s>]/);
      } else {
        expect(html).toMatch(/<ul[\s>][\s\S]*<li[\s>]<a [^>]*href="[^"]+"[\s\S]*?<h3[\s>]/);
      }
    } else if (mod.meta.type === "Showcase") {
      // A showcase section: one h2, no h1 and no nav; its control is labelled, and what it changes is read out
      // (a polite live region), with only the picture on screen exposed to screen readers.
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      expect(html).toMatch(/aria-live="polite"/);
      expect(html).toMatch(/role="radiogroup"[^>]*aria-label="[^"]+"|aria-label="[^"]+"[^>]*role="radiogroup"/);
    } else if (mod.meta.type === "Work") {
      // A work section: one h2, no h1 and no nav; the projects are a list with an h3 each.
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      expect(html).toMatch(/<ul[\s>][\s\S]*<li[\s>][\s\S]*<h3[\s>]/);
      // The pinned index's names are an ordered list of links to places on the page.
      if (/data-pattern="work-pinned-index"/.test(html)) expect(html).toMatch(/<ol[\s>][\s\S]*?<li[\s>][\s\S]*?<a [^>]*href="#[^"]+"/);
      // A case sheet: each card's h3 holds the button that opens its case, named for the project.
      if (/data-pattern="work-case-sheet"/.test(html)) expect(html).toMatch(/<h3[^>]*><button[^>]*aria-haspopup="dialog"[^>]*aria-label="[^"]+: [^"]+"/);
      // A globe: the list is the route without the globe (each h3 holds the button that opens its case), the poster
      // carries alt text in the server render, no marker or turn button before the 3D loads, and a filter count is read
      // out politely.
      if (/data-pattern="work-globe"/.test(html)) {
        expect(html).toMatch(/<h3[^>]*><button[^>]*type="button"[^>]*aria-haspopup="dialog"/);
        expect(html).toMatch(/data-slot="stage"[\s\S]*?<img[^>]*alt="[^"]+"/);
        expect(html).not.toMatch(/data-slot="turn"/);
        expect(html).toMatch(/aria-live="polite"/);
      }
    } else if (mod.meta.type === "Services") {
      // A services section sits further down the page: one h2 that names it, no h1 and no nav.
      expect(html).toMatch(/<section[^>]*aria-labelledby=/);
      expect(html.match(/<h2[\s>]/g)).toHaveLength(1);
      expect(html).not.toMatch(/<h1[\s>]/);
      expect(html).not.toMatch(/<nav[\s>]/);
      // Dealt cards: the h2's key words are buttons and one is pressed; every service is a list item with its h3; the
      // backs are decoration; the first card is flat; a polite live region is there, empty; no-JS styles are there.
      if (/data-pattern="services-dealt-cards"/.test(html)) {
        const words = html.match(/<h2[\s>][\s\S]*?<\/h2>/)![0].match(/<button[^>]*type="button"[^>]*aria-pressed="(?:true|false)"/g)!;
        const cards = html.match(/<li[^>]*data-slot="service"/g)!;
        expect(words.length).toBeGreaterThanOrEqual(cards.length);
        expect(words.filter((word) => /aria-pressed="true"/.test(word))).toHaveLength(1);
        expect(html).toMatch(/<ul role="list"[^>]*data-slot="services"/);
        expect(html.match(/<h3[\s>]/g)).toHaveLength(cards.length);
        expect(html.match(/<div aria-hidden="true"[^>]*data-slot="back"/g)).toHaveLength(cards.length);
        expect(html.match(/data-face=""/g)).toHaveLength(cards.length);
        expect(html.match(/data-face="" style="visibility:hidden"/g)).toHaveLength(cards.length - 1);
        expect(html).toMatch(/data-card="" style="transform:none"/);
        expect(html).toMatch(/aria-live="polite"><\/p>/);
        expect(html).toMatch(/<noscript><style>/);
        expect(html).not.toMatch(/\sinert/);
      }
    } else {
      // A hero holds the page's one h1, and renders no site nav when `nav` is left out.
      expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
      const bare = renderToString(<Example nav={undefined} />);
      expect(bare).not.toMatch(/<header[\s>]/);
      expect(bare).not.toMatch(/<nav[\s>]/);
    }
  });

  it("follows the Headings and Eyebrow rules that code can check", async () => {
    for (const file of files.filter((name) => name.endsWith(".tsx"))) {
      const source = readFileSync(join(dir, file), "utf8");
      // H5: no hyphenation in headings.
      expect(source, `${folder}/${file}: hyphens-auto`).not.toMatch(/\bhyphens-auto\b/);
      // E3: capitals track 0.08–0.12em (type-eyebrow carries its own).
      for (const [classList] of source.matchAll(/"[^"]*\buppercase\b[^"]*"/g)) {
        if (!/(^|\s)(type|font|text|tracking)-/.test(classList) || /type-eyebrow/.test(classList)) continue;
        const tracking = Number(classList.match(/tracking-\[([\d.]+)em\]/)?.[1]);
        expect(tracking >= 0.08 && tracking <= 0.12, `${folder}/${file}: ${classList}`).toBe(true);
      }
    }
    const mod = await examples[`../patterns/${folder}/example.tsx`]();
    const Example = mod.default;
    const html = renderToString(<Example />);
    // H1: heading levels never skip.
    const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map(([, level]) => Number(level));
    levels.forEach((level, i) => expect(level - (levels[i - 1] ?? level - 1), `${folder}: h${levels[i - 1]} → h${level}`).toBeLessThanOrEqual(1));
    // D3: display type is fluid — no one-off pixel or rem font sizes.
    for (const file of files.filter((name) => name.endsWith(".tsx"))) {
      const source = readFileSync(join(dir, file), "utf8");
      expect(source, `${folder}/${file}: one-off font size`).not.toMatch(/\btext-\[\d+(\.\d+)?(px|rem)\]/);
      // W5 / W4: the page keeps the default --grid-max (reading it, as a bleed does, is fine; setting it isn't),
      // and nothing has a fixed width wider than a phone.
      expect(source, `${folder}/${file}: --grid-max override`).not.toMatch(/--grid-max\s*:/);
      expect(source, `${folder}/${file}: fixed width`).not.toMatch(/(?<![\w-])(?:min-)?w-\[(?:3[2-9]\d|[4-9]\d\d|\d{4,})px\]/);
      // G7: the page keeps one column count; a pattern never sets --grid-cols on a section.
      expect(source, `${folder}/${file}: --grid-cols override`).not.toMatch(/--grid-cols/);
      // G4: a responsive col-span doesn't silently reset a col-start set at a smaller breakpoint.
      for (const [classList] of source.matchAll(/"[^"\n]*col-(?:span|start)-[^"\n]*"/g)) {
        const tokens = classList.slice(1, -1).split(/\s+/);
        const at = (kind: string) => new Set(tokens.filter((t) => new RegExp(`^(\\w+:)?col-${kind}-`).test(t)).map((t) => t.match(/^(\w+:)/)?.[1] ?? ""));
        const order = ["", "sm:", "md:", "lg:", "xl:", "2xl:"];
        const starts = at("start");
        if (starts.size === 0) continue;
        const lowest = Math.min(...[...starts].map((bp) => order.indexOf(bp)));
        for (const bp of at("span")) {
          if (order.indexOf(bp) > lowest) expect(starts.has(bp), `${folder}/${file}: ${bp}col-span without ${bp}col-start in ${classList}`).toBe(true);
        }
      }
      // S1: spacing comes from the scale or a token, never a one-off pixel value.
      expect(source, `${folder}/${file}: one-off spacing`).not.toMatch(/(?<![\w-])-?(?:p|m|gap|space)[xytrblse]?(?:-[xy])?-\[-?\d+(\.\d+)?px\]/);
      // Errors and validation V1: messages say what to do, never "invalid", "please", "sorry", "oops".
      for (const [, text] of source.matchAll(/"((?:Enter|Choose|Select|Check|Use)[^"]*)"/g)) {
        expect(text, `${folder}/${file}: message wording`).not.toMatch(/\b(invalid|please|sorry|oops)\b/i);
      }
      // V10: an error or warning status always comes with a message.
      for (const [element] of source.matchAll(/<Input\b[\s\S]*?\/>/g)) {
        if (/status=(?:"(?:error|warning)"|\{)/.test(element)) expect(element, `${folder}/${file}: status without message`).toMatch(/\bmessage=/);
      }
      // Labels and placeholders F9: no placeholders in forms (examples go in the hint); search may name its action.
      for (const [element] of source.matchAll(/<(?:Input|TextArea)\b[\s\S]*?\/>/g)) {
        expect(element, `${folder}/${file}: placeholder in a form field`).not.toMatch(/\bplaceholder=/);
      }
      // Required and optional Q8: no badge inside an autofill field (autofill paints over it); say "(optional)" in the label.
      for (const [element] of source.matchAll(/<Input\b[\s\S]*?\/>/g)) {
        if (!/\bendBadge=/.test(element)) continue;
        expect(element, `${folder}/${file}: badge on an autofill field`).not.toMatch(
          /autoComplete="[^"]*\b(name|given-name|family-name|email|username|new-password|current-password|organization|street-address|address-line\d|address-level\d|postal-code|country|tel)\b/,
        );
      }
      // B2: running text is ragged right, never justified.
      expect(source, `${folder}/${file}: justified text`).not.toMatch(/\btext-justify\b|text-align:\s*justify/);
    }
    // Labels and placeholders F1 / F7: every text field has a visible label tied to it.
    for (const [input] of html.matchAll(/<(?:input|textarea)\b[^>]*>/g)) {
      if (/type="(?:hidden|search|checkbox|radio|range|submit)"/.test(input)) continue; // not text fields; a range is named by its own check
      const id = input.match(/\sid="([^"]+)"/)?.[1];
      expect(id, `${folder}: field without an id`).toBeTruthy();
      const label = html.match(new RegExp(`<label\\b[^>]*for="${id}"[^>]*>`))?.[0];
      expect(label, `${folder}: field #${id} without a label`).toBeTruthy();
      expect(label, `${folder}: field #${id} with a hidden label`).not.toMatch(/sr-only/);
    }
    // Required and optional Q2 / Q3: required fields say so in code, and no label uses an asterisk.
    for (const [label] of html.matchAll(/<label\b[^>]*>([\s\S]*?)<\/label>/g)) {
      expect(label, `${folder}: asterisk in a label`).not.toMatch(/\*/);
    }
    for (const [form] of html.matchAll(/<form\b[\s\S]*?<\/form>/g)) {
      const fields = [...form.matchAll(/<(?:input|textarea)\b[^>]*>/g)].map(([field]) => field).filter((field) => !/type="(?:hidden|submit)"/.test(field));
      if (fields.length === 1) expect(fields[0], `${folder}: a one-field form's field is required`).toMatch(/\s(?:required|aria-required="true")/);
    }
    // K1 / K8 / K9: links go somewhere, say where, and a new tab says so.
    for (const [, anchor, inner] of html.matchAll(/<a\b((?:"[^"]*"|'[^']*'|[^>"'])*)>([\s\S]*?)<\/a>/g)) {
      expect(anchor, `${folder}: link without href`).toMatch(/\shref="[^"]+"/);
      const text = inner.replace(/<(?:"[^"]*"|'[^']*'|[^>"'])*>/g, "").trim();
      expect(text, `${folder}: generic link text`).not.toMatch(/^(learn more|read more|click here|more)$/i);
      if (/target="_blank"/.test(anchor)) expect(text, `${folder}: new tab not announced`).toMatch(/opens in a new tab/i);
    }
    // U2 / U9: every button has a type, and labels aren't vague or shouted.
    // Attribute values may hold ">" (Tailwind's `[&>svg]`), so tags are matched quote-aware.
    const stripTags = (markup: string) => markup.replace(/<(?:"[^"]*"|'[^']*'|[^>"'])*>/g, "").trim();
    for (const [, tag, inner] of html.matchAll(/<button\b((?:"[^"]*"|'[^']*'|[^>"'])*)>([\s\S]*?)<\/button>/g)) {
      expect(tag, `${folder}: button without type`).toMatch(/\stype="(button|submit|reset)"/);
      const label = stripTags(inner);
      expect(label, `${folder}: vague button label`).not.toMatch(/^(submit|ok|click here|go)$/i);
      expect(label, `${folder}: exclamation in a button`).not.toMatch(/!/);
    }
    if (mod.meta.type === "Hero") {
      // Hero R2: one primary action at most (plus a secondary), not counting the site header.
      const heroOnly = html.replace(/<header[\s\S]*?<\/header>/g, "");
      expect((heroOnly.match(/data-role="primary"/g) ?? []).length, `${folder}: primaries`).toBeLessThanOrEqual(1);
      for (const file of files.filter((name) => name.endsWith(".tsx"))) {
        const source = readFileSync(join(dir, file), "utf8");
        // Hero R3: no auto-rotating slides or text. A drifting client-logo strip (Logos — Marquee) isn't slide rotation,
        // so a Carousel named "Clients" is allowed in a hero's logos slot (Randy, 2026-11-07: "Use Marquee").
        const withoutClients = source.includes('<Carousel aria-label="Clients"')
          ? source.replaceAll('<Carousel aria-label="Clients"', "").replaceAll("<Carousel.Item", "")
          : source;
        expect(withoutClients, `${folder}/${file}: auto-rotation`).not.toMatch(/setInterval|aria-roledescription="carousel"|<Carousel\b/);
        // Hero R9: content height plus Band padding; full-screen heights only for a hero over media (Stage with a backdrop).
        if (!/hero\/stage/.test(folder)) expect(source, `${folder}/${file}: full-screen hero`).not.toMatch(/\b(min-)?h-(screen|svh|dvh|lvh)\b|100s?vh/);
      }
    }
    // Logo strip O4: every logo in a logos slot carries the company name as text (not only aria-label);
    // O5: no auto-moving marquee without a Pause button.
    const logos = html.match(/data-slot="logos"[\s\S]*?<\/ul>/)?.[0];
    if (logos != null) {
      for (const [item] of logos.matchAll(/<li\b[\s\S]*?<\/li>/g)) {
        expect(item, `${folder}: logo without a text name`).toMatch(/class="sr-only">[^<]+</);
      }
      if (/marquee|animate-/.test(logos)) expect(logos, `${folder}: marquee without Pause`).toMatch(/>Pause</);
    }
    // E6: an eyebrow is never a heading element.
    expect(html, `${folder}: eyebrow as heading`).not.toMatch(/<h[1-6][^>]*data-slot="eyebrow"/);
    // D9: one display block per pattern at most (a page holds two display moments: the hero and one closing moment).
    const pattern = files.find((name) => name.endsWith(".tsx") && name !== "example.tsx");
    if (pattern) {
      const source = readFileSync(join(dir, pattern), "utf8");
      expect((source.match(/"[^"\n]*\btype-display-(?:hero|xl|[123])\b[^"\n]*"/g) ?? []).length, `${folder}: display steps`).toBeLessThanOrEqual(1);
      // D2: no pattern tracks display type tighter than -0.03em (the steps carry their own).
      for (const [, em] of source.matchAll(/tracking-\[(-[\d.]+)em\]/g)) expect(Number(em), `${folder}: tracking ${em}em`).toBeGreaterThanOrEqual(-0.03);
    }
    // B7: running text people read (a paragraph of 80+ characters) isn't set in 14px type-body or type-supporting;
    // those are for app UI and small print.
    for (const [, cls, text] of html.matchAll(/<p[^>]*class="([^"]*)"[^>]*>([^<]{80,})/g)) {
      expect(/\btype-(body|supporting)\b/.test(cls), `${folder}: running text on ${cls}: "${text.slice(0, 40)}…"`).toBe(false);
    }
    // L8: a lead (type-lead) sits in ink; muted only as a one-line tagline, in patterns measured to stay on
    // one line at 390 (2026-10-28).
    const mutedTaglines = ["hero/phone-center"];
    if (!mutedTaglines.includes(folder)) {
      expect(html, `${folder}: muted lead`).not.toMatch(/class="[^"]*\btype-lead\b[^"]*\btext-muted\b|class="[^"]*\btext-muted\b[^"]*\btype-lead\b/);
    }
    // U1/U4: the secondary level is role="outline" (a 3:1 edge). WMDS's filled `secondary` pill sits near 1:1 on the page.
    for (const file of files.filter((name) => name.endsWith(".tsx"))) {
      expect(readFileSync(join(dir, file), "utf8"), `${folder}/${file}: role="secondary"`).not.toMatch(/role="secondary"/);
    }
    // U5: a CTA (primary or outline Button) is size="lg", 48px on every pointer; size="sm" only in the example nav.
    for (const file of files.filter((name) => name.endsWith(".tsx"))) {
      for (const [tag] of readFileSync(join(dir, file), "utf8").matchAll(/<Button role="(?:primary|outline)".*$/gm)) {
        expect(/size="(lg|sm)"/.test(tag), `${folder}/${file}: CTA without size="lg"`).toBe(true);
      }
    }
    // P5: layout changes only at WMDS breakpoints (md, lg, xl): no `sm:` and no one-off min-[…]/max-[…] widths.
    // One allowed exception (PD, 2026-10-28): `max-[359px]:hidden` on the example nav CTA, which the open menu repeats.
    for (const file of files.filter((name) => name.endsWith(".tsx"))) {
      const source = readFileSync(join(dir, file), "utf8").replaceAll("max-[359px]:hidden", "");
      expect(source, `${folder}/${file}: sm: breakpoint`).not.toMatch(/(?<![\w-])sm:/);
      expect(source, `${folder}/${file}: one-off breakpoint`).not.toMatch(/(?<![\w-])(min|max)-\[\d+px\]:/);
    }
    // K6: a 36px IconButton (size="sm") gets an invisible 44px hit area on phones (`before:-inset-1`).
    for (const file of files.filter((name) => name.endsWith(".tsx"))) {
      const source = readFileSync(join(dir, file), "utf8");
      for (const [tag] of source.matchAll(/<IconButton\b.*size="sm".*$/gm)) {
        expect(/HitArea|before:-inset-1/.test(tag), `${folder}/${file}: small IconButton without a phone hit area`).toBe(true);
      }
    }
    if (mod.meta.type === "Hero") {
      // R2: one primary action in the hero itself (the example nav's CTA aside).
      const bare = renderToString(<Example nav={undefined} />);
      expect((bare.match(/data-role="primary"/g) ?? []).length, `${folder}: primary actions`).toBeLessThanOrEqual(1);
      for (const file of files.filter((name) => name.endsWith(".tsx"))) {
        const source = readFileSync(join(dir, file), "utf8");
        // R3: nothing in a hero advances on a timer (no auto-rotating slides or headlines).
        expect(source, `${folder}/${file}: timer`).not.toMatch(/\bset(Interval|Timeout)\(/);
        // R9: no bare full-screen height; only a screen height less a visible edge, e.g. calc(100svh-4rem). Except a
        // hero over a photo or video (Stage with a backdrop): it fills the first screen under the nav laid over it
        // (Randy, 2026-11-06).
        if (!/hero\/stage/.test(folder)) {
          expect(source, `${folder}/${file}: full-screen height`).not.toMatch(/(?<![\w-])(min-)?h-(screen|svh|dvh|lvh)\b|100[sdl]?vh(?!\s*-)/);
        }
      }
    }
    // E10: a pill eyebrow always links. The eyebrow is either a plain <p> label or holds an <a href>.
    for (const match of html.matchAll(/data-slot="eyebrow"[^>]*>\s*<([a-z]+)/g)) {
      if (match[1] === "p") continue;
      const slot = html.slice(match.index, match.index + 1500);
      expect(slot, `${folder}: eyebrow pill without a link`).toMatch(/<a [^>]*href="[^"]+"/);
    }
    // H8: a heading is centred on phones (a bare `text-center`, not `md:text-center`) only in patterns
    // measured to stay within 2 lines at 390 (2026-10-28). Others left-align below md.
    const centredOnPhones = ["footer/over-image", "testimonial/tilted-cards", "stats/pinned-counter", "notfound/particles"]; // stats: the centred text is the figure, not the h2 (left-aligned)
    // Only the heading's own classes and its ancestors' count: those are what centre it. WMDS components inside the
    // section may carry `text-center` themselves (Chip does from WMDS 0.6.0) without centring any heading.
    if (/<h[12][\s>]/.test(html) && !centredOnPhones.includes(folder)) {
      expect(centredHeadings(html), `${folder}: heading centred on phones`).toEqual([]);
    }
  });
});

it("finds at least one pattern", () => {
  expect(folders.length).toBeGreaterThan(0);
  expect(existsSync(join(patternsDir, "hero", "stage"))).toBe(true);
});

describe("Locations — Neighbourhood Model's example", () => {
  // The drawn walk is found on the streets, so it can be held against the minutes on the page.
  it.each(places.map((place) => [place.name, place] as const))("%s: the walk arrives, agrees with its minutes at 80 m a minute, and crosses no building", (_, place) => {
    const walk = findWalk(area.streets, hotelDoor, place.position);
    expect(walk[walk.length - 1]).toEqual(place.position);
    expect(Math.abs(walkLength(walk) / 80 - place.minutes.walk)).toBeLessThanOrEqual(0.5);
    const inside = ([x, y]: NeighbourhoodPoint, ring: NeighbourhoodPoint[]) =>
      ring.reduce((odd, [ax, ay], i) => {
        const [bx, by] = ring[(i + 1) % ring.length];
        return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !odd : odd;
      }, false);
    const metres = walk.slice(1).flatMap((to, i) => {
      const from = walk[i];
      const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]));
      return Array.from({ length: steps }, (_, n): NeighbourhoodPoint => [from[0] + ((to[0] - from[0]) * n) / steps, from[1] + ((to[1] - from[1]) * n) / steps]);
    });
    for (const { footprint } of [...area.buildings, hotel]) expect(metres.filter((at) => inside(at, footprint))).toEqual([]);
  });
});
