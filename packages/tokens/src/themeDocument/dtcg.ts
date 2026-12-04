/**
 * Reading a DTCG token tree into CSS custom property values.
 *
 * Copies token values; never re-derives a theme from the Theme Builder's
 * parametric inputs. Reading the values is what keeps every per-variable edit a
 * designer made in Figma, which re-deriving would throw away.
 */

import { globalConstantVars } from "../definitions/globals.js";
import type { VarMap } from "./model.js";

export type Group = Record<string, unknown>;

export const isGroup = (v: unknown): v is Group =>
  typeof v === "object" && v !== null && !Array.isArray(v);
export const isToken = (v: unknown): v is Group => isGroup(v) && "$value" in v;

const ALIAS = /^\{([^{}]+)\}$/;

/**
 * A group's keys in the order the builder wrote them.
 *
 * `JSON.parse` hoists integer-like keys ("10", "11", "12") ahead of every other
 * key, so `border-radius` and `dimension` come back as 10, 11, 12, 01 … 09. No
 * object can hold them in written order, so it is re-applied here: all-digit
 * keys first in numeric order, then the rest as written. That is the builder's
 * own order (`01` … `12`, then `full`).
 */
export function orderedKeys(group: Group): string[] {
  const keys = Object.keys(group).filter((k) => !k.startsWith("$"));
  const numeric = keys.filter((k) => /^\d+$/.test(k)).sort((a, b) => Number(a) - Number(b));
  return [...numeric, ...keys.filter((k) => !/^\d+$/.test(k))];
}

export interface Leaf {
  path: string[];
  token: Group;
  type: string | undefined;
}

/** Every token under `group`, depth first, carrying the nearest `$type`. */
export function leaves(group: Group, path: string[] = [], inherited?: string): Leaf[] {
  const type = typeof group.$type === "string" ? group.$type : inherited;
  const out: Leaf[] = [];
  for (const key of orderedKeys(group)) {
    const node = group[key];
    if (isToken(node)) {
      out.push({
        path: [...path, key],
        token: node,
        type: typeof node.$type === "string" ? node.$type : type,
      });
    } else if (isGroup(node)) {
      out.push(...leaves(node, [...path, key], type));
    }
  }
  return out;
}

/** Collects every problem in one pass, so a broken file reports all of them at once. */
export class Problems {
  readonly list: string[] = [];
  add(message: string): undefined {
    this.list.push(message);
    return undefined;
  }
}

/**
 * Follow `{a.b.c}` references through the whole document, as DTCG defines
 * them. The builder's colors alias `{primitive.color.<group>.<step>}`; a file
 * re-exported from Figma can alias anything.
 */
export function resolveAlias(
  doc: Group,
  value: unknown,
  at: string,
  problems: Problems,
  seen: string[] = [],
): unknown {
  if (typeof value !== "string") return value;
  const match = ALIAS.exec(value.trim());
  if (!match) return value;
  const ref = match[1]!;
  if (seen.includes(ref)) {
    return problems.add(
      `${at}: circular reference ${[...seen, ref].map((r) => `{${r}}`).join(" → ")}`,
    );
  }
  let node: unknown = doc;
  for (const part of ref.split(".")) node = isGroup(node) ? node[part] : undefined;
  if (!isToken(node)) return problems.add(`${at}: {${ref}} doesn't resolve to a token`);
  return resolveAlias(doc, node.$value, at, problems, [...seen, ref]);
}

/** A family name gets the builder's `'Name', sans-serif`; a full stack is kept as written. */
export function fontStack(value: unknown): string | undefined {
  const names = typeof value === "string" ? [value] : Array.isArray(value) ? value : undefined;
  if (!names?.length || !names.every((n): n is string => typeof n === "string")) return undefined;
  if (names.length === 1 && /[,'"]/.test(names[0]!)) return names[0]!.trim();
  const generic = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-[a-z-]+)$/;
  const stack = names.map((n) => (generic.test(n) ? n : `'${n}'`));
  if (!generic.test(names[names.length - 1]!)) stack.push("sans-serif");
  return stack.join(", ");
}

/**
 * One token's CSS value. The builder writes strings throughout (`"16px"`,
 * `"#bc4900"`, `"rgba(0, 0, 0, 0.1)"`), so those pass through untouched; the
 * other shapes are DTCG's, accepted so a hand-edited file doesn't need to
 * match the builder's formatting.
 */
function cssValue(
  leaf: Leaf,
  doc: Group,
  defaultType: string | undefined,
  problems: Problems,
): string | undefined {
  const at = leaf.path.join(".");
  const value = resolveAlias(doc, leaf.token.$value, at, problems);
  if (value === undefined) return undefined;
  const type = leaf.type ?? defaultType;

  if (type === "fontFamily") {
    return fontStack(value) ?? problems.add(`${at}: a fontFamily needs a name or a list of names`);
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return problems.add(`${at}: empty $value`);
    // A brace left in a value is a reference this file can't resolve as a
    // whole-value alias, e.g. `"{a} {b}"`. Writing it into CSS would invalidate
    // the declaration and the component would quietly fall back.
    if (/[{}]/.test(trimmed)) return problems.add(`${at}: unsupported reference in "${trimmed}"`);
    return trimmed;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return type === "dimension" ? `${value}px` : String(value);
  }
  if (isGroup(value) && typeof value.value === "number" && typeof value.unit === "string") {
    return `${value.value}${value.unit}`;
  }
  return problems.add(`${at}: unsupported $value ${JSON.stringify(value)}`);
}

/**
 * Map one group onto CSS custom properties. `root` is the group's dotted path in
 * the document, which messages quote.
 */
function collect(
  doc: Group,
  group: unknown,
  root: string,
  name: (path: string[]) => string,
  problems: Problems,
  defaultType?: string,
): VarMap {
  const vars: VarMap = {};
  if (!isGroup(group)) return vars;
  for (const leaf of leaves(group)) {
    const value = cssValue(
      { ...leaf, path: [...root.split("."), ...leaf.path] },
      doc,
      defaultType,
      problems,
    );
    if (value !== undefined) vars[name(leaf.path)] = value;
  }
  return vars;
}

// ─── One reader per category ─────────────────────────────────────────────────
//
// Each takes the category's group for one combination (`color.light`, or
// `color.globex.dark` in a multi-group theme) and the path messages quote.

/**
 * `color.<mode>.<category>.<leaf>` → `--color-<category>-<leaf>`. The one bare
 * token, `brand`, is `--brand`, which is how the builder's export nests it.
 */
const colorName = (p: string[]): string =>
  p.length === 1 && p[0] === "brand" ? "--brand" : `--color-${p.join("-")}`;

export function colorVars(doc: Group, group: unknown, root: string, problems: Problems): VarMap {
  return collect(doc, group, root, colorName, problems, "color");
}

/**
 * `type.*` with each size followed by its leading, the order the builder's
 * stylesheet uses (the DTCG tree keeps them in two separate groups).
 */
export function typeVars(doc: Group, group: unknown, root: string, problems: Problems): VarMap {
  if (!isGroup(group)) return {};
  const all = collect(doc, group, root, (p) => `--type-${p.join("-")}`, problems);
  const size = isGroup(group.size) ? orderedKeys(group.size) : [];
  const vars: VarMap = {};
  for (const [key, value] of Object.entries(all)) {
    if (key.startsWith("--type-leading-") && size.includes(key.slice("--type-leading-".length))) {
      continue; // placed after its size below
    }
    vars[key] = value;
    if (key.startsWith("--type-size-")) {
      const leading = `--type-leading-${key.slice("--type-size-".length)}`;
      if (leading in all) vars[leading] = all[leading]!;
    }
  }
  return vars;
}

export function spacingVars(doc: Group, group: unknown, root: string, problems: Problems): VarMap {
  return collect(doc, group, root, (p) => `--spacing-${p.join("-")}`, problems, "dimension");
}

export function borderRadiusVars(
  doc: Group,
  group: unknown,
  root: string,
  problems: Problems,
): VarMap {
  return collect(doc, group, root, (p) => `--border-radius-${p.join("-")}`, problems, "dimension");
}

/**
 * `component.radius.*` → `--radius-*`, `component.control-height.*` →
 * `--control-height-*`, `component.button.small-horizontal` →
 * `--Button-Small-horizontal` (the export lower-cases the contract's name).
 */
const componentName = (p: string[]): string => {
  if (p[0] !== "button") return `--${p.join("-")}`;
  const rest = p.slice(1).join("-");
  return `--Button-${rest.charAt(0).toUpperCase()}${rest.slice(1)}`;
};

export function componentVars(
  doc: Group,
  group: unknown,
  root: string,
  problems: Problems,
): VarMap {
  return collect(doc, group, root, componentName, problems, "dimension");
}

/**
 * The layout constants: `--dimension-*` and `--z-index-*`.
 *
 * The values ship in `@ui-organized/tokens`, and no theme has a reason to
 * change them, but the component CSS reads them, so a stylesheet without them
 * builds green and then stacks every overlay on DOM order. A builder export
 * carries `dimension` and no z-index (stacking has no Figma equivalent); a file
 * re-exported from Figma carries neither. So the tokens package fills in
 * whatever the file doesn't declare, and anything it does declare wins.
 */
export function constantVars(doc: Group, problems: Problems): VarMap {
  const fromDoc = {
    ...collect(
      doc,
      doc.dimension,
      "dimension",
      (p) => `--dimension-${p.join("-")}`,
      problems,
      "dimension",
    ),
    ...collect(
      doc,
      doc["z-index"],
      "z-index",
      (p) => `--z-index-${p.join("-")}`,
      problems,
      "number",
    ),
  };
  const merged = { ...globalConstantVars(), ...fromDoc };
  const step = (k: string) => Number(k.slice("--dimension-".length));
  const dimension = Object.keys(merged)
    .filter((k) => k.startsWith("--dimension-"))
    .sort((a, b) => step(a) - step(b) || a.localeCompare(b));
  const rest = Object.keys(merged).filter((k) => !k.startsWith("--dimension-"));
  return Object.fromEntries([...dimension, ...rest].map((k) => [k, merged[k]!]));
}
