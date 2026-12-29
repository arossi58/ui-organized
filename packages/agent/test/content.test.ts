/**
 * The agent's own promises: small, valid, and never pointing at something that
 * isn't there. Skill text has no compiler, so this is it.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { findTopic, pages } from "../src/guide/guide.js";
import { RULE, RULES } from "../src/scan/rules.js";

const root = join(import.meta.dirname, "..");
const read = (path: string): string => readFileSync(join(root, path), "utf8");
const skills = readdirSync(join(root, "skills")).sort();
const agent = read("agent/ui-designer.md");
const references = skills.flatMap((s) => {
  const dir = join("skills", s, "references");
  return existsSync(join(root, dir)) ? readdirSync(join(root, dir)).map((f) => join(dir, f)) : [];
});
const all = ["agent/ui-designer.md", ...skills.map((s) => `skills/${s}/SKILL.md`), ...references];
const field = (text: string, name: string): string => new RegExp(`^${name}: (.*)$`, "m").exec(text)?.[1] ?? "";
/** Roughly: English prose and markdown run about four characters a token. */
const tokens = (text: string): number => Math.round(text.length / 4);

describe("skills", () => {
  it.each(skills)("%s follows the Agent Skills standard", (name) => {
    const text = read(`skills/${name}/SKILL.md`);
    expect(text.startsWith("---\n")).toBe(true);
    expect(field(text, "name")).toBe(name);
    expect(name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(field(text, "description").length).toBeGreaterThan(40);
    // `: ` inside an unquoted value ends it in YAML, and the skill won't load.
    expect(field(text, "description")).not.toMatch(/: |\s#/);
  });
  it("cost little until used: every description together", () => {
    expect(tokens(skills.map((s) => field(read(`skills/${s}/SKILL.md`), "description")).join("\n"))).toBeLessThan(900);
  });
  it.each(all.filter((p) => p !== "agent/ui-designer.md"))("%s is small enough to load whole", (path) => {
    expect(tokens(read(path))).toBeLessThan(1500);
  });
  it.each(["ios", "android"] as const)("every %s guideline page named in the references can be opened", (platform) => {
    const named = new Set<string>();
    for (const path of references.filter((r) => new RegExp(`/${platform}(-\\w+)?\\.md$`).test(r))) {
      const text = read(path);
      // `## Alerts (alerts)` on Apple's, `(buttons)` in backticks and in headings on Android's.
      for (const m of text.matchAll(platform === "ios" ? /^## .*$|\. \(([a-z-]+)\)$/gm : /^## .*$|`\(([^)`]+)\)`/gm))
        for (const group of m[0].matchAll(/\(([a-z0-9-]+(?:, [a-z0-9-]+)*)\)/g)) for (const name of group[1]!.split(", ")) named.add(name);
    }
    expect(named.size).toBeGreaterThan(30);
    expect([...named].filter((name) => findTopic(platform, name) !== name)).toEqual([]);
    for (const name of named) expect(pages(platform, name).length).toBeGreaterThan(0);
  });
  it("the agent's prompt stays short, since every task pays for it", () => {
    expect(tokens(agent)).toBeLessThan(1500);
  });
});

describe("references", () => {
  it.each(all)("%s links only to files that exist", (path) => {
    for (const [, target] of read(path).matchAll(/\]\((?!https?:)([^)#]+)\)/g)) expect(existsSync(join(root, dirname(path), target!)), target).toBe(true);
    for (const [, target] of read(path).matchAll(/\{\{skills\}\}\/([\w./-]+)/g)) {
      // Built by scripts/build-payload.ts.
      if (target!.endsWith("ui-organized-index.md")) continue;
      expect(existsSync(join(root, "skills", target!)), target).toBe(true);
    }
  });
  it("every reference file is linked from somewhere", () => {
    const text = all.map(read).join("\n");
    for (const path of references) expect(text.includes(path.split("/").at(-1)!), path).toBe(true);
  });
  it("names only skills and rules that exist, and the agent routes to every skill", () => {
    for (const path of all) {
      for (const [, name] of read(path).matchAll(/`(ui-(?!designer|organized)[a-z-]+)`/g)) expect(skills, `${path}: ${name}`).toContain(name);
      for (const [, ids] of read(path).matchAll(/--(?:rule|write) ([a-z][a-z-]*(?:,[a-z-]+)*)/g)) for (const id of ids!.split(",")) expect(RULE.has(id), `${path}: ${id}`).toBe(true);
    }
    for (const name of skills) expect(agent).toContain(`\`${name}\``);
    for (const rule of RULES) expect(skills).toContain(rule.skill);
  });
  it("uses no em dashes in its guidance", () => {
    for (const path of all) expect(read(path), path).not.toContain("—");
  });
});
