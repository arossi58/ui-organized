import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { lineIndex, stripComments } from "./text.js";

export interface SourceFile {
  /** Relative to the project root, with forward slashes. */
  path: string;
  ext: string;
  /** As written: needed for ignore comments and excerpts. */
  raw: string;
  /** Comments blanked out, offsets unchanged. */
  text: string;
  line: (offset: number) => number;
}

export const STYLE = new Set([".css", ".scss", ".less", ".pcss"]);
export const MARKUP = new Set([".tsx", ".jsx", ".vue", ".svelte", ".html", ".astro", ".js", ".ts"]);
export const NATIVE = new Set([".swift", ".kt", ".dart", ".xml"]);
/** Of all the XML in a project, only what Android draws or reads its window settings from. */
const ANDROID_XML = /(^|\/)AndroidManifest\.xml$|(^|\/)res\/(?:layout|values|menu)[\w-]*\/[\w.-]+\.xml$/;

const SKIP_DIR = /(^|\/)(node_modules|\.git|dist|build|out|coverage|\.next|\.nuxt|\.svelte-kit|\.angular|\.turbo|vendor|Pods|\.claude|\.agents|storybook-static|public\/build|__snapshots__)(\/|$)/;
const SKIP_FILE = /(\.min\.\w+|\.d\.ts|\.(test|spec|stories|story|cy|e2e)\.\w+|\.generated\.\w+|\.config\.\w+)$|(^|\/)(__tests__|__mocks__|__fixtures__|test|tests|e2e|fixtures)\//;
const MAX_BYTES = 400_000;

const posix = (path: string): string => path.split(sep).join("/");

function walk(root: string, dir = root, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    const rel = posix(relative(root, path));
    if (SKIP_DIR.test(rel)) continue;
    if (entry.isDirectory()) walk(root, path, out);
    else if (entry.isFile()) out.push(rel);
  }
  return out;
}

const git = (root: string, args: string[]): string[] | undefined => {
  const run = spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return run.status === 0 ? run.stdout.split("\0").filter(Boolean) : undefined;
};

/**
 * Every file in the project, as git sees it: that honours .gitignore, so build
 * output and vendored copies stay out. Outside a repository, a plain walk.
 */
export function listFiles(root: string): string[] {
  const tracked = git(root, ["ls-files", "-z", "--cached", "--others", "--exclude-standard"]);
  const files = tracked?.length ? [...new Set(tracked)] : walk(root);
  return files.filter((path) => !SKIP_DIR.test(path)).sort();
}

/** Files changed against the default branch, plus anything uncommitted. */
export function changedFiles(root: string): string[] {
  const base = ["origin/HEAD", "origin/main", "origin/master", "main", "master"]
    .map((ref) => git(root, ["merge-base", "HEAD", ref])?.[0]?.trim())
    .find(Boolean);
  // --relative: a project in a subfolder of its repository gets its own paths.
  const diff = git(root, ["diff", "--name-only", "--relative", "-z", "--diff-filter=d", base ?? "HEAD"]) ?? [];
  const untracked = git(root, ["ls-files", "-z", "--others", "--exclude-standard"]) ?? [];
  return [...new Set([...diff, ...untracked])];
}

export const isSource = (path: string): boolean => {
  const ext = extname(path);
  if (ext === ".xml") return ANDROID_XML.test(path) && !SKIP_FILE.test(path);
  return (STYLE.has(ext) || MARKUP.has(ext) || NATIVE.has(ext)) && !SKIP_FILE.test(path);
};

export function loadFile(root: string, path: string): SourceFile | undefined {
  const full = join(root, path);
  if (!existsSync(full) || statSync(full).size > MAX_BYTES) return undefined;
  const raw = readFileSync(full, "utf8");
  // Minified or generated: nobody edits it, so nothing in it can be fixed there.
  if (raw.length > 5000 && raw.length / (raw.split("\n").length || 1) > 400) return undefined;
  const ext = extname(path);
  return { path, ext, raw, text: stripComments(raw, ext), line: lineIndex(raw) };
}

export function readJson<T>(path: string): T | undefined {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as T;
  } catch {
    return undefined;
  }
}
