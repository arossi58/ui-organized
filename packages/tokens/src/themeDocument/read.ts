/**
 * Theme Builder `theme.json` → `ThemeModel`.
 *
 * Reads token values, not the builder's parametric inputs: see `dtcg.ts`.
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
import { BUILDER_EXTENSION, COLOR_GROUP_ID, implicitV1Groups, type ThemeModel } from "./model.js";

export const THEME_BUILDER_URL = "https://uiorganized.com/tools/theme-builder";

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
   * Which colour mode lands on bare `:root`: `light`, `dark`, or `system`
   * (light, switching to dark with the OS). Defaults to the document's own
   * `exportDefaultMode`, else `light`.
   */
  defaultMode?: DefaultColorMode;
}

const DEFAULT_MODES: readonly DefaultColorMode[] = ["light", "dark", "system"];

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

function throwIfProblems(problems: Problems): void {
  if (!problems.list.length) return;
  const n = problems.list.length;
  throw new ThemeDocumentError(
    `theme.json has ${n} token${n === 1 ? "" : "s"} that can't be written as CSS:\n` +
      problems.list.map((p) => `  • ${p}`).join("\n"),
    problems.list,
  );
}

/**
 * Read a theme.json into CSS custom properties per mode. Throws one
 * `ThemeDocumentError` listing every problem it found.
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
  if (ext.version !== undefined && ext.version !== 1) {
    throw new ThemeDocumentError(
      `theme.json is format version ${JSON.stringify(ext.version)}, which this version of ` +
        "@ui-organized/tokens can't read. Update @ui-organized/tokens (and the tool that reads it).",
    );
  }
  return readV1(doc, ext, options);
}

/** A document with `color.light` and `color.dark` and every other category flat. */
function readV1(doc: Group, ext: Group, options: ReadThemeOptions): ThemeModel {
  const requested = options.defaultMode ?? ext.exportDefaultMode;
  const defaultMode = DEFAULT_MODES.includes(requested as DefaultColorMode)
    ? (requested as DefaultColorMode)
    : "light";

  const color = isGroup(doc.color) ? doc.color : undefined;
  const missing = (["light", "dark"] as const).filter((m) => !isGroup(color?.[m]));
  if (missing.length) {
    throw new ThemeDocumentError(
      `theme.json has no ${missing.map((m) => `color.${m}`).join(" or ")} group. ` +
        "Export it from the Theme Builder, or from Figma with the Theme Import plugin, " +
        "both of which write a light and a dark mode.",
    );
  }

  const problems = new Problems();
  const model: ThemeModel = {
    name: themeName(ext),
    version: 1,
    groups: implicitV1Groups(defaultMode),
    deps: {
      color: [COLOR_GROUP_ID],
      type: [],
      spacing: [],
      "border-radius": [],
      component: [],
      dimension: [],
    },
    vars: {
      color: {
        light: colorVars(doc, color!.light, "color.light", problems),
        dark: colorVars(doc, color!.dark, "color.dark", problems),
      },
      type: { "": typeVars(doc, doc.type, "type", problems) },
      spacing: { "": spacingVars(doc, doc.spacing, "spacing", problems) },
      "border-radius": {
        "": borderRadiusVars(doc, doc["border-radius"], "border-radius", problems),
      },
      component: { "": componentVars(doc, doc.component, "component", problems) },
      dimension: { "": constantVars(doc, problems) },
    },
  };
  throwIfProblems(problems);
  return model;
}
