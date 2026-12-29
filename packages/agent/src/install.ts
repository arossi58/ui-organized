import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Copies the agent into a project, and later updates or removes it.
 *
 * The files are meant to be committed and may be edited, so a lock file records
 * what was installed. That's how an update tells a file it may replace from one
 * the user has changed, and how uninstall leaves nothing behind but their edits.
 */

export type Target = "claude" | "agents";
export const TARGETS: Record<Target, { root: string; reads: string }> = {
  claude: { root: ".claude", reads: "Claude Code" },
  agents: { root: ".agents", reads: "Codex, Cursor, GitHub Copilot, Gemini CLI and others" },
};

/**
 * Assistants by the name people would type, and the folder each documents reading.
 * Checked against each vendor's docs in December 2026: most read `.agents/skills`.
 */
export const ASSISTANTS: Record<string, Target> = {
  codex: "agents", cursor: "agents", copilot: "agents", gemini: "agents", antigravity: "agents", opencode: "agents", windsurf: "agents", kiro: "agents", roo: "agents", kilo: "agents",
  amp: "agents", zed: "agents", droid: "agents", augment: "agents", warp: "agents", junie: "agents", goose: "agents",
  cline: "claude", continue: "claude",
};

/** Folders of assistants that read `.agents/skills` and not `.claude/skills`. */
export const AGENTS_ONLY = [".agents", ".codex", ".gemini", ".kiro", ".roo", ".zed", ".factory", ".junie"];

export type Status = "created" | "updated" | "unchanged" | "kept" | "conflict" | "removed";

export interface Change {
  path: string;
  status: Status;
  content?: string;
}

export interface Plan {
  target: Target;
  changes: Change[];
  lock: Lock;
}

interface Lock {
  version: string;
  /** Path → hash of the content as installed. */
  files: Record<string, string>;
}

const PAYLOAD = join(dirname(fileURLToPath(import.meta.url)), "payload");
const LOCK = "ui-designer.lock.json";

// Git may check files out with CRLF on Windows. That isn't an edit.
const hash = (text: string): string => createHash("sha256").update(text.replace(/\r\n/g, "\n")).digest("hex").slice(0, 16);

const listDir = (dir: string, prefix = ""): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listDir(join(dir, e.name), `${prefix}${e.name}/`) : [`${prefix}${e.name}`],
  );

/** The files for one target, with paths and commands written for where they'll live. */
export function render(target: Target, payload = PAYLOAD, home?: string): Map<string, string> {
  const { root } = TARGETS[target];
  const skills = `${root}/skills`;
  // Installed for every project, the skills are far from where the commands run.
  const at = home === undefined ? skills : `${home.replaceAll("\\", "/")}/${skills}`;
  const file = `${at}/ui-review/scripts/design.mjs`;
  const script = `node ${/\s/.test(file) ? `"${file}"` : file}`;
  const fill = (text: string): string => text.replaceAll("{{design}}", script).replaceAll("{{skills}}", at);
  const out = new Map<string, string>();

  for (const path of listDir(join(payload, "skills"))) {
    let text = readFileSync(join(payload, "skills", path), "utf8");
    if (path.endsWith("SKILL.md") && target === "claude" && text.includes("{{design}}")) {
      // Pre-approves what only reads the project. Writing a rule or a theme still
      // asks, and so does `look`, which opens whatever address it's given.
      const allowed = ["profile", "audit", "token", "contrast"].map((c) => `Bash({{design}} ${c}:*)`).concat("Bash({{design}} learn)");
      text = text.replace(/\n---\n/, `\nallowed-tools: ${allowed.join(", ")}\n---\n`);
    }
    out.set(`${skills}/${path}`, path.endsWith(".md") ? fill(text) : text);
  }

  const agent = readFileSync(join(payload, "agent/ui-designer.md"), "utf8");
  if (target === "claude") out.set(`${root}/agents/ui-designer.md`, fill(agent));
  // The open standard has skills but no agents, so the agent becomes the skill
  // that the others are reached from. `memory` means nothing there.
  else out.set(`${skills}/ui-designer/SKILL.md`, fill(agent.replace(/^memory: .*\n/m, "")));
  return out;
}

function readLock(cwd: string, target: Target): Lock | undefined {
  const path = join(cwd, TARGETS[target].root, LOCK);
  if (!existsSync(path)) return undefined;
  try {
    const lock = JSON.parse(readFileSync(path, "utf8")) as Lock;
    return typeof lock.files === "object" && lock.files !== null ? lock : undefined;
  } catch {
    return undefined;
  }
}

export function planInstall(cwd: string, target: Target, version: string, force: boolean, payload = PAYLOAD, global = false): Plan {
  const before = readLock(cwd, target);
  const files = render(target, payload, global ? cwd : undefined);
  const changes: Change[] = [];
  const lock: Lock = { version, files: {} };

  for (const [path, content] of files) {
    const full = join(cwd, path);
    const existing = existsSync(full) ? readFileSync(full, "utf8") : undefined;
    const installed = before?.files[path];
    const wanted = hash(content);
    lock.files[path] = wanted;
    if (existing === undefined) changes.push({ path, status: "created", content });
    else if (hash(existing) === wanted) changes.push({ path, status: "unchanged" });
    else if (force || installed === hash(existing)) changes.push({ path, status: "updated", content });
    else {
      // Edited since we wrote it, or never ours. Either way it isn't ours to replace.
      changes.push({ path, status: installed ? "kept" : "conflict" });
      if (installed) lock.files[path] = installed;
      else delete lock.files[path];
    }
  }
  // Shipped by an earlier version, and not any more.
  for (const [path, installed] of Object.entries(before?.files ?? {})) {
    if (files.has(path) || !safe(path, target) || !existsSync(join(cwd, path))) continue;
    if (hash(readFileSync(join(cwd, path), "utf8")) === installed) changes.push({ path, status: "removed" });
  }
  return { target, changes, lock };
}

/** A lock file is editable, so never let one point a delete outside our folders. */
const safe = (path: string, target: Target): boolean =>
  !path.includes("..") && [`${TARGETS[target].root}/skills/ui-`, `${TARGETS[target].root}/agents/ui-`].some((p) => path.startsWith(p));

export function commit(cwd: string, plan: Plan): void {
  for (const { path, status, content } of plan.changes) {
    const full = join(cwd, path);
    if (status === "removed") remove(cwd, path);
    else if (content !== undefined) {
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, content);
    }
  }
  const lock = join(cwd, TARGETS[plan.target].root, LOCK);
  mkdirSync(dirname(lock), { recursive: true });
  writeFileSync(lock, `${JSON.stringify(plan.lock, null, 2)}\n`);
}

/** Deletes a file, then any folder that leaves empty. */
function remove(cwd: string, path: string): void {
  rmSync(join(cwd, path), { force: true });
  for (let dir = dirname(path); dir !== "." && dir.split("/").length > 1; dir = dirname(dir)) {
    if (!existsSync(join(cwd, dir)) || readdirSync(join(cwd, dir)).length) return;
    rmdirSync(join(cwd, dir));
  }
}

export function planUninstall(cwd: string, target: Target): Change[] | undefined {
  const lock = readLock(cwd, target);
  if (!lock) return undefined;
  return Object.entries(lock.files)
    .filter(([path]) => safe(path, target) && existsSync(join(cwd, path)))
    .map(([path, installed]) => ({ path, status: hash(readFileSync(join(cwd, path), "utf8")) === installed ? "removed" : "kept" }));
}

export function uninstall(cwd: string, target: Target, changes: Change[]): void {
  for (const { path, status } of changes) if (status === "removed") remove(cwd, path);
  rmSync(join(cwd, TARGETS[target].root, LOCK), { force: true });
}
