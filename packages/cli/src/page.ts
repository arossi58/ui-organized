import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Framework, Project } from "./project.js";

/**
 * The HTML page a theme's head belongs in, and the part of it we may write.
 *
 * The CLI used to stop at printing the font links and the `data-theme` pin,
 * because a project's document head isn't ours to edit. A page can say
 * otherwise: two marker comments in its `<head>` hand the lines between them,
 * and the mode attributes on `<html>`, to `uiorg theme sync`. The starters ship
 * with them, so pasting a new theme into `src/theme/` needs no other edit; any
 * project can add them.
 *
 *     <head>
 *       <!-- uiorg:head -->
 *       <!-- /uiorg:head -->
 *     </head>
 */

export const HEAD_START = "<!-- uiorg:head -->";
export const HEAD_END = "<!-- /uiorg:head -->";

/**
 * The HTML page the root element is in: the Angular CLI's `src/index.html`,
 * SvelteKit's `src/app.html`, otherwise Vite's `index.html` at the root.
 */
export function pageFile(project: Project, framework: Framework): string {
  const candidates = pageCandidates(project, framework);
  const found = candidates.find((file) => existsSync(join(project.root, file)));
  return found ?? candidates[0]!;
}

function pageCandidates(project: Project, framework: Framework): string[] {
  return framework === "angular" && project.angularJson
    ? ["src/index.html"]
    : project.dependencies["@sveltejs/kit"]
      ? ["src/app.html"]
      : ["index.html", "src/index.html", "public/index.html"];
}

/** The page, when it carries the markers: its path relative to the root, and its text. */
export interface MarkedPage {
  file: string;
  path: string;
  html: string;
}

/** The project's page, if it has opted in with both markers. */
export function markedPage(project: Project, framework: Framework): MarkedPage | undefined {
  const file = pageFile(project, framework);
  const path = join(project.root, file);
  let html: string;
  try {
    html = readFileSync(path, "utf8");
  } catch {
    return undefined;
  }
  return hasMarkers(html) ? { file, path, html } : undefined;
}

export function hasMarkers(html: string): boolean {
  const start = html.indexOf(HEAD_START);
  return start !== -1 && html.indexOf(HEAD_END, start) !== -1;
}

/**
 * Replace what's between the markers with `lines`, indented as the opening
 * marker is. Deterministic, so a second run with the same lines changes nothing.
 */
export function writeRegion(html: string, lines: readonly string[]): string {
  const start = html.indexOf(HEAD_START);
  const end = html.indexOf(HEAD_END, start);
  if (start === -1 || end === -1) throw new Error("The page has no uiorg:head markers.");
  const lineStart = html.lastIndexOf("\n", start) + 1;
  const indent = /^[ \t]*/.exec(html.slice(lineStart, start))?.[0] ?? "";
  const body = lines.map((line) => `${indent}${line}\n`).join("");
  return `${html.slice(0, start)}${HEAD_START}\n${body}${indent}${html.slice(end)}`;
}

/**
 * Set some attributes on the `<html>` element and remove others, leaving the
 * rest (`lang`, a class) alone. Set attributes go last, in the order given, so
 * a second run with the same values changes nothing.
 */
export function setHtmlAttributes(
  html: string,
  set: ReadonlyArray<readonly [string, string]>,
  remove: readonly string[] = [],
): string {
  const tag = /<html\b([^>]*)>/i.exec(html);
  if (!tag) return html;
  let attrs = tag[1]!;
  for (const name of [...remove, ...set.map(([n]) => n)]) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    attrs = attrs.replace(
      new RegExp(`\\s+${escaped}(?:\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s"'>]+))?(?=[\\s/>]|$)`, "gi"),
      "",
    );
  }
  attrs += set.map(([name, value]) => ` ${name}="${value}"`).join("");
  return `${html.slice(0, tag.index)}<html${attrs}>${html.slice(tag.index + tag[0].length)}`;
}

/** The value of one attribute on `<html>`, for reporting. */
export function htmlAttribute(html: string, name: string): string | undefined {
  const tag = /<html\b([^>]*)>/i.exec(html)?.[1] ?? "";
  return new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i")
    .exec(tag)
    ?.slice(2)
    .find((v) => v !== undefined);
}
