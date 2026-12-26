import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BLOCK_BREAKPOINTS, BLOCK_WIDTHS, type BlockPadding } from "./layout.js";

const STYLES = "src/styles";
const css = readdirSync(STYLES)
  .filter((f) => f.endsWith(".css"))
  .map((f) => [f, readFileSync(join(STYLES, f), "utf8")] as const);

describe("layout", () => {
  it("lays out against containers, never the viewport", () => {
    // A reader's preference is not a viewport: the media queries allowed are
    // reduced motion, which a moving block (a Testimonials marquee) must honour,
    // and forced colours, which a block drawn by its background must survive.
    const preferences = ["(prefers-reduced-motion: reduce)", "(forced-colors: active)"];
    for (const [file, source] of css) {
      const queries = [...source.matchAll(/@media\b([^{]*)\{/g)].map((m) => m[1]!.trim());
      for (const query of queries) expect(preferences, file).toContain(query);
    }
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

  it("gives each Container width the value BLOCK_WIDTHS documents, behind its hook", () => {
    const source = readFileSync(join(STYLES, "container.css"), "utf8");
    for (const [width, value] of Object.entries(BLOCK_WIDTHS)) {
      const rule = new RegExp(
        `\\.block-container--${width}\\s*\\{\\s*--block-container-width:\\s*([^;]+);`,
      );
      // `full` has no limit to theme; every other width reads its hook first.
      const expected = width === "full" ? value : `var(--block-width-${width}, ${value})`;
      expect(rule.exec(source)?.[1], width).toBe(expected);
    }
  });

  it("steps each padding at md as the gutter does, behind its hook", () => {
    const source = readFileSync(join(STYLES, "section.css"), "utf8").replace(/\s+/g, " ");
    const steps: Record<Exclude<BlockPadding, "none">, [string, string]> = {
      sm: ["var(--spacing-space-08)", "calc(var(--spacing-space-06) * 2)"],
      md: ["calc(var(--spacing-space-06) * 2)", "var(--spacing-space-16)"],
      lg: ["var(--spacing-space-16)", "calc(var(--spacing-space-16) * 1.5)"],
    };
    for (const [size, [narrow, wide]] of Object.entries(steps)) {
      const rule = `.block-section--padding-${size} > .block-section__inner { padding-block: var( --block-padding-${size}, clamp( ${narrow}, (100% - ${BLOCK_BREAKPOINTS.md} + 0.01px) * 10000, ${wide} ) ); }`;
      expect(source, size).toContain(rule);
    }
  });

  it("never restyles a column from a container query", () => {
    // Chromium (149) stops updating viewport units inside a container whose
    // layout an outer @container rule sets: with `--block-gutter: 4vw`, every
    // vw size inside a Section kept its first value through each resize. So a
    // column's own steps are clamps, and @container rules style what sits in it.
    for (const [file, source] of css) {
      const queries = source
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .matchAll(/@container[^{]+\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g);
      for (const [, body] of queries) {
        for (const [, selectors] of body!.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
          for (const selector of selectors!.split(/,(?![^(]*\))/).map((s) => s.trim())) {
            expect(selector, file).not.toMatch(
              /(\.block-section__inner|\.block-container(--\w+)?)$/,
            );
          }
        }
      }
    }
  });

  it("steps Container's gutter from 20 to 32px at the md breakpoint", () => {
    // A Container can't query its own width, so its gutter is a clamp on the
    // width of the box it sits in (a padding percentage), not an @container
    // query. Hold that step to the same breakpoint and tokens as a Section's.
    const source = readFileSync(join(STYLES, "container.css"), "utf8");
    const step =
      /\.block-container\s*\{[^}]*padding-inline:\s*var\(\s*--block-gutter,\s*clamp\(\s*var\(--spacing-space-05\),\s*\(100% - ([\d.]+rem) \+ 0\.01px\) \* 10000,\s*var\(--spacing-space-08\)\s*\)\s*\);/.exec(
        source,
      );
    expect(step?.[1]).toBe(BLOCK_BREAKPOINTS.md);
    // The step is the only gutter rule a Section's column follows.
    expect(readFileSync(join(STYLES, "section.css"), "utf8")).not.toMatch(/padding-inline/);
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
