import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { prepareCardArt } from "./cardArt";

const FILES = ["design", "plugins-tools", "code"] as const;
const raw = (file: string) =>
  readFileSync(new URL(`../../../../public/card-animations/${file}.svg`, import.meta.url), "utf8");
const css = readFileSync(new URL("../overview-section.css", import.meta.url), "utf8");

const ids = (svg: string) => Array.from(svg.matchAll(/\sid="([^"]+)"/g), (m) => m[1]!);
const keyframes = (svg: string) => Array.from(svg.matchAll(/@keyframes\s+([\w-]+)/g), (m) => m[1]!);
const styles = (svg: string) => Array.from(svg.matchAll(/<style>([\s\S]*?)<\/style>/g), (m) => m[1]!).join("\n");
const paints = (svg: string) =>
  svg
    .replace(/<clipPath[\s\S]*?<\/clipPath>/g, "") // clip geometry ignores paint
    .replace(/<(animate|animateTransform|animateMotion|set)\b[^>]*>/g, "") // SMIL's fill is timing, not paint
    .matchAll(/\s(fill|stroke)="([^"]+)"/g);

describe.each(FILES)("prepareCardArt(%s)", (file) => {
  const prefix = `ov-${file}`;
  const out = prepareCardArt(raw(file), prefix);
  const known = new Set(ids(out));

  it("prefixes every id", () => {
    expect(known.size).toBeGreaterThan(0);
    for (const id of known) expect(id.startsWith(`${prefix}-`)).toBe(true);
  });

  it("leaves no reference to an id that doesn't exist", () => {
    const refs = [
      ...Array.from(out.matchAll(/url\(\s*['"]?#([^)'"\s]+)/g), (m) => m[1]!),
      ...Array.from(out.matchAll(/\shref="#([^"]+)"/g), (m) => m[1]!),
    ];
    expect(refs.length).toBeGreaterThan(0);
    expect(refs.filter((r) => !known.has(r))).toEqual([]);
  });

  it("targets only existing ids from its stylesheet", () => {
    const selectors = styles(out)
      .split(/\{[^{}]*\}/) // drop declaration blocks, leaving selectors
      .flatMap((s) => Array.from(s.matchAll(/#([\w-]+)/g), (m) => m[1]!));
    expect(selectors.length).toBeGreaterThan(0);
    expect(selectors.filter((s) => !known.has(s))).toEqual([]);
  });

  it("names only keyframes it defines, all prefixed", () => {
    const defined = new Set(keyframes(out));
    for (const name of defined) expect(name.startsWith(`${prefix}-`)).toBe(true);
    const used = Array.from(styles(out).matchAll(/animation:([^;]*);/g)).flatMap(([, value]) =>
      value!.split(",").map((one) => one.trim().split(/\s+/)[0]!),
    );
    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((name) => !defined.has(name))).toEqual([]);
  });

  it("plays once and holds the last frame", () => {
    expect(out).not.toMatch(/\binfinite\b/);
    expect(out).not.toMatch(/repeatCount="indefinite"/);
    for (const [tag] of out.matchAll(/<animate\b[^>]*>/g)) expect(tag).toMatch(/\sfill="freeze"/);
    for (const [, value] of styles(out).matchAll(/animation:([^;]*);/g)) {
      for (const one of value!.split(",")) expect(one).toMatch(/\s1 both$/);
    }
  });

  it("keeps every color as exported, for the stylesheet to map", () => {
    const colors = (svg: string) => Array.from(paints(svg), (m) => m[0]).sort();
    expect(colors(out)).toEqual(colors(raw(file)));
  });
});

describe("prepareCardArt", () => {
  it("keeps the three exports apart on one page", () => {
    const prepared = FILES.map((file) => prepareCardArt(raw(file), `ov-${file}`));
    // The raw exports really do collide: that's what the prefix is for.
    expect(ids(raw("design")).filter((id) => ids(raw("code")).includes(id))).toContain("section");
    const all = prepared.flatMap((svg) => [...ids(svg), ...keyframes(svg)]);
    expect(new Set(all).size).toBe(all.length);
  });

  it("renames ids in selectors only, never a color that spells one", () => {
    const svg = `<svg><style>#face { animation: kf_face 1s linear infinite; stroke: #face; }
@keyframes kf_face { 0% { fill: #face; } }</style><g id="face" clip-path="url(#c)"/><clipPath id="c"/></svg>`;
    const out = prepareCardArt(svg, "p");
    expect(out).toContain("#p-face { animation: p-kf_face 1s linear 1 both; stroke: #face; }");
    expect(out).toContain("@keyframes p-kf_face { 0% { fill: #face; } }");
    expect(out).toContain('<g id="p-face" clip-path="url(#p-c)"/>');
  });

  it("adds fill=freeze to an <animate> only when it has no fill of its own", () => {
    const out = prepareCardArt(
      '<svg><animate dur="1s" repeatCount="indefinite"/><animate fill="remove" repeatCount="indefinite"></animate></svg>',
      "p",
    );
    expect(out).toBe('<svg><animate dur="1s" repeatCount="1" fill="freeze"/><animate fill="remove" repeatCount="1"></animate></svg>');
  });
});

/**
 * Colors the exports may use without a theme mapping in overview-section.css.
 * They are the art's subject matter, the same in either theme: the Plugins
 * card's hue swatches and the Design card's component-selection ring (both
 * animated in the export's own keyframes, which no stylesheet rule can beat).
 */
const AUTHORED = new Set(
  ["#8A38F5", "#F25B0F", "#086391", "#0A84C2", "#0FA6F2", "#3DB7F5", "#6EC9F7"].map((c) => c.toLowerCase()),
);

describe("overview-section.css", () => {
  const mapped = new Set(
    Array.from(css.matchAll(/\.ov-art \[(fill|stroke)="([^"]+)" i\]/g), (m) => `${m[1]}=${m[2]!.toLowerCase()}`),
  );

  it.each(FILES)("maps every themeable color in %s to a token", (file) => {
    const unmapped = new Set<string>();
    for (const [, prop, value] of paints(raw(file))) {
      const color = value!.toLowerCase();
      if (color === "none" || AUTHORED.has(color)) continue;
      if (!mapped.has(`${prop}=${color}`)) unmapped.add(`${prop}="${value}"`);
    }
    expect([...unmapped]).toEqual([]);
  });
});
