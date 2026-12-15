import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import type { Project } from "./project.js";

/**
 * Whether a project already has a step `uiorg theme` would print.
 *
 * Every check here answers "yes, certainly" or "can't tell", never "no": a
 * step it can't confirm is printed as before, so the worst a miss costs is a
 * step you'd already done. That is the right way round. A step wrongly shown as
 * done is a font that never loads or an icon set never registered, and nothing
 * else would say so.
 */

const SOURCE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mts",
  ".mjs",
  ".svelte",
  ".vue",
]);
const SKIP = new Set(["node_modules", ".git", "dist", "build", "out", ".svelte-kit", ".angular"]);
const MAX_FILES = 2000;

/** The app's source files under `src/`, for looking up imports. */
export function sourceFiles(project: Project): string[] {
  const files: string[] = [];
  const walk = (dir: string, depth: number): void => {
    if (depth > 8 || files.length >= MAX_FILES) return;
    let entries: string[];
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    for (const name of entries) {
      if (SKIP.has(name)) continue;
      const path = join(dir, name);
      let stats;
      try {
        stats = statSync(path);
      } catch {
        continue;
      }
      if (stats.isDirectory()) walk(path, depth + 1);
      else if (SOURCE_EXTENSIONS.has(extname(name))) files.push(path);
    }
  };
  walk(join(project.root, "src"), 0);
  return files;
}

function read(path: string | undefined): string {
  if (!path) return "";
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
}

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Where `import '<specifier>'` (either quote) first appears in `source`, or -1. */
function importAt(source: string, specifier: string): number {
  const match = new RegExp(
    `^\\s*import\\s+(?:[^'"]*?\\sfrom\\s+)?['"]${escape(specifier)}['"]`,
    "m",
  ).exec(source);
  return match ? match.index : -1;
}

/** Whether `file` imports every specifier, in this order. */
export function importsInOrder(file: string | undefined, specifiers: readonly string[]): boolean {
  const source = read(file);
  let last = -1;
  for (const specifier of specifiers) {
    const at = importAt(source, specifier);
    if (at <= last) return false;
    last = at;
  }
  return specifiers.length > 0;
}

/** Whether some app in angular.json lists these stylesheets, in this order, among its own. */
export function angularStylesInOrder(angularJson: string, expected: readonly string[]): boolean {
  let workspace: {
    projects?: Record<string, { architect?: { build?: { options?: { styles?: unknown } } } }>;
  };
  try {
    workspace = JSON.parse(read(angularJson));
  } catch {
    return false;
  }
  for (const config of Object.values(workspace.projects ?? {})) {
    const styles = config.architect?.build?.options?.styles;
    if (!Array.isArray(styles)) continue;
    const names = styles.map((s: unknown) =>
      typeof s === "string" ? s : (s as { input?: unknown })?.input,
    );
    let from = 0;
    const found = expected.every((path) => {
      const at = names.indexOf(path, from);
      if (at === -1) return false;
      from = at + 1;
      return true;
    });
    if (found) return true;
  }
  return false;
}

/** The first source file that imports `specifier` (as a side effect or not). */
export function fileImporting(files: readonly string[], specifier: string): string | undefined {
  return files.find((file) => importAt(read(file), specifier) !== -1);
}

/**
 * The first source file that imports `name` from the module at `target`
 * (a path without extension, or with `.ts`), resolving relative specifiers.
 */
export function fileImportingFrom(
  files: readonly string[],
  name: string,
  target: string,
): string | undefined {
  const want = resolve(target).replace(/\.ts$/, "");
  const pattern = new RegExp(
    `import\\s*(?:type\\s+)?\\{[^}]*\\b${escape(name)}\\b[^}]*\\}\\s*from\\s*['"](\\.[^'"]+)['"]`,
    "g",
  );
  return files.find((file) => {
    for (const match of read(file).matchAll(pattern)) {
      const resolved = resolve(dirname(file), match[1]!).replace(/\.(ts|js)$/, "");
      if (resolved === want) return true;
    }
    return false;
  });
}
