import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, isAbsolute, join, relative, resolve } from "node:path";
import {
  ThemeDocumentError,
  attributeFor,
  canonicalGroups,
  findGroup,
  fontsModuleSource,
  mergeThemeDocuments,
  modeSwitchSnippet,
  readDocumentModes,
  readThemeDocument,
  themeDocumentToCss,
  themeFontsFromDocument,
  TOKEN_CATEGORIES,
  type ModeGroup,
} from "@ui-organized/tokens/theme-document";
import {
  BundleError,
  declaredTokens,
  FONTS_TS,
  ICONS_TS,
  loadBundle,
  readIconSettings,
  THEME_CSS,
  THEME_JSON,
  type Bundle,
} from "./bundle.js";
import { normaliseIcons } from "./apply.js";
import { describeModes } from "./modes.js";
import { bold, dim, report } from "./output.js";
import type { Finding } from "./checks.js";

/**
 * `uiorg theme merge`: several Theme Builder exports become one theme, each a
 * mode of a new group. Acme's export and Globex's become a theme with
 * `data-brand="acme"` and `data-brand="globex"`, and whatever else they share,
 * Light and Dark included, stays as it was.
 *
 * It writes a folder rather than a zip: the result is something to apply with
 * `uiorg theme`, look over, or commit, and a folder is all three.
 */

export interface MergeArgs {
  inputs: string[];
  group?: string;
  groupName?: string;
  names?: string[];
  out?: string;
  force: boolean;
  check: boolean;
}

/** Usage problems: the caller prints them with the usage text and exits 2. */
export class MergeUsageError extends Error {}

export function parseMergeArgs(args: string[]): MergeArgs {
  const options: MergeArgs = { inputs: [], force: false, check: false };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    const value = (): string => {
      const next = args[++i];
      if (!next) throw new MergeUsageError(`${arg} needs a value.`);
      return next;
    };
    if (arg === "--group") options.group = value();
    else if (arg === "--group-name") options.groupName = value();
    else if (arg === "--names")
      options.names = value()
        .split(",")
        .map((s) => s.trim());
    else if (arg === "--out") options.out = value();
    else if (arg === "--force") options.force = true;
    else if (arg === "--check" || arg === "--dry-run") options.check = true;
    else if (arg.startsWith("-"))
      throw new MergeUsageError(`Unknown option "${arg}" for theme merge.`);
    else options.inputs.push(arg);
  }
  if (options.inputs.length < 2) {
    throw new MergeUsageError("theme merge needs at least two theme bundles.");
  }
  if (!options.group) {
    throw new MergeUsageError(
      "theme merge needs --group: the id of the group the themes become modes of, such as brand.\n" +
        "It names the attribute that switches them: --group brand gives data-brand.",
    );
  }
  if (options.names && options.names.length !== options.inputs.length) {
    throw new MergeUsageError(
      `--names lists ${options.names.length} name${options.names.length === 1 ? "" : "s"} for ${options.inputs.length} themes. Give one per theme, in order.`,
    );
  }
  return options;
}

/** A mode id from a name: `Globex Dark` → `globex-dark`. */
export function slug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-theme$/, "");
}

interface Input {
  bundle: Bundle;
  doc: unknown;
  modeId: string;
  name: string;
}

function themeName(doc: unknown): string | undefined {
  const name = (doc as { $extensions?: Record<string, { themeName?: unknown }> })?.$extensions?.[
    "com.ui-organized.theme-builder"
  ]?.themeName;
  return typeof name === "string" && name.trim() ? name.trim() : undefined;
}

/** `cwd`-relative and starting `./`, the way a command line takes it. */
function shown(path: string): string {
  const rel = relative(process.cwd(), path);
  if (!rel) return ".";
  if (rel.startsWith("..") || isAbsolute(rel)) return path;
  return `./${rel}`;
}

function isEmptyDir(path: string): boolean {
  const stats = statSync(path, { throwIfNoEntry: false });
  if (!stats) return true;
  return stats.isDirectory() && readdirSync(path).length === 0;
}

export async function runMerge(args: string[]): Promise<number> {
  const options = parseMergeArgs(args);
  const fail = (message: string): number => {
    process.stderr.write(`✗ ${message}\n`);
    return 1;
  };

  // Load every bundle, each with its theme.json.
  const inputs: Input[] = [];
  for (const [i, source] of options.inputs.entries()) {
    let bundle: Bundle;
    try {
      bundle = loadBundle(source);
    } catch (error) {
      if (error instanceof BundleError) return fail(error.message);
      throw error;
    }
    const json = bundle.files.get(THEME_JSON);
    if (!json) {
      return fail(
        `${source} has no ${THEME_JSON}. Merging reads theme.json, which every Theme Builder export carries; re-export the theme.`,
      );
    }
    let doc: unknown;
    try {
      doc = JSON.parse(json);
    } catch (error) {
      return fail(`${source}: theme.json isn't valid JSON: ${(error as Error).message}`);
    }
    const name = options.names?.[i] ?? themeName(doc) ?? basename(source).replace(/\.zip$/i, "");
    inputs.push({ bundle, doc, name, modeId: slug(name) });
  }

  // Mode ids are the attribute values, so two themes can't share one.
  const ids = inputs.map((input) => input.modeId);
  const clash = ids.find((id, i) => ids.indexOf(id) !== i);
  if (clash !== undefined) {
    process.stderr.write(
      `✗ Two of these themes would both be the mode "${clash}"${clash ? "" : " (no letters in their names)"}.\n` +
        `  Name them with --names, one per theme in order: --names ${inputs.map((_, i) => `Theme${i + 1}`).join(",")}\n`,
    );
    return 2;
  }

  let merged: { doc: Record<string, unknown>; warnings: string[] };
  try {
    merged = mergeThemeDocuments(
      inputs.map(({ doc, modeId, name }) => ({ doc, modeId, name })),
      {
        group: { id: options.group!, ...(options.groupName ? { name: options.groupName } : {}) },
        ...(inputs.every((x) => x.name === inputs[0]!.name)
          ? {}
          : { themeName: inputs.map((x) => x.name).join(" + ") }),
      },
    );
  } catch (error) {
    if (!(error instanceof ThemeDocumentError)) throw error;
    const older = olderExports(inputs);
    if (older) {
      process.stderr.write(`✗ Can't merge these themes: ${older}\n`);
      return 1;
    }
    process.stderr.write(
      `✗ Can't merge these themes:\n${error.message
        .split("\n")
        .map((line) => `  ${line}`)
        .join("\n")}\n`,
    );
    return 1;
  }

  const { doc, warnings } = merged;
  const model = readThemeDocument(doc);
  const { tokenModes } = readDocumentModes(doc);
  const group = findGroup(model.groups, options.group!)!;

  const idWidth = Math.max(...ids.map((id) => id.length));
  const nameWidth = Math.max(...inputs.map((x) => x.name.length));
  const findings: Finding[] = inputs.map((input) => ({
    severity: "info",
    title: `${input.modeId.padEnd(idWidth)}  ${input.name.padEnd(nameWidth)}  ${dim(input.bundle.preset ? "pre-made" : shown(input.bundle.source))}`,
    detail: "",
  }));
  findings.push(...warnings.map((w): Finding => ({ severity: "warning", title: w, detail: "" })));

  // icons.ts can't vary by mode: one IconProvider wraps the app.
  const icons = inputs.map((x) => readIconSettings(x.bundle.files));
  const firstIcons = JSON.stringify(icons[0] ?? null);
  const iconsDiffer = icons.some((s) => JSON.stringify(s ?? null) !== firstIcons);
  if (iconsDiffer) {
    findings.push({
      severity: "warning",
      title: `The themes pick different icons; the merged theme uses ${inputs[0]!.name}'s`,
      detail: `${inputs
        .map(
          (x, i) =>
            `${x.name}: ${icons[i] ? [icons[i]!.library, icons[i]!.style].filter(Boolean).join(" ") : "none"}`,
        )
        .join("\n")}\n\nIcons are one setting for the whole app, so they can't differ by mode.`,
    });
  }

  const varies = TOKEN_CATEGORIES.filter((c) => tokenModes[c].includes(group.id));
  const shared = TOKEN_CATEGORIES.filter(
    (c) => c !== "dimension" && !tokenModes[c].includes(group.id),
  );
  findings.push({
    severity: "pass",
    title: `Merged into ${group.name} (${attributeFor(group.id)}): ${group.modes.map((m) => (m.id === group.default ? `${m.id}*` : m.id)).join(", ")}`,
    detail: varies.length
      ? `Differs by ${group.id}: ${varies.join(", ")}.${shared.length ? ` The same in every ${group.id}: ${shared.join(", ")}.` : ""}`
      : `The themes' tokens are identical, so ${attributeFor(group.id)} changes nothing.`,
  });
  findings.push({ severity: "info", title: `Modes: ${describeModes(model.groups)}`, detail: "" });

  const outDir = resolve(options.out ?? `${ids.join("-")}-theme`);
  // Through the same rewrite `uiorg theme` gives it, so a stale React-typed
  // icons.ts from an older Theme Builder doesn't ride into the merged folder,
  // where copying it by hand breaks svelte-check, vue-tsc and ng build.
  const rawIconsTs = inputs[0]!.bundle.files.get(ICONS_TS);
  const firstIconsTs = rawIconsTs === undefined ? undefined : normaliseIcons(rawIconsTs);
  const files: Array<[string, string]> = [
    [THEME_JSON, JSON.stringify(doc, null, 2) + "\n"],
    [THEME_CSS, themeDocumentToCss(doc)],
    [FONTS_TS, fontsModuleSource(themeFontsFromDocument(doc))],
    ...(firstIconsTs ? ([[ICONS_TS, firstIconsTs]] as Array<[string, string]>) : []),
    [
      "README.md",
      readme(model.name, group, model.groups, inputs, basename(outDir), Boolean(firstIconsTs)),
    ],
  ];

  process.stdout.write(`\n${bold("UI Organized")} — merging ${inputs.length} themes\n\n`);
  report(findings);

  if (!isEmptyDir(outDir) && !options.force) {
    process.stdout.write(
      `✗ Not written — ${shown(outDir)} isn't empty.\n` +
        `  Choose another --out, or re-run with --force to write into it.\n\n`,
    );
    return 1;
  }

  process.stdout.write(`${bold(options.check ? "Would write" : "Files")}\n`);
  for (const [name] of files) process.stdout.write(`  + ${shown(join(outDir, name))}\n`);

  if (options.check) {
    process.stdout.write(`\n${dim("Nothing written (--check).")}\n\n`);
    return 0;
  }

  mkdirSync(outDir, { recursive: true });
  for (const [name, content] of files) writeFileSync(join(outDir, name), content, "utf8");

  process.stdout.write(`\n${bold("Next:")} uiorg theme ${shown(outDir)}\n\n`);
  return 0;
}

/**
 * Why a merge failed, when it's because one export is older than another.
 *
 * Merging needs every theme to declare the same tokens. A theme from before
 * 6.4 has no chart colours, and the error the merge itself gives blames
 * theme.json, token by token, which reads as a broken file. It isn't: the fix
 * is to re-export the older theme.
 */
export function olderExports(
  inputs: ReadonlyArray<{ bundle: Bundle; name: string }>,
): string | undefined {
  const declared = inputs.map(({ bundle }) => {
    const css = bundle.files.get(THEME_CSS);
    return css === undefined ? undefined : declaredTokens(css);
  });
  if (declared.some((set) => set === undefined)) return undefined;
  const sets = declared as Set<string>[];
  const all = new Set(sets.flatMap((set) => [...set]));
  const behind = inputs
    .map((input, i) => ({ input, missing: [...all].filter((token) => !sets[i]!.has(token)) }))
    .filter(({ missing }) => missing.length > 0);
  if (behind.length === 0 || behind.length === inputs.length) return undefined;
  const ahead = inputs.filter((input) => !behind.some((b) => b.input === input));
  const names = (list: ReadonlyArray<{ name: string }>): string =>
    list.map((x) => x.name).join(list.length === 2 ? " and " : ", ");
  const charts = behind.every(({ missing }) => missing.some((t) => t.startsWith("--color-chart-")));
  const one = behind.length === 1;
  const what =
    `${one ? "It is" : "They are"} missing ${charts ? "chart colours" : "tokens"} ` +
    `${names(ahead)} ${ahead.length === 1 ? "declares" : "declare"}: ` +
    `${behind[0]!.missing.slice(0, 4).join(", ")}${behind[0]!.missing.length > 4 ? ` and ${behind[0]!.missing.length - 4} more` : ""}.`;
  return (
    `${names(behind.map((b) => b.input))} ${one ? "comes" : "come"} from an older Theme Builder than ${names(ahead)}.\n` +
    `  ${what}\n` +
    `  Re-export ${one ? "it" : "them"} from the current Theme Builder, then merge again.\n` +
    `  theme.json isn't broken; the themes are from different versions.`
  );
}

/** The merged bundle's README: what's in it, its modes, and how to apply it. */
function readme(
  name: string,
  group: ModeGroup,
  groups: readonly ModeGroup[],
  inputs: readonly Input[],
  dir: string,
  hasIcons: boolean,
): string {
  const { html, js } = modeSwitchSnippet(groups);
  const rows = canonicalGroups(groups).map(
    (g) =>
      `| ${g.name} | \`${attributeFor(g.id)}\` | ${g.modes
        .map(
          (m) =>
            `${m.id}${m.id === g.default ? " (default)" : ""}${m.media ? `, or ${m.media}` : ""}`,
        )
        .join("; ")} |`,
  );
  return `# ${name}

Merged by \`uiorg theme merge\` from ${inputs.length} UI Organized themes, each now a mode of the ${group.name} group (\`${attributeFor(group.id)}\`):

${inputs.map((x) => `- \`${x.modeId}\`: ${x.name}`).join("\n")}

## Files

- \`theme.json\`: DTCG design tokens with every mode. The canonical config, for code and Figma.
- \`theme.css\`: CSS custom properties for every combination of modes.
- \`fonts.ts\`: every typeface any mode uses, with the stylesheet link for each.
${hasIcons ? `- \`icons.ts\`: IconProvider config, from ${inputs[0]!.name}. Icons are one setting for the whole app.\n` : ""}
## Modes

| Group | Attribute | Modes |
| --- | --- | --- |
${rows.join("\n")}

Set one attribute per group, on \`<html>\` or on any element for that part of the page. A group without one takes its default.

\`\`\`html
${html}
\`\`\`

\`\`\`js
${js}
\`\`\`

## Apply it

\`\`\`sh
npx @ui-organized/cli theme ./${dir}
\`\`\`

To ship only some of the modes, or with other defaults:

\`\`\`sh
# ${group.modes[0]!.name} alone, as a theme without the ${group.name} group
npx @ui-organized/cli theme ./${dir} --modes ${group.id}:${group.modes[0]!.id}
# every mode, ${group.modes.at(-1)!.name} the default
npx @ui-organized/cli theme ./${dir} --default ${group.id}:${group.modes.at(-1)!.id}
\`\`\`
`;
}
