import {
  ThemeDocumentError,
  defaultHeader,
  filterDocument,
  fontsModuleSource,
  readThemeDocument,
  themeFontsFromDocument,
  themeModelToCss,
  type ModeFilter,
  type ModeGroup,
  type Selection,
  type ThemeModel,
} from "@ui-organized/tokens/theme-document";
import { BundleError, FONTS_TS, THEME_CSS, THEME_JSON, type Bundle } from "./bundle.js";
import type { Finding } from "./checks.js";

/**
 * Mode groups on the way in: `--modes`, `--default`, and what theme.json can
 * say about theme.css.
 *
 * theme.css is what lands, and without either flag it is copied as the bundle
 * has it. With one, theme.css is rebuilt from theme.json by the code every
 * route from a theme.json to CSS shares (`@ui-organized/tokens`, bundled into
 * this package at build time, so it adds no dependency), and theme.json and
 * fonts.ts are rewritten to match.
 */

/** A `--modes` or `--default` value that doesn't fit the theme: a usage error. */
export class ModeArgError extends Error {}

export interface ModeRequest {
  /** `--modes` values as given; each may list several, comma-separated. */
  modes: string[];
  /** `--default` values as given. */
  defaults: string[];
}

export interface PreparedTheme {
  /** The bundle to apply: the original, or with theme.css, theme.json and fonts.ts rebuilt. */
  bundle: Bundle;
  /** The modes theme.json describes, after `--modes` and `--default`. */
  model?: ThemeModel;
  /**
   * Whether `model` is exactly what the applied theme.css declares, so checks
   * may read it per combination. False for a bundle whose theme.css was edited
   * by hand, or exported by a Theme Builder that wrote it differently.
   */
  exact: boolean;
  findings: Finding[];
}

interface ModeRef {
  group: ModeGroup;
  mode: string;
}

const groupList = (groups: readonly ModeGroup[]): string =>
  groups.map((g) => `${g.id} (${g.modes.map((m) => m.id).join(", ")})`).join(", ");

/**
 * Resolve `brand:acme,globex` and bare `dark` against the theme's groups. A
 * bare mode id names its group's mode; one two groups share has to say which.
 */
export function resolveModeRefs(
  flag: string,
  values: readonly string[],
  groups: readonly ModeGroup[],
): ModeRef[] {
  const refs: ModeRef[] = [];
  const problems: string[] = [];
  const items = values
    .flatMap((v) => v.split(","))
    .map((s) => s.trim())
    .filter(Boolean);
  if (!items.length) throw new ModeArgError(`${flag} needs at least one mode.`);

  for (const item of items) {
    const colon = item.indexOf(":");
    if (colon >= 0) {
      const groupId = item.slice(0, colon);
      const modeId = item.slice(colon + 1);
      const group = groups.find((g) => g.id === groupId);
      if (!group) {
        problems.push(
          `${flag} ${item}: this theme has no "${groupId}" group. Its groups: ${groupList(groups)}.`,
        );
      } else if (!group.modes.some((m) => m.id === modeId)) {
        problems.push(
          `${flag} ${item}: ${group.name} has no mode "${modeId}". It has ${group.modes.map((m) => m.id).join(", ")}.`,
        );
      } else {
        refs.push({ group, mode: modeId });
      }
      continue;
    }
    const owners = groups.filter((g) => g.modes.some((m) => m.id === item));
    if (owners.length === 1) {
      refs.push({ group: owners[0]!, mode: item });
    } else if (owners.length > 1) {
      problems.push(
        `${flag} ${item}: ${owners.map((g) => g.name).join(" and ")} both have a mode "${item}". ` +
          `Say which: ${owners.map((g) => `${g.id}:${item}`).join(" or ")}.`,
      );
    } else {
      problems.push(
        `${flag} ${item}: this theme has no mode "${item}". Its groups: ${groupList(groups)}.`,
      );
    }
  }
  if (problems.length) throw new ModeArgError(problems.join("\n"));
  return refs;
}

/** `--modes` and `--default` as the filter and defaults theme.json is read with. */
export function modeOptions(
  request: ModeRequest,
  groups: readonly ModeGroup[],
): { filter?: ModeFilter; defaults?: Selection } {
  const out: { filter?: ModeFilter; defaults?: Selection } = {};
  if (request.modes.length) {
    const filter: Record<string, string[]> = {};
    for (const { group, mode } of resolveModeRefs("--modes", request.modes, groups)) {
      const kept = (filter[group.id] ??= []);
      if (!kept.includes(mode)) kept.push(mode);
    }
    out.filter = filter;
  }
  if (request.defaults.length) {
    const defaults: Selection = {};
    const problems: string[] = [];
    for (const { group, mode } of resolveModeRefs("--default", request.defaults, groups)) {
      const earlier = defaults[group.id];
      if (earlier && earlier !== mode) {
        problems.push(
          `--default names two ${group.name} modes, ${earlier} and ${mode}. A group has one default.`,
        );
      }
      defaults[group.id] = mode;
    }
    if (problems.length) throw new ModeArgError(problems.join("\n"));
    out.defaults = defaults;
  }
  return out;
}

/** `Brand (acme*, globex) · Color (light*, dark)`: each group and its modes, the default starred. */
export function describeModes(groups: readonly ModeGroup[]): string {
  return groups
    .map(
      (g) =>
        `${g.name} (${g.modes.map((m) => (m.id === g.default ? `${m.id}*` : m.id)).join(", ")})`,
    )
    .join(" · ");
}

/** The modes that follow a media query when the page sets no attribute, one line each. */
function mediaLines(groups: readonly ModeGroup[]): string[] {
  return groups.flatMap((g) =>
    g.modes
      .filter((m) => m.media && m.id !== g.default)
      .map((m) => `${m.id} follows ${m.media} when nothing sets data-${g.id}.`),
  );
}

// ─── theme.css against theme.json ────────────────────────────────────────────

const INVERSE = "data-tone";

/**
 * Every custom property a stylesheet declares, as `--name: value`, outside
 * inverse-section rules.
 *
 * A set rather than the rules themselves, so two files that declare the same
 * values in a different layout compare equal: older Theme Builders wrote the
 * same tokens with their blocks arranged differently. Inverse rules are left
 * out because a theme exported before they existed is reported by its own
 * check (`checkInverseTone`), with advice of its own.
 */
export function declaredValues(css: string): Set<string> {
  const out = new Set<string>();
  const walk = (src: string): void => {
    let i = 0;
    while (i < src.length) {
      const open = src.indexOf("{", i);
      if (open < 0) return;
      let depth = 1;
      let j = open + 1;
      while (j < src.length && depth > 0) {
        if (src[j] === "{") depth++;
        else if (src[j] === "}") depth--;
        j++;
      }
      const prelude = src.slice(i, open).trim();
      const body = src.slice(open + 1, j - 1);
      if (prelude.startsWith("@")) walk(body);
      else if (!prelude.includes(INVERSE)) {
        for (const [, name, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
          out.add(`${name}: ${value!.trim().replace(/\s+/g, " ")}`);
        }
      }
      i = j;
    }
  };
  walk(css.replace(/\/\*[\s\S]*?\*\//g, ""));
  return out;
}

/** What one stylesheet declares that the other doesn't, both ways. */
export function compareDeclarations(
  bundleCss: string,
  emittedCss: string,
): { onlyInCss: string[]; onlyInJson: string[] } {
  const css = declaredValues(bundleCss);
  const json = declaredValues(emittedCss);
  return {
    onlyInCss: [...css].filter((d) => !json.has(d)),
    onlyInJson: [...json].filter((d) => !css.has(d)),
  };
}

function sample(list: string[], max = 5): string {
  const shown = list.slice(0, max).join("; ");
  return list.length > max ? `${shown}; and ${list.length - max} more` : shown;
}

// ─── Preparing the bundle ────────────────────────────────────────────────────

/**
 * Read the bundle's theme.json, apply `--modes` and `--default` to it, and
 * say what it can about theme.css.
 *
 * Throws `ModeArgError` for a flag the theme can't satisfy, and `BundleError`
 * when a flag needs a theme.json the bundle lacks or can't read. Without
 * either flag nothing here blocks: an unreadable theme.json is a warning, and
 * theme.css is applied as it is.
 */
export function prepareTheme(bundle: Bundle, request: ModeRequest): PreparedTheme {
  const asked = request.modes.length > 0 || request.defaults.length > 0;
  const flags = [request.modes.length && "--modes", request.defaults.length && "--default"]
    .filter(Boolean)
    .join(" and ");
  const json = bundle.files.get(THEME_JSON);

  if (!json) {
    if (asked) {
      throw new ModeArgError(
        `${flags} ${request.modes.length && request.defaults.length ? "read" : "reads"} the bundle's theme.json, ` +
          `and ${bundle.source} has none. Re-export the theme from the Theme Builder to get one.`,
      );
    }
    return { bundle, exact: false, findings: [] };
  }

  let doc: unknown;
  let model: ThemeModel;
  try {
    doc = JSON.parse(json);
    model = readThemeDocument(doc);
  } catch (error) {
    if (!(error instanceof SyntaxError || error instanceof ThemeDocumentError)) throw error;
    const reason =
      error instanceof SyntaxError
        ? `It isn't valid JSON: ${error.message}`
        : (error as Error).message;
    if (asked) throw new BundleError(`Can't apply ${flags}: theme.json doesn't read.\n${reason}`);
    return {
      bundle,
      exact: false,
      findings: [
        {
          severity: "warning",
          title: "theme.json doesn't read",
          detail:
            `${reason}\n\n` +
            "theme.css is applied as it is, but the Figma plugin and @ui-organized/react-vite read theme.json. " +
            "Re-export the theme from the Theme Builder.",
        },
      ],
    };
  }

  const css = bundle.files.get(THEME_CSS)!;
  const { onlyInCss, onlyInJson } = compareDeclarations(css, themeModelToCss(model));
  const inSync = onlyInCss.length === 0 && onlyInJson.length === 0;
  const differences = [
    ...(onlyInCss.length ? [`Only in theme.css: ${sample(onlyInCss)}`] : []),
    ...(onlyInJson.length ? [`Only in theme.json: ${sample(onlyInJson)}`] : []),
  ].join("\n");

  if (!asked) {
    return {
      bundle,
      model,
      exact: inSync,
      findings: [
        modesFinding(model),
        ...(inSync
          ? []
          : [
              {
                severity: "warning" as const,
                title: "theme.css doesn't match theme.json",
                detail:
                  `${differences}\n\n` +
                  "theme.css is what gets applied, so coverage is checked against it as a whole rather than per mode. " +
                  "The Figma plugin and react-vite read theme.json. If one of them was edited by hand, make the same edit in the other; " +
                  "if neither was, the bundle predates the current Theme Builder, and re-exporting brings them in line.",
              },
            ]),
      ],
    };
  }

  const options = modeOptions(request, model.groups);
  let filtered: unknown;
  let next: ThemeModel;
  try {
    filtered = filterDocument(doc, options);
    next = readThemeDocument(filtered);
  } catch (error) {
    // The document read whole above, so what fails now is the selection.
    if (error instanceof ThemeDocumentError) throw new ModeArgError(error.message);
    throw error;
  }

  const files = new Map(bundle.files);
  files.set(THEME_CSS, themeModelToCss(next, { header: defaultHeader(next) }));
  files.set(THEME_JSON, JSON.stringify(filtered, null, 2) + "\n");
  if (files.has(FONTS_TS)) files.set(FONTS_TS, fontsModuleSource(themeFontsFromDocument(filtered)));

  const kept = new Set(next.groups.map((g) => g.id));
  const folded = model.groups
    .filter((g) => !kept.has(g.id))
    .map((g) => {
      const mode = options.filter?.[g.id]?.[0] ?? g.default;
      return `${g.name}: only ${mode} is kept, so its values are the theme's and data-${g.id} does nothing.`;
    });

  return {
    bundle: { source: bundle.source, files },
    model: next,
    exact: true,
    findings: [
      modesFinding(next, folded),
      ...(inSync
        ? []
        : [
            {
              severity: "warning" as const,
              title: `theme.css doesn't match theme.json, and ${flags} rebuilds it from theme.json`,
              detail:
                `${differences}\n\n` +
                "What's only in the bundle's theme.css won't be in the one applied. If you edited theme.css by hand, " +
                `make the same edit in theme.json, or apply without ${flags}.`,
            },
          ]),
    ],
  };
}

function modesFinding(model: ThemeModel, notes: string[] = []): Finding {
  return {
    severity: "info",
    title: `Modes: ${describeModes(model.groups)}`,
    detail: [...notes, ...mediaLines(model.groups)].join("\n"),
  };
}
