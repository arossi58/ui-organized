import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach } from "vitest";
import { audit } from "../src/scan/audit.js";
import { buildProfile } from "../src/scan/profile.js";

const made: string[] = [];
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A throwaway project. Paths map to contents; objects become JSON. */
export function project(files: Record<string, string | object>): string {
  const root = mkdtempSync(join(tmpdir(), "ui-agent-"));
  made.push(root);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), typeof content === "string" ? content : JSON.stringify(content));
  }
  return root;
}

export const THEME = `
:root { --grey-900: #111111; --color-content-primary: #ffffff; --color-surface-base: #101010; --color-border-primary: #333333;
  --color-brand: #2255ee; --spacing-01: 4px; --spacing-02: 8px; --spacing-04: 16px; --radius-sm: 4px; --radius-md: 8px;
  --font-size-body: 14px; --font-size-small: 12px; --font-size-large: 18px; }
[data-theme="light"] { --color-content-primary: #111111; --color-surface-base: #fafafa; --color-border-primary: #cccccc; }
`;

/** Rule ids found in a project, as `rule path:line`. */
export function findings(files: Record<string, string | object>): string[] {
  const result = audit(buildProfile(project(files)), { paths: [], changed: false, rules: [] });
  return result.findings.map((f) => `${f.rule} ${f.path}:${f.line}`);
}
