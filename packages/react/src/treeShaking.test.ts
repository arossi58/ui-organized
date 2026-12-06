/**
 * An app bundles only the components it uses.
 *
 * A bundler drops an unused export only when nothing at the top of its module
 * has to run. A call there is code the bundler can't see into, so it keeps the
 * call, and everything the call reaches, in every app that imports anything
 * from this package. Two have shipped that way:
 *
 * - `Button.displayName = "Button"` after eighteen `forwardRef`s kept each of
 *   those components. DateFieldBase's brought the whole Calendar into a page of
 *   marketing blocks, 48 KB gzip.
 * - `const toaster = createToaster(…)` kept Ark's toast store in an app that
 *   only rendered a `Kbd`.
 *
 * So a call at the top of a module is annotated `@__PURE__`, and a component
 * is named inside its `forwardRefNamed` call, never in a statement after it.
 * Unannotated, a call is only allowed when running it is the module's job.
 *
 * This reads the source, so it names the line. The blocks, charts and icon
 * smokes (`pnpm smoke`) build real apps and measure what they carry.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** Calls that run at import on purpose, by file, with the reason. */
const MUST_RUN: Record<string, string> = {
  // Each icon entry exists to register its set; `sideEffects` in package.json
  // names them so a bare `import "@ui-organized/react/icons/lucide"` survives.
  "src/icons/entry-heroicons.ts": "registerIconSet",
  "src/icons/entry-lucide.ts": "registerIconSet",
  "src/icons/entry-tabler.ts": "registerIconSet",
  // The registry those entries write to, kept on `globalThis` (see the file).
  // Every `Icon` reads it, so an app with an icon keeps it anyway.
  "src/icons/registry.ts": "createIconRegistry",
};

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.(test|stories)\.|\.d\.ts$/.test(entry.name)
      ? [path]
      : [];
  });
}

/** Statement keywords and declarations, which are not calls or assignments. */
const NOT_A_STATEMENT_CALL =
  "(?!(?:export|const|let|var|import|type|interface|function|class|declare|enum|return|if|for|while|switch|async|default)\\b)";

const PATTERNS: [RegExp, (name: string) => string][] = [
  // `const X = createContext(…)`, with the call on this line or the next.
  [
    /^(?:export )?(?:const|let|var) [^=\n]+? =\s+(?!\/\* @__PURE__ \*\/ )(?!Symbol\.for\()([\w$.]+)\s*(?:<[^\n]*>)?\(/gm,
    (name) =>
      /forwardRef$/.test(name)
        ? `${name}(…) — use /* @__PURE__ */ forwardRefNamed(name, render)`
        : `${name}(…) is not annotated /* @__PURE__ */`,
  ],
  // `Button.displayName = "Button"`, `registry[key] = …`.
  [
    new RegExp(
      `^${NOT_A_STATEMENT_CALL}([\\w$]+(?:\\.[\\w$]+|\\[[^\\]\\n]+\\])+) *(?:=|\\?\\?=|\\|\\|=)(?!=)`,
      "gm",
    ),
    (name) => `${name} = … is a statement a bundler has to keep`,
  ],
  // `registerSomething(…);`
  [
    new RegExp(`^${NOT_A_STATEMENT_CALL}([\\w$.]+)\\s*\\(`, "gm"),
    (name) => `${name}(…) runs at import`,
  ],
];

describe("tree shaking", () => {
  it("runs nothing at the top of a module that an unused import would have to keep", () => {
    const found: string[] = [];
    for (const file of sourceFiles("src")) {
      const source = readFileSync(file, "utf8");
      for (const [pattern, explain] of PATTERNS) {
        for (const match of source.matchAll(pattern)) {
          const name = match[1]!;
          if (MUST_RUN[file] === name.split(".").pop()) continue;
          const line = source.slice(0, match.index).split("\n").length;
          found.push(`${file}:${line}: ${explain(name)}`);
        }
      }
    }
    expect(found).toEqual([]);
  });

  it("allows only calls that are still there", () => {
    // A stale entry would quietly allow the next call in that file.
    const stale = Object.entries(MUST_RUN).filter(
      ([file, name]) => !new RegExp(`\\b${name}\\s*[<(]`).test(readFileSync(file, "utf8")),
    );
    expect(stale).toEqual([]);
  });
});
