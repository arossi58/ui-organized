import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BLOCK_BREAKPOINTS, BLOCK_WIDTHS } from "./layout.js";

const STYLES = "src/styles";
const css = readdirSync(STYLES)
  .filter((f) => f.endsWith(".css"))
  .map((f) => [f, readFileSync(join(STYLES, f), "utf8")] as const);

describe("layout", () => {
  it("lays out against containers, never the viewport", () => {
    for (const [file, source] of css) expect(source, file).not.toMatch(/@media\b/);
  });

  it("queries only the named block containers, at the shared breakpoints", () => {
    const breakpoints = new Set<string>(Object.values(BLOCK_BREAKPOINTS));
    const queries = css.flatMap(([file, source]) =>
      [...source.matchAll(/@container\s+([^{]+)\{/g)].map((m) => [file, m[1]!.trim()] as const),
    );
    expect(queries.length).toBeGreaterThan(0);
    for (const [file, query] of queries) {
      const match = /^(block-section|block-content) \(min-width: ([\d.]+rem)\)$/.exec(query);
      expect(match, `${file}: @container ${query}`).not.toBeNull();
      expect(breakpoints.has(match![2]!), `${file}: ${query}`).toBe(true);
    }
  });

  it("gives each Container width the value BLOCK_WIDTHS documents", () => {
    const source = readFileSync(join(STYLES, "container.css"), "utf8");
    for (const [width, value] of Object.entries(BLOCK_WIDTHS)) {
      const rule = new RegExp(
        `\\.block-container--${width}\\s*\\{\\s*--block-container-width:\\s*([^;]+);`,
      );
      expect(rule.exec(source)?.[1], width).toBe(value);
    }
  });

  it("names the two containers the queries use", () => {
    const all = css.map(([, s]) => s).join("\n");
    expect(all).toMatch(/container:\s*block-section \/ inline-size/);
    expect(all).toMatch(/container:\s*block-content \/ inline-size/);
  });

  it("starts every selector with a block- class", () => {
    // A block's own classes are `block-` prefixed, and an override of a library
    // component (SectionHeader's title, say) is scoped under one, so nothing
    // here restyles a component outside a block.
    for (const [file, source] of css) {
      const rules = source.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}@]+)\{[^{}]*\}/g);
      for (const [, selectors] of rules) {
        // Split the list on its own commas, not those inside `:where(…)`.
        for (const selector of selectors!.split(/,(?![^(]*\))/).map((s) => s.trim())) {
          expect(selector, file).toMatch(/^\.block-/);
        }
      }
    }
  });
});
