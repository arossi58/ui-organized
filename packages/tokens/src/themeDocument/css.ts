/**
 * `ThemeModel` → the theme stylesheet.
 *
 * The one emitter: the Theme Builder's `theme.css`, react-vite's virtual
 * stylesheet and the CLI's regenerated `theme.css` all come from here, so they
 * cannot drift apart.
 *
 * Layout:
 *
 *   :root                           the default combination of every category
 *
 *   per group a category set depends on alone (a Light/Dark theme's colours):
 *     @media Q { :root:not([data-g]) }   a non-default mode with a media query,
 *                                       for a page that sets no attribute
 *     [data-g="m"]                       every mode, the default included
 *
 *   for the colour group, inverse sections (`data-tone="inverse"`, see tone.ts):
 *     :where(:root[data-theme="…"]) [data-tone="inverse"]   per target mode
 *     @media Q { :where(:root:not([data-theme])) [data-tone="inverse"] }
 *
 * A theme with only Light and Dark comes out exactly as every version before
 * modes wrote it.
 */

import { INVERSE_TONE } from "../tone.js";
import {
  TOKEN_CATEGORIES,
  COLOR_GROUP_ID,
  attributeFor,
  comboKey,
  defaultSelection,
  describeColorDefault,
  findGroup,
  findMode,
  inverseMode,
  varsForSelection,
  type ModeGroup,
  type Selection,
  type ThemeModel,
  type TokenCategory,
  type VarMap,
} from "./model.js";
import { readThemeDocument, type ReadThemeOptions } from "./read.js";

export interface CssRule {
  /** Wraps the rule in `@media <media> { … }`. */
  media?: string;
  /** A selector list; one entry per selector. */
  selectors: string[];
  declarations: Array<[property: string, value: string]>;
}

/** The categories that vary by exactly the same groups, and those groups. */
interface DependencySet {
  groupIds: string[];
  categories: TokenCategory[];
}

/**
 * Categories grouped by the groups they depend on, smallest set first, then in
 * canonical group order. Categories with no dependency live on `:root` alone.
 */
function dependencySets(model: ThemeModel): DependencySet[] {
  const byKey = new Map<string, DependencySet>();
  for (const category of TOKEN_CATEGORIES) {
    const groupIds = model.deps[category];
    if (!groupIds.length) continue;
    const key = groupIds.join("|");
    const set = byKey.get(key) ?? { groupIds, categories: [] };
    set.categories.push(category);
    byKey.set(key, set);
  }
  const rank = (id: string) => model.groups.findIndex((g) => g.id === id);
  return [...byKey.values()].sort((a, b) => {
    if (a.groupIds.length !== b.groupIds.length) return a.groupIds.length - b.groupIds.length;
    for (let i = 0; i < a.groupIds.length; i++) {
      const d = rank(a.groupIds[i]!) - rank(b.groupIds[i]!);
      if (d) return d;
    }
    return 0;
  });
}

function setVars(
  model: ThemeModel,
  categories: readonly TokenCategory[],
  groupIds: readonly string[],
  selection: Selection,
): VarMap {
  const out: VarMap = {};
  for (const category of categories) {
    Object.assign(out, model.vars[category][comboKey(groupIds, selection)] ?? {});
  }
  return out;
}

const declarations = (vars: VarMap): Array<[string, string]> => Object.entries(vars);

/** The v1 layout, for a set that depends on a single group. */
function singleGroupRules(model: ThemeModel, set: DependencySet): CssRule[] {
  const group = findGroup(model.groups, set.groupIds[0]!)!;
  const attr = attributeFor(group.id);
  const vars = (modeId: string) =>
    setVars(model, set.categories, set.groupIds, { [group.id]: modeId });

  const rules: CssRule[] = [];
  // `:not([data-g])` is what keeps an explicit attribute authoritative. Without
  // it this rule ties with `[data-g="…"]` on specificity and wins on source
  // order, so a light island inside a dark OS theme goes dark.
  for (const mode of group.modes) {
    if (mode.id === group.default || !mode.media) continue;
    rules.push({
      media: mode.media,
      selectors: [`:root:not([${attr}])`],
      declarations: declarations(vars(mode.id)),
    });
  }
  for (const mode of group.modes) {
    rules.push({
      selectors: [`[${attr}="${mode.id}"]`],
      declarations: declarations(vars(mode.id)),
    });
  }
  if (group.id === COLOR_GROUP_ID && set.categories.includes("color")) {
    rules.push(...inverseRules(model, group));
  }
  return rules;
}

/**
 * Inverse sections take the colour mode `inverseMode` pairs with the page's,
 * resolved against `<html>`'s `data-theme`: one block per target mode, then one
 * per media-selected mode for a page with no `data-theme`, last so it beats
 * the default's `:root:not([data-theme])` arm on order.
 */
function inverseRules(model: ThemeModel, group: ModeGroup): CssRule[] {
  const colors = (modeId: string) =>
    model.vars.color[comboKey([group.id], { [group.id]: modeId })]!;
  const block = (target: string): Array<[string, string]> => {
    const mode = findMode(group, target)!;
    return [["color-scheme", mode.scheme ?? "normal"], ...declarations(colors(target))];
  };
  const fallback = findMode(group, group.default);
  const rules: CssRule[] = [];
  for (const target of group.modes) {
    const roots = group.modes
      .filter((page) => inverseMode(group, page)?.id === target.id)
      .map((page) => `:root[data-theme="${page.id}"]`);
    if (!roots.length) continue;
    if (fallback && inverseMode(group, fallback)?.id === target.id) {
      roots.push(":root:not([data-theme])");
    }
    rules.push({
      selectors: [`:where(${roots.join(", ")}) ${INVERSE_TONE}`],
      declarations: block(target.id),
    });
  }
  for (const page of group.modes) {
    if (page.id === group.default || !page.media) continue;
    const target = inverseMode(group, page);
    if (!target) continue;
    rules.push({
      media: page.media,
      selectors: [`:where(:root:not([data-theme])) ${INVERSE_TONE}`],
      declarations: block(target.id),
    });
  }
  return rules;
}

/** Every rule of the stylesheet, in order. Structured, for tests and tools. */
export function themeCssRules(model: ThemeModel): CssRule[] {
  const rules: CssRule[] = [
    {
      selectors: [":root"],
      declarations: declarations(varsForSelection(model, defaultSelection(model.groups))),
    },
  ];
  for (const set of dependencySets(model)) {
    if (set.groupIds.length === 1) rules.push(...singleGroupRules(model, set));
    else throw new Error(`themes whose tokens vary by more than one group aren't supported yet`);
  }
  return rules;
}

function formatRule(rule: CssRule): string {
  if (rule.media) {
    const selectors = rule.selectors.map((s) => `  ${s}`).join(",\n");
    const body = rule.declarations.map(([k, v]) => `    ${k}: ${v};`).join("\n");
    return `@media ${rule.media} {\n${selectors} {\n${body}\n  }\n}`;
  }
  const body = rule.declarations.map(([k, v]) => `  ${k}: ${v};`).join("\n");
  return `${rule.selectors.join(",\n")} {\n${body}\n}`;
}

export interface ThemeCssOptions {
  /** A comment to open the file with, ending in a newline. */
  header?: string;
}

/** The theme's name and default modes, as a header comment. */
export function defaultHeader(model: ThemeModel, tool = "theme.json"): string {
  const colorDefault = describeColorDefault(model.groups);
  // A theme name is user text; `*/` in it would end the comment early.
  return (
    `/* ${model.name.replace(/\*\//g, "* /")}, built from ${tool}.\n` +
    `   Default mode: ${colorDefault}${colorDefault === "system" ? " (follows prefers-color-scheme)" : ""}. */\n`
  );
}

export function themeModelToCss(model: ThemeModel, options: ThemeCssOptions = {}): string {
  const blocks = themeCssRules(model).map(formatRule);
  return [...(options.header !== undefined ? [options.header] : []), ...blocks].join("\n\n") + "\n";
}

/** Read a theme.json and write its stylesheet. Throws a `ThemeDocumentError`. */
export function themeDocumentToCss(
  doc: unknown,
  options: ReadThemeOptions & ThemeCssOptions = {},
): string {
  const model = readThemeDocument(doc, options);
  return themeModelToCss(model, { header: options.header ?? defaultHeader(model) });
}
