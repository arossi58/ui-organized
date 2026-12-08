/**
 * What a theme.json becomes in Figma, worked out without touching Figma.
 *
 * Each collection gets one mode per combination of the mode groups its
 * categories vary by: Semantic by colour (and by brand when the brands'
 * colours differ), Scale by whatever moves spacing, radius and the component
 * sizes, Typography by whatever moves the type. Primitives and Icons never
 * vary. With one group a mode is called by its own name ("Light"), so a file
 * imported before mode groups keeps its modes; with several, by the
 * combination's ("Acme · Light").
 *
 * Pure: importTheme and planImport turn this into Figma calls and a preview,
 * and the tests read it directly.
 */

import {
  canonicalGroups,
  combinations,
  comboKey,
  comboName,
  defaultSelection,
  filterDocument,
  foldedGroups,
  nestingPath,
  readDocumentModes,
  readThemeDocument,
  selectGroups,
  subtreeAt,
  type ModeFilter,
  type ModeGroup,
  type Selection,
  type TokenCategory,
} from "@ui-organized/tokens/theme-document";
import { adjustStrokeWidth, shouldAdjustStroke } from "@ui-organized/utils";
import { parseColor, toFloat, type RGBA } from "./color";
import { flattenTokens, type DtcgNode, type DtcgToken, type IconsConfig } from "./types";

export const PRIMITIVES = "Primitives";
export const SEMANTIC = "Semantic";
export const SCALE = "Scale";
export const TYPOGRAPHY = "Typography";
export const ICONS = "Icons";

/** The name of a collection's only mode when nothing varies it. */
export const VALUE_MODE = "Value";

/** Joins the mode names of a combination: "Acme · Light". */
export const COMBO_SEPARATOR = " · ";

/** Where each token category lives in Figma, and the prefix its variable names take. */
export const CATEGORY_HOME: Record<TokenCategory, { collection: string; prefix: string }> = {
  color: { collection: SEMANTIC, prefix: "" },
  type: { collection: TYPOGRAPHY, prefix: "" },
  spacing: { collection: SCALE, prefix: "spacing/" },
  "border-radius": { collection: SCALE, prefix: "radius/" },
  component: { collection: SCALE, prefix: "component/" },
  dimension: { collection: SCALE, prefix: "dimension/" },
};

/** The categories each varying collection holds, in the order their variables are listed. */
export const COLLECTION_CATEGORIES: Record<string, TokenCategory[]> = {
  [SEMANTIC]: ["color"],
  [SCALE]: ["spacing", "border-radius", "dimension", "component"],
  [TYPOGRAPHY]: ["type"],
};

/** A primitive alias: `{primitive.color.<group>.<step>}`. */
const ALIAS_RE = /^\{primitive\.color\.([^.]+)\.([^.}]+)\}$/;

export interface ModeSpec {
  /** The combination as `comboKey` writes it over the collection's groups; "" for none. */
  key: string;
  /** The Figma mode name. */
  name: string;
  selection: Selection;
}

export type ValueSpec =
  /** An alias to a Primitives variable, by name; `fallback` is its colour. */
  | { kind: "alias"; target: string; fallback: RGBA }
  | { kind: "color"; value: RGBA }
  | { kind: "float"; value: number }
  | { kind: "string"; value: string };

export interface VariableSpec {
  name: string;
  type: "COLOR" | "FLOAT" | "STRING";
  /** By mode key. A mode without a value leaves the variable's value there as it is. */
  values: Record<string, ValueSpec>;
}

export interface CollectionSpec {
  name: string;
  /** The groups it varies by, in canonical order (the colour group last). */
  deps: string[];
  /** Its modes, the default combination first. */
  modes: ModeSpec[];
  variables: VariableSpec[];
}

export interface ImportModel {
  /** The theme's groups after the filter, in canonical order. */
  groups: ModeGroup[];
  collections: CollectionSpec[];
  warnings: string[];
  /** The document imported: the filtered one, for the metadata a later export needs. */
  doc: Record<string, unknown>;
}

/** The groups a collection varies by: every group any of its categories nests by. */
export function collectionDeps(
  groups: readonly ModeGroup[],
  tokenModes: Record<TokenCategory, readonly string[]>,
  collection: string,
): string[] {
  const used = new Set((COLLECTION_CATEGORIES[collection] ?? []).flatMap((c) => tokenModes[c]));
  return canonicalGroups(groups)
    .filter((g) => used.has(g.id))
    .map((g) => g.id);
}

/** A combination's Figma mode name over `deps`. */
export function modeName(
  groups: readonly ModeGroup[],
  deps: readonly string[],
  selection: Selection,
): string {
  // comboName joins with COMBO_SEPARATOR.
  return deps.length ? comboName(groups, deps, selection) : VALUE_MODE;
}

/** A collection's modes: every combination over `deps`, the default first. */
export function modeSpecs(groups: readonly ModeGroup[], deps: readonly string[]): ModeSpec[] {
  const defaults = defaultSelection(groups);
  const defaultKey = comboKey(deps, defaults);
  const specs = combinations(groups, deps).map((selection) => ({
    key: comboKey(deps, selection),
    name: modeName(groups, deps, selection),
    selection,
  }));
  return [
    ...specs.filter((s) => s.key === defaultKey),
    ...specs.filter((s) => s.key !== defaultKey),
  ];
}

/**
 * How many modes each collection would get with `filter`, without building
 * them: the picker's counts. A group the filter leaves with one mode is
 * folded away, as the import folds it.
 */
export function modeCounts(input: unknown, filter: ModeFilter = {}): Record<string, number> {
  const { groups, tokenModes } = readDocumentModes(input as Record<string, unknown>);
  // As the import reads it: a brand in only some colour modes has no mode for
  // the others. Throws a `ThemeDocumentError` for a filter that leaves a mode
  // with no colour mode.
  const selected = selectGroups(groups, { filter });
  const folded = new Set(foldedGroups(selected).map((g) => g.id));
  const out: Record<string, number> = {};
  for (const collection of [SEMANTIC, SCALE, TYPOGRAPHY]) {
    const deps = collectionDeps(groups, tokenModes, collection).filter((id) => !folded.has(id));
    out[collection] = combinations(selected, deps).length;
  }
  return out;
}

/** Build the import for a theme.json. Throws `ThemeDocumentError` for one that doesn't read. */
export function importModel(input: unknown, options: { filter?: ModeFilter } = {}): ImportModel {
  const filter = options.filter && Object.keys(options.filter).length ? options.filter : undefined;
  const doc = (filter ? filterDocument(input, { filter }) : input) as Record<string, unknown>;
  // Read it whole, so a document that wouldn't build as CSS doesn't half-import.
  readThemeDocument(doc);
  const { groups, tokenModes } = readDocumentModes(doc);
  const warnings: string[] = [];

  // ─── Primitives ────────────────────────────────────────────────────────────
  const primitives: VariableSpec[] = [];
  const primitiveValue = new Map<string, RGBA>();
  const primitiveTree = (subtreeAt(doc, ["primitive", "color"]) ?? {}) as Record<
    string,
    Record<string, DtcgToken>
  >;
  for (const [group, steps] of Object.entries(primitiveTree)) {
    for (const [step, token] of Object.entries(steps ?? {})) {
      const rgba = parseColor(String(token?.$value));
      if (!rgba) {
        warnings.push(`Bad primitive color ${group}.${step}: "${token?.$value}".`);
        continue;
      }
      const name = `${group}/${step}`;
      primitiveValue.set(name, rgba);
      primitives.push({ name, type: "COLOR", values: { "": { kind: "color", value: rgba } } });
    }
  }

  const colorValue = (token: DtcgToken, at: string): ValueSpec | undefined => {
    const raw = String(token.$value);
    const alias = ALIAS_RE.exec(raw);
    if (alias) {
      const target = `${alias[1]}/${alias[2]}`;
      const fallback = primitiveValue.get(target);
      if (fallback) return { kind: "alias", target, fallback };
      warnings.push(`Unresolved alias "${raw}" for ${at}.`);
      return undefined;
    }
    const rgba = parseColor(raw);
    if (rgba) return { kind: "color", value: rgba };
    warnings.push(`Unparseable color "${raw}" for ${at}.`);
    return undefined;
  };

  // ─── The collections that vary ─────────────────────────────────────────────
  const varying = [SEMANTIC, SCALE, TYPOGRAPHY].map((collection): CollectionSpec => {
    const deps = collectionDeps(groups, tokenModes, collection);
    const modes = modeSpecs(groups, deps);
    const variables = new Map<string, VariableSpec>();
    for (const mode of modes) {
      for (const category of COLLECTION_CATEGORIES[collection]!) {
        const { prefix } = CATEGORY_HOME[category];
        const tree = subtreeAt(doc[category], nestingPath(tokenModes[category], mode.selection));
        for (const { path, token } of flattenTokens(tree as Record<string, DtcgNode> | undefined)) {
          const name = `${prefix}${path}`;
          const at = mode.name === VALUE_MODE ? name : `${name} (${mode.name})`;
          let value: ValueSpec | undefined;
          let type: VariableSpec["type"];
          if (category === "color") {
            type = "COLOR";
            value = colorValue(token, at);
          } else if (token.$type === "fontFamily") {
            type = "STRING";
            value = { kind: "string", value: String(token.$value) };
          } else {
            type = "FLOAT";
            const num = toFloat(token.$value);
            if (num === null)
              warnings.push(
                `Bad ${category === "type" ? "typography value" : "dimension"} ${at}: "${token.$value}".`,
              );
            else value = { kind: "float", value: num };
          }
          let spec = variables.get(name);
          if (!spec) {
            spec = { name, type, values: {} };
            variables.set(name, spec);
          }
          if (value) spec.values[mode.key] = value;
        }
      }
    }
    return { name: collection, deps, modes, variables: [...variables.values()] };
  });

  const collections: CollectionSpec[] = [
    {
      name: PRIMITIVES,
      deps: [],
      modes: [{ key: "", name: VALUE_MODE, selection: {} }],
      variables: primitives,
    },
    ...varying,
  ];

  // ─── Icons: stroke weights Figma can't compute ─────────────────────────────
  const icons = iconsConfig(doc);
  const iconSpec = icons && iconCollection(icons);
  if (iconSpec) collections.push(iconSpec);

  return { groups, collections, warnings, doc };
}

/** Icon sizes materialised in the Icons collection: the set the stroke-scaling algorithm documents. */
export const ICON_SIZES = [12, 14, 16, 18, 20, 24, 32, 40, 48, 64];

function iconsConfig(doc: Record<string, unknown>): IconsConfig | undefined {
  const ext = (doc.$extensions as Record<string, { icons?: IconsConfig }> | undefined)?.[
    "com.ui-organized.theme-builder"
  ];
  return ext?.icons;
}

/**
 * Stroke weights per icon size, when stroke adjustment is on: code scales
 * strokes with size, and Figma can't compute, so the pairs are stored, with
 * the algorithm the <Icon> component uses.
 */
function iconCollection(icons: IconsConfig): CollectionSpec | undefined {
  if (!shouldAdjustStroke(!!icons.strokeAdjustment, icons.style ?? "outline")) return undefined;
  const baseSize = icons.baseSize ?? 24;
  const baseStroke = icons.baseStroke ?? 2;
  const variables: VariableSpec[] = [];
  for (const size of ICON_SIZES) {
    variables.push({
      name: `${size}px/size`,
      type: "FLOAT",
      values: { "": { kind: "float", value: size } },
    });
    variables.push({
      name: `${size}px/stroke`,
      type: "FLOAT",
      values: { "": { kind: "float", value: adjustStrokeWidth(size, baseStroke, baseSize) } },
    });
  }
  return {
    name: ICONS,
    deps: [],
    modes: [{ key: "", name: VALUE_MODE, selection: {} }],
    variables,
  };
}
