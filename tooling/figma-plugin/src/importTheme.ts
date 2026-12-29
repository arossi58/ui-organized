/**
 * Imports a theme.json into Figma Variables: Primitives (the palette),
 * Semantic (colours, aliasing Primitives), Scale (spacing, radius, layout and
 * component sizes), Typography, and Icons when the theme scales icon strokes.
 *
 * What goes where is `importModel`'s, and which existing mode becomes which
 * is `reconcileModes`'s; this applies the two. Collections and variables are
 * matched by name: existing ones are updated in place and missing ones
 * created, Primitives first so the semantic aliases resolve.
 *
 * A Figma plan caps how many modes a collection has. When adding one fails,
 * the collection gets no more, its remaining modes are reported as skipped,
 * and nothing is written for them: the default combination, first in every
 * collection, always lands. (This used to write Dark's values into Light.)
 */

import type { ModeFilter } from "@ui-organized/tokens/theme-document";
import { ICONS, importModel, PRIMITIVES, type ValueSpec } from "./collections";
import { META_KEY } from "./exportTheme";
import { MODES_KEY, parseStoredModes, reconcileModes, storedModes } from "./reconcileModes";

/**
 * Infer Figma variable scopes from the collection + variable name the importer
 * already assigns. Scopes restrict where a variable surfaces in the UI: a radius
 * float only offers itself in corner-radius fields, a text color only in text
 * fills, and so on. Without this, every variable defaults to ["ALL_SCOPES"] and
 * clutters every picker.
 *
 * Every branch returns scopes valid for `type` — Figma's setter throws if a
 * COLOR scope lands on a FLOAT (or vice-versa) — and anything unrecognised falls
 * back to ["ALL_SCOPES"], i.e. the previous behaviour.
 */
function scopesFor(
  collection: string,
  name: string,
  type: VariableResolvedDataType,
): VariableScope[] {
  const group = name.split("/")[0];

  if (type === "COLOR") {
    // Primitives are the raw palette and only exist to be aliased by the
    // semantic tokens. Empty scopes hide them from every picker so designers
    // reach for the semantic colors instead.
    if (collection === PRIMITIVES) return [];
    // Focus rings are drawn as effects (shadows/outlines) in Figma, not fills or
    // strokes, so the focus colors only surface in the effect-color picker.
    if (name.toLowerCase().includes("focus")) return ["EFFECT_COLOR"];
    // Semantic colors, scoped by role (the first path segment).
    switch (group) {
      case "surface":
        return ["FRAME_FILL", "SHAPE_FILL"];
      case "text":
        return ["TEXT_FILL"];
      case "border":
        return ["STROKE_COLOR"];
      case "icon":
        // Icons render with either a fill (solid) or a stroke (line icons).
        return ["ALL_FILLS", "STROKE_COLOR"];
      case "chart":
        // Series fills and lines, and the grid and axis strokes.
        return ["SHAPE_FILL", "STROKE_COLOR"];
      case "shadow":
        return ["EFFECT_COLOR"];
      case "interactive":
      case "status":
        // Buttons (fills), links (text) and focus rings (strokes) all draw here.
        // ALL_FILLS already covers text fills — Figma rejects it alongside other
        // fill scopes, so we don't add TEXT_FILL.
        return ["ALL_FILLS", "STROKE_COLOR"];
      default:
        return ["ALL_FILLS", "STROKE_COLOR"];
    }
  }

  if (type === "STRING") {
    if (group === "font") return ["FONT_FAMILY"];
    return ["ALL_SCOPES"];
  }

  if (type === "FLOAT") {
    // Scale collection — spacing / radius / component dimensions.
    if (group === "radius") return ["CORNER_RADIUS"];
    if (group === "spacing") return ["GAP", "WIDTH_HEIGHT"];
    // Fixed layout sizes — sidebar rails, panel min-heights. Sizing only.
    if (group === "dimension") return ["WIDTH_HEIGHT"];
    if (group === "component") {
      const n = name.toLowerCase();
      // Before the width check below: this one is a stroke's.
      if (n.startsWith("component/border/")) return ["STROKE_FLOAT"];
      if (n.startsWith("component/shadow/")) return ["EFFECT_FLOAT"];
      if (n.includes("radius")) return ["CORNER_RADIUS"];
      if (n.includes("height") || n.includes("width") || n.includes("size")) return ["WIDTH_HEIGHT"];
      if (n.includes("horizontal") || n.includes("vertical") || n.includes("gap") || n.includes("padding"))
        return ["GAP"];
      return ["GAP", "WIDTH_HEIGHT", "CORNER_RADIUS"];
    }
    // Typography numeric tokens (weight / size / leading).
    if (group === "weight") return ["FONT_WEIGHT"];
    if (group === "size") return ["FONT_SIZE"];
    if (group === "leading") return ["LINE_HEIGHT"];
    // Icons collection — `<size>px/size` and `<size>px/stroke`.
    if (collection === ICONS) {
      if (name.endsWith("/stroke")) return ["STROKE_FLOAT"];
      if (name.endsWith("/size")) return ["WIDTH_HEIGHT"];
    }
  }

  return ["ALL_SCOPES"];
}

export interface CollectionReport {
  name: string;
  created: number;
  updated: number;
  /** The modes written, in the theme's order. */
  modes: string[];
  /** Modes the plan's limit left out: nothing was written for them. */
  skipped: string[];
  /** Existing modes renamed to keep their ids, as [from, to]. */
  renamed: Array<[string, string]>;
  /** Existing modes the theme has no place for, left as they were. */
  extra: string[];
}

export interface ImportReport {
  collections: CollectionReport[];
  warnings: string[];
  variableCount: number;
}

const plural = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);

export async function importTheme(
  theme: unknown,
  options: { filter?: ModeFilter } = {},
): Promise<ImportReport> {
  const model = importModel(theme, options);
  const warnings = [...model.warnings];
  const reports: CollectionReport[] = [];

  // Index existing collections + variables once, up front.
  const collectionsByName = new Map<string, VariableCollection>();
  for (const c of await figma.variables.getLocalVariableCollectionsAsync()) {
    collectionsByName.set(c.name, c);
  }
  const varsByCollection = new Map<string, Map<string, Variable>>();
  for (const v of await figma.variables.getLocalVariablesAsync()) {
    let m = varsByCollection.get(v.variableCollectionId);
    if (!m) {
      m = new Map();
      varsByCollection.set(v.variableCollectionId, m);
    }
    m.set(v.name, v);
  }

  function ensureCollection(name: string): VariableCollection {
    let c = collectionsByName.get(name);
    if (!c) {
      c = figma.variables.createVariableCollection(name);
      collectionsByName.set(name, c);
      varsByCollection.set(c.id, new Map());
    }
    return c;
  }

  /** Reuse an existing same-named variable (update) or create a new one. */
  function ensureVariable(
    c: VariableCollection,
    name: string,
    type: VariableResolvedDataType,
    report: CollectionReport,
  ): Variable | null {
    const m = varsByCollection.get(c.id)!;
    const existing = m.get(name);
    if (existing) {
      if (existing.resolvedType !== type) {
        warnings.push(`Skipped "${c.name} / ${name}": exists as ${existing.resolvedType}, expected ${type}.`);
        return null;
      }
      existing.scopes = scopesFor(c.name, name, type);
      report.updated++;
      return existing;
    }
    const v = figma.variables.createVariable(name, c, type);
    v.scopes = scopesFor(c.name, name, type);
    m.set(name, v);
    report.created++;
    return v;
  }

  // A FONT_FAMILY-scoped string variable makes Figma validate the family on
  // setValueForMode, which requires the font's styles to be loaded first. Fetch
  // the file's available fonts once, then load (or, if the family isn't
  // installed, relax the scope) before assigning each font value.
  let availableFonts: Font[] | undefined;
  const setFontFamily = async (v: Variable, modeId: string, family: string, path: string) => {
    availableFonts ??= await figma.listAvailableFontsAsync();
    try {
      await Promise.all(
        availableFonts.filter((f) => f.fontName.family === family).map((f) => figma.loadFontAsync(f.fontName)),
      );
      v.setValueForMode(modeId, family);
      return;
    } catch {
      // Font isn't available in this file — fall through and relax the scope.
    }
    try {
      v.scopes = ["ALL_SCOPES"];
      v.setValueForMode(modeId, family);
      warnings.push(`Font "${family}" isn't available in this file; imported ${path} without a font-family scope.`);
    } catch {
      warnings.push(`Couldn't set font "${family}" for ${path}.`);
    }
  };

  const setValue = async (v: Variable, modeId: string, value: ValueSpec, path: string) => {
    switch (value.kind) {
      case "alias": {
        const primitives = collectionsByName.get(PRIMITIVES);
        const target = primitives && varsByCollection.get(primitives.id)?.get(value.target);
        // The official helper: a raw `{ type: "VARIABLE_ALIAS", id }` literal
        // isn't reliably honoured by setValueForMode. Never leave a semantic
        // blank: without the primitive, its colour.
        v.setValueForMode(modeId, target ? figma.variables.createVariableAlias(target) : value.fallback);
        return;
      }
      case "color":
        v.setValueForMode(modeId, value.value);
        return;
      case "float":
        v.setValueForMode(modeId, value.value);
        return;
      case "string":
        if (v.scopes.includes("FONT_FAMILY")) await setFontFamily(v, modeId, value.value, path);
        else v.setValueForMode(modeId, value.value);
        return;
    }
  };

  for (const spec of model.collections) {
    const c = ensureCollection(spec.name);
    const report: CollectionReport = {
      name: spec.name,
      created: 0,
      updated: 0,
      modes: [],
      skipped: [],
      renamed: [],
      extra: [],
    };
    reports.push(report);

    // Modes first: which existing one is which, then the renames and adds.
    const { actions, extra } = reconcileModes(
      c.modes.map((m) => ({ modeId: m.modeId, name: m.name })),
      parseStoredModes(c.getPluginData(MODES_KEY)),
      spec.modes,
      model.groups,
      spec.deps,
    );
    const modeIds = new Map<string, string>(); // mode key → Figma mode id
    let limited = false;
    for (const action of actions) {
      if (action.kind === "keep") {
        modeIds.set(action.spec.key, action.modeId);
      } else if (action.kind === "rename") {
        c.renameMode(action.modeId, action.spec.name);
        report.renamed.push([action.from, action.spec.name]);
        modeIds.set(action.spec.key, action.modeId);
      } else if (!limited) {
        try {
          modeIds.set(action.spec.key, c.addMode(action.spec.name));
        } catch {
          limited = true;
          report.skipped.push(action.spec.name);
        }
      } else {
        report.skipped.push(action.spec.name);
      }
    }
    report.modes = spec.modes.filter((m) => modeIds.has(m.key)).map((m) => m.name);
    report.extra = extra.map((m) => m.name);
    if (report.skipped.length) {
      warnings.push(
        `${c.name}: ${report.modes.length} of ${spec.modes.length} modes. This Figma plan limits how many modes ` +
          `a collection can have, so ${report.skipped.join(", ")} ${report.skipped.length === 1 ? "wasn't" : "weren't"} added ` +
          `and nothing was written for ${plural(report.skipped.length, "it", "them")}. ` +
          `Import fewer modes, or upgrade the plan.`,
      );
    }
    if (report.extra.length) {
      warnings.push(
        `${c.name} keeps ${plural(report.extra.length, "a mode", "modes")} the theme doesn't have: ` +
          `${report.extra.join(", ")}. Delete ${plural(report.extra.length, "it", "them")} in Figma if you no longer need ` +
          `${plural(report.extra.length, "it", "them")}.`,
      );
    }

    for (const variable of spec.variables) {
      const v = ensureVariable(c, variable.name, variable.type, report);
      if (!v) continue;
      for (const mode of spec.modes) {
        const modeId = modeIds.get(mode.key);
        const value = variable.values[mode.key];
        if (modeId && value) await setValue(v, modeId, value, variable.name);
      }
    }

    c.setPluginData(
      MODES_KEY,
      JSON.stringify(storedModes(spec.deps, [...modeIds].map(([key, modeId]) => ({ key, modeId })))),
    );
  }

  // What the variables can't hold (builder inputs, icons, the mode groups), so
  // a later export round-trips it.
  const { $description, $extensions } = model.doc as { $description?: unknown; $extensions?: unknown };
  if ($extensions) figma.root.setPluginData(META_KEY, JSON.stringify({ $description, $extensions }));

  return {
    collections: reports.filter((r) => r.name !== ICONS || r.created + r.updated > 0),
    warnings,
    variableCount: reports.reduce((sum, c) => sum + c.created + c.updated, 0),
  };
}
