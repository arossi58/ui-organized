// @vitest-environment jsdom
/**
 * Does the stylesheet give every element the combination of modes it should?
 *
 * The emitter's selectors lean on specificity to pick the right block, which
 * is easy to get subtly wrong and impossible to eyeball at 19 selectors a
 * block. So this test runs the cascade itself: it builds DOM trees, matches
 * every selector with jsdom's `el.matches()`, weighs them with its own
 * specificity calculator (not the emitter's notion of weights), applies media
 * flags, inherits, and compares each element's custom properties with what the
 * markup means, worked out independently below.
 */

import { describe, expect, it } from "vitest";
import {
  COLOR_GROUP_ID,
  TOKEN_CATEGORIES,
  attributeFor,
  combinations,
  comboKey,
  findGroup,
  findMode,
  inverseMode,
  themeCssRules,
  varsForSelection,
  type CssRule,
  type ModeGroup,
  type Selection,
  type ThemeModel,
  type TokenCategory,
} from "./index.js";

// ─── An independent specificity calculator ───────────────────────────────────

type Spec = [number, number, number];
const add = (a: Spec, b: Spec): Spec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const cmp = (a: Spec, b: Spec) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/** Split at top-level commas. */
function splitList(list: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    const ch = list[i];
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    else if (ch === "," && depth === 0) {
      out.push(list.slice(start, i));
      start = i + 1;
    }
  }
  out.push(list.slice(start));
  return out.map((s) => s.trim());
}

/** The index of the `)` closing the `(` at `open`. */
function closing(s: string, open: number): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")" && --depth === 0) return i;
  }
  throw new Error(`unbalanced: ${s}`);
}

/** Selectors Level 4 specificity of one complex selector. */
export function specificity(selector: string): Spec {
  let spec: Spec = [0, 0, 0];
  let i = 0;
  while (i < selector.length) {
    const ch = selector[i]!;
    if (ch === "[") {
      i = selector.indexOf("]", i) + 1;
      spec = add(spec, [0, 1, 0]);
    } else if (ch === ":") {
      const m = /^:([a-z-]+)(\()?/.exec(selector.slice(i))!;
      const name = m[1]!;
      if (m[2]) {
        const open = i + m[0].length - 1;
        const end = closing(selector, open);
        const args = splitList(selector.slice(open + 1, end));
        if (name === "is" || name === "not") {
          spec = add(spec, args.map(specificity).sort(cmp).at(-1)!);
        } else if (name !== "where") {
          throw new Error(`unexpected :${name}()`);
        }
        i = end + 1;
      } else {
        spec = add(spec, [0, 1, 0]); // :root
        i += m[0].length;
      }
    } else if (ch === "." || ch === "#") {
      throw new Error(`unexpected ${ch} in ${selector}`);
    } else if (/[a-z]/i.test(ch)) {
      const m = /^[a-z][a-z0-9-]*/i.exec(selector.slice(i))!;
      spec = add(spec, [0, 0, 1]);
      i += m[0].length;
    } else {
      i++; // `*`, whitespace, combinators
    }
  }
  return spec;
}

describe("the test's specificity calculator", () => {
  it("weighs the forms the emitter uses", () => {
    expect(specificity(":root")).toEqual([0, 1, 0]);
    expect(specificity('[data-theme="dark"]')).toEqual([0, 1, 0]);
    expect(specificity(':not([data-brand]):is(:not(:root)[data-brand="a"] *)')).toEqual([0, 3, 0]);
    expect(specificity(':where(:not([data-brand]):is(:root[data-brand="a"] *))')).toEqual([
      0, 0, 0,
    ]);
    expect(specificity(':where(:root[data-theme="light"]) [data-tone="inverse"]')).toEqual([
      0, 1, 0,
    ]);
    expect(specificity(":root:not([data-theme])")).toEqual([0, 2, 0]);
    expect(specificity("div p")).toEqual([0, 0, 2]);
  });
});

// ─── The cascade ─────────────────────────────────────────────────────────────

/** Media atoms are single features, so a joined condition splits on `and`. */
const mediaMatches = (media: string | undefined, active: ReadonlySet<string>) =>
  !media || media.split(" and ").every((atom) => active.has(atom));

interface Matched {
  index: number;
  spec: Spec;
  rule: CssRule;
}

/** The rules an element matches, each with its best-matching selector's weight. */
function matching(el: Element, rules: readonly CssRule[]): Matched[] {
  const out: Matched[] = [];
  rules.forEach((rule, index) => {
    let best: Spec | undefined;
    for (const selector of rule.selectors) {
      if (!el.matches(selector)) continue;
      const spec = specificity(selector);
      if (!best || cmp(spec, best) > 0) best = spec;
    }
    if (best) out.push({ index, spec: best, rule });
  });
  return out;
}

/** Declared values for one element: highest weight wins, then source order. */
function declared(
  matched: readonly Matched[],
  active: ReadonlySet<string>,
): Record<string, string> {
  const live = matched
    .filter((m) => mediaMatches(m.rule.media, active))
    .sort((a, b) => cmp(a.spec, b.spec) || a.index - b.index);
  const out: Record<string, string> = {};
  for (const m of live) for (const [k, v] of m.rule.declarations) out[k] = v;
  return out;
}

// ─── What the markup means ───────────────────────────────────────────────────

/** The mode media picks for a group set nowhere: the last matching, else the default. */
function mediaMode(group: ModeGroup, active: ReadonlySet<string>): string {
  const picked = group.modes.filter(
    (m) => m.id !== group.default && m.media && mediaMatches(m.media, active),
  );
  return picked.at(-1)?.id ?? group.default;
}

/** The nearest element at or above `el` setting the group, else media, else the default. */
function nearest(el: Element, group: ModeGroup, active: ReadonlySet<string>): string {
  const attr = attributeFor(group.id);
  for (let node: Element | null = el; node; node = node.parentElement) {
    const value = node.getAttribute(attr);
    if (value) return value;
  }
  return mediaMode(group, active);
}

/**
 * Colour mode: an element's own `data-theme`; else the nearest of a themed
 * wrapper and an inverse section (which takes the opposite of `<html>`'s
 * mode); else `<html>`'s, media's or the default.
 */
function colorModeOf(el: Element, group: ModeGroup, active: ReadonlySet<string>): string {
  const html = el.ownerDocument.documentElement;
  const own = el.getAttribute("data-theme");
  if (own) return own;
  for (let node: Element | null = el; node && node !== html; node = node.parentElement) {
    if (node !== el && node.getAttribute("data-theme")) return node.getAttribute("data-theme")!;
    if (node.getAttribute("data-tone") === "inverse") {
      const page = findMode(group, html.getAttribute("data-theme") ?? mediaMode(group, active))!;
      const target = inverseMode(group, page);
      if (target) return target.id;
    }
  }
  return nearest(html, group, active);
}

function expectedSelection(el: Element, model: ThemeModel, active: ReadonlySet<string>): Selection {
  return Object.fromEntries(
    model.groups.map((g) => [
      g.id,
      g.id === COLOR_GROUP_ID ? colorModeOf(el, g, active) : nearest(el, g, active),
    ]),
  );
}

// ─── Fixtures ────────────────────────────────────────────────────────────────

/** A model whose every value names its category and combination, so a wrong block shows. */
function probeModel(
  groups: ModeGroup[],
  deps: Partial<Record<TokenCategory, string[]>>,
): ThemeModel {
  const fullDeps = Object.fromEntries(
    TOKEN_CATEGORIES.map((c) => [c, deps[c] ?? []]),
  ) as ThemeModel["deps"];
  const vars = Object.fromEntries(
    TOKEN_CATEGORIES.map((c) => [
      c,
      Object.fromEntries(
        combinations(groups, fullDeps[c]).map((sel) => {
          const key = comboKey(fullDeps[c], sel);
          return [key, { [`--probe-${c}`]: `${c}:${key || "base"}` }];
        }),
      ),
    ]),
  ) as ThemeModel["vars"];
  return { name: "Probe", version: 2, groups, deps: fullDeps, vars };
}

const brand = (media?: string): ModeGroup => ({
  id: "brand",
  name: "Brand",
  kind: "brand",
  default: "acme",
  modes: [
    { id: "acme", name: "Acme" },
    { id: "globex", name: "Globex", ...(media ? { media } : {}) },
  ],
});
const density: ModeGroup = {
  id: "density",
  name: "Density",
  kind: "density",
  default: "default",
  modes: [
    { id: "default", name: "Default" },
    { id: "mobile", name: "Mobile", media: "(pointer: coarse)" },
  ],
};
const color = (withDarkHc: boolean): ModeGroup => ({
  id: "theme",
  name: "Color",
  kind: "color",
  default: "light",
  modes: [
    { id: "light", name: "Light", scheme: "light", contrast: "standard" },
    {
      id: "dark",
      name: "Dark",
      scheme: "dark",
      contrast: "standard",
      media: "(prefers-color-scheme: dark)",
    },
    {
      id: "hc",
      name: "High contrast",
      scheme: "light",
      contrast: "high",
      media: "(prefers-contrast: more)",
    },
    ...(withDarkHc
      ? [{ id: "dark-hc", name: "Dark HC", scheme: "dark" as const, contrast: "high" as const }]
      : []),
  ],
});

/** A small deterministic PRNG, so a failure reproduces. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Every subset of the media atoms the model uses. */
function mediaStates(model: ThemeModel): Set<string>[] {
  const atoms = [
    ...new Set(model.groups.flatMap((g) => g.modes.flatMap((m) => (m.media ? [m.media] : [])))),
  ];
  let out: string[][] = [[]];
  for (const atom of atoms) out = [...out, ...out.map((s) => [...s, atom])];
  return out.map((s) => new Set(s));
}

/**
 * Random trees three deep (<html>, a wrapper, an element), each element
 * setting a random subset of the groups, and the two below <html> sometimes
 * marked inverse. Three deep is exactly enough: a wrapper below <html> is the
 * only kind of ancestor besides <html>, so the one documented limit (two
 * wrappers below <html> setting a group differently) can't arise.
 */
function* trees(model: ThemeModel, count: number, seed: number) {
  const random = rng(seed);
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)]!;
  for (let n = 0; n < count; n++) {
    const levels = [0, 1, 2].map((depth) => {
      const attrs: Record<string, string> = {};
      for (const g of model.groups) {
        const value = pick([undefined, ...g.modes.map((m) => m.id)]);
        if (value) attrs[attributeFor(g.id)] = value;
      }
      // An inverse section sets no data-theme of its own (that contradicts it),
      // and never sits inside a themed wrapper: tone resolves against <html>,
      // which a wrapper's theme can't express, and the docs say so.
      if (depth > 0 && random() < 0.35) {
        delete attrs["data-theme"];
        attrs["data-tone"] = "inverse";
      }
      return attrs;
    });
    if (levels[2]!["data-tone"] && levels[1]!["data-theme"]) delete levels[1]!["data-theme"];
    yield levels;
  }
}

function render(levels: Array<Record<string, string>>): Element[] {
  const html = document.documentElement;
  for (const a of Array.from(html.attributes)) html.removeAttribute(a.name);
  document.body.replaceChildren();
  const a = document.createElement("section");
  const b = document.createElement("p");
  document.body.append(a);
  a.append(b);
  const els = [html, a, b];
  levels.forEach((attrs, i) => {
    for (const [k, v] of Object.entries(attrs)) els[i]!.setAttribute(k, v);
  });
  return els;
}

function check(model: ThemeModel, count: number, seed: number): void {
  const rules = themeCssRules(model);
  const states = mediaStates(model);
  const failures: string[] = [];
  for (const levels of trees(model, count, seed)) {
    const els = render(levels);
    const matched = els.map((el) => matching(el, rules));
    for (const active of states) {
      let inherited: Record<string, string> = {};
      els.forEach((el, depth) => {
        const computed = { ...inherited, ...declared(matched[depth]!, active) };
        inherited = computed;
        const want = varsForSelection(model, expectedSelection(el, model, active));
        for (const [name, value] of Object.entries(want)) {
          if (computed[name] !== value) {
            failures.push(
              `${JSON.stringify(levels)} media=[${[...active].join(" ")}] depth ${depth}: ` +
                `${name} is ${computed[name]}, want ${value}`,
            );
          }
        }
      });
    }
  }
  expect(failures.slice(0, 10)).toEqual([]);
}

describe("the multi-group cascade", () => {
  it("gives every element its combination: brand × colour, density alone, all three", () => {
    const model = probeModel([brand(), density, color(false)], {
      color: ["brand", "theme"],
      type: ["brand"],
      spacing: ["density"],
      component: ["brand", "density", "theme"],
    });
    check(model, 160, 1);
  });

  it("holds with media on every group and a same-contrast inverse partner", () => {
    const model = probeModel([brand("(min-width: 1000px)"), density, color(true)], {
      color: ["brand", "density", "theme"],
      spacing: ["brand", "density"],
    });
    check(model, 160, 2);
  });

  it("keeps a Light/Dark-shaped colour set on the v1 layout inside a multi-group theme", () => {
    const model = probeModel([brand(), color(false)], {
      color: ["theme"],
      type: ["brand"],
      component: ["brand", "theme"],
    });
    const rules = themeCssRules(model);
    expect(rules.some((r) => r.selectors.join() === '[data-theme="dark"]')).toBe(true);
    check(model, 120, 3);
  });

  it("gives a brand asked for in a colour mode it lacks its nearest, wherever it's set", () => {
    const restricted = (g: ModeGroup, id: string, colorModes: string[]): ModeGroup => ({
      ...g,
      modes: g.modes.map((m) => (m.id === id ? { ...m, colorModes } : m)),
    });
    const model = probeModel(
      [
        restricted(brand("(min-width: 1000px)"), "globex", ["dark", "hc"]),
        restricted(density, "mobile", ["light", "dark"]),
        color(true),
      ],
      {
        color: ["brand", "density", "theme"],
        spacing: ["density"],
        component: ["brand", "density", "theme"],
      },
    );
    expect(Object.keys(model.vars.color)).not.toContain("globex|default|light");
    check(model, 160, 4);
  });

  it("matches no block for an element that sets none of a set's attributes", () => {
    const model = probeModel([brand(), color(false)], { color: ["brand", "theme"] });
    const rules = themeCssRules(model);
    const els = render([{ "data-brand": "globex" }, {}, {}]);
    const blocks = rules.filter(
      (r) => !r.media && !r.selectors.some((s) => s.includes("data-tone")),
    );
    expect(matching(els[2]!, blocks).map((m) => m.rule.selectors[0])).toEqual([]);
    expect(findGroup(model.groups, "brand")).toBeDefined();
  });
});
