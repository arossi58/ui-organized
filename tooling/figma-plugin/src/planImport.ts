/**
 * Read-only dry run for importTheme: given a parsed theme.json, work out which
 * variables would be created, overwritten, or left unchanged, and which modes
 * each collection would get, without mutating anything. The result drives the
 * import preview ("what WILL be added and overwritten"), and Apply then runs
 * the real importTheme.
 *
 * It reads the same `importModel` and `reconcileModes` importTheme applies, so
 * the preview can't drift from what Apply does. The one thing it can't know is
 * a plan's mode limit: Figma only says so when a mode is added.
 */

import type { ModeFilter } from "@ui-organized/tokens/theme-document";
import { rgbaToCss } from "./color";
import { importModel, type ValueSpec } from "./collections";
import type { ChangeStatus, ImportPlan, PlanCell, PlanCollection, PlanRow } from "./plan";
import { MODES_KEY, parseStoredModes, reconcileModes } from "./reconcileModes";

function isAlias(v: VariableValue): v is VariableAlias {
  return typeof v === "object" && v !== null && (v as { type?: string }).type === "VARIABLE_ALIAS";
}
function isRgba(v: VariableValue): v is RGBA {
  return typeof v === "object" && v !== null && "r" in v && "g" in v && "b" in v;
}

/** Format a numeric value the way the preview shows it (trim float noise). */
function fmtNum(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 1000) / 1000);
}

/** Case-fold hex so `#FFF` and `#ffffff`-style differences don't read as changes. */
function normDisplay(s: string): string {
  return s.trim().toLowerCase();
}

function cellsEqual(a: PlanCell[], b: PlanCell[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((c, i) => c.mode === b[i]!.mode && normDisplay(c.display) === normDisplay(b[i]!.display));
}

export async function planImport(theme: unknown, options: { filter?: ModeFilter } = {}): Promise<ImportPlan> {
  const model = importModel(theme, options);
  const warnings = [...model.warnings];
  const rows: PlanRow[] = [];
  const planned: PlanCollection[] = [];

  // Index existing collections + variables once (read-only).
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  const colByName = new Map(collections.map((c) => [c.name, c] as const));
  const colDefaultMode = new Map(collections.map((c) => [c.id, c.defaultModeId] as const));
  const allVars = await figma.variables.getLocalVariablesAsync();
  const byId = new Map(allVars.map((v) => [v.id, v] as const));
  const varsByCollection = new Map<string, Map<string, Variable>>();
  for (const v of allVars) {
    let m = varsByCollection.get(v.variableCollectionId);
    if (!m) {
      m = new Map();
      varsByCollection.set(v.variableCollectionId, m);
    }
    m.set(v.name, v);
  }

  /** Resolve a stored variable value to a CSS color, following aliases. */
  const resolveColorCss = (val: VariableValue | undefined, depth = 0): string | null => {
    if (val === undefined || depth > 4) return null;
    if (isAlias(val)) {
      const target = byId.get(val.id);
      if (!target) return null;
      const mode = colDefaultMode.get(target.variableCollectionId);
      return resolveColorCss(mode ? target.valuesByMode[mode] : undefined, depth + 1);
    }
    if (isRgba(val)) return rgbaToCss(val);
    return null;
  };

  /** A stored value as a display cell: an alias shows the token it names, a colour its hex. */
  const beforeCell = (mode: string, val: VariableValue | undefined, kind: PlanRow["kind"]): PlanCell => {
    if (val === undefined) return { mode, display: "—" };
    if (kind === "color") {
      if (isAlias(val)) {
        const target = byId.get(val.id);
        const color = resolveColorCss(val) ?? undefined;
        return target ? { mode, display: target.name, color, token: target.name } : { mode, display: "—" };
      }
      const color = isRgba(val) ? rgbaToCss(val) : undefined;
      return { mode, display: color ?? "—", color };
    }
    if (kind === "number") return { mode, display: typeof val === "number" ? fmtNum(val) : "—" };
    return { mode, display: typeof val === "string" ? val : "—" };
  };

  /** An incoming value as a display cell. */
  const afterCell = (mode: string, value: ValueSpec): PlanCell => {
    switch (value.kind) {
      case "alias": {
        const color = rgbaToCss(value.fallback);
        return { mode, display: value.target, color, token: value.target };
      }
      case "color": {
        const color = rgbaToCss(value.value);
        return { mode, display: color, color };
      }
      case "float":
        return { mode, display: fmtNum(value.value) };
      case "string":
        return { mode, display: value.value };
    }
  };

  const statusOf = (before: PlanCell[] | null, after: PlanCell[]): ChangeStatus =>
    before === null ? "add" : cellsEqual(before, after) ? "unchanged" : "update";

  const KIND = { COLOR: "color", FLOAT: "number", STRING: "string" } as const;

  for (const spec of model.collections) {
    const existing = colByName.get(spec.name);
    const { actions, extra } = reconcileModes(
      existing?.modes.map((m) => ({ modeId: m.modeId, name: m.name })) ?? [],
      existing ? parseStoredModes(existing.getPluginData(MODES_KEY)) : undefined,
      spec.modes,
      model.groups,
      spec.deps,
    );
    // A new collection starts with one placeholder mode, which its first mode takes.
    const added = actions.filter((a) => a.kind === "add").slice(existing ? 0 : 1);
    planned.push({
      name: spec.name,
      modes: spec.modes.map((m) => m.name),
      added: added.map((a) => a.spec.name),
      renamed: actions.flatMap((a) => (a.kind === "rename" ? [[a.from, a.spec.name] as [string, string]] : [])),
      extra: extra.map((m) => m.name),
    });
    const modeIdFor = new Map(
      actions.flatMap((a) => (a.kind === "add" ? [] : [[a.spec.key, a.modeId] as const])),
    );

    for (const variable of spec.variables) {
      const kind = KIND[variable.type];
      const ex = existing ? varsByCollection.get(existing.id)?.get(variable.name) : undefined;
      if (ex && ex.resolvedType !== variable.type) {
        warnings.push(`Skipped "${spec.name} / ${variable.name}": exists as ${ex.resolvedType}, expected ${variable.type}.`);
        continue;
      }
      const after = spec.modes.flatMap((m) =>
        variable.values[m.key] ? [afterCell(m.name, variable.values[m.key]!)] : [],
      );
      if (!after.length) continue;
      const before = ex
        ? after.map((cell) => {
            const mode = spec.modes.find((m) => m.name === cell.mode)!;
            const modeId = modeIdFor.get(mode.key);
            return beforeCell(cell.mode, modeId ? ex.valuesByMode[modeId] : undefined, kind);
          })
        : null;
      rows.push({
        collection: spec.name,
        name: variable.name,
        kind,
        status: statusOf(before, after),
        before: before ?? [],
        after,
      });
    }
  }

  const counts = { add: 0, update: 0, unchanged: 0, total: rows.length };
  for (const r of rows) counts[r.status]++;

  return { rows, warnings, counts, collections: planned };
}
