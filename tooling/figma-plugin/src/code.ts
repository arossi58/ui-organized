/**
 * Plugin sandbox entry. Shows the UI and handles both directions:
 *  - import: take a theme.json from the UI, with the modes the user picked, and
 *    create/update variables (importTheme also stashes the metadata a later
 *    export needs).
 *  - export: read the variables back into a theme.json and send it to the UI.
 */

import type { ModeFilter } from "@ui-organized/tokens/theme-document";
import { importTheme } from "./importTheme";
import { planImport } from "./planImport";
import { exportTheme } from "./exportTheme";
import { insertTables, listCollections } from "./insertTables";
import type { NameFormat } from "./plan";

figma.showUI(__html__, { width: 380, height: 600, title: "Theme Import / Export" });

interface PreviewMessage {
  type: "preview";
  theme: unknown;
  /** The modes to import, by group; a group it doesn't name keeps all of its. */
  filter?: ModeFilter;
}
interface ImportMessage {
  type: "import";
  theme: unknown;
  filter?: ModeFilter;
}
interface ExportMessage {
  type: "export";
}
interface ListCollectionsMessage {
  type: "list-collections";
}
interface InsertMessage {
  type: "insert";
  collectionIds: string[];
  includeScopes: boolean;
  format: NameFormat;
}
interface ResizeMessage {
  type: "resize";
  width: number;
  height: number;
}
interface OpenUrlMessage {
  type: "open-url";
  url: string;
}
interface CancelMessage {
  type: "cancel";
}
type UIMessage =
  | PreviewMessage
  | ImportMessage
  | ExportMessage
  | ListCollectionsMessage
  | InsertMessage
  | ResizeMessage
  | OpenUrlMessage
  | CancelMessage;

figma.ui.onmessage = async (msg: UIMessage) => {
  if (msg.type === "cancel") {
    figma.closePlugin();
    return;
  }

  if (msg.type === "open-url") {
    figma.openExternal(msg.url);
    return;
  }

  if (msg.type === "resize") {
    // Clamp so the window can't be driven off-screen; the UI asks for a wider
    // layout when a preview / inventory table is on screen.
    const width = Math.max(320, Math.min(900, Math.round(msg.width)));
    const height = Math.max(400, Math.min(900, Math.round(msg.height)));
    figma.ui.resize(width, height);
    return;
  }

  if (msg.type === "preview") {
    try {
      const theme = validate(msg.theme);
      const plan = await planImport(theme, { filter: msg.filter });
      figma.ui.postMessage({ type: "planned", plan });
    } catch (err) {
      figma.ui.postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
    }
    return;
  }

  if (msg.type === "import") {
    try {
      const theme = validate(msg.theme);
      const report = await importTheme(theme, { filter: msg.filter });
      figma.ui.postMessage({ type: "done", report });
      const { variableCount } = report;
      figma.notify(`Imported ${variableCount} variable${variableCount === 1 ? "" : "s"}.`);
    } catch (err) {
      figma.ui.postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
    }
    return;
  }

  if (msg.type === "export") {
    try {
      const result = await exportTheme();
      figma.ui.postMessage({
        type: "exported",
        json: result.json,
        warnings: result.warnings,
        inventory: result.inventory,
        modeOrder: result.modeOrder,
      });
      figma.notify("Exported theme.json from variables.");
    } catch (err) {
      figma.ui.postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
    }
    return;
  }

  if (msg.type === "list-collections") {
    try {
      const collections = await listCollections();
      figma.ui.postMessage({ type: "collections", collections });
    } catch (err) {
      figma.ui.postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
    }
    return;
  }

  if (msg.type === "insert") {
    try {
      const result = await insertTables({
        collectionIds: msg.collectionIds,
        includeScopes: msg.includeScopes,
        format: msg.format,
      });
      figma.ui.postMessage({ type: "inserted", inserted: result.inserted, warnings: result.warnings });
      figma.notify(`Inserted ${result.inserted} table${result.inserted === 1 ? "" : "s"}.`);
    } catch (err) {
      figma.ui.postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
    }
    return;
  }
};

/**
 * Sanity-check the payload before the theme-document reader gives its own,
 * fuller account of anything else wrong with it.
 */
function validate(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("That doesn't look like a theme.json.");
  }
  const t = input as { primitive?: { color?: unknown } };
  if (!t.primitive?.color) {
    throw new Error("Missing `primitive.color`: is this a theme.json exported by the Theme Builder?");
  }
  return input as Record<string, unknown>;
}
