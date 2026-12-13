import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";

/**
 * Turns a starter template (`templates/<framework>` in the repo, copied into
 * the CLI's `dist/templates/` when it is built) into a project.
 *
 * The repo copy has every extra switched on, so CI builds the superset. Each
 * extra lives in its own files, and the lines that reach it from shared files
 * are wrapped in markers:
 *
 *     // uiorg:with table              (TS and JS)
 *     {/* uiorg:with table *\/}         (JSX children)
 *     <!-- uiorg:with table -->        (HTML, Svelte and Vue markup, Markdown)
 *     /* uiorg:with table *\/          (CSS)
 *     …
 *     // uiorg:end                     (and the same three variants)
 *
 * `uiorg:with table,charts` keeps a block when either is asked for. A marker
 * sits alone on its line, and the markers themselves never reach the project.
 *
 * What a block can't carry (the extra's own files, its packages, and Angular's
 * `angular.json` entries) is listed in the template's `template.json`.
 */

export interface TemplateExtra {
  /** One line, for `--help` and prompts. */
  description: string;
  /** Packages to drop from package.json when the extra is left out. */
  dependencies?: string[];
  /** Files or folders, relative to the template, to leave out with it. */
  files?: string[];
  /** angular.json build options to drop with it. */
  angular?: { styles?: string[]; allowedCommonJsDependencies?: string[] };
}

export interface TemplateManifest {
  framework: string;
  extras: Record<string, TemplateExtra>;
}

export interface RenderOptions {
  /** Extras to keep. Everything else in template.json is left out. */
  with?: readonly string[];
  /** The project's package.json `name`. */
  name?: string;
  /**
   * Replaces each `workspace:` specifier, keyed by package name. A package
   * left out stays `workspace:`, so a render with no map is still buildable
   * inside the monorepo.
   */
  versions?: Readonly<Record<string, string>>;
}

export class TemplateError extends Error {}

export const MANIFEST = "template.json";

/** Never part of a project: build output, installs, and the monorepo's own bookkeeping. */
const SKIP_DIRS = new Set(["node_modules", "dist", ".angular", ".turbo", ".variants", "out-tsc"]);
const SKIP_ROOT_FILES = new Set([MANIFEST, "CHANGELOG.md"]);
/** What a folder can hold and still count as empty: a fresh `git init`, Finder's litter. */
const IGNORABLE = new Set([".git", ".DS_Store"]);

/** Files whose markers are stripped. Anything else is copied byte for byte. */
const TEXT = /\.(?:[cm]?[jt]sx?|svelte|vue|html|css|json|md)$|(?:^|\/)_gitignore$/;

/** npm drops `.gitignore` from tarballs, so templates carry it as `_gitignore`. */
function outputName(rel: string): string {
  return rel.replace(/(^|\/)_gitignore$/, "$1.gitignore");
}

const OPEN = String.raw`(?:\/\/|<!--|\{\/\*|\/\*)`;
const CLOSE = String.raw`(?:-->|\*\/\}|\*\/)?`;
const START = new RegExp(
  String.raw`^\s*${OPEN}\s*uiorg:with\s+([\w-]+(?:\s*,\s*[\w-]+)*)\s*${CLOSE}\s*$`,
);
const END = new RegExp(String.raw`^\s*${OPEN}\s*uiorg:end\s*${CLOSE}\s*$`);
const ANY = /uiorg:(?:with|end)\b/;

/**
 * Removes the blocks for extras not in `keep`, and every marker line.
 *
 * `known` is every extra the template declares: a marker naming anything else
 * is a typo that would otherwise strip silently, so it throws, as do unclosed
 * and stray markers. Where a dropped block leaves two blank lines, or a blank
 * line before a closing line, one goes with it.
 */
export function stripBlocks(
  source: string,
  keep: ReadonlySet<string>,
  known: ReadonlySet<string>,
  file = "<source>",
): string {
  const lines = source.split("\n");
  const out: string[] = [];
  /** One entry per open block: whether its contents are kept. */
  const stack: { kept: boolean; line: number }[] = [];
  const kept = () => stack.every((block) => block.kept);
  let skipBlank = false;

  for (const [index, line] of lines.entries()) {
    const at = `${file}:${index + 1}`;
    const start = START.exec(line);
    if (start) {
      const names = start[1]!.split(",").map((name) => name.trim());
      for (const name of names) {
        if (!known.has(name)) {
          throw new TemplateError(
            `${at}: uiorg:with names "${name}", which template.json doesn't declare`,
          );
        }
      }
      stack.push({ kept: names.some((name) => keep.has(name)), line: index + 1 });
      continue;
    }
    if (END.test(line)) {
      const block = stack.pop();
      if (!block) throw new TemplateError(`${at}: uiorg:end without a uiorg:with`);
      if (!block.kept && kept()) {
        // The block is gone. Tidy the blank lines around where it was.
        const next = lines[index + 1];
        const blankBefore = out.length > 0 && out[out.length - 1]!.trim() === "";
        if (blankBefore && next !== undefined && next.trim() === "") skipBlank = true;
        else if (blankBefore && next !== undefined && next.trim() !== "" && closes(next)) out.pop();
      }
      continue;
    }
    if (ANY.test(line)) {
      throw new TemplateError(`${at}: a uiorg marker must sit alone on its line`);
    }
    if (!kept()) continue;
    if (skipBlank) {
      skipBlank = false;
      if (line.trim() === "") continue;
    }
    out.push(line);
  }

  const open = stack.pop();
  if (open) throw new TemplateError(`${file}:${open.line}: uiorg:with is never closed`);
  return out.join("\n");
}

/** A line that ends an enclosing element or block, so a blank line before it is stray. */
function closes(line: string): boolean {
  return /^\s*(?:<\/|[}\])]|\{\/(?:if|each|snippet)\b)/.test(line);
}

export function readManifest(templateDir: string): TemplateManifest {
  const path = join(templateDir, MANIFEST);
  if (!existsSync(path)) throw new TemplateError(`${path} doesn't exist`);
  const manifest = JSON.parse(readFileSync(path, "utf8")) as TemplateManifest;
  if (typeof manifest.framework !== "string" || typeof manifest.extras !== "object") {
    throw new TemplateError(`${path} needs "framework" and "extras"`);
  }
  return manifest;
}

function walk(root: string, dir = root, found: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(root, path, found);
    } else if (entry.isFile()) {
      found.push(relative(root, path).split(sep).join("/"));
    }
  }
  return found.sort();
}

function within(rel: string, prefix: string): boolean {
  const clean = prefix.replace(/\/+$/, "");
  return rel === clean || rel.startsWith(`${clean}/`);
}

type Json = Record<string, unknown>;

function rewritePackageJson(
  source: string,
  dropped: TemplateExtra[],
  options: RenderOptions,
): string {
  const pkg = JSON.parse(source) as Json;
  if (options.name) pkg.name = options.name;
  const drop = new Set(dropped.flatMap((extra) => extra.dependencies ?? []));
  for (const field of ["dependencies", "devDependencies"] as const) {
    const deps = pkg[field] as Record<string, string> | undefined;
    if (!deps) continue;
    for (const name of Object.keys(deps)) {
      if (drop.has(name)) {
        delete deps[name];
        continue;
      }
      const version = options.versions?.[name];
      if (deps[name]!.startsWith("workspace:") && version) deps[name] = version;
    }
  }
  return `${JSON.stringify(pkg, null, 2)}\n`;
}

/**
 * Drops the left-out extras' entries and, given a name, renames the project to
 * it the way `ng new` names one, so `ng build` writes to `dist/<name>/`.
 */
function rewriteAngularJson(source: string, dropped: TemplateExtra[], name?: string): string {
  const styles = new Set(dropped.flatMap((extra) => extra.angular?.styles ?? []));
  const commonJs = new Set(
    dropped.flatMap((extra) => extra.angular?.allowedCommonJsDependencies ?? []),
  );
  const project = name?.replace(/^@[^/]+\//, "");
  if (styles.size === 0 && commonJs.size === 0 && !project) return source;
  let config = JSON.parse(source) as Json;
  if (project) {
    const [from] = Object.keys((config.projects ?? {}) as Json);
    if (from && from !== project) {
      // Every reference is a quoted "<project>:<target>" string, or the key.
      config = JSON.parse(
        JSON.stringify(config)
          .replaceAll(`"${from}":`, `"${project}":`)
          .replaceAll(`"${from}:`, `"${project}:`),
      ) as Json;
    }
  }
  const projects = (config.projects ?? {}) as Record<string, Json>;
  for (const project of Object.values(projects)) {
    const architect = (project.architect ?? {}) as Record<string, Json>;
    const options = architect.build?.options as Json | undefined;
    if (!options) continue;
    if (Array.isArray(options.styles)) {
      options.styles = options.styles.filter((entry) => !styles.has(String(entry)));
    }
    if (Array.isArray(options.allowedCommonJsDependencies)) {
      const left = options.allowedCommonJsDependencies.filter(
        (entry) => !commonJs.has(String(entry)),
      );
      if (left.length) options.allowedCommonJsDependencies = left;
      else delete options.allowedCommonJsDependencies;
    }
  }
  return `${JSON.stringify(config, null, 2)}\n`;
}

/**
 * Writes the template at `templateDir` into `dest` with the chosen extras, and
 * returns the files written, relative to `dest`. `dest` must be empty or
 * absent: this never merges into an existing project.
 */
export function renderTemplate(
  templateDir: string,
  dest: string,
  options: RenderOptions = {},
): string[] {
  const manifest = readManifest(templateDir);
  const known = new Set(Object.keys(manifest.extras));
  const keep = new Set(options.with ?? []);
  for (const name of keep) {
    if (!known.has(name)) {
      const offered = [...known].join(", ") || "none";
      throw new TemplateError(
        `The ${manifest.framework} starter has no "${name}" extra (it has: ${offered})`,
      );
    }
  }
  if (
    existsSync(dest) &&
    (!statSync(dest).isDirectory() || readdirSync(dest).some((entry) => !IGNORABLE.has(entry)))
  ) {
    throw new TemplateError(`${dest} isn't empty`);
  }

  const dropped = Object.entries(manifest.extras)
    .filter(([name]) => !keep.has(name))
    .map(([, extra]) => extra);
  const droppedFiles = dropped.flatMap((extra) => extra.files ?? []);

  const written: string[] = [];
  for (const rel of walk(templateDir)) {
    if (SKIP_ROOT_FILES.has(rel)) continue;
    if (droppedFiles.some((prefix) => within(rel, prefix))) continue;

    const target = outputName(rel);
    const from = join(templateDir, rel);
    const to = join(dest, target);
    mkdirSync(dirname(to), { recursive: true });

    if (!TEXT.test(rel)) {
      writeFileSync(to, readFileSync(from));
    } else {
      let text = stripBlocks(readFileSync(from, "utf8"), keep, known, rel);
      if (rel === "package.json") text = rewritePackageJson(text, dropped, options);
      else if (rel === "angular.json") text = rewriteAngularJson(text, dropped, options.name);
      writeFileSync(to, text);
    }
    written.push(target);
  }
  return written;
}
