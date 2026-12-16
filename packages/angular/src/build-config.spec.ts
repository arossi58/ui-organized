import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * ng-packagr compiles with its own tsconfig unless the build names one with
 * `-c`, and its own is not strict. Built that way the published types dropped
 * every `| null` and `| undefined`, so a strict app could not bind a nullable
 * signal to a nullable input. The build must name this package's strict config.
 */
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

describe("the package build", () => {
  it("compiles with this package's strict tsconfig.lib.json", () => {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts["build"]).toMatch(/ng-packagr -p ng-package\.json -c tsconfig\.lib\.json/);

    const file = join(root, "tsconfig.lib.json");
    const { config } = ts.readConfigFile(file, ts.sys.readFile);
    const parsed = ts.parseJsonConfigFileContent(config, ts.sys, root, undefined, file);
    expect(parsed.options.strict).toBe(true);
    expect(parsed.options.strictNullChecks ?? parsed.options.strict).toBe(true);
    expect(parsed.options.noEmit).toBe(false);
  });
});
