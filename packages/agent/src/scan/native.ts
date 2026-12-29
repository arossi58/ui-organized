import { basename, join } from "node:path";
import { existsSync, readFileSync, statSync } from "node:fs";
import { readJson, type SourceFile } from "./files.js";

/** What an iOS or Android app is built with and for: which guidelines apply, and which of their newest parts. */
export interface Native {
  /** SwiftUI, UIKit, Jetpack Compose with Material 3, Android Views. */
  ui: string[];
  /** Lowest iOS and target Android, which decide what's available and what the system enforces. */
  targets: string[];
  /** Asset catalogue colours, and those with nothing for dark mode. */
  colors: { total: number; noDark: string[] };
}

const read = (root: string, path: string): string => {
  const full = join(root, path);
  return existsSync(full) && statSync(full).size < 2_000_000 ? readFileSync(full, "utf8") : "";
};
const range = (values: string[]): string => [...new Set(values)].sort((a, b) => Number(a) - Number(b)).join(" and ");

export function readNative(root: string, all: string[], files: SourceFile[]): Native {
  const uses = (ext: string, re: RegExp): boolean => files.some((f) => f.ext === ext && re.test(f.text));
  const ui: string[] = [];
  if (uses(".swift", /^\s*import\s+SwiftUI\b/m)) ui.push("SwiftUI");
  if (uses(".swift", /^\s*import\s+UIKit\b/m)) ui.push("UIKit");
  if (uses(".swift", /^\s*import\s+(?:AppKit|Cocoa)\b/m)) ui.push("AppKit");
  if (uses(".kt", /@Composable\b/)) {
    const m3 = uses(".kt", /^import\s+androidx\.compose\.material3\./m);
    const m2 = uses(".kt", /^import\s+androidx\.compose\.material\.(?!icons\b|ripple\b)/m);
    ui.push(`Compose${m3 && m2 ? " with Material 3 and Material 2 mixed" : m3 ? " with Material 3" : m2 ? " with Material 2, which is deprecated" : ""}`);
  }
  if (files.some((f) => f.ext === ".xml" && /(^|\/)res\/layout/.test(f.path))) ui.push("Android Views (XML layouts)");

  const targets: string[] = [];
  const builds = all.filter((p) => /^(?:project\.pbxproj|Package\.swift|project\.ya?ml|Podfile|build\.gradle(?:\.kts)?|libs\.versions\.toml|pubspec\.yaml)$/.test(basename(p))).map((p) => read(root, p)).join("\n");
  const every = (re: RegExp): string[] => [...builds.matchAll(re)].map((m) => m[1]!.replace(/^v/, "").replace("_", "."));
  const ios = every(/(?:IPHONEOS_DEPLOYMENT_TARGET\s*[=:]\s*"?|\.iOS\(\.|\.iOS\("|platform\s+:ios,\s*["'])(v?\d[\d._]*)/g);
  if (ios.length) targets.push(`iOS ${range(ios)} and up`);
  const family = new Set(every(/TARGETED_DEVICE_FAMILY\s*=\s*"?([\d,]+)/g).flatMap((v) => v.split(",")));
  if (family.has("1") !== family.has("2")) targets.push(family.has("1") ? "iPhone only" : "iPad only");
  const target = every(/(?:targetSdk(?:Version)?|target-?sdk)\s*(?:=\s*|\(\s*|\s+)"?(\d{2})\b/gi);
  if (target.length) targets.push(`Android target ${range(target)}`);
  const min = every(/(?:minSdk(?:Version)?|min-?sdk)\s*(?:=\s*|\(\s*|\s+)"?(\d{2})\b/gi);
  if (min.length) targets.push(`minimum ${range(min)}`);

  const sets = all.filter((p) => p.endsWith(".colorset/Contents.json") && !/AccentColor\.colorset/.test(p)).slice(0, 400);
  const noDark = sets.filter((p) => {
    const colors = readJson<{ colors?: { appearances?: { value: string }[] }[] }>(join(root, p))?.colors ?? [];
    return colors.length > 0 && !colors.some((c) => c.appearances?.some((a) => a.value === "dark"));
  });
  return { ui, targets, colors: { total: sets.length, noDark: noDark.map((p) => basename(p.replace(/\/Contents\.json$/, ""), ".colorset")) } };
}

/** Views and composables by the name they're declared with, since a Swift or Kotlin file can hold several. */
export function nativeComponents(files: SourceFile[]): { components: Map<string, string[]>; uses: Map<string, number> } {
  const components = new Map<string, string[]>();
  for (const f of files) {
    const re = f.ext === ".swift" ? /\bstruct\s+(\w+)(?:<[^>{]*>)?\s*:\s*(?:\w+\s*,\s*)*View\b/g : f.ext === ".kt" ? /@Composable\b(?:\s*@\w+(?:\([^)]*\))?)*\s*(?:(?:internal|public|private|inline)\s+)*fun\s+(?:<[^>]*>\s*)?([A-Z]\w*)\s*\(/g : undefined;
    if (!re) continue;
    for (const m of f.text.matchAll(re)) if (!/Previews?$/.test(m[1]!)) components.set(m[1]!, [...(components.get(m[1]!) ?? []), f.path]);
  }
  const uses = new Map<string, number>();
  for (const f of files) {
    if (f.ext !== ".swift" && f.ext !== ".kt") continue;
    for (const name of new Set([...f.text.matchAll(/(?<!\b(?:struct|fun|class)\s+)\b([A-Z]\w*)\s*[({]/g)].map((m) => m[1]!))) if (components.has(name)) uses.set(name, (uses.get(name) ?? 0) + 1);
  }
  return { components, uses };
}
