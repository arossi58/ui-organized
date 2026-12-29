import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, extname, join, relative } from "node:path";
import { distance, parseColor, type Color } from "./color.js";
import { parseCss, type Decl } from "./css.js";
import { readJson, STYLE, type SourceFile } from "./files.js";
import { stripComments } from "./text.js";

/**
 * The project's design tokens, read from the CSS it really loads.
 *
 * Reading the project's own files, rather than a list of UI Organized's names, is
 * what makes this work for any theme and any system: a rebranded theme.css, a
 * shadcn globals.css and a Tailwind v4 `@theme` block are all just custom
 * properties on a root selector.
 */

interface Def {
  value: string;
  /** What must be active for it to apply: `data-theme=dark`, `.dark`. Empty is always. */
  when: string[];
  order: number;
}

export interface TokenIndex {
  /** Declared on a root selector, so usable anywhere. */
  tokens: Map<string, Def[]>;
  /** Every custom property name declared anywhere, including component-scoped and from JS. */
  known: Set<string>;
  /** Each combination of modes a page can be in, as active conditions. */
  modes: { name: string; active: Set<string> }[];
  /** Files the tokens came from. */
  sources: string[];
  /** Stylesheets that are imported but couldn't be found, usually an install that hasn't run. */
  unresolved: string[];
}

const MAX_MODES = 24;

/**
 * The conditions of a root-level rule, or null when it styles something smaller.
 * `:root[data-theme="dark"]` needs `data-theme=dark`; `.card` isn't a root.
 */
export function rootConditions(scope: string[]): string[][] | null {
  const when: string[] = [];
  let selector = "";
  for (const prelude of scope) {
    if (!prelude.startsWith("@")) {
      if (selector) return null;
      selector = prelude;
      continue;
    }
    if (/^@(theme|layer|supports|tailwind)/.test(prelude)) continue;
    const scheme = /^@media.*prefers-color-scheme:\s*(dark|light)/.exec(prelude);
    // A width or contrast query changes a value, but isn't a theme anyone picks.
    if (!scheme) return null;
    when.push(`system=${scheme[1]}`);
  }
  if (!selector) return scope.some((s) => s.startsWith("@theme")) ? [when] : null;

  const out: string[][] = [];
  for (const part of selector.split(",")) {
    const conditions = [...when];
    const rest = part
      .trim()
      .replace(/:not\([^)]*\)/g, "")
      .replace(/:where\(([^)]*)\)|:is\(([^)]*)\)/g, "$1$2")
      .replace(/\[data-([\w-]+)[~^|*$]?=["']?([^"'\]]+)["']?\]/g, (_, name: string, value: string) => {
        conditions.push(`data-${name}=${value}`);
        return "";
      })
      .replace(/\.((?:theme-)?(?:dark|light|dim|high-contrast)(?:-theme|-mode)?|theme-[a-z0-9]+)(?![\w-])/g, (_, name: string) => {
        conditions.push(`.${name}`);
        return "";
      })
      .replace(/:root|:host|\bhtml\b|\bbody\b|\*/g, "")
      .trim();
    if (rest === "") out.push(conditions);
  }
  return out.length ? out : null;
}

/** Splits `light-dark(a, b)` so each half lands in its own mode. */
function lightDark(value: string): [string, string] | null {
  const inner = /^light-dark\((.*)\)$/.exec(value)?.[1];
  if (!inner) return null;
  let depth = 0;
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === "(") depth++;
    else if (inner[i] === ")") depth--;
    else if (inner[i] === "," && depth === 0) return [inner.slice(0, i).trim(), inner.slice(i + 1).trim()];
  }
  return null;
}

/** The file an installed package's CSS specifier points at, through its `exports`. */
function resolvePackageCss(root: string, from: string, specifier: string): string | undefined {
  const [, name, sub = ""] = /^((?:@[^/]+\/)?[^/]+)(\/.*)?$/.exec(specifier) ?? [];
  if (!name) return undefined;
  for (let dir = dirname(join(root, from)); ; dir = dirname(dir)) {
    const pkgDir = join(dir, "node_modules", name);
    if (existsSync(join(pkgDir, "package.json"))) {
      const pkg = readJson<{ exports?: Record<string, unknown>; style?: string; main?: string }>(join(pkgDir, "package.json"));
      const leaf = (entry: unknown): string | undefined => {
        if (typeof entry === "string") return extname(entry) === ".css" ? entry : undefined;
        if (entry && typeof entry === "object") {
          for (const value of Object.values(entry)) {
            const found = leaf(value);
            if (found) return found;
          }
        }
        return undefined;
      };
      const exported = leaf(pkg?.exports?.[`.${sub}`]);
      const candidates = [exported, sub && `.${sub}`, sub && `.${sub}.css`, !sub && pkg?.style, !sub && "index.css"];
      const hit = candidates.find((c): c is string => !!c && extname(c) === ".css" && existsSync(join(pkgDir, c)));
      if (hit) return join(pkgDir, hit);
      // The package is there and simply has no such stylesheet: a JS entry.
      return undefined;
    }
    if (dirname(dir) === dir) return undefined;
  }
}

const packageInstalled = (root: string, from: string, specifier: string): boolean => {
  const name = /^(?:@[^/]+\/)?[^/]+/.exec(specifier)?.[0] ?? "";
  for (let dir = dirname(join(root, from)); ; dir = dirname(dir)) {
    if (existsSync(join(dir, "node_modules", name, "package.json"))) return true;
    if (dirname(dir) === dir) return false;
  }
};

/** Every stylesheet under a package's dist, for libraries whose components import their own. */
function packageStyles(root: string, name: string, froms: string[]): string[] {
  for (const from of froms) {
    const dir = join(root, from, "node_modules", name);
    if (!existsSync(dir)) continue;
    const out: string[] = [];
    const visit = (d: string, depth: number): void => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        if (e.name === "node_modules" || e.name === "src") continue;
        if (e.isDirectory()) {
          if (depth < 5) visit(join(d, e.name), depth + 1);
        } else if (e.name.endsWith(".css") && out.length < 500) out.push(join(d, e.name));
      }
    };
    visit(dir, 0);
    return out;
  }
  return [];
}

export function buildTokenIndex(
  root: string,
  files: SourceFile[],
  options: { libraries?: string[]; packageDirs?: string[]; deps?: Map<string, string> } = {},
): TokenIndex {
  const index: TokenIndex = { tokens: new Map(), known: new Set(), modes: [], sources: [], unresolved: [] };
  let order = 0;
  // An import of something package.json doesn't list is a code sample in a string.
  const depends = (spec: string): boolean => options.deps?.has(/^(?:@[^/]+\/)?[^/]+/.exec(spec)![0]) ?? true;
  const seen = new Set<string>();
  const add = (name: string, value: string, when: string[]): void => {
    const list = index.tokens.get(name) ?? [];
    list.push({ value, when, order: order++ });
    index.tokens.set(name, list);
  };

  const read = (decls: Decl[], label: string): void => {
    let any = false;
    for (const d of decls) {
      if (!d.prop.startsWith("--")) continue;
      index.known.add(d.prop);
      const roots = rootConditions(d.scope);
      if (!roots) continue;
      any = true;
      const pair = lightDark(d.value);
      for (const when of roots) {
        if (pair) {
          add(d.prop, pair[0], when);
          add(d.prop, pair[1], [...when, "system=dark"]);
        } else add(d.prop, d.value, when);
      }
    }
    if (any) index.sources.push(label);
  };

  const readExternal = (path: string, namesOnly = false): void => {
    if (seen.has(path)) return;
    seen.add(path);
    const css = stripComments(readFileSync(path, "utf8"), ".css");
    for (const m of css.matchAll(/@import\s+(?:url\()?["']([^"')]+)["']/g)) {
      const next = m[1]!.startsWith(".") ? join(dirname(path), m[1]!) : undefined;
      if (next && existsSync(next)) readExternal(next, namesOnly);
    }
    if (namesOnly) for (const m of css.matchAll(/(--[\w-]+)\s*:/g)) index.known.add(m[1]!);
    else read(parseCss(css), relative(root, path).replace(/^.*node_modules\//, ""));
  };

  // Imported package stylesheets come first: a project's own theme overrides them.
  for (const file of files) {
    const specifiers = STYLE.has(file.ext)
      ? file.text.matchAll(/@(?:import|use)\s+(?:url\()?["']([^"')]+)["']/g)
      : file.text.matchAll(/(?:import|from|require\()\s*["']([^"']+)["']/g);
    for (const m of specifiers) {
      const spec = m[1]!;
      if (/^[./~$#]|^https?:|^@\/|^virtual:|^node:/.test(spec) || spec === "tailwindcss") continue;
      const path = resolvePackageCss(root, file.path, spec);
      if (path) readExternal(path);
      else if (/\.css$|^@ui-organized\/.*\/styles$/.test(spec) && depends(spec) && !packageInstalled(root, file.path, spec)) index.unresolved.push(spec);
    }
  }
  // Names only: these are component stylesheets, and reading their values would
  // offer a component's internals as tokens.
  for (const name of options.libraries ?? []) {
    for (const path of packageStyles(root, name, ["", ...(options.packageDirs ?? [])])) readExternal(path, true);
  }

  for (const file of files) {
    if (STYLE.has(file.ext)) read(parseCss(file.text), file.path);
    else {
      for (const m of file.text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) read(parseCss(m[1]!), file.path);
      // Set from script or markup: `{"--size": x}`, `style:--x=`, `[style.--x]`, setProperty("--x").
      for (const m of file.text.matchAll(/["'`]?(--[a-z][\w-]*)["'`]?\s*[\]:=,)]/gi)) {
        if (!/var\(\s*$/.test(file.text.slice(Math.max(0, m.index - 6), m.index))) index.known.add(m[1]!);
      }
    }
    for (const m of file.text.matchAll(/@property\s+(--[\w-]+)/g)) index.known.add(m[1]!);
  }
  index.modes = modesOf(index);
  index.unresolved = [...new Set(index.unresolved)];
  return index;
}

/** Every state the page can be in: one value from each group of conditions. */
function modesOf(index: TokenIndex): TokenIndex["modes"] {
  const groups = new Map<string, Set<string>>();
  for (const defs of index.tokens.values()) {
    for (const { when } of defs) {
      for (const condition of when) {
        // A scope for content on an opposite-tone fill, not a theme a page is in.
        if (/inverse|inverted|^data-tone=/.test(condition)) continue;
        const group = condition.startsWith(".") ? "class" : condition.split("=")[0]!;
        groups.set(group, (groups.get(group) ?? new Set()).add(condition));
      }
    }
  }
  // An explicit switch supersedes the system preference that mirrors it.
  if (groups.size > 1) groups.delete("system");

  let combos: string[][] = [[]];
  for (const values of groups.values()) {
    // One value (`.dark` alone) means its absence is the other mode.
    const choices = values.size === 1 ? [undefined, ...values] : [...values];
    combos = combos.flatMap((c) => choices.map((v) => (v ? [...c, v] : c)));
    if (combos.length > MAX_MODES) combos = combos.slice(0, MAX_MODES);
  }
  return combos.map((active) => ({
    name: active.length ? active.map((a) => a.replace(/^data-|^\./, "").replace("theme=", "")).join(" + ") : "default",
    active: new Set(active),
  }));
}

/** The winning declaration in a mode: most conditions first, then last written. */
function declared(index: TokenIndex, name: string, active: Set<string>): string | undefined {
  let best: Def | undefined;
  for (const def of index.tokens.get(name) ?? []) {
    if (!def.when.every((w) => active.has(w))) continue;
    if (!best || def.when.length > best.when.length || (def.when.length === best.when.length && def.order > best.order)) best = def;
  }
  return best?.value;
}

/** A value with every `var()` followed, or undefined when one leads nowhere. */
export function resolveValue(index: TokenIndex, value: string, active: Set<string>, depth = 0): string | undefined {
  if (depth > 12) return undefined;
  const at = value.indexOf("var(");
  if (at < 0) return value.trim();
  let parens = 0;
  let end = at + 3;
  for (; end < value.length; end++) {
    if (value[end] === "(") parens++;
    else if (value[end] === ")" && --parens === 0) break;
  }
  const body = value.slice(at + 4, end);
  const comma = body.indexOf(",");
  const name = (comma < 0 ? body : body.slice(0, comma)).trim();
  const next = declared(index, name, active) ?? (comma < 0 ? undefined : body.slice(comma + 1).trim());
  if (next === undefined) return undefined;
  return resolveValue(index, value.slice(0, at) + next + value.slice(end + 1), active, depth + 1);
}

export function resolveColor(index: TokenIndex, value: string, active: Set<string>): Color | null {
  const resolved = resolveValue(index, value, active);
  return resolved === undefined ? null : parseColor(resolved);
}

const REM = 16;

/** A plain length in px, or null for anything relative to something else. */
export function toPx(value: string): number | null {
  const m = /^(-?\d*\.?\d+)(px|rem)?$/.exec(value.trim());
  if (!m || (!m[2] && m[1] !== "0")) return null;
  return parseFloat(m[1]!) * (m[2] === "rem" ? REM : 1);
}

export type Role = "text" | "surface" | "border" | "space" | "radius" | "font-size" | "color";

const ROLE_NAME: Record<Role, RegExp> = {
  text: /content|text|foreground|(^|-)fg|(^|-)on-|label|ink/,
  surface: /surface|background|(^|-)bg|canvas|card|popover|fill/,
  border: /border|divider|outline|stroke|separator|(^|-)input|(^|-)ring/,
  color: /./,
  space: /spac(e|ing)|gap|gutter|inset|padding/,
  radius: /radius|rounded|corner/,
  "font-size": /(font|type|text)-size|size-(font|text|body|heading)|^--text-|^--fs-/,
};

export function roleOf(prop: string): Role | undefined {
  if (/^(color|fill|caret-color|-webkit-text-fill-color|text-decoration-color)$/.test(prop)) return "text";
  if (/^background/.test(prop)) return "surface";
  if (/^(border|outline)(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-color)?$|^(stroke|column-rule|column-rule-color)$/.test(prop)) return "border";
  if (/radius$/.test(prop)) return "radius";
  if (prop === "font-size") return "font-size";
  if (/^(padding|margin)|^(gap|row-gap|column-gap|grid-gap)$|^scroll-(padding|margin)/.test(prop)) return "space";
  return undefined;
}

export interface Match {
  name: string;
  /** Identical in at least one mode, rather than merely close. */
  exact: boolean;
  /** OKLab distance, or px apart. */
  off: number;
}

/** A primitive like `--grey-1400` or `--blue-500`: a raw value that a theme maps from, not one to use. */
export const isPrimitive = (name: string): boolean => /-(?:\d{2,4}|a\d+)$/.test(name) && !/spac|size|radius|gap|leading|z-/.test(name);

/** Named for a different job: a surface token isn't an answer for text, even at the same value. */
const elsewhere = (name: string, role: Role): boolean =>
  (["text", "surface", "border"] as const).some((other) => other !== role && ROLE_NAME[other].test(name)) || /chart/.test(name);

/** Tokens that carry a meaning or a state, so a near miss on colour is no reason to pick one. */
const SPECIAL = /status|error|danger|destructive|warning|caution|success|info|disabled|placeholder|inverse|selected|link|overlay/;

/**
 * Tokens nearest a literal, best first. `#fff` is a light surface and also dark
 * mode's text, so when tokens are named for the job only those are offered, and
 * from further off than an unnamed one would be.
 */
export function nearest(index: TokenIndex, value: string, role: Role, limit = 3): Match[] {
  const colour = role === "color" || role === "text" || role === "surface" || role === "border";
  const target = colour ? parseColor(value) : null;
  const px = colour ? null : toPx(value);
  if (colour ? !target : px === null) return [];
  const found: (Match & { rank: number; named: boolean })[] = [];
  for (const [name, defs] of index.tokens) {
    const named = ROLE_NAME[role].test(name);
    if (!named && (!colour || elsewhere(name, role))) continue;
    let off = Infinity;
    for (const { active } of index.modes) {
      const own = declared(index, name, active);
      if (own === undefined) continue;
      if (target) {
        const c = resolveColor(index, own, active);
        if (c) off = Math.min(off, distance(target, c));
      } else {
        const p = toPx(resolveValue(index, own, active) ?? "");
        // Never send anyone from one size that is too small to read to another.
        if (p !== null && !(role === "font-size" && p < 12)) off = Math.min(off, Math.abs(p - px!));
      }
    }
    const reach = colour ? (named && role !== "color" ? 0.15 : 0.06) : Math.max(2, px! * 0.15);
    if (off > reach) continue;
    const themed = new Set(defs.map((d) => d.value)).size > 1;
    const rank = off + (themed ? 0 : 0.02) + (isPrimitive(name) ? 0.2 : 0) + (colour && SPECIAL.test(name) ? 0.1 : 0) + (/^--[A-Z]|^--_/.test(name) ? 0.2 : 0);
    found.push({ name, exact: off < (colour ? 0.004 : 0.01), off, rank, named });
  }
  const named = found.filter((f) => f.named);
  return (named.length ? named : found)
    .sort((x, y) => x.rank - y.rank || x.name.length - y.name.length)
    .slice(0, limit)
    .map(({ name, exact, off }) => ({ name, exact, off }));
}

/**
 * Answers whether a value a page ended up showing is one of the tokens, in any mode.
 * What can't be compared, such as a translucent colour or a size that depends on the
 * window, counts as known: silence is better than a wrong accusation.
 */
export function tokenCheck(index: TokenIndex): ((role: "text" | "surface" | "border" | "radius" | "font-size", value: string) => { ok: boolean; near?: string | undefined }) | undefined {
  if (index.tokens.size < 10) return undefined;
  const colours: Color[] = [];
  const sizes = { radius: new Set<number>(), "font-size": new Set<number>() };
  const fluid = new Set<string>();
  for (const name of index.tokens.keys())
    for (const { active } of index.modes) {
      const own = declared(index, name, active);
      if (own === undefined) continue;
      const colour = resolveColor(index, own, active);
      if (colour) colours.push(colour);
      else for (const role of ["radius", "font-size"] as const) {
        if (!ROLE_NAME[role].test(name)) continue;
        const px = toPx(resolveValue(index, own, active) ?? "");
        if (px === null) fluid.add(role);
        else sizes[role].add(px);
      }
    }
  return (role, value) => {
    let ok: boolean;
    if (role === "radius" || role === "font-size") {
      const px = toPx(value);
      ok = px === null || fluid.has(role) || !sizes[role].size || [...sizes[role]].some((t) => Math.abs(t - px) < 0.6);
    } else {
      const colour = parseColor(value);
      ok = !colour || colour.a < 1 || !colours.length || colours.some((c) => distance(c, colour) < 0.006);
    }
    return ok ? { ok } : { ok, near: nearest(index, value, role, 1)[0]?.name };
  };
}

/** Words different systems use for one idea, so a guess from another system still finds its match. */
const SAME = [
  ["text", "content", "foreground", "fg"], ["background", "bg", "surface", "canvas"], ["muted", "secondary", "subtle"],
  ["danger", "error", "destructive"], ["warning", "caution"], ["radius", "rounded", "corner"], ["space", "spacing", "gap"],
  ["border", "outline", "divider"], ["accent", "brand", "interactive"],
];
const canonical = (word: string): string => SAME.find((group) => group.includes(word))?.[0] ?? word;

/** Known names closest to one that doesn't exist. */
export function similarNames(index: TokenIndex, name: string, limit = 2): string[] {
  const parts = (n: string): string[] => n.replace(/^--/, "").toLowerCase().split("-").map(canonical);
  const want = parts(name);
  const step = Number(want.at(-1));
  const scored: { score: number; apart: number; name: string }[] = [];
  for (const candidate of index.tokens.keys()) {
    const have = parts(candidate);
    const shared = new Set(want.filter((p) => have.includes(p))).size;
    // `color` or `spacing` alone in common says nothing.
    if (shared < 2 && want.length > 2) continue;
    const score = shared / Math.max(new Set(want).size, new Set(have).size) + (have[0] === want[0] ? 0.1 : 0) - (isPrimitive(candidate) ? 0.2 : 0);
    const apart = Number.isNaN(step) ? 0 : Math.abs(Number(have.at(-1)) - step);
    if (score >= 0.6) scored.push({ score, apart: Number.isNaN(apart) ? 999 : apart, name: candidate });
  }
  return scored.sort((a, b) => b.score - a.score || a.apart - b.apart || a.name.length - b.name.length).slice(0, limit).map((c) => c.name);
}
