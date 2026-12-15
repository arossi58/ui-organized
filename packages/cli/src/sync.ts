import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  COLOR_GROUP_ID,
  attributeFor,
  canonicalGroups,
  fontLinkTags,
  type ThemeModel,
} from "@ui-organized/tokens/theme-document";
import { codeDirFor } from "./apply.js";
import {
  FONTS_TS,
  ICONS_TS,
  THEME_CSS,
  THEME_JSON,
  parseFonts,
  readDefaultMode,
  readIconSettings,
  type Bundle,
} from "./bundle.js";
import {
  checkCascade,
  checkChartTokens,
  checkFontsPresent,
  checkIconAdapter,
  checkInverseTone,
  checkTokenCoverage,
  targetFramework,
  type Finding,
} from "./checks.js";
import { prepareTheme, type PreparedTheme } from "./modes.js";
import { bold, dim, report } from "./output.js";
import {
  HEAD_END,
  HEAD_START,
  markedPage,
  pageFile,
  setHtmlAttributes,
  writeRegion,
  type MarkedPage,
} from "./page.js";
import { display, FRAMEWORKS, inspectProject, type Framework, type Project } from "./project.js";

/**
 * `uiorg theme sync`: bring the page's head in step with the theme the project
 * already has.
 *
 * A stylesheet can name a typeface but not load one, and can't set the mode
 * attribute the page should start in. Both live in the HTML, which used to mean
 * a printed step to follow by hand after every new theme, and a silent fallback
 * font when it was missed. A page with the `uiorg:head` markers hands those
 * lines to this command, and the starters run it before `dev` and `build`, so a
 * theme pasted into `src/theme/` is complete without touching anything else.
 *
 * It checks the theme the way `uiorg theme` does, offline, and stops on the
 * same blocking findings: a pasted theme that leaves out tokens the components
 * read fails `dev` and `build` with the CLI's own message.
 */

/**
 * The theme a project already has, read from where `uiorg theme` puts it:
 * theme.css and theme.json together, fonts.ts and icons.ts beside them or
 * beside the entry.
 */
export function readInstalledTheme(project: Project): Bundle | undefined {
  const css = project.existingThemeCss;
  if (!css) return undefined;
  const files = new Map<string, string>();
  const read = (name: string, dir: string): void => {
    try {
      files.set(name, readFileSync(join(dir, name), "utf8"));
    } catch {
      /* not there */
    }
  };
  read(THEME_CSS, dirname(css));
  read(THEME_JSON, dirname(css));
  const codeDir = codeDirFor(project, css);
  read(FONTS_TS, codeDir);
  read(ICONS_TS, codeDir);
  return { source: dirname(css), files };
}

/**
 * The `<html>` attributes a page should start with: what the printed mode step
 * would have told you to write.
 *
 * A Light/Dark theme pins its default mode on `data-theme`, because the token
 * baseline reads an unpinned page as dark. A theme exported to follow the
 * system setting is the exception, and gets none. A theme with mode groups
 * pins each group's default, as `modeSwitchSnippet` shows, its colour group
 * aside when that follows the system.
 */
export function modeAttributes(
  model: ThemeModel | undefined,
  defaultMode: "light" | "dark" | "system",
): { set: [string, string][]; remove: string[] } {
  if (model?.version === 2) {
    const set: [string, string][] = [];
    const remove: string[] = [];
    for (const group of canonicalGroups(model.groups)) {
      const attribute = attributeFor(group.id);
      if (group.id === COLOR_GROUP_ID && defaultMode === "system") remove.push(attribute);
      else set.push([attribute, group.default]);
    }
    return { set, remove };
  }
  return defaultMode === "system"
    ? { set: [], remove: ["data-theme"] }
    : { set: [["data-theme", defaultMode]], remove: [] };
}

/** The page with its head region and `<html>` attributes for this theme. */
export function pageForTheme(
  project: Project,
  page: MarkedPage,
  bundle: Bundle,
  model: ThemeModel | undefined,
): string {
  const fonts = parseFonts(bundle.files.get(FONTS_TS) ?? "");
  const source = display(project, bundle.source);
  const { set, remove } = modeAttributes(model, readDefaultMode(bundle.files.get(THEME_CSS)));
  const names = set.map(([name]) => name);
  // What the last sync set and this theme doesn't: a brand group's data-brand
  // after switching to a theme without one. Only attributes the region says it
  // wrote are removed, so a lang or data-* of the project's own is left alone.
  const stale = writtenAttributes(page.html).filter((name) => !names.includes(name));
  const lines = [
    `<!-- Written by \`uiorg theme sync\` from ${source}/${withAttributes(names)}: change the theme, not these lines. -->`,
    ...(fonts.length > 0 ? fontLinkTags(fonts).split("\n") : []),
  ];
  return setHtmlAttributes(writeRegion(page.html, lines), set, [...remove, ...stale]);
}

/** ", with data-brand and data-theme on <html>", or nothing when no attribute is set. */
function withAttributes(names: readonly string[]): string {
  if (names.length === 0) return "";
  const list =
    names.length === 1 ? names[0]! : `${names.slice(0, -1).join(", ")} and ${names.at(-1)!}`;
  return `, with ${list} on <html>`;
}

/** The `<html>` attributes the page's region says the last sync set. */
export function writtenAttributes(html: string): string[] {
  const start = html.indexOf(HEAD_START);
  const end = html.indexOf(HEAD_END, start);
  if (start === -1 || end === -1) return [];
  const listed = /Written by `uiorg theme sync` from [^\n]*?, with (.+?) on <html>:/.exec(
    html.slice(start, end),
  )?.[1];
  return listed ? listed.split(/,\s*|\s+and\s+/).filter((name) => /^data-[\w-]+$/.test(name)) : [];
}

/** The checks `uiorg theme` runs, minus the network one: this runs before every dev start. */
function findingsFor(
  project: Project,
  framework: Framework,
  prepared: PreparedTheme,
  themeCssPath: string,
): Finding[] {
  const { bundle, model } = prepared;
  const fonts = parseFonts(bundle.files.get(FONTS_TS) ?? "");
  return [
    ...prepared.findings,
    ...checkTokenCoverage(bundle, project, framework, prepared.exact ? model : undefined),
    ...checkChartTokens(bundle, project),
    ...checkInverseTone(bundle),
    ...checkFontsPresent(bundle, fonts),
    ...checkCascade(project, themeCssPath),
    ...checkIconAdapter(framework, readIconSettings(bundle.files)),
  ];
}

interface SyncOptions {
  cwd: string;
  check: boolean;
  framework?: Framework;
}

function parseSyncOptions(args: string[]): SyncOptions {
  const options: SyncOptions = { cwd: process.cwd(), check: false };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    const value = (): string => {
      const next = args[++i];
      if (!next) throw new Error(`${arg} needs a value.`);
      return next;
    };
    if (arg === "--check" || arg === "--dry-run") options.check = true;
    else if (arg === "--cwd") options.cwd = value();
    else if (arg === "--framework") {
      const fw = value();
      if (!(FRAMEWORKS as string[]).includes(fw)) {
        throw new Error(`Unknown --framework "${fw}". Use one of: ${FRAMEWORKS.join(", ")}.`);
      }
      options.framework = fw as Framework;
    } else throw new Error(`Unknown option "${arg}" for theme sync.`);
  }
  return options;
}

export class SyncUsageError extends Error {}

export function runSync(args: string[]): number {
  let options: SyncOptions;
  try {
    options = parseSyncOptions(args);
  } catch (error) {
    throw new SyncUsageError((error as Error).message);
  }

  const project = inspectProject(options.cwd);
  const target = targetFramework(project, options.framework);
  const { framework } = target;

  const page = markedPage(project, framework);
  if (!page) {
    process.stderr.write(
      `✗ ${pageFile(project, framework)} has no uiorg:head markers, so there is nowhere to write.\n` +
        `  Put these inside its <head>, and sync writes the theme's font links between them\n` +
        `  and its mode on <html>:\n\n` +
        `    ${HEAD_START}\n    ${HEAD_END}\n\n`,
    );
    return 1;
  }

  const bundle = readInstalledTheme(project);
  if (!bundle || !bundle.files.has(THEME_CSS)) {
    process.stderr.write(
      `✗ No theme.css in this project. Put your Theme Builder export in src/theme/,\n` +
        `  or run: uiorg theme <your-theme.zip>\n`,
    );
    return 1;
  }

  const prepared = prepareTheme(bundle, { modes: [], defaults: [] });
  const findings = [
    ...target.findings,
    ...findingsFor(project, framework, prepared, project.existingThemeCss!),
  ];
  // Quiet when all is well: this runs before every dev start.
  const worth = findings.filter((f) => f.severity !== "pass" && f.severity !== "info");
  if (worth.length > 0) {
    process.stdout.write(`\n${bold("UI Organized")} — ${display(project, bundle.source)}/\n\n`);
    report(worth);
  }
  if (worth.some((f) => f.severity === "error")) {
    process.stderr.write(
      `✗ The theme in ${display(project, bundle.source)}/ would leave the app rendering wrong; see above.\n` +
        `  Re-export it from the Theme Builder, or apply it with uiorg theme <zip> to see every check.\n`,
    );
    return 1;
  }

  const next = pageForTheme(project, page, bundle, prepared.model);
  if (next === page.html) {
    process.stdout.write(
      `${dim(`uiorg: ${page.file} is in step with ${display(project, bundle.source)}/`)}\n`,
    );
    return 0;
  }
  if (options.check) {
    process.stdout.write(
      `! ${page.file} is out of step with ${display(project, bundle.source)}/. Run uiorg theme sync.\n`,
    );
    return 1;
  }
  writeFileSync(page.path, next, "utf8");
  process.stdout.write(
    `✓ uiorg: wrote ${page.file}'s font links and mode from ${display(project, bundle.source)}/\n`,
  );
  return 0;
}
