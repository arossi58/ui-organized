/**
 * Every port hands its users the same blocks-core helpers.
 *
 * A port re-exports a few of blocks-core's values for the caller's own code:
 * `kanbanMove` applies a KanbanBoard move, `worstServiceState` works out a
 * status banner, `BLOCK_BREAKPOINTS` sizes an app's content to the blocks'.
 * Each port's docs use them, so one a port forgets is an import that fails
 * only in a consumer's app (issues #223 and #224: Svelte and Angular had no
 * `kanbanMove`, Angular no `worstServiceState`). So whatever any port
 * re-exports from blocks-core, every port's entry has to export too.
 *
 * Read from source, by path: no port is a dependency of this package, so
 * pnpm's graph has no edge from a port to this suite, and
 * `scripts/quality/affected.mjs` lists blocks-core in `FILESYSTEM_READERS`.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import * as core from "./index.js";

// Relative to the package, where vitest runs, as `contract.test.ts` reads core's contract.
const packages = resolve("..");

/** Each port's source tree and the entry its package exports. */
const PORTS = {
  react: { src: "react-blocks/src", entry: "react-blocks/src/index.ts" },
  vue: { src: "vue-blocks/src", entry: "vue-blocks/src/index.ts" },
  svelte: { src: "svelte-blocks/src/lib", entry: "svelte-blocks/src/lib/index.ts" },
  angular: { src: "angular-blocks/src", entry: "angular-blocks/src/public-api.ts" },
} as const;

const parse = (path: string) =>
  ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true);

/** The value names an `export { … }` statement exports, type-only ones left out. */
function exportedValues(statement: ts.Statement): string[] {
  if (!ts.isExportDeclaration(statement) || statement.isTypeOnly) return [];
  const clause = statement.exportClause;
  if (!clause || !ts.isNamedExports(clause)) return [];
  return clause.elements.filter((element) => !element.isTypeOnly).map((e) => e.name.text);
}

const fromCore = (statement: ts.Statement) =>
  ts.isExportDeclaration(statement) &&
  statement.moduleSpecifier !== undefined &&
  ts.isStringLiteral(statement.moduleSpecifier) &&
  statement.moduleSpecifier.text === "@ui-organized/blocks-core";

/** Every value a port re-exports from blocks-core, anywhere in its source. */
function reexportedFromCore(src: string): string[] {
  const files = readdirSync(join(packages, src), { recursive: true, encoding: "utf8" }).filter(
    (file) => file.endsWith(".ts") && !/\.(test|spec|stories)\.ts$/.test(file),
  );
  return files.flatMap((file) =>
    parse(join(packages, src, file))
      .statements.filter(fromCore)
      .flatMap(exportedValues),
  );
}

/** Every value name a port's entry exports. */
const entryExports = (entry: string) =>
  new Set(parse(join(packages, entry)).statements.flatMap(exportedValues));

const helpers = [
  ...new Set(Object.values(PORTS).flatMap((port) => reexportedFromCore(port.src))),
].sort();

describe("the helpers every port re-exports from blocks-core", () => {
  it("finds them", () => {
    // Guards the scan: an empty list would pass every check below.
    expect(helpers).toEqual(expect.arrayContaining(["kanbanMove", "worstServiceState"]));
  });

  it("are all real blocks-core values", () => {
    expect(helpers.filter((name) => !(name in core))).toEqual([]);
  });

  it.each(Object.entries(PORTS))("%s's entry exports every one", (_, port) => {
    const exported = entryExports(port.entry);
    expect(helpers.filter((name) => !exported.has(name))).toEqual([]);
  });
});
