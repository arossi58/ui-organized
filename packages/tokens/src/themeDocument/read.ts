/**
 * Theme Builder `theme.json` → `ThemeModel`.
 *
 * Reads token values, not the builder's parametric inputs: see `dtcg.ts`.
 *
 * Two shapes:
 *
 * - **Light/Dark** (no `version`, or `version: 1`): `color.light` and
 *   `color.dark`, every other category flat. Every reader understands it, and a
 *   theme that fits it is always written in it.
 * - **Mode groups** (`version: 2`): `$extensions[…].modeGroups` declares the
 *   groups and their modes, and `tokenModes` says which groups each category
 *   varies by. A category nests one level per group it varies by, in that
 *   order: `color.globex.dark.surface.base`.
 */

import {
  Problems,
  borderRadiusVars,
  colorVars,
  componentVars,
  constantVars,
  isGroup,
  spacingVars,
  typeVars,
  type Group,
} from "./dtcg.js";
import {
  effectiveInputs,
  readBaseInputs,
  restrictingGroups,
  staticDeps,
  type BuilderInputs,
} from "./inputs.js";
import {
  BUILDER_EXTENSION,
  COLOR_GROUP_ID,
  TOKEN_CATEGORIES,
  availableColorModes,
  canonicalGroups,
  comboKey,
  comboName,
  combinations,
  defaultSelection,
  everyCombination,
  findGroup,
  findMode,
  implicitV1Groups,
  isAvailable,
  resolveSelection,
  type ContrastLevel,
  type Mode,
  type ModeFilter,
  type ModeGroup,
  type ModeGroupKind,
  type Selection,
  type ThemeModel,
  type TokenCategory,
  type VarMap,
} from "./model.js";
import { nestingPath, subtreeAt } from "./tree.js";

export const THEME_BUILDER_URL = "https://uiorganized.com/tools/theme-builder";

/** The newest format this package reads and writes. */
export const THEME_DOCUMENT_VERSION = 2;

/** Every problem a document has, in one error. */
export class ThemeDocumentError extends Error {
  constructor(
    message: string,
    readonly problems: readonly string[] = [message],
  ) {
    super(message);
    this.name = "ThemeDocumentError";
  }
}

export type DefaultColorMode = "light" | "dark" | "system";

export interface ReadThemeOptions {
  /**
   * The Light/Dark default, as react-vite and the CLI have always taken it:
   * `light` or `dark` puts that mode on bare `:root` and stops following the
   * OS colour scheme; `system` puts light there and switches to dark with
   * `prefers-color-scheme`. Defaults to the document's own choice.
   */
  defaultMode?: DefaultColorMode;
  /** A default mode per group, by id: `{ brand: "globex", theme: "dark" }`. Applied after `defaultMode`. */
  defaults?: Selection;
  /**
   * The modes to keep, per group; groups it doesn't name keep every mode. A
   * group other than the colour group left with one mode is folded away: its
   * values become the theme's. A group whose default is dropped takes its first
   * remaining mode, unless `defaults` names another.
   */
  filter?: ModeFilter;
}

const DEFAULT_MODES: readonly DefaultColorMode[] = ["light", "dark", "system"];
const KINDS: readonly ModeGroupKind[] = ["color", "brand", "density", "custom"];
const SLUG = /^[a-z][a-z0-9-]*$/;
const MEDIA_FEATURE = "(prefers-color-scheme: dark)";

/** The Theme Builder's `$extensions` block, or `{}`. */
export function builderExtension(doc: Group): Group {
  const ext = isGroup(doc.$extensions) ? doc.$extensions[BUILDER_EXTENSION] : undefined;
  return isGroup(ext) ? ext : {};
}

/** The pre-Theme-Builder config react-vite 2.x read: `metadata` and `color.modes`. */
export function isLegacyConfig(doc: Group): boolean {
  return isGroup(doc.metadata) && isGroup(doc.color) && isGroup(doc.color.modes);
}

function themeName(ext: Group): string {
  return typeof ext.themeName === "string" && ext.themeName.trim() ? ext.themeName.trim() : "Theme";
}

function throwTokenProblems(problems: Problems): void {
  if (!problems.list.length) return;
  const n = problems.list.length;
  throw new ThemeDocumentError(
    `theme.json has ${n} token${n === 1 ? "" : "s"} that can't be written as CSS:\n` +
      problems.list.map((p) => `  • ${p}`).join("\n"),
    problems.list,
  );
}

function throwModeProblems(problems: Problems, what = "its modes"): void {
  if (!problems.list.length) return;
  const n = problems.list.length;
  throw new ThemeDocumentError(
    `theme.json has ${n} problem${n === 1 ? "" : "s"} with ${what}:\n` +
      problems.list.map((p) => `  • ${p}`).join("\n"),
    problems.list,
  );
}

// ─── Mode groups ─────────────────────────────────────────────────────────────

/** A document's mode groups and how its categories nest. */
export interface DocumentModes {
  /** 1 for a document without `modeGroups`; 2 for one with them. */
  version: 1 | 2;
  /** Canonical order: the colour group last. */
  groups: ModeGroup[];
  /** The groups each category nests by, in the document's own nesting order. */
  tokenModes: Record<TokenCategory, string[]>;
}

const emptyDeps = (): Record<TokenCategory, string[]> =>
  Object.fromEntries(TOKEN_CATEGORIES.map((c) => [c, [] as string[]])) as Record<
    TokenCategory,
    string[]
  >;

/**
 * A media condition this stylesheet can wrap and combine: parenthesized, with
 * balanced parentheses, and nothing that could end the rule or the comment it
 * is quoted in.
 */
export function isMediaCondition(media: string): boolean {
  if (!/^\(.*\)$/s.test(media.trim()) || /[{};@]|\/\*|\*\//.test(media)) return false;
  let depth = 0;
  for (const ch of media) {
    if (ch === "(") depth++;
    if (ch === ")" && --depth < 0) return false;
  }
  return depth === 0;
}

function readMode(
  raw: unknown,
  at: string,
  isColor: boolean,
  problems: Problems,
): Mode | undefined {
  if (!isGroup(raw)) return problems.add(`${at}: a mode must be an object`);
  const id = raw.id;
  if (typeof id !== "string" || !SLUG.test(id)) {
    return problems.add(
      `${at}.id: ${JSON.stringify(id)} isn't a valid mode id (lower-case letters, digits and hyphens, starting with a letter)`,
    );
  }
  const mode: Mode = {
    id,
    name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim() : id,
  };
  if (isColor) {
    if (raw.scheme !== "light" && raw.scheme !== "dark") {
      problems.add(`${at}.scheme: a colour mode needs "light" or "dark"`);
    } else {
      mode.scheme = raw.scheme;
    }
    const contrast = raw.contrast ?? "standard";
    if (contrast !== "standard" && contrast !== "high") {
      problems.add(`${at}.contrast: ${JSON.stringify(contrast)} isn't "standard" or "high"`);
    } else {
      mode.contrast = contrast as ContrastLevel;
    }
  }
  if (raw.media !== undefined) {
    if (typeof raw.media !== "string" || !isMediaCondition(raw.media)) {
      problems.add(
        `${at}.media: ${JSON.stringify(raw.media)} isn't a parenthesized media condition, e.g. "(prefers-color-scheme: dark)"`,
      );
    } else {
      mode.media = raw.media.trim();
    }
  }
  if (raw.colorModes !== undefined) {
    if (isColor) {
      problems.add(
        `${at}.colorModes: only a mode of another group can list the colour modes it comes in`,
      );
    } else if (
      !Array.isArray(raw.colorModes) ||
      !raw.colorModes.length ||
      !raw.colorModes.every((id): id is string => typeof id === "string")
    ) {
      problems.add(`${at}.colorModes: must be a non-empty list of colour mode ids`);
    } else {
      mode.colorModes = [...raw.colorModes];
    }
  }
  if (raw.overrides !== undefined) {
    if (!isGroup(raw.overrides)) problems.add(`${at}.overrides: must be an object`);
    else if (Object.keys(raw.overrides).length) mode.overrides = { ...raw.overrides };
  }
  return mode;
}

/**
 * Check every `colorModes` list against the colour group, and put each in the
 * colour group's order; a list naming every colour mode is dropped, as the
 * same as none. Every combination of the other groups has to leave a colour
 * mode, and the default combination has to exist.
 */
function readColorModes(groups: readonly ModeGroup[], problems: Problems): ModeGroup[] {
  const color = findGroup(groups, COLOR_GROUP_ID);
  if (!color) return [...groups];
  const out = groups.map((group) => {
    if (group.id === COLOR_GROUP_ID) return group;
    return {
      ...group,
      modes: group.modes.map((mode) => {
        if (!mode.colorModes) return mode;
        const at = `modeGroups "${group.id}" mode "${mode.id}" colorModes`;
        for (const [i, id] of mode.colorModes.entries()) {
          if (!findMode(color, id)) {
            problems.add(
              `${at}: "${id}" isn't a colour mode (${color.modes.map((m) => m.id).join(", ")})`,
            );
          } else if (mode.colorModes.indexOf(id) !== i) {
            problems.add(`${at}: lists "${id}" twice`);
          }
        }
        const { colorModes, ...rest } = mode;
        const ordered = color.modes.map((m) => m.id).filter((id) => colorModes.includes(id));
        return ordered.length === color.modes.length ? rest : { ...rest, colorModes: ordered };
      }),
    };
  });
  if (problems.list.length) return out;

  const others = out.filter((g) => g.id !== COLOR_GROUP_ID);
  for (const selection of combinations(others)) {
    if (!availableColorModes(out, selection).length) {
      problems.add(
        `${comboName(out, Object.keys(selection), selection)} share no colour mode: ` +
          "every combination needs at least one",
      );
    }
  }
  const defaults = defaultSelection(out);
  if (!isAvailable(out, defaults)) {
    problems.add(
      `the default combination, ${comboName(out, Object.keys(defaults), defaults)}, isn't one: ` +
        `the default colour mode has to be one the default modes come in`,
    );
  }
  return out;
}

function readGroup(raw: unknown, at: string, problems: Problems): ModeGroup | undefined {
  if (!isGroup(raw)) return problems.add(`${at}: a mode group must be an object`);
  const id = raw.id;
  if (typeof id !== "string" || !SLUG.test(id)) {
    return problems.add(
      `${at}.id: ${JSON.stringify(id)} isn't a valid group id (lower-case letters, digits and hyphens, starting with a letter)`,
    );
  }
  const where = `modeGroups "${id}"`;
  const kind = raw.kind ?? (id === COLOR_GROUP_ID ? "color" : "custom");
  if (!KINDS.includes(kind as ModeGroupKind)) {
    problems.add(`${where}: kind ${JSON.stringify(kind)} isn't one of ${KINDS.join(", ")}`);
  }
  if ((kind === "color") !== (id === COLOR_GROUP_ID)) {
    problems.add(
      `${where}: the colour group is the one with id "${COLOR_GROUP_ID}" and kind "color"; a theme has exactly one`,
    );
  }
  if (!Array.isArray(raw.modes) || !raw.modes.length) {
    return problems.add(`${where}: needs at least one mode`);
  }
  const modes: Mode[] = [];
  raw.modes.forEach((m, i) => {
    const mode = readMode(m, `${where} modes[${i}]`, id === COLOR_GROUP_ID, problems);
    if (!mode) return;
    if (modes.some((other) => other.id === mode.id)) {
      problems.add(`${where}: mode id "${mode.id}" is used twice`);
    } else {
      modes.push(mode);
    }
  });
  if (!modes.length) return undefined;
  const fallback = modes[0]!.id;
  const def = raw.default ?? fallback;
  if (typeof def !== "string" || !modes.some((m) => m.id === def)) {
    problems.add(`${where}: default ${JSON.stringify(def)} isn't one of its modes`);
  }
  return {
    id,
    name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim() : id,
    kind: kind as ModeGroupKind,
    default: typeof def === "string" && modes.some((m) => m.id === def) ? def : fallback,
    modes,
  };
}

function readTokenModes(
  raw: unknown,
  groups: readonly ModeGroup[],
  problems: Problems,
): Record<TokenCategory, string[]> {
  if (raw === undefined) return staticDeps(groups);
  const out = emptyDeps();
  if (!isGroup(raw)) {
    problems.add("tokenModes: must map each token category to the group ids it varies by");
    return out;
  }
  for (const [category, ids] of Object.entries(raw)) {
    const at = `tokenModes.${category}`;
    if (!(TOKEN_CATEGORIES as readonly string[]).includes(category)) {
      problems.add(`${at}: "${category}" isn't a token category (${TOKEN_CATEGORIES.join(", ")})`);
      continue;
    }
    if (!Array.isArray(ids) || !ids.every((id): id is string => typeof id === "string")) {
      problems.add(`${at}: must be a list of group ids`);
      continue;
    }
    const seen = new Set<string>();
    for (const id of ids) {
      if (!findGroup(groups, id)) problems.add(`${at}: no mode group "${id}"`);
      else if (seen.has(id)) problems.add(`${at}: lists "${id}" twice`);
      seen.add(id);
    }
    if (category === "dimension" && ids.length) {
      problems.add(`${at}: the layout constants can't vary by mode`);
      continue;
    }
    out[category as TokenCategory] = ids;
  }
  if (!out.color.includes(COLOR_GROUP_ID)) {
    problems.add(`tokenModes.color: must include "${COLOR_GROUP_ID}", the colour group`);
  }
  for (const group of restrictingGroups(groups)) {
    for (const category of TOKEN_CATEGORIES) {
      const ids = out[category];
      if (!ids.includes(COLOR_GROUP_ID) || ids.includes(group.id)) continue;
      problems.add(
        `tokenModes.${category}: varies by colour mode, so it has to vary by "${group.id}" too: ` +
          `a mode of ${group.name} comes in only some colour modes`,
      );
    }
  }
  return out;
}

function requestedDefault(ext: Group, options: ReadThemeOptions): DefaultColorMode {
  const requested = options.defaultMode ?? ext.exportDefaultMode;
  return DEFAULT_MODES.includes(requested as DefaultColorMode)
    ? (requested as DefaultColorMode)
    : "light";
}

/**
 * A document's mode groups, validated, and how its categories nest. A
 * document without `modeGroups` has the implicit Light/Dark colour group.
 * Throws a `ThemeDocumentError` listing every problem.
 */
export function readDocumentModes(doc: Group, options: ReadThemeOptions = {}): DocumentModes {
  const ext = builderExtension(doc);
  if (ext.version !== undefined && ext.version !== 1 && ext.version !== THEME_DOCUMENT_VERSION) {
    throw new ThemeDocumentError(
      `theme.json is format version ${JSON.stringify(ext.version)}, which this version of ` +
        "@ui-organized/tokens can't read. Update @ui-organized/tokens (and the tool that reads it).",
    );
  }
  if (ext.modeGroups === undefined) {
    if (ext.version === THEME_DOCUMENT_VERSION) {
      throw new ThemeDocumentError("theme.json is format version 2 but has no modeGroups.");
    }
    return {
      version: 1,
      groups: implicitV1Groups(requestedDefault(ext, options)),
      tokenModes: { ...emptyDeps(), color: [COLOR_GROUP_ID] },
    };
  }

  const problems = new Problems();
  if (!Array.isArray(ext.modeGroups) || !ext.modeGroups.length) {
    throw new ThemeDocumentError("theme.json: modeGroups must be a non-empty list of mode groups.");
  }
  const groups: ModeGroup[] = [];
  ext.modeGroups.forEach((raw, i) => {
    const group = readGroup(raw, `modeGroups[${i}]`, problems);
    if (!group) return;
    if (groups.some((g) => g.id === group.id)) {
      problems.add(`modeGroups: group id "${group.id}" is used twice`);
    } else {
      groups.push(group);
    }
  });
  if (!groups.some((g) => g.id === COLOR_GROUP_ID)) {
    problems.add(`modeGroups: needs a colour group, with id "${COLOR_GROUP_ID}" and kind "color"`);
  }
  throwModeProblems(problems);
  const checked = readColorModes(groups, problems);
  throwModeProblems(problems);
  const tokenModes = readTokenModes(ext.tokenModes, checked, problems);
  throwModeProblems(problems);

  const ordered = canonicalGroups(checked);
  return {
    version: 2,
    groups: options.defaultMode ? withColorDefault(ordered, options.defaultMode) : ordered,
    tokenModes,
  };
}

/**
 * The colour mode that stands for a scheme: the mode with that id, else the
 * first standard-contrast mode of that scheme, else any mode of it.
 */
export function colorModeForScheme(group: ModeGroup, scheme: "light" | "dark"): Mode | undefined {
  const byId = findMode(group, scheme);
  if (byId?.scheme === scheme) return byId;
  const ofScheme = group.modes.filter((m) => m.scheme === scheme);
  return ofScheme.find((m) => (m.contrast ?? "standard") === "standard") ?? ofScheme[0];
}

/**
 * Groups with a Light/Dark default applied to the colour group: `light` or
 * `dark` makes that scheme's mode the default and stops following the OS
 * colour scheme; `system` makes light the default and has dark follow it.
 * Throws a `ThemeDocumentError` when the group has no mode of that scheme, or
 * when the other groups' defaults don't come in it: a theme whose default
 * brand is Light only can't start in Dark.
 */
export function withColorDefault(
  groups: readonly ModeGroup[],
  defaultMode: DefaultColorMode,
): ModeGroup[] {
  const scheme = defaultMode === "dark" ? "dark" : "light";
  const defaults = defaultSelection(groups);
  const offered = new Set(availableColorModes(groups, defaults).map((m) => m.id));
  return groups.map((group) => {
    if (group.id !== COLOR_GROUP_ID) return group;
    const target = colorModeForScheme(
      { ...group, modes: group.modes.filter((m) => offered.has(m.id)) },
      scheme,
    );
    if (!target) {
      const lacking = colorModeForScheme(group, scheme)
        ? groups.flatMap((g) => {
            const mode = g.id === COLOR_GROUP_ID ? undefined : findMode(g, defaults[g.id]!);
            return mode?.colorModes ? [`the default ${g.name}, ${mode.name},`] : [];
          })
        : [];
      throw new ThemeDocumentError(
        lacking.length
          ? `defaultMode "${defaultMode}" needs a ${scheme} colour mode, and ${lacking.join(" and ")} ${lacking.length > 1 ? "don't" : "doesn't"} come in one.`
          : `defaultMode "${defaultMode}" needs a ${scheme} colour mode, and this theme has none.`,
      );
    }
    const dark = defaultMode === "system" ? colorModeForScheme(group, "dark") : undefined;
    return {
      ...group,
      default: target.id,
      modes: group.modes.map((m) => {
        const { media, ...rest } = m;
        if (m === dark) return { ...rest, media: MEDIA_FEATURE };
        // `light` and `dark` pin the mode: the colour group stops following the
        // OS colour scheme. Other media (prefers-contrast) stay.
        return media && !media.includes("prefers-color-scheme") ? { ...rest, media } : rest;
      }),
    };
  });
}

// ─── Token values ────────────────────────────────────────────────────────────

type CategoryReader = (doc: Group, group: unknown, root: string, problems: Problems) => VarMap;

const READERS: Record<Exclude<TokenCategory, "dimension">, CategoryReader> = {
  color: colorVars,
  type: typeVars,
  spacing: spacingVars,
  "border-radius": borderRadiusVars,
  component: componentVars,
};

/** `a, b, c and N more`, for long lists of names in a message. */
function someOf(names: readonly string[], max = 5): string {
  const shown = names.slice(0, max).join(", ");
  return names.length > max ? `${shown} and ${names.length - max} more` : shown;
}

/**
 * One category of a mode-group document: a subtree per combination of the
 * groups it nests by, each declaring the same custom properties.
 */
function readNestedCategory(
  doc: Group,
  category: Exclude<TokenCategory, "dimension">,
  nesting: readonly string[],
  groups: readonly ModeGroup[],
  problems: Problems,
  strict: boolean,
): Record<string, VarMap> {
  const read = READERS[category];
  const root = doc[category];
  if (!nesting.length) return { "": read(doc, root, category, problems) };

  // Keys at each nesting level must be that group's modes.
  const checkLevel = (node: unknown, depth: number, path: string[]): void => {
    if (depth === nesting.length || !isGroup(node)) return;
    const group = findGroup(groups, nesting[depth]!)!;
    for (const key of Object.keys(node)) {
      if (key.startsWith("$")) continue;
      if (!findMode(group, key)) {
        problems.add(
          `${[...path, key].join(".")}: "${key}" isn't a mode of ${group.name} (tokenModes.${category} nests it by ${nesting.join(", ")})`,
        );
      } else {
        checkLevel(node[key], depth + 1, [...path, key]);
      }
    }
  };
  // A Light/Dark document is read as it always was: extra keys beside
  // `light` and `dark` are ignored, and the two needn't match.
  if (strict) {
    checkLevel(root, 0, [category]);
    // A combination a mode doesn't come in has no values, rather than values
    // nothing would ever show.
    for (const selection of everyCombination(groups, nesting)) {
      if (isAvailable(groups, selection)) continue;
      const path = nestingPath(nesting, selection);
      if (subtreeAt(root, path) === undefined) continue;
      problems.add(
        `${[category, ...path].join(".")}: ${comboName(groups, nesting, selection)} isn't a combination ` +
          "this theme has (a mode's colorModes leave it out)",
      );
    }
  }

  const canonical = canonicalGroups(groups)
    .map((g) => g.id)
    .filter((id) => nesting.includes(id));
  const out: Record<string, VarMap> = {};
  let first: { path: string; names: Set<string> } | undefined;
  for (const selection of combinations(groups, nesting)) {
    const path = [category, ...nestingPath(nesting, selection)].join(".");
    const node = subtreeAt(root, nestingPath(nesting, selection));
    if (!isGroup(node)) {
      problems.add(`${path}: missing (tokenModes.${category} nests it by ${nesting.join(", ")})`);
      continue;
    }
    const vars = read(doc, node, path, problems);
    out[comboKey(canonical, selection)] = vars;
    // A property one combination lacks would quietly fall back to whatever an
    // enclosing element set, so every combination has to declare the same ones.
    const names = new Set(Object.keys(vars));
    if (!strict) continue;
    if (!first) {
      first = { path, names };
      continue;
    }
    const missing = [...first.names].filter((n) => !names.has(n));
    const extra = [...names].filter((n) => !first!.names.has(n));
    if (missing.length)
      problems.add(`${path}: missing ${someOf(missing)}, which ${first.path} declares`);
    if (extra.length)
      problems.add(`${path}: declares ${someOf(extra)}, which ${first.path} doesn't`);
  }
  return out;
}

/**
 * Read a theme.json into CSS custom properties per combination of modes.
 * Throws one `ThemeDocumentError` listing every problem it found.
 */
export function readThemeDocument(input: unknown, options: ReadThemeOptions = {}): ThemeModel {
  if (!isGroup(input)) {
    throw new ThemeDocumentError("theme.json must be a JSON object (a DTCG token document).");
  }
  const doc = input;
  if (isLegacyConfig(doc)) {
    throw new ThemeDocumentError(
      "This is a legacy theme config (it has `metadata` and `color.modes`), not a Theme Builder " +
        `theme.json. Recreate the theme at ${THEME_BUILDER_URL} and use the theme.json it exports.`,
    );
  }

  const ext = builderExtension(doc);
  const modes = readDocumentModes(doc, options);
  if (modes.version === 1) {
    const color = isGroup(doc.color) ? doc.color : undefined;
    const missing = (["light", "dark"] as const).filter((m) => !isGroup(color?.[m]));
    if (missing.length) {
      throw new ThemeDocumentError(
        `theme.json has no ${missing.map((m) => `color.${m}`).join(" or ")} group. ` +
          "Export it from the Theme Builder, or from Figma with the Theme Import plugin, " +
          "both of which write a light and a dark mode.",
      );
    }
  }

  const problems = new Problems();
  const vars = {} as ThemeModel["vars"];
  const deps = emptyDeps();
  for (const category of TOKEN_CATEGORIES) {
    if (category === "dimension") {
      vars.dimension = { "": constantVars(doc, problems) };
      continue;
    }
    const nesting = modes.tokenModes[category];
    deps[category] = canonicalGroups(modes.groups)
      .map((g) => g.id)
      .filter((id) => nesting.includes(id));
    vars[category] = readNestedCategory(
      doc,
      category,
      nesting,
      modes.groups,
      problems,
      modes.version === 2,
    );
  }
  throwTokenProblems(problems);

  let model: ThemeModel = {
    name: themeName(ext),
    version: modes.version,
    groups: modes.groups,
    deps,
    vars,
  };
  if (options.defaults || options.filter) model = selectModes(model, options);
  return { ...model, version: isV1Expressible(model.groups, model.deps) ? 1 : 2 };
}

// ─── Choosing modes ──────────────────────────────────────────────────────────

/**
 * Check a filter and defaults against a theme's groups, and return the groups
 * they leave, before folding. Throws one `ThemeDocumentError` for every problem.
 */
export function selectGroups(
  groups: readonly ModeGroup[],
  options: Pick<ReadThemeOptions, "defaults" | "filter">,
): ModeGroup[] {
  const problems = new Problems();
  const { filter = {}, defaults = {} } = options;
  for (const [id, keep] of Object.entries(filter)) {
    const group = findGroup(groups, id);
    if (!group) {
      problems.add(`no mode group "${id}" (this theme has ${groups.map((g) => g.id).join(", ")})`);
      continue;
    }
    if (!keep.length) problems.add(`${group.name}: keep at least one mode`);
    for (const modeId of keep) {
      if (!findMode(group, modeId)) {
        problems.add(
          `${group.name} has no mode "${modeId}" (it has ${group.modes.map((m) => m.id).join(", ")})`,
        );
      }
    }
  }
  for (const [id, modeId] of Object.entries(defaults)) {
    const group = findGroup(groups, id);
    if (!group) {
      problems.add(`no mode group "${id}" (this theme has ${groups.map((g) => g.id).join(", ")})`);
    } else if (!findMode(group, modeId)) {
      problems.add(
        `${group.name} has no mode "${modeId}" (it has ${group.modes.map((m) => m.id).join(", ")})`,
      );
    } else if (filter[id] && !filter[id]!.includes(modeId)) {
      problems.add(`${group.name}: the default "${modeId}" isn't one of the modes kept`);
    }
  }
  throwModeProblems(problems, "the modes asked for");

  const kept = groups.map((group) => {
    const keep = filter[group.id];
    const modes = keep ? group.modes.filter((m) => keep.includes(m.id)) : group.modes;
    return { ...group, modes };
  });
  const narrowed = narrowColorModes(kept, problems);
  throwModeProblems(problems, "the modes asked for");

  const chosen = narrowed.map((group) => {
    const requested = defaults[group.id];
    const def =
      requested ??
      (group.modes.some((m) => m.id === group.default) ? group.default : group.modes[0]!.id);
    return { ...group, default: def };
  });
  // The default combination has to exist: unless one was asked for, the
  // colour default moves to the nearest colour mode the default modes come in.
  const defaultsNow = defaultSelection(chosen);
  const moved = !isAvailable(chosen, defaultsNow);
  if (moved) {
    if (defaults[COLOR_GROUP_ID] !== undefined) {
      problems.add(
        `${comboName(chosen, Object.keys(defaultsNow), defaultsNow)} isn't a combination this theme has, so it can't be the default`,
      );
      throwModeProblems(problems, "the modes asked for");
    }
    const color = resolveSelection(chosen, defaultsNow)[COLOR_GROUP_ID]!;
    chosen.forEach((g, i) => {
      if (g.id === COLOR_GROUP_ID) chosen[i] = { ...g, default: color };
    });
  }

  return chosen.map((group) => {
    const requested = defaults[group.id];
    // A mode made the default drops its media query: with no attribute set the
    // page gets it anyway. Kept, it would turn "Light/Dark following the OS,
    // now defaulting to dark" into a format-2 theme for no change in output.
    const made =
      (requested !== undefined && requested !== findGroup(groups, group.id)!.default) ||
      (moved && group.id === COLOR_GROUP_ID);
    if (!made) return group;
    return {
      ...group,
      modes: group.modes.map((m) => {
        if (m.id !== group.default || !m.media) return m;
        const { media: _, ...rest } = m;
        return rest;
      }),
    };
  });
}

/**
 * Groups with some modes filtered out, their `colorModes` brought in line: a
 * group left with one mode is about to be folded away, so the colour group
 * keeps only the colour modes that mode comes in; every other list loses the
 * colour modes no longer there, and a list naming all that are left is
 * dropped. Adds a problem for a mode left with none, or a combination of
 * modes left with none in common.
 */
function narrowColorModes(groups: readonly ModeGroup[], problems: Problems): ModeGroup[] {
  const color = findGroup(groups, COLOR_GROUP_ID);
  if (!color) return [...groups];
  let colorModes = color.modes;
  for (const group of groups) {
    const only = group.id !== COLOR_GROUP_ID && group.modes.length === 1 ? group.modes[0]! : null;
    if (!only?.colorModes) continue;
    colorModes = colorModes.filter((m) => only.colorModes!.includes(m.id));
    if (!colorModes.length) {
      problems.add(`${group.name}: ${only.name} comes in none of the colour modes kept`);
      return [...groups];
    }
  }
  const ids = colorModes.map((m) => m.id);
  const out = groups.map((group) => {
    if (group.id === COLOR_GROUP_ID) return { ...group, modes: colorModes };
    return {
      ...group,
      modes: group.modes.map((mode) => {
        if (!mode.colorModes) return mode;
        const { colorModes: list, ...rest } = mode;
        const left = ids.filter((id) => list.includes(id));
        if (!left.length)
          problems.add(`${group.name}: ${mode.name} comes in none of the colour modes kept`);
        return left.length === ids.length ? rest : { ...rest, colorModes: left };
      }),
    };
  });
  if (problems.list.length) return out;
  const others = out.filter((g) => g.id !== COLOR_GROUP_ID);
  for (const selection of combinations(others)) {
    if (!availableColorModes(out, selection).length) {
      problems.add(
        `${comboName(out, Object.keys(selection), selection)} share none of the colour modes kept`,
      );
    }
  }
  return out;
}

/** Groups other than the colour group that a selection left with a single mode. */
export function foldedGroups(groups: readonly ModeGroup[]): ModeGroup[] {
  return groups.filter((g) => g.id !== COLOR_GROUP_ID && g.modes.length === 1);
}

/** A model with only the modes `options` keeps, and single-mode groups folded away. */
export function selectModes(
  model: ThemeModel,
  options: Pick<ReadThemeOptions, "defaults" | "filter">,
): ThemeModel {
  const selected = selectGroups(model.groups, options);
  const folded = new Set(foldedGroups(selected).map((g) => g.id));
  const groups = selected.filter((g) => !folded.has(g.id));
  const deps = {} as ThemeModel["deps"];
  const vars = {} as ThemeModel["vars"];
  for (const category of TOKEN_CATEGORIES) {
    const before = model.deps[category];
    deps[category] = before.filter((id) => !folded.has(id));
    vars[category] = {};
    for (const selection of combinations(selected, before)) {
      const value = model.vars[category][comboKey(before, selection)];
      if (value) vars[category][comboKey(deps[category], selection)] = value;
    }
  }
  return { ...model, groups, deps, vars };
}

// ─── Format ──────────────────────────────────────────────────────────────────

/** Groups in a fixed key order, for comparing them structurally. */
function shape(groups: readonly ModeGroup[]): string {
  return JSON.stringify(
    groups.map((g) => ({
      id: g.id,
      name: g.name,
      kind: g.kind,
      default: g.default,
      modes: g.modes.map((m) => ({
        id: m.id,
        name: m.name,
        scheme: m.scheme,
        contrast: m.contrast ?? (m.scheme ? "standard" : undefined),
        media: m.media,
        overrides: m.overrides && Object.keys(m.overrides).length ? m.overrides : undefined,
      })),
    })),
  );
}

/**
 * The Light/Dark default a theme's groups amount to, when the theme fits the
 * Light/Dark format: one colour group with exactly the implicit Light and Dark
 * modes, and every category but colour constant. `undefined` when it doesn't.
 */
export function v1DefaultMode(
  groups: readonly ModeGroup[],
  deps?: Record<TokenCategory, readonly string[]>,
): DefaultColorMode | undefined {
  if (deps) {
    for (const category of TOKEN_CATEGORIES) {
      const expected = category === "color" ? [COLOR_GROUP_ID] : [];
      if (deps[category].join("|") !== expected.join("|")) return undefined;
    }
  }
  return DEFAULT_MODES.find((mode) => shape(groups) === shape(implicitV1Groups(mode)));
}

/** Whether a theme can be written in the Light/Dark format every reader understands. */
export function isV1Expressible(
  groups: readonly ModeGroup[],
  deps?: Record<TokenCategory, readonly string[]>,
): boolean {
  return v1DefaultMode(groups, deps) !== undefined;
}

// ─── Builder inputs ──────────────────────────────────────────────────────────

/**
 * The Theme Builder inputs a document records: its base, or with `selection`,
 * the inputs in force for that combination of modes.
 */
export function readBuilderInputs(input: unknown, selection?: Selection): BuilderInputs {
  if (!isGroup(input)) return {};
  const modes = readDocumentModes(input);
  const defaults = defaultSelection(modes.groups);
  const defaultType = subtreeAt(input.type, nestingPath(modes.tokenModes.type, defaults));
  const base = readBaseInputs(builderExtension(input), defaultType);
  return selection ? effectiveInputs(base, modes.groups, { ...defaults, ...selection }) : base;
}
