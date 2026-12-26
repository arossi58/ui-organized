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
 *
 * A category set that varies by several groups (colours by brand and colour
 * mode) needs one block per combination, and each block has to reach every
 * element that sets one of the set's attributes, however the others are set.
 * Its selector list gives each group one of three forms, at least one of them
 * S:
 *
 *   S  [data-g="m"]                                  set here           (0,1,0)
 *   A  :not([data-g]):is(:not(:root)[data-g="m"] *)  set on a wrapper   (0,3,0)
 *   Z  :where(:not([data-g]):is(:root[data-g="m"] *))  set on <html>,  (0,0,0)
 *      or, for the default mode, set nowhere
 *
 * For one element only one form per group can match, except that a wrapper's
 * A also leaves <html>'s Z matching, and A outweighs it. So the block whose
 * every form is right outweighs every other block that matches. Elements that
 * set none of the attributes match no block and inherit, as they should.
 *
 * Media queries then select a mode for a group set nowhere on the page (form
 * N, `:where(:not([data-g]):not([data-g] *))`, weight 0), in blocks after the
 * combinations so they win the tie with Z; conjunctions come after their parts.
 * `<html>` itself, which sets none of the attributes, gets its own selector.
 *
 * A combination a brand doesn't come in (`Mode.colorModes`) still gets its
 * blocks, with the values of the nearest one it does (`resolveSelection`):
 * Brand 1, which has only Light, answers `data-theme="dark"` with its Light.
 *
 * Limits, documented in the theming guide: two wrappers below <html> that set
 * the same group differently resolve by source order, not nearness; and this
 * layout needs complex `:is()`/`:not()` (browsers from 2021 on). A theme whose
 * sets each vary by one group never uses it.
 */

import { INVERSE_TONE } from "../tone.js";
import {
  TOKEN_CATEGORIES,
  COLOR_GROUP_ID,
  attributeFor,
  comboKey,
  defaultSelection,
  describeColorDefault,
  everyCombination,
  findGroup,
  findMode,
  inverseMode,
  resolveSelection,
  varsForSelection,
  type Mode,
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

/** A set's values for `selection`, or for the nearest combination there is. */
function setVars(
  model: ThemeModel,
  categories: readonly TokenCategory[],
  groupIds: readonly string[],
  selection: Selection,
): VarMap {
  const resolved = resolveSelection(model.groups, selection);
  const out: VarMap = {};
  for (const category of categories) {
    Object.assign(out, model.vars[category][comboKey(groupIds, resolved)] ?? {});
  }
  return out;
}

const declarations = (vars: VarMap): Array<[string, string]> => Object.entries(vars);

/**
 * `color-scheme` for a block that sets colours: the scheme of the colour mode
 * `selection` resolves to, so scrollbars, form controls, autofill and the
 * browser's own date pickers match the page rather than staying light in dark
 * mode. Nothing for a block without colours, or a mode with no scheme.
 */
function schemeFor(
  model: ThemeModel,
  categories: readonly TokenCategory[],
  selection: Selection,
): Array<[string, string]> {
  if (!categories.includes("color")) return [];
  const color = findGroup(model.groups, COLOR_GROUP_ID);
  if (!color) return [];
  const scheme = findMode(
    color,
    resolveSelection(model.groups, selection)[COLOR_GROUP_ID]!,
  )?.scheme;
  return scheme ? [["color-scheme", scheme]] : [];
}

/** The v1 layout, for a set that depends on a single group. */
function singleGroupRules(model: ThemeModel, set: DependencySet): CssRule[] {
  const group = findGroup(model.groups, set.groupIds[0]!)!;
  const attr = attributeFor(group.id);
  const vars = (modeId: string): Array<[string, string]> => [
    ...schemeFor(model, set.categories, { [group.id]: modeId }),
    ...declarations(setVars(model, set.categories, set.groupIds, { [group.id]: modeId })),
  ];

  const rules: CssRule[] = [];
  // `:not([data-g])` is what keeps an explicit attribute authoritative. Without
  // it this rule ties with `[data-g="…"]` on specificity and wins on source
  // order, so a light island inside a dark OS theme goes dark.
  for (const mode of group.modes) {
    if (mode.id === group.default || !mode.media) continue;
    rules.push({
      media: mode.media,
      selectors: [`:root:not([${attr}])`],
      declarations: vars(mode.id),
    });
  }
  for (const mode of group.modes) {
    rules.push({
      selectors: [`[${attr}="${mode.id}"]`],
      declarations: vars(mode.id),
    });
  }
  if (group.id === COLOR_GROUP_ID) rules.push(...inverseRules(model, set, group));
  return rules;
}

/**
 * What an inverse section declares in a set: `color-scheme` if the set holds
 * the colours, then the set's values for the target mode. A section is in the
 * opposite colour mode, so anything else that varies by colour mode follows.
 */
function inverseBlock(
  model: ThemeModel,
  set: DependencySet,
  target: Mode,
  selection: Selection,
): Array<[string, string]> {
  const vars = declarations(setVars(model, set.categories, set.groupIds, selection));
  // A brand without the target mode shows its nearest, in that one's scheme.
  const color = findGroup(model.groups, COLOR_GROUP_ID)!;
  const shown = findMode(color, resolveSelection(model.groups, selection)[COLOR_GROUP_ID]!);
  return set.categories.includes("color")
    ? [["color-scheme", (shown ?? target).scheme ?? "normal"], ...vars]
    : vars;
}

/**
 * Inverse sections take the colour mode `inverseMode` pairs with the page's,
 * resolved against `<html>`'s `data-theme`: one block per target mode, then one
 * per media-selected mode for a page with no `data-theme`, last so it beats
 * the default's `:root:not([data-theme])` arm on order.
 */
function inverseRules(model: ThemeModel, set: DependencySet, group: ModeGroup): CssRule[] {
  const block = (target: string): Array<[string, string]> =>
    inverseBlock(model, set, findMode(group, target)!, { [group.id]: target });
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

// ─── Sets that vary by several groups ────────────────────────────────────────

type Form = "S" | "A" | "Z";
const FORMS: readonly Form[] = ["S", "A", "Z"];

/** One group's part of a compound selector, in form `form`. */
function formPart(group: ModeGroup, modeId: string, form: Form): string {
  const attr = attributeFor(group.id);
  if (form === "S") return `[${attr}="${modeId}"]`;
  if (form === "A") return `:not([${attr}]):is(:not(:root)[${attr}="${modeId}"] *)`;
  const fromRoot = `:root[${attr}="${modeId}"] *`;
  return modeId === group.default
    ? `:where(:not([${attr}]):is(${fromRoot}, :not([${attr}] *)))`
    : `:where(:not([${attr}]):is(${fromRoot}))`;
}

/** Form N: the group is set nowhere, here or above. */
const unsetPart = (group: ModeGroup): string => {
  const attr = attributeFor(group.id);
  return `:where(:not([${attr}]):not([${attr}] *))`;
};

/**
 * One compound selector per assignment of forms to `groups` (the first group
 * varying slowest, S before A before Z), each part selecting `selection`'s
 * mode. S parts are written first. `extra` is appended to every compound.
 */
function formSelectors(
  groups: readonly ModeGroup[],
  selection: Selection,
  requireS: boolean,
  extra = "",
): string[] {
  let assignments: Form[][] = [[]];
  for (let i = 0; i < groups.length; i++) {
    assignments = assignments.flatMap((a) => FORMS.map((f) => [...a, f]));
  }
  const out: string[] = [];
  for (const forms of assignments) {
    if (requireS && !forms.includes("S")) continue;
    const parts = FORMS.flatMap((kind) =>
      groups.flatMap((g, i) => (forms[i] === kind ? [formPart(g, selection[g.id]!, kind)] : [])),
    );
    out.push(parts.join("") + extra);
  }
  return out;
}

/** `(a) and (b)`, wrapping any condition that isn't a single `(feature)`. */
function joinMedia(conditions: readonly string[]): string | undefined {
  if (!conditions.length) return undefined;
  if (conditions.length === 1) return conditions[0];
  return conditions.map((c) => (/^\([^()]*\)$/.test(c) ? c : `(${c})`)).join(" and ");
}

/** A choice of media-selected modes for some groups, and the groups left over. */
interface MediaVariant {
  conditions: string[];
  /** The media-selected mode of each group the variant covers. */
  fixed: Selection;
  /** Those groups' N parts. */
  unset: string;
  rest: ModeGroup[];
}

/**
 * Every choice of media-selected mode for every subset of `groups`, the
 * smallest subsets first so a conjunction comes after its parts. With
 * `includeEmpty`, the empty choice leads.
 */
function mediaVariants(groups: readonly ModeGroup[], includeEmpty: boolean): MediaVariant[] {
  const withMedia = groups.filter((g) => g.modes.some((m) => m.id !== g.default && m.media));
  let subsets: ModeGroup[][] = [[]];
  for (const group of withMedia) subsets = [...subsets, ...subsets.map((s) => [...s, group])];
  subsets.sort((a, b) => a.length - b.length);
  const out: MediaVariant[] = [];
  for (const subset of subsets) {
    if (!subset.length && !includeEmpty) continue;
    let choices: Array<{ conditions: string[]; fixed: Selection }> = [
      { conditions: [], fixed: {} },
    ];
    for (const group of subset) {
      const modes = group.modes.filter((m) => m.id !== group.default && m.media);
      choices = choices.flatMap((c) =>
        modes.map((m) => ({
          conditions: [...c.conditions, m.media!],
          fixed: { ...c.fixed, [group.id]: m.id },
        })),
      );
    }
    for (const choice of choices) {
      out.push({
        ...choice,
        unset: subset.map(unsetPart).join(""),
        rest: groups.filter((g) => !subset.includes(g)),
      });
    }
  }
  return out;
}

/** Combinations of `groups`' modes, and whether each is every group's default. */
function restCombinations(model: ThemeModel, groups: readonly ModeGroup[]) {
  return everyCombination(
    model.groups,
    groups.map((g) => g.id),
  ).map((selection) => ({
    selection,
    allDefault: groups.every((g) => selection[g.id] === g.default),
  }));
}

/** The layout for a set that varies by several groups. */
function multiGroupRules(model: ThemeModel, set: DependencySet): CssRule[] {
  const groups = set.groupIds.map((id) => findGroup(model.groups, id)!);
  const vars = (selection: Selection): Array<[string, string]> => [
    ...schemeFor(model, set.categories, selection),
    ...declarations(setVars(model, set.categories, set.groupIds, selection)),
  ];

  const rules: CssRule[] = everyCombination(model.groups, set.groupIds).map((selection) => ({
    selectors: formSelectors(groups, selection, true),
    declarations: vars(selection),
  }));

  // <html> setting none of the set's attributes.
  const bareRoot = `:root:where(${groups.map((g) => `:not([${attributeFor(g.id)}])`).join("")})`;
  for (const variant of mediaVariants(groups, false)) {
    for (const { selection, allDefault } of restCombinations(model, variant.rest)) {
      const selectors = [
        ...(allDefault ? [bareRoot] : []),
        ...formSelectors(variant.rest, selection, true, variant.unset),
      ];
      if (!selectors.length) continue;
      rules.push({
        media: joinMedia(variant.conditions),
        selectors,
        declarations: vars({ ...selection, ...variant.fixed }),
      });
    }
  }

  if (set.groupIds.includes(COLOR_GROUP_ID))
    rules.push(...multiGroupInverseRules(model, set, groups));
  return rules;
}

/**
 * Inverse sections in a theme whose colours vary by other groups too. The
 * colour mode resolves against `<html>` exactly as in a Light/Dark theme, and
 * every other group resolves as it would anywhere: so a section's own
 * `data-brand`, or one on a wrapper, still applies inside it. Elements in the
 * section that set another group's attribute get a selector of their own, or
 * they would match a plain combination block and lose the inverse.
 */
function multiGroupInverseRules(
  model: ThemeModel,
  set: DependencySet,
  groups: readonly ModeGroup[],
): CssRule[] {
  const color = groups.find((g) => g.id === COLOR_GROUP_ID)!;
  const others = groups.filter((g) => g !== color);
  const attr = attributeFor(COLOR_GROUP_ID);

  const anchors: Array<{ media?: string; root: string; target: Mode }> = [];
  const fallback = findMode(color, color.default);
  for (const target of color.modes) {
    const roots = color.modes
      .filter((page) => inverseMode(color, page)?.id === target.id)
      .map((page) => `:root[${attr}="${page.id}"]`);
    if (!roots.length) continue;
    if (fallback && inverseMode(color, fallback)?.id === target.id) {
      roots.push(`:root:not([${attr}])`);
    }
    anchors.push({ root: `:where(${roots.join(", ")})`, target });
  }
  for (const page of color.modes) {
    if (page.id === color.default || !page.media) continue;
    const target = inverseMode(color, page);
    if (target) anchors.push({ media: page.media, root: `:where(:root:not([${attr}]))`, target });
  }

  const rules: Array<CssRule & { order: number }> = [];
  for (const anchor of anchors) {
    const section = `${anchor.root} ${INVERSE_TONE}`;
    for (const variant of mediaVariants(others, true)) {
      for (const { selection } of restCombinations(model, variant.rest)) {
        const conditions = [...(anchor.media ? [anchor.media] : []), ...variant.conditions];
        const full = { ...selection, ...variant.fixed, [COLOR_GROUP_ID]: anchor.target.id };
        rules.push({
          order: conditions.length,
          media: joinMedia(conditions),
          selectors: [
            ...formSelectors(variant.rest, selection, false, variant.unset).map(
              (parts) => section + parts,
            ),
            ...formSelectors(variant.rest, selection, true, variant.unset).map(
              (parts) => `${section} :not([${attr}])${parts}`,
            ),
          ],
          declarations: inverseBlock(model, set, anchor.target, full),
        });
      }
    }
  }
  // Stable: more media conditions later, so the rule for every query that
  // matches beats the rules for some of them.
  return rules.sort((a, b) => a.order - b.order).map(({ order: _, ...rule }) => rule);
}

/** Every rule of the stylesheet, in order. Structured, for tests and tools. */
export function themeCssRules(model: ThemeModel): CssRule[] {
  const rules: CssRule[] = [
    {
      selectors: [":root"],
      declarations: [
        ...schemeFor(model, TOKEN_CATEGORIES, defaultSelection(model.groups)),
        ...declarations(varsForSelection(model, defaultSelection(model.groups))),
      ],
    },
  ];
  for (const set of dependencySets(model)) {
    rules.push(...(set.groupIds.length === 1 ? singleGroupRules : multiGroupRules)(model, set));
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

/**
 * The theme's name and default modes, as a header comment. A theme with mode
 * groups lists every group's attribute and modes instead.
 */
export function defaultHeader(model: ThemeModel, tool = "theme.json"): string {
  // A theme name is user text; `*/` in it would end the comment early.
  const title = `/* ${model.name.replace(/\*\//g, "* /")}, built from ${tool}.\n`;
  if (model.version === 1) {
    const colorDefault = describeColorDefault(model.groups);
    return (
      title +
      `   Default mode: ${colorDefault}${colorDefault === "system" ? " (follows prefers-color-scheme)" : ""}. */\n`
    );
  }
  const width = Math.max(...model.groups.map((g) => attributeFor(g.id).length));
  const lines = model.groups.map((g) => {
    const modes = g.modes.map((m) => {
      const only = m.colorModes ? ` (${m.colorModes.join(", ")} only)` : "";
      if (m.id === g.default) return `${m.id}*${only}`;
      return (m.media ? `${m.id} ${m.media}` : m.id) + only;
    });
    return `     ${attributeFor(g.id).padEnd(width)}  ${modes.join(", ")}`;
  });
  return (
    title +
    "   Modes: set the attribute on <html>, or on any element for that part of the page.\n" +
    "   * marks the default; a media query picks its mode when no attribute is set.\n" +
    (model.groups.some((g) => g.modes.some((m) => m.colorModes))
      ? "   A mode asked for in a colour mode it lacks shows its nearest.\n"
      : "") +
    `${lines.join("\n")} */\n`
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
