/**
 * `pnpm figma:sync` — link the Figma library to the manifest, at each library publish.
 *
 * Reads FIGMA_TOKEN and FIGMA_FILE_KEY. Writes component keys to
 * `manifest/components.json` and, where the API allows it, variable names to
 * `manifest/figma-variables.json`. Both are reviewed as a normal diff. `--check` writes
 * nothing and fails on anything needing attention, for CI.
 *
 * Reads the file rather than the published-library endpoints, so it also works
 * before a first publish. Variable names need Figma's Enterprise plan over REST; a
 * refusal is a warning, and `get_figma_frame` reports the variables it can't name.
 * A file whose JSON passes Node's 512 MB string limit can't be read over REST at all,
 * and the UI Organized library is one: link it with `--from`.
 *
 * `--from <export.json>` reads the library from a plugin-API export instead, written by
 * the dev plugin in `figma-export/`. The plugin API reads variables on every plan, so
 * this is the way to name them without Enterprise. Whatever the export holds replaces
 * the matching REST request; anything it leaves out is still fetched, and only then
 * are FIGMA_TOKEN and FIGMA_FILE_KEY needed. A relative path is read from where the
 * command was typed: the root script runs this from the package folder.
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FigmaRequestError, figmaGet } from "../src/figma/rest.js";
import { libraryComponents, planSync, type FigmaLibraryComponent, type FigmaOverrides } from "../src/figma/sync.js";
import type { FigmaDocument, FigmaVariableNames } from "../src/figma/types.js";
import type { ComponentManifest } from "../src/schema.js";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const check = process.argv.includes("--check");
const fromAt = process.argv.indexOf("--from");
const token = process.env.FIGMA_TOKEN;
const fileKey = process.env.FIGMA_FILE_KEY;

/** What `figma-export/code.js` writes. Either half may be absent. */
interface LibraryExport {
  components?: FigmaLibraryComponent[];
  /** `[id, key, name]` per variable. */
  variables?: [string, string, string][];
}
const exported: LibraryExport =
  fromAt >= 0
    ? (JSON.parse(readFileSync(resolve(process.env.INIT_CWD ?? process.cwd(), process.argv[fromAt + 1]!), "utf8")) as LibraryExport)
    : {};

/** REST, for whatever the export didn't hold. */
function rest(): { token: string; fileKey: string } {
  if (!token || !fileKey) {
    console.error("✖ Set FIGMA_TOKEN and FIGMA_FILE_KEY, or pass --from with an export that holds this.");
    process.exit(2);
  }
  return { token, fileKey };
}

/** id → name and key → name, sorted by id: the shape `get_figma_frame` reads. */
const variableNames = (rows: [string, string, string][]): FigmaVariableNames =>
  Object.fromEntries(
    [...rows].sort(([a], [b]) => a.localeCompare(b)).flatMap(([id, key, name]) => [[id, name], [key, name]]),
  );

const manifestPath = resolve(REPO, "manifest/components.json");
const overridesPath = resolve(REPO, "manifest/figma-overrides.json");
const variablesPath = resolve(REPO, "manifest/figma-variables.json");

const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as ComponentManifest;
const overrides = existsSync(overridesPath)
  ? (JSON.parse(readFileSync(overridesPath, "utf8")) as FigmaOverrides)
  : {};

async function fetchLibrary(): Promise<FigmaLibraryComponent[]> {
  const { token, fileKey } = rest();
  let file: FigmaDocument;
  try {
    file = await figmaGet<FigmaDocument>(`/files/${fileKey}`, token);
  } catch (error) {
    // The whole file arrives as one JSON document, and Node can't hold a string past
    // 512 MB. The UI Organized library is past that, so it can only be read through the
    // plugin export.
    if ((error as { code?: string }).code !== "ERR_STRING_TOO_LONG") throw error;
    console.error(
      "✖ This file is too large to download over REST. Export it with the dev plugin in" +
        " tooling/code-connect/figma-export/ and pass --from.",
    );
    process.exit(2);
  }
  return libraryComponents(file.document, (node) =>
    node.type === "COMPONENT_SET" ? file.componentSets?.[node.id]?.key : file.components?.[node.id]?.key,
  );
}
const library = exported.components ?? (await fetchLibrary());
const { manifest: next, report } = planSync(manifest, library, overrides);

const section = (title: string, items: string[]): void => {
  if (items.length) console.error(`\n${title} (${items.length})\n${items.map((i) => `  ${i}`).join("\n")}`);
};
console.error(`Linked ${report.linked.length} of ${library.length} Figma components, ${report.changed.length} changed.`);
section("In Figma, not in code", report.figmaOnly);
section("Linked before, gone from Figma", report.linkGone);
section("Property drift", report.drift);
section("In code, not in Figma", report.codeOnly);

let variables: FigmaVariableNames | undefined;
if (exported.variables) {
  variables = variableNames(exported.variables);
  console.error(`\nNamed ${exported.variables.length} variables from the export.`);
} else {
  try {
    const { token, fileKey } = rest();
    const response = await figmaGet<{ meta: { variables: Record<string, { key: string; name: string }> } }>(
      `/files/${fileKey}/variables/local`,
      token,
    );
    variables = variableNames(Object.entries(response.meta.variables).map(([id, v]) => [id, v.key, v.name]));
  } catch (error) {
    if (!(error instanceof FigmaRequestError) || error.status !== 403) throw error;
    console.error(
      "\n! Figma refused the variables endpoint, which needs an Enterprise plan. Variable names weren't refreshed;" +
        " export them with the dev plugin in tooling/code-connect/figma-export/ and pass --from.",
    );
  }
}

if (check) {
  const attention = report.figmaOnly.length + report.linkGone.length + report.drift.length + report.changed.length;
  process.exit(attention ? 1 : 0);
}

writeFileSync(manifestPath, `${JSON.stringify(next, null, 2)}\n`);
if (variables) writeFileSync(variablesPath, `${JSON.stringify(variables, null, 2)}\n`);
