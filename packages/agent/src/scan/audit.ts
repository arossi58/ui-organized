import { posix } from "node:path";
import { changedFiles, STYLE } from "./files.js";
import type { Profile } from "./profile.js";
import { buildContext, checkFile, RULE, RULES, type Finding, type Severity } from "./rules.js";
import { excerpt } from "./text.js";

export interface AuditOptions {
  /** Files or folders to look at. Empty is everything. */
  paths: string[];
  changed: boolean;
  rules: string[];
}

export interface Audit {
  files: number;
  findings: Finding[];
}

const ORDER: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

export function audit(profile: Profile, options: AuditOptions): Audit {
  const wanted = options.paths.map((p) => p.replace(/^\.\//, "").replace(/\/$/, ""));
  const changed = options.changed ? new Set(changedFiles(profile.root)) : undefined;
  // Asked about one component, its own stylesheet is part of the answer.
  const styles = new Set(profile.files.filter((f) => wanted.includes(f.path)).flatMap((f) => ownStyles(f.path, f.text)));
  const files = profile.files.filter(
    (f) => (!wanted.length || wanted.some((w) => w === "." || f.path === w || f.path.startsWith(`${w}/`)) || styles.has(f.path)) && (!changed || changed.has(f.path)),
  );
  const ctx = buildContext(profile);
  let findings = files.flatMap((f) => checkFile(f, ctx));

  // A project-level fact, so it's only true of the project, not of one file.
  const movement = !wanted.length && !changed && !profile.reducedMotion && files.find((f) => /@keyframes|transform[^;]*transition|transition[^;]*transform|from ["'](framer-motion|motion\/react|gsap(?:\/\w+)?|@gsap\/react|lenis)["']/.test(f.text));
  if (movement) findings.push({ rule: "no-reduced-motion", path: movement.path, line: 1, offset: 0, detail: "first animated file found" });

  if (options.rules.length) findings = findings.filter((f) => options.rules.includes(f.rule));
  findings.sort((a, b) => ORDER[RULE.get(a.rule)!.severity] - ORDER[RULE.get(b.rule)!.severity] || a.path.localeCompare(b.path) || a.line - b.line);
  return { files: files.length, findings };
}

/** The stylesheets a file imports by relative path. */
function ownStyles(path: string, text: string): string[] {
  return [...text.matchAll(/["'](\.{1,2}\/[^"'\n]+?(\.\w+))["']/g)].filter((m) => STYLE.has(m[2]!)).map((m) => posix.join(posix.dirname(path), m[1]!));
}

/**
 * Grouped by rule with a few examples each. A flat list of 400 findings costs an
 * agent its context and tells it less than "raw-color ×212, worst in these files".
 */
export function formatAudit(profile: Profile, { files, findings }: Audit, limit: number): string {
  const count = (s: Severity): number => findings.filter((f) => RULE.get(f.rule)!.severity === s).length;
  const lines = [`${files} files, ${findings.length} findings: ${count("high")} high, ${count("medium")} medium, ${count("low")} low`];
  if (!files) lines.push("No source files matched. Check the path.");
  if (profile.tokens.unresolved.length) lines.push(`unknown-token was skipped: ${profile.tokens.unresolved.slice(0, 3).join(", ")} isn't installed.`);
  const byPath = new Map(profile.files.map((f) => [f.path, f]));
  for (const rule of RULES.slice().sort((a, b) => ORDER[a.severity] - ORDER[b.severity])) {
    const own = findings.filter((f) => f.rule === rule.id);
    if (!own.length) continue;
    lines.push("", `${rule.severity.toUpperCase()} ${rule.id} ×${own.length} [${rule.skill}] ${rule.message}`);
    for (const f of own.slice(0, limit)) {
      const file = byPath.get(f.path);
      const showCode = /^(clickable-element|unnamed-control|image-alt|unlabelled-field)$/.test(rule.id) && file;
      lines.push(`  ${f.path}:${f.line}  ${showCode ? excerpt(file.raw, f.offset) : f.detail}`);
    }
    if (own.length > limit) {
      const rest = new Map<string, number>();
      for (const f of own.slice(limit)) rest.set(f.path, (rest.get(f.path) ?? 0) + 1);
      const worst = [...rest].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([p, n]) => `${p} (${n})`);
      lines.push(`  …${own.length - limit} more, mostly ${worst.join(", ")}`);
    }
  }
  return lines.join("\n");
}
