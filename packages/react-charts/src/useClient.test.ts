/**
 * Every JavaScript file in dist starts with `"use client"`.
 *
 * Without it a React Server Component can't import anything from this package:
 * `next dev` answers 500 with "createContext only works in Client Components"
 * and `next build` stops on "createContext is not a function" (#244).
 *
 * The directive is added by the build (`banner` in tsup.config.ts), and two
 * things have dropped it before it shipped: esbuild strips directives from the
 * sources it bundles, and tsup's CommonJS splitting pass writes its helpers
 * above the banner, where a directive is just a string. Shared chunks count
 * too: a consumer's bundler reaches them through the entries.
 *
 * This reads the build output, so it's skipped until `pnpm build` has run. CI
 * builds every package before the unit gate.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function jsFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return jsFiles(path);
    return /\.(c|m)?js$/.test(entry.name) ? [path] : [];
  });
}

/** The directive prologue: the string-literal statements a module starts with. */
function directives(code: string): string[] {
  const prologue = /^\s*(?:(["'])((?:(?!\1)[^\\\n])*)\1\s*;?\s*)/;
  const found: string[] = [];
  let rest = code;
  for (let m = prologue.exec(rest); m; m = prologue.exec(rest)) {
    found.push(m[2]!);
    rest = rest.slice(m[0].length);
  }
  return found;
}

describe("the build output", () => {
  it.skipIf(!existsSync("dist"))('starts every JavaScript file with "use client"', () => {
    const files = jsFiles("dist");
    expect(files.length).toBeGreaterThan(0);
    const missing = files.filter(
      (file) => !directives(readFileSync(file, "utf8")).includes("use client"),
    );
    expect(missing).toEqual([]);
  });
});
