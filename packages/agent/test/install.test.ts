import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ASSISTANTS, commit, planInstall, planUninstall, render, TARGETS, uninstall, type Target } from "../src/install.js";
import { project } from "./helpers.js";

const payload = (extra: Record<string, string> = {}): string =>
  project({
    "agent/ui-designer.md": "---\nname: ui-designer\ndescription: x\nmemory: project\n---\nRun `{{design}} profile`. See {{skills}}/ui-a/SKILL.md\n",
    "skills/ui-a/SKILL.md": "---\nname: ui-a\ndescription: y\n---\n{{design}} audit\n",
    "skills/ui-review/scripts/design.mjs": 'console.log("{{design}}")\n',
    ...extra,
  });
const install = (cwd: string, from: string, force = false, target: Target = "claude") => {
  const plan = planInstall(cwd, target, "1.0.0", force, from);
  commit(cwd, plan);
  return Object.fromEntries(plan.changes.map((c) => [c.path, c.status]));
};
const A = ".claude/skills/ui-a/SKILL.md";

describe("render", () => {
  it("writes commands for where the files will live, and never touches the script", () => {
    const files = render("claude", payload());
    expect(files.get(".claude/agents/ui-designer.md")).toContain("node .claude/skills/ui-review/scripts/design.mjs profile");
    expect(files.get(".claude/skills/ui-review/scripts/design.mjs")).toContain("{{design}}");
  });
  it("pre-approves reading but not writing rules", () => {
    const allowed = /^allowed-tools: (.*)$/m.exec(render("claude", payload()).get(A)!)![1]!;
    expect(allowed).toContain("design.mjs audit:*)");
    expect(allowed).toContain("design.mjs learn)");
    expect(allowed).not.toMatch(/learn:|--write|look|theme/);
  });
  it("makes the agent a skill where there are no agents", () => {
    const files = render("agents", payload());
    expect(files.get(".agents/skills/ui-designer/SKILL.md")).not.toContain("memory:");
    expect([...files.keys()].every((p) => p.startsWith(".agents/skills/"))).toBe(true);
    expect(files.get(".agents/skills/ui-a/SKILL.md")).not.toContain("allowed-tools");
  });
});

describe("install --global", () => {
  it("writes commands that work from any project", () => {
    const files = render("claude", payload(), "/Users/vinny");
    expect(files.get(A)).toContain("\nnode /Users/vinny/.claude/skills/ui-review/scripts/design.mjs audit");
    expect([...files.keys()].every((p) => p.startsWith(".claude/"))).toBe(true);
    expect(render("claude", payload(), "C:\\Users\\Vinny Rossi").get(A)).toContain('node "C:/Users/Vinny Rossi/.claude/skills/ui-review/scripts/design.mjs" audit');
  });
  it("sends every named assistant to a folder we write", () => {
    for (const target of Object.values(ASSISTANTS)) expect(TARGETS[target]).toBeDefined();
  });
});

describe("install", () => {
  it("does nothing the second time", () => {
    const [cwd, from] = [project({ "package.json": {} }), payload()];
    expect(new Set(Object.values(install(cwd, from)))).toEqual(new Set(["created"]));
    expect(new Set(Object.values(install(cwd, from)))).toEqual(new Set(["unchanged"]));
  });
  it("updates its own files, keeps edited ones, and removes ones it no longer ships", () => {
    const cwd = project({ "package.json": {} });
    install(cwd, payload({ "skills/ui-old/SKILL.md": "old\n", "skills/ui-b/SKILL.md": "one\n" }));
    writeFileSync(join(cwd, A), "mine\n");
    const next = payload({ "skills/ui-b/SKILL.md": "two\n" });
    expect(install(cwd, next)).toMatchObject({ [A]: "kept", ".claude/skills/ui-b/SKILL.md": "updated", ".claude/skills/ui-old/SKILL.md": "removed" });
    expect(readFileSync(join(cwd, A), "utf8")).toBe("mine\n");
    expect(existsSync(join(cwd, ".claude/skills/ui-old"))).toBe(false);
    // Still known to be edited on the run after that.
    expect(install(cwd, next)[A]).toBe("kept");
    expect(install(cwd, next, true)[A]).toBe("updated");
  });
  it("doesn't take a Windows checkout's line endings for an edit", () => {
    const [cwd, from] = [project({ "package.json": {} }), payload()];
    install(cwd, from);
    writeFileSync(join(cwd, A), readFileSync(join(cwd, A), "utf8").replace(/\n/g, "\r\n"));
    expect(install(cwd, from)[A]).toBe("unchanged");
  });
  it("reports a file of the same name that it didn't write", () => {
    expect(install(project({ [A]: "someone else's\n" }), payload())[A]).toBe("conflict");
  });
});

describe("uninstall", () => {
  it("removes what it wrote, keeps edits, and leaves other files alone", () => {
    const cwd = project({ ".claude/settings.json": "{}", ".claude/agents/mine.md": "x" });
    install(cwd, payload());
    writeFileSync(join(cwd, A), "mine\n");
    uninstall(cwd, "claude", planUninstall(cwd, "claude")!);
    expect([A, ".claude/agents/mine.md", ".claude/settings.json"].map((p) => existsSync(join(cwd, p)))).toEqual([true, true, true]);
    expect(existsSync(join(cwd, ".claude/agents/ui-designer.md"))).toBe(false);
    expect(planUninstall(cwd, "claude")).toBeUndefined();
  });
  it("won't follow a tampered lock file outside its folders", () => {
    const cwd = project({ "src/app.ts": "x", ".claude/ui-designer.lock.json": { version: "1", files: { "src/app.ts": "2d711642b726b044", ".claude/skills/ui-a/../../../src/app.ts": "2d711642b726b044" } } });
    expect(planUninstall(cwd, "claude")).toEqual([]);
  });
});
