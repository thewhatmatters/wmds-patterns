/**
 * picker.md ("What do I use for X?") must cover every component the pinned WMDS lists in its own manifest
 * (docs/exports.json) and every pattern folder, and must not name a WMDS component the pin doesn't export unless
 * that row says which WMDS it needs. A WMDS bump that adds a component fails here until the picker has a row for it.
 */
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import * as wmds from "@thewhatmatters/wmds";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");
const picker = readFileSync(join(root, "picker.md"), "utf8");
const manifest = JSON.parse(
  readFileSync(createRequire(import.meta.url).resolve("@thewhatmatters/wmds/docs/exports.json"), "utf8"),
) as { version: string; components: { name: string }[] };

// Table rows only: | job | WMDS component or pattern | library | notes |
const rows = picker
  .split("\n")
  .filter((line) => line.startsWith("| ") && !/^\|\s*-/.test(line))
  .map((line) => line.split(" | "));
const wmdsCells = rows.map((cells) => cells[1] ?? "");

describe("picker.md", () => {
  it(`has a row for every component in the pinned WMDS (${manifest.version})`, () => {
    const missing = manifest.components
      .map((component) => component.name)
      .filter((name) => !wmdsCells.some((cell) => cell.includes(`\`${name}\``)));
    expect(missing, "add these to picker.md").toEqual([]);
  });

  it("has a row for every pattern", () => {
    const patternsDir = join(root, "patterns");
    const missing = readdirSync(patternsDir)
      .flatMap((type) => readdirSync(join(patternsDir, type)).map((variant) => `patterns/${type}/${variant}`))
      .filter((folder) => !wmdsCells.some((cell) => cell.includes(`\`${folder}\``)));
    expect(missing, "add these to picker.md").toEqual([]);
  });

  it("marks any component the pinned WMDS doesn't export with the WMDS it needs", () => {
    // A manifest name can be a family with no export of its own (Confetti is ConfettiProvider and its hooks).
    const exported = new Set([...Object.keys(wmds), ...manifest.components.map((component) => component.name)]);
    const unmarked = rows.flatMap((cells) => {
      const names = [...(cells[1] ?? "").matchAll(/`([A-Z][A-Za-z0-9]*)/g)].map((match) => match[1]);
      const unknown = names.filter((name) => !exported.has(name));
      return unknown.length > 0 && !/needs WMDS \d+\.\d+\.\d+/.test(cells.join(" | ")) ? unknown : [];
    });
    expect(unmarked, "not in the pinned WMDS: mark the row 'needs WMDS x.y.z', or fix the name").toEqual([]);
  });
});
