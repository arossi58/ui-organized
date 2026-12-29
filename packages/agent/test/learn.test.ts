import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { audit } from "../src/scan/audit.js";
import { learn, rulePaths, writeRules, type Candidate } from "../src/scan/learn.js";
import { buildProfile } from "../src/scan/profile.js";
import { project, THEME } from "./helpers.js";

const repeated = {
  "theme.css": THEME,
  "package.json": { dependencies: { "@mui/material": "7" } },
  "src/a/one.css": ".a { padding: 8px } .b { padding: 8px }",
  "src/a/two.css": ".c { padding: 8px }",
};
const candidates = (root: string): Candidate[] => {
  const profile = buildProfile(root);
  return learn(profile, audit(profile, { paths: [], changed: false, rules: [] }));
};
const byId = (root: string, id: string) => candidates(root).find((c) => c.id === id);

describe("learn", () => {
  it("turns a repeated mistake into a rule with this project's replacement", () => {
    expect(byId(project(repeated), "raw-size")).toMatchObject({ kind: "rule", count: 3, body: [expect.any(String), "Instead of `8px` for space, use `var(--spacing-02)`. Seen 3 times."] });
  });
  it("says nothing about a mistake made in one file", () => {
    expect(candidates(project({ ...repeated, "src/a/two.css": "" }))).toEqual([]);
  });
  it("counts two serious mistakes as a pattern, but not two small ones", () => {
    const root = project({ "package.json": {}, "a.tsx": "<img src='a' /><p style={{ zIndex: 999 }} />", "b.tsx": "<img src='b' /><p style={{ zIndex: 999 }} />" });
    expect(candidates(root).map((c) => c.id)).toEqual(["image-alt"]);
  });
  it("notices when the project's own rules already say it", () => {
    expect(byId(project({ ...repeated, "AGENTS.md": "Never write px values; use a token." }), "raw-size")!.covered).toEqual(["AGENTS.md"]);
    expect(byId(project({ ...repeated, "AGENTS.md": "Be nice." }), "raw-size")!.covered).toEqual([]);
  });
  it("reports a colour no token covers as a gap", () => {
    const files = Object.fromEntries([1, 2, 3, 4].map((n) => [`src/${n}.css`, ".a { color: #ff00aa }"]));
    expect(byId(project({ ...repeated, ...files }), "token-gap-ff00aa")?.kind).toBe("gap");
  });
  it("won't offer one swap for white, which depends on what's behind it", () => {
    const files = Object.fromEntries([1, 2, 3, 4].map((n) => [`src/${n}.css`, ".a { color: #fff }"]));
    expect(byId(project({ ...repeated, ...files }), "raw-color")!.body).toHaveLength(1);
  });
  it("leaves a choice between overlapping components to a person", () => {
    const root = project({ ...repeated, "src/components/Modal.tsx": "<p/>", "src/components/Dialog.tsx": "<p/>" });
    expect(byId(root, "which-dialog")?.kind).toBe("decision");
    expect(() => writeRules(buildProfile(root), candidates(root), ["which-dialog"], "2026-01-01")).toThrow(/needs a decision/);
  });
});

describe("rulePaths", () => {
  it("finds the narrowest folder", () => {
    expect(rulePaths(["src/a/x.tsx", "src/a/b/y.css"])).toEqual(["src/a/**/*.{css,tsx}"]);
    expect(rulePaths(["src/a/x.tsx", "lib/y.tsx"])).toEqual(["**/*.tsx"]);
  });
});

describe("writeRules", () => {
  it("writes a scoped rule file, then recognises it next time", () => {
    const root = project(repeated);
    mkdirSync(join(root, ".claude"));
    expect(writeRules(buildProfile(root), candidates(root), ["raw-size"], "2026-01-01")).toEqual([".claude/rules/design-raw-size.md"]);
    const text = readFileSync(join(root, ".claude/rules/design-raw-size.md"), "utf8");
    expect(text).toMatch(/^---\npaths:\n {2}- "src\/a\/\*\*\/\*\.css"\n---\n/);
    expect(byId(root, "raw-size")?.written).toBe(true);
  });
  it("keeps to its own section of AGENTS.md, and replaces it rather than repeating", () => {
    const root = project({ ...repeated, "AGENTS.md": "# Mine\n\nKeep this.\n" });
    for (let i = 0; i < 2; i++) writeRules(buildProfile(root), candidates(root), ["raw-size"], "2026-01-01");
    const text = readFileSync(join(root, "AGENTS.md"), "utf8");
    expect(text).toContain("# Mine\n\nKeep this.");
    expect(text.match(/### Raw size/g)).toHaveLength(1);
  });
});
