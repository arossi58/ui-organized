/**
 * Reverse of importTheme: read the local variable collections back into a
 * Theme Builder `theme.json`, so a designer can edit variables in Figma and
 * pull the result into the builder or code.
 *
 * This file only snapshots Figma; exportModel works the theme out from the
 * snapshot. Parametric metadata the variables can't express ($extensions:
 * brand family, type-scale ratio, icons, the mode groups, …) comes from the
 * document plugin data importTheme stashed.
 */

import { exportModel, type Snapshot } from "./exportModel";
import type { InventoryRow } from "./plan";
import { MODES_KEY, parseStoredModes } from "./reconcileModes";

/** Document plugin-data key holding the original `{ $description, $extensions }`. */
export const META_KEY = "themeMeta";

export interface ExportResult {
  /** Pretty-printed theme.json. */
  json: string;
  warnings: string[];
  /** Every variable read, with its resolved value(s): the export table. */
  inventory: InventoryRow[];
  /** Each collection's Figma modes, in order: the export table's columns. */
  modeOrder: Record<string, string[]>;
}

/** What exportModel needs from the open file. */
export async function snapshotFigma(): Promise<Snapshot> {
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  const variables = await figma.variables.getLocalVariablesAsync();
  let meta: Snapshot["meta"];
  try {
    const raw = figma.root.getPluginData(META_KEY);
    if (raw) meta = JSON.parse(raw);
  } catch {
    // A malformed stash exports as if there were none.
  }
  return {
    collections: collections.map((c) => ({
      id: c.id,
      name: c.name,
      // The default first, as the snapshot promises.
      modes: [
        ...c.modes.filter((m) => m.modeId === c.defaultModeId),
        ...c.modes.filter((m) => m.modeId !== c.defaultModeId),
      ].map((m) => ({ modeId: m.modeId, name: m.name })),
      stored: parseStoredModes(c.getPluginData(MODES_KEY)),
    })),
    variables: variables.map((v) => ({
      id: v.id,
      name: v.name,
      collectionId: v.variableCollectionId,
      resolvedType: v.resolvedType,
      valuesByMode: v.valuesByMode as Record<string, unknown>,
    })),
    meta,
  };
}

export async function exportTheme(): Promise<ExportResult> {
  const { doc, warnings, inventory, modeOrder } = exportModel(await snapshotFigma());
  return { json: JSON.stringify(doc, null, 2) + "\n", warnings, inventory, modeOrder };
}
