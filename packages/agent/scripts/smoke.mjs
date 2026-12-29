#!/usr/bin/env node
/**
 * Release gate: does the packed tarball work the way someone installs it?
 *
 * Packs this package and the CLI it depends on, installs both into an empty
 * project, and runs the bin through npm's symlink. Then it does what the agent
 * does: runs the *installed copy* of design.mjs with plain `node`, in a project
 * whose package.json isn't `"type": "module"`.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const pkgRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const work = mkdtempSync(join(tmpdir(), "ui-agent-smoke-"));
const app = join(work, "app");
let failures = 0;
const check = (name, ok, detail = "") => {
  process.stdout.write(`  ${ok ? "✓" : "✗"} ${name}${detail && !ok ? `\n${detail}` : ""}\n`);
  if (!ok) failures++;
};
const attempt = (file, args, cwd = app) => {
  try {
    return { code: 0, out: execFileSync(file, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }) };
  } catch (error) {
    return { code: error.status ?? 1, out: `${error.stdout ?? ""}${error.stderr ?? ""}` };
  }
};

try {
  for (const dir of [join(pkgRoot, "../cli"), pkgRoot]) execFileSync("pnpm", ["pack", "--pack-destination", work], { cwd: dir, stdio: "ignore" });
  const tarballs = readdirSync(work).filter((f) => f.endsWith(".tgz")).map((f) => join(work, f));
  check("packs both tarballs", tarballs.length === 2);

  mkdirSync(join(app, "src"), { recursive: true });
  // No `type`, so a script relying on it would fail here.
  writeFileSync(join(app, "package.json"), JSON.stringify({ name: "app", private: true }));
  writeFileSync(join(app, "src/theme.css"), ":root { --color-text: #111; --color-surface: #fff; } [data-theme=dark] { --color-text: #eee; --color-surface: #000; }");
  writeFileSync(join(app, "src/Row.jsx"), `export const Row = () => <div onClick={open} style={{ color: "#111111" }}>Open</div>;`);
  execFileSync("npm", ["install", "--no-audit", "--no-fund", "--ignore-scripts", ...tarballs], { cwd: app, stdio: "ignore" });

  const bin = join(app, "node_modules/.bin/ui-organized-agent");
  const version = attempt(bin, ["--version"]);
  check("the bin runs through npm's symlink", /^\d+\.\d+\.\d+/.test(version.out), version.out);

  const dry = attempt(bin, ["install", "--check"]);
  check("--check writes nothing", dry.code === 0 && !existsSync(join(app, ".claude")), dry.out);

  const installed = attempt(bin, ["install", "--target", "claude,agents"]);
  check("installs", installed.code === 0 && /created/.test(installed.out), installed.out);
  check("sets up no MCP server without UI Organized", !existsSync(join(app, ".mcp.json")));
  for (const path of [".claude/agents/ui-designer.md", ".agents/skills/ui-designer/SKILL.md", ".claude/skills/ui-components/references/ui-organized-index.md"]) check(`writes ${path}`, existsSync(join(app, path)));

  // Every command and path in the installed text is real.
  const files = (dir) => readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".md")).map((f) => readFileSync(join(dir, f), "utf8"));
  const text = [...files(join(app, ".claude")), ...files(join(app, ".agents"))].join("\n");
  check("leaves no placeholder unfilled", !/\{\{(design|skills)\}\}/.test(text));

  for (const root of [".claude", ".agents"]) {
    const script = `${root}/skills/ui-review/scripts/design.mjs`;
    const profile = attempt("node", [script, "profile"]);
    check(`${root}: the script profiles the project`, profile.code === 0 && /Modes:\s+default, dark/.test(profile.out), profile.out);
    const audit = attempt("node", [script, "audit", "--fail-on", "high"]);
    check(`${root}: it finds the seeded problems and fails the build`, audit.code === 1 && /clickable-element/.test(audit.out) && /--color-text/.test(audit.out), audit.out);
  }
  const contrast = attempt("node", [".claude/skills/ui-review/scripts/design.mjs", "contrast", "--color-text", "--color-surface"]);
  check("contrast answers for each mode", /default: 18\.8\d:1 AAA\ndark: 18\.\d+:1 AAA/.test(contrast.out), contrast.out);

  // The parts that load something beside the script: the Theme Builder bundle, and a browser.
  const design = ".claude/skills/ui-review/scripts/design.mjs";
  const theme = attempt("node", [design, "theme", "--brand", "#7a4a21", "--format", "css"]);
  check("theme prints both modes", theme.code === 0 && /--color-primary: #7a4a21/.test(theme.out) && /data-theme="dark"/.test(theme.out), theme.out);
  for (const [how, file, args] of [["the installed script", "node", [design]], ["the bin", bin, []]]) {
    const out = how.includes("bin") ? "theme-b" : "theme-a";
    const uio = attempt(file, [...args, "theme", "--brand", "#7a4a21", "--body", "Public Sans", "--format", "uio", "--out", out]);
    const written = existsSync(join(app, out)) ? readdirSync(join(app, out)).sort().join() : "";
    check(`${how} writes a UI Organized theme`, uio.code === 0 && written === "README.md,fonts.ts,icons.ts,theme.css,theme.json", uio.out);
  }
  const applied = attempt(join(app, "node_modules/.bin/uiorg"), ["theme", "theme-a", "--check"]);
  // No library is installed here, so the CLI stops there: it must not be the bundle it objects to.
  check("the CLI recognises that theme", !/isn't a|not a theme|no theme\.json|invalid/i.test(applied.out), applied.out);
  writeFileSync(join(app, "page.html"), `<!doctype html><html lang="en"><title>T</title><meta name="viewport" content="width=device-width"><main><h1>T</h1><p style="color:#bbb">Pale</p></main></html>`);
  if (process.getuid?.() === 0) process.env.UI_DESIGNER_NO_SANDBOX = "1";
  const look = attempt("node", [design, "look", "page.html", "--shots", "shots"]);
  if (/No Chrome/.test(look.out) && !process.env.CI) process.stdout.write("  - look: no browser here, skipped\n");
  else check("look opens a page in a browser", look.code === 0 && /text-contrast ×1/.test(look.out) && readdirSync(join(app, "shots")).length >= 2, look.out);

  // Offline on purpose: `pnpm guide:live` is what asks the real sites.
  const guide = attempt("node", [design, "guide", "ios", "zebra"]);
  check("guide lists the pages it can open", guide.code === 2 && /tab-bars, action-sheets/.test(guide.out), guide.out);

  const again = attempt(bin, ["install"]);
  check("a second install changes nothing", /unchanged/.test(again.out) && !/created|updated/.test(again.out), again.out);
  const gone = attempt(bin, ["uninstall", "--target", "claude,agents"]);
  check("uninstalls completely", gone.code === 0 && !existsSync(join(app, ".claude/skills")) && !existsSync(join(app, ".agents/skills")), gone.out);
} finally {
  rmSync(work, { recursive: true, force: true });
}
process.stdout.write(failures ? `\n✗ ${failures} failed\n` : "\n✓ @ui-organized/agent works as installed\n");
process.exitCode = failures ? 1 : 0;
