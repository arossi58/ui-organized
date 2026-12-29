import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import {
  DEFAULT_ICON_SETTINGS,
  ICON_LIBRARIES,
  iconsModuleSource,
  isNeutralIconsModule,
} from "@ui-organized/tokens/theme-document";
import {
  FONTS_TS,
  ICONS_TS,
  THEME_CSS,
  THEME_JSON,
  README_MD,
  parseIconsModule,
  type Bundle,
} from "./bundle.js";
import { display, type Project } from "./project.js";

/**
 * Writing the files.
 *
 * The interesting decisions here are about *not* writing: where the files
 * belong is detected rather than assumed, identical content is reported as
 * unchanged rather than rewritten (so running twice is genuinely a no-op), and
 * a dry run takes exactly the same path with the final write skipped — which is
 * what makes `--dry-run` trustworthy rather than a separate code path that can
 * drift from the real one.
 */

export type WriteStatus = "created" | "updated" | "unchanged";

export interface PlannedWrite {
  path: string;
  content: string;
  status: WriteStatus;
}

export interface ApplyPlan {
  writes: PlannedWrite[];
  /** Where theme.css will land — the anchor for the cascade check and advice. */
  themeCssPath: string;
  /** Where icons.ts will land, when it's written at all. */
  iconsTsPath?: string;
}

export interface PlanOptions {
  /** Explicit destination directory for the stylesheet (`--out`). */
  out?: string;
}

/**
 * Decide what goes where, without touching the disk.
 *
 * `src/styles/theme.css` is this project's layout, not a standard — so an
 * existing theme.css wins, then `--out`, then a documented default.
 */
export function planApply(bundle: Bundle, project: Project, options: PlanOptions = {}): ApplyPlan {
  // An unzipped bundle sitting inside the project has a theme.css of its own,
  // and it is *shallower* than the app's more often than not. Detecting that one
  // would make the source its own destination — a copy onto itself, with the real
  // stylesheet left untouched and the run reporting success.
  const existing = isInside(project.existingThemeCss, bundle.source)
    ? undefined
    : project.existingThemeCss;

  const themeCssPath = options.out
    ? join(project.root, options.out, THEME_CSS)
    : (existing ?? join(project.root, "src", "styles", THEME_CSS));

  const codeDir = options.out ? join(project.root, options.out) : codeDirFor(project, existing);

  const writes: PlannedWrite[] = [planWrite(themeCssPath, bundle.files.get(THEME_CSS)!)];

  const fonts = bundle.files.get(FONTS_TS);
  if (fonts) writes.push(planWrite(join(codeDir, FONTS_TS), fonts));

  // Every library's: it imports nothing once normalised (see normaliseIcons).
  const icons = bundle.files.get(ICONS_TS);
  const iconsTsPath = icons ? join(codeDir, ICONS_TS) : undefined;
  if (icons && iconsTsPath) writes.push(planWrite(iconsTsPath, normaliseIcons(icons)));

  // theme.json is the canonical config and the thing the Figma plugin reads.
  // Kept next to the stylesheet so a re-export has an obvious home, but only
  // when the bundle carries one.
  const json = bundle.files.get(THEME_JSON);
  if (json) writes.push(planWrite(join(dirname(themeCssPath), THEME_JSON), json));

  // The export's README describes the theme it came with: its brand, its fonts.
  // A project that keeps the whole bundle, as the starters do, gets the new one;
  // a README anywhere else, or of the project's own, is left alone.
  const readme = bundle.files.get(README_MD);
  const readmePath = join(dirname(themeCssPath), README_MD);
  if (readme && isExportReadme(readmePath)) writes.push(planWrite(readmePath, readme));

  return iconsTsPath ? { writes, themeCssPath, iconsTsPath } : { writes, themeCssPath };
}

/**
 * Where `fonts.ts` and `icons.ts` go.
 *
 * Beside the app's source by default, not beside the stylesheet: they are
 * modules you import, and burying them in a styles folder makes for odd import
 * paths. But a project that already keeps them beside its theme.css, as the
 * starters do with the whole bundle in `src/theme/`, keeps them there, the same
 * way an existing theme.css decides where the new one goes.
 */
export function codeDirFor(project: Project, existingThemeCss: string | undefined): string {
  if (existingThemeCss) {
    const dir = dirname(existingThemeCss);
    if (existsSync(join(dir, FONTS_TS)) || existsSync(join(dir, ICONS_TS))) return dir;
  }
  return project.entry ? dirname(project.entry) : join(project.root, "src");
}

/** Is the file at `path` a README the Theme Builder wrote? Its second paragraph says so. */
function isExportReadme(path: string): boolean {
  try {
    return readFileSync(path, "utf8").includes("Exported from the UI Organized Theme Builder.");
  } catch {
    return false;
  }
}

/** Is `path` inside `dir`? False for an undefined path or a non-directory source. */
function isInside(path: string | undefined, dir: string): boolean {
  if (!path) return false;
  const rel = relative(resolve(dir), resolve(path));
  // `isAbsolute`, not a "/" prefix test: `relative()` returns an absolute path
  // when the two are on different roots, and re-resolving it would just make it
  // absolute again and mask the answer.
  return rel !== "" && !rel.startsWith("..") && !isAbsolute(rel);
}

/** A write of `content` to `path`, with whether it creates, changes or matches the file. */
export function planWrite(path: string, content: string): PlannedWrite {
  let existing: string | undefined;
  try {
    existing = readFileSync(path, "utf8");
  } catch {
    /* not there yet */
  }
  const status: WriteStatus =
    existing === undefined ? "created" : existing === content ? "unchanged" : "updated";
  return { path, content, status };
}

/**
 * Bring an `icons.ts` from an older Theme Builder up to date on the way in.
 *
 * Two generations of it are still sitting in Downloads folders:
 *
 * - The first opened with `import { IconProvider } from "@ui-organized/react";`
 *   and never used it, a hard error under `noUnusedLocals` (the Vite React
 *   template's default).
 * - The second typed its export with `import type { IconConfig } from
 *   "@ui-organized/react"`, which made the file React's: svelte-check, vue-tsc
 *   and `ng build` all reject it.
 *
 * Either is rewritten as the current, import-free module with the same
 * settings, so every library can take it. A file we can't read settings out of
 * is somebody's own, and is left alone unless it has that first unused import.
 */
export function normaliseIcons(source: string): string {
  if (isNeutralIconsModule(source)) return source;

  const settings = parseIconsModule(source);
  const library = ICON_LIBRARIES.find((l) => l === settings?.library);
  if (settings && library && /export const iconConfig\b/.test(source)) {
    const style =
      settings.style === "solid" || settings.style === "outline" ? settings.style : undefined;
    return iconsModuleSource({
      ...DEFAULT_ICON_SETTINGS,
      ...settings,
      library,
      style: style ?? DEFAULT_ICON_SETTINGS.style,
    });
  }

  const unusedImport = /^import \{ IconProvider \} from "@ui-organized\/react";\n/m;
  if (!unusedImport.test(source)) return source;
  if (/<IconProvider/.test(source.replace(/\/\*[\s\S]*?\*\//g, ""))) return source;
  return source.replace(unusedImport, "");
}

/** Execute a plan. Returns the writes that actually changed the disk. */
export function commit(plan: ApplyPlan): PlannedWrite[] {
  const changed = plan.writes.filter((w) => w.status !== "unchanged");
  for (const write of changed) {
    mkdirSync(dirname(write.path), { recursive: true });
    writeFileSync(write.path, write.content, "utf8");
  }
  return changed;
}

/** One line per file, for the report. */
export function describeWrite(project: Project, write: PlannedWrite): string {
  const mark = write.status === "created" ? "+" : write.status === "updated" ? "~" : "=";
  return `  ${mark} ${display(project, write.path)}${write.status === "unchanged" ? "  (unchanged)" : ""}`;
}
